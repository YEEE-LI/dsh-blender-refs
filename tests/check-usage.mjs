/**
 * 最近使用 / 最常使用, driven through the real host handler.
 *
 * The sections live inside the project level (not the root), their row caps come
 * from the plugin config, and the settings route clears the history.
 *
 * The tools service is stubbed (the menu only needs a project payload), but the
 * usage file is a real temporary file, so persistence across plugin instances —
 * i.e. across a DSH restart — is actually exercised.
 *
 * usage: node tests/check-usage.mjs
 */
import { EventEmitter } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const MARKER = '@@BLENDER_REFS@@'

const PROJECT = {
  project: 'scene.blend', objects: 0, collections: 2, materials: 0,
  top: ['Props'], orphans: [], all_objects: [], mats: [],
  compositor: { modern: true, effects: [] },
}

const source = await readFile(new URL('../index.js', import.meta.url), 'utf8')
const stripped = source
  .replace(/^import .*$/gm, '')
  .replace(/^export const /gm, 'const ')
  .replace(/^export function /gm, 'function ')

const fakeConnect = () => {
  const socket = new EventEmitter()
  socket.setTimeout = () => {}
  socket.destroy = () => {}
  queueMicrotask(() => socket.emit('connect'))
  return socket
}

/* The module's imports are stripped with the source, so inject the two the usage
   history needs; everything else is a pure function. */
const api = new Function('connect', 'readFile', 'writeFile', `${stripped}
  return { apply }
`)(fakeConnect, readFile, writeFile)

/**
 * A fresh plugin instance over one usage file.
 * @param usageFile - the temporary file backing the history.
 * @param config - extra plugin config (row caps).
 * @returns `{ get, post }`.
 */
const makeHost = (usageFile, config = {}) => {
  let handler
  const ctx = {
    get: (name) => {
      if (name === 'tools') {
        return {
          execute: async (input) => ({
            results: [{
              callId: input.calls[0].id,
              result: { isError: false, content: [{ type: 'text', text: MARKER + JSON.stringify(PROJECT) }] },
            }],
          }),
        }
      }
      if (name === 'mcpManager') return { list: () => [{ name: 'blender', status: { state: 'connected' } }] }
      return undefined
    },
    effect: fn => { fn(); return () => {} },
    on: () => {},
    webServer: { register: (route) => { handler = route.handler; return () => {} } },
  }
  api.apply(ctx, { usageFile, ...config })

  const call = (method, path, body) => new Promise((resolve) => {
    const chunks = body === undefined ? [] : [Buffer.from(JSON.stringify(body))]
    const req = {
      method,
      url: `/blender-refs${path}`,
      async *[Symbol.asyncIterator]() { for (const chunk of chunks) yield chunk },
    }
    let status = 200
    const res = {
      writeHead: (code) => { status = code },
      end: (text) => resolve({ status, body: JSON.parse(text) }),
    }
    handler(req, res)
  })
  return {
    get: query => call('GET', `/candidates?q=${encodeURIComponent(query)}`),
    post: body => call('POST', '/used', body),
    clear: () => call('POST', '/usage/clear'),
    call,
  }
}

let failures = 0
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(42), ok ? JSON.stringify(actual) : `${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`)
}
const rowsOf = result => result.body.candidates
const labelsOf = result => rowsOf(result).map(c => c.label)
const sectionsOf = result => rowsOf(result).map(c => c.section)
const payloadFor = (ref, extra = {}) => JSON.stringify({ ref, clipboard: `@${ref}`, appearance: 'file', ...extra })

const dir = await mkdtemp(join(tmpdir(), 'dsh-blender-refs-usage-'))
const usageFile = join(dir, 'usage.json')

