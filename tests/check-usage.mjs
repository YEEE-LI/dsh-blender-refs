/**
 * 最近使用 / 最常使用 sections, driven through the real host handler.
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
import { readFile as readSource } from 'node:fs/promises'

const MARKER = '@@BLENDER_REFS@@'

const PROJECT = {
  project: 'scene.blend', objects: 0, collections: 0, materials: 0,
  top: [], orphans: [], all_objects: [], mats: [],
  compositor: { modern: true, effects: [] },
}

const source = await readSource(new URL('../index.js', import.meta.url), 'utf8')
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
/* The module's own imports are stripped with the source, so inject the two the
   usage history needs; everything else is a pure function. */
const api = new Function('connect', 'readFile', 'writeFile', `${stripped}
  return { apply }
`)(fakeConnect, readFile, writeFile)

/**
 * A fresh plugin instance over one usage file.
 * @param usageFile - the temporary file backing the history.
 * @returns `{ get, post }`.
 */
const makeHost = (usageFile) => {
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
  api.apply(ctx, { usageFile })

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
  }
}

let failures = 0
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(40), ok ? JSON.stringify(actual) : `${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`)
}
const labelsOf = result => result.body.candidates.map(c => c.label)
const sectionsOf = result => result.body.candidates.map(c => c.section)

const dir = await mkdtemp(join(tmpdir(), 'dsh-blender-refs-usage-'))
const usageFile = join(dir, 'usage.json')
const payloadFor = (ref, extra = {}) => JSON.stringify({
  ref, clipboard: `@${ref}`, appearance: 'file', ...extra,
})

try {
  const host = makeHost(usageFile)

  console.log('=== empty history ===')
  check('root shows only the project', labelsOf(await host.get('')), ['scene.blend'])
  check('no usage sections', sectionsOf(await host.get('')).includes('最近使用'), false)

  console.log('\n=== recording picks ===')
  /* Distinct timestamps: recency ordering is by Date.now(), and three POSTs in
     one millisecond would tie and fall back to object order. */
  const tick = () => new Promise(resolve => setTimeout(resolve, 5))
  await host.post({ ref: 'blender:object/Cube', label: 'Cube', payload: payloadFor('blender:object/Cube'), icon: 'outliner_ob_mesh' })
  await tick()
  await host.post({ ref: 'blender:material/Material', label: 'Material', payload: payloadFor('blender:material/Material'), icon: 'material' })
  await tick()
  await host.post({ ref: 'blender:object/Cube', label: 'Cube', payload: payloadFor('blender:object/Cube'), icon: 'outliner_ob_mesh' })
  await tick()

  const root = await host.get('')
  check('project stays first', root.body.candidates[0].label, 'scene.blend')
  check('section order', [...new Set(sectionsOf(root))], ['Blender 项目', '最近使用', '最常使用'])
  const recent = root.body.candidates.filter(c => c.section === '最近使用').map(c => c.label)
  const frequent = root.body.candidates.filter(c => c.section === '最常使用').map(c => c.label)
  check('recent order is newest first', recent, ['Cube', 'Material'])
  check('frequent order is count first', frequent, ['Cube', 'Material'])
  const cube = root.body.candidates.find(c => c.section === '最常使用')
  check('count shown in the description', cube.description, '最常用 · 用过 2 次')
  check('icon token carried through', cube.blenderIcon, 'outliner_ob_mesh')

  await host.post({
    ref: 'blender:collection/Props',
    label: 'Props',
    payload: payloadFor('blender:collection/Props', { appearance: 'folder', drill: 'collection/Props/' }),
    icon: 'outliner_collection',
  })
  const withDrill = (await host.get('')).body.candidates.find(c => c.label === 'Props')
  check('a drillable usage row stays drillable', withDrill.drill, true)
  check('its payload still carries the drill path', JSON.parse(withDrill.value).drill, 'collection/Props/')

  console.log('\n=== a click on a usage row counts again ===')
  await host.post({ ref: 'blender:material/Material', label: 'Material', payload: payloadFor('blender:material/Material'), icon: 'material' })
  await host.post({ ref: 'blender:material/Material', label: 'Material', payload: payloadFor('blender:material/Material'), icon: 'material' })
  const root2 = await host.get('')
  check('the most-used entry moves up', root2.body.candidates.filter(c => c.section === '最常使用').map(c => c.label)[0], 'Material')

  console.log('\n=== filtering does not show usage ===')
  check('typing hides the sections', sectionsOf(await host.get('Cu')).includes('最近使用'), false)

  console.log('\n=== persistence across a reload ===')
  const stored = JSON.parse(await readFile(usageFile, 'utf8'))
  check('history written to disk', Object.keys(stored).sort(), ['blender:collection/Props', 'blender:material/Material', 'blender:object/Cube'])
  const fresh = makeHost(usageFile)
  check('a new instance sees the history', sectionsOf(await fresh.get('')).includes('最常使用'), true)

  console.log('\n=== invalid writes are refused ===')
  check('missing fields -> 400', (await host.post({ ref: 'x' })).status, 400)

  console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
  if (failures > 0) process.exitCode = 1
} finally {
  await rm(dir, { recursive: true, force: true })
}