try {
  const host = makeHost(usageFile)
  const tick = () => new Promise(resolve => setTimeout(resolve, 5))

  console.log('=== empty history ===')
  check('root shows only the project', labelsOf(await host.get('')), ['scene.blend'])
  check('project level has no usage sections', sectionsOf(await host.get('project/')).includes('最近使用'), false)

  console.log('\n=== recording picks ===')
  await host.post({ ref: 'blender:object/Cube', label: 'Cube', payload: payloadFor('blender:object/Cube'), icon: 'outliner_ob_mesh' })
  await tick()
  await host.post({ ref: 'blender:material/Material', label: 'Material', payload: payloadFor('blender:material/Material'), icon: 'material' })
  await tick()
  await host.post({ ref: 'blender:object/Cube', label: 'Cube', payload: payloadFor('blender:object/Cube'), icon: 'outliner_ob_mesh' })

  const project = await host.get('project/')
  check('usage stays out of the root menu', sectionsOf(await host.get('')).includes('最近使用'), false)
  check('sections sit right below the project row', [...new Set(sectionsOf(project))].slice(0, 3), ['当前', '最近使用', '最常使用'])
  check('recent order is newest first', labelsOf(project).filter((_, i) => sectionsOf(project)[i] === '最近使用'), ['Cube', 'Material'])
  check('frequent order is count first', labelsOf(project).filter((_, i) => sectionsOf(project)[i] === '最常使用'), ['Cube', 'Material'])
  const cube = rowsOf(project).find(c => c.section === '最常使用')
  check('count shown in the description', cube.description, '最常用 · 用过 2 次')
  check('icon token carried through', cube.blenderIcon, 'outliner_ob_mesh')
  check('collections still follow the usage', labelsOf(project).includes('Props'), true)
  check('typing hides the usage sections', sectionsOf(await host.get('project/Cu')).includes('最近使用'), false)

  console.log('\n=== configured row caps ===')
  const small = makeHost(usageFile, { recentCount: 1, frequentCount: 0 })
  const capped = await small.get('project/')
  check('recentCount caps the section', labelsOf(capped).filter((_, i) => sectionsOf(capped)[i] === '最近使用'), ['Cube'])
  check('frequentCount 0 hides the section', sectionsOf(capped).includes('最常使用'), false)

  console.log('\n=== settings route ===')
  const settingsHost = makeHost(usageFile)
  const defaults = (await settingsHost.call('GET', '/settings')).body
  check('GET exposes the fields', Object.keys(defaults).sort(), ['frequentCount', 'port', 'recentCount', 'sectionOrder', 'sections', 'serverName'])
  check('default section order', defaults.sectionOrder, ['最近使用', '最常使用', '集合', '合成', '物体', '材质'])
  check('defaults shown to the page', [defaults.serverName, defaults.port, defaults.recentCount, defaults.frequentCount], ['blender', 9876, 6, 6])
  const saved = (await settingsHost.call('POST', '/settings', {
    recentCount: 1,
    frequentCount: 1,
    sectionOrder: ['最常使用', '最近使用', '集合', '合成', '物体', '材质'],
  })).body
  check('settings saved', [saved.recentCount, saved.frequentCount], [1, 1])
  check('serverName kept when not patched', saved.serverName, 'blender')
  const cappedProject = await settingsHost.get('project/')
  check('counts apply without restart', labelsOf(cappedProject).filter((_, i) => sectionsOf(cappedProject)[i] === '最近使用'), ['Cube'])
  const reordered = await settingsHost.get('project/')
  check('saved order applies immediately', [...new Set(sectionsOf(reordered))], ['当前', '最常使用', '最近使用', '集合'])
  check('settings persist across a reload', (await makeHost(usageFile).call('GET', '/settings')).body.recentCount, 1)
  const renamed = (await settingsHost.call('POST', '/settings', { serverName: 'blender52' })).body
  check('a server the manager does not know falls back to the offline row',
    labelsOf(await settingsHost.get('project/')), ['Blender 未连接'])
  await settingsHost.call('POST', '/settings', { serverName: renamed.serverName === 'blender52' ? 'blender' : 'blender' })

  console.log('\n=== persistence and clearing ===')
  const stored = JSON.parse(await readFile(usageFile, 'utf8'))
  check('history written to disk', Object.keys(stored).sort(), ['blender:material/Material', 'blender:object/Cube'])
  check('a new instance sees the history', sectionsOf(await makeHost(usageFile).get('project/')).includes('最常使用'), true)
  check('clear accepted', (await host.clear()).status, 200)
  check('history emptied on disk', JSON.parse(await readFile(usageFile, 'utf8')), {})
  const after = await host.get('project/')
  check('sections gone after clearing', sectionsOf(after).includes('最近使用'), false)

  console.log('\n=== invalid writes are refused ===')
  check('missing fields -> 400', (await host.post({ ref: 'x' })).status, 400)
  check('GET on clear -> 405', (await host.call('GET', '/usage/clear')).status, 405)

  console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
  if (failures > 0) process.exitCode = 1
} finally {
  await rm(dir, { recursive: true, force: true })
}
