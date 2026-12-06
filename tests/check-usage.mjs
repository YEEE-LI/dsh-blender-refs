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
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const MARKER = '@@BLENDER_REFS@@'

const PROJECT = {
  project: 'scene.blend', path: 'C:/blender/scene.blend', objects: 0, collections: 2, materials: 0,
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
const api = new Function('connect', 'readFile', 'writeFile', 'rename', `${stripped}
  return { apply }
`)(fakeConnect, readFile, writeFile, rename)

/**
 * A fresh plugin instance over one usage file.
 * @param usageFile - the temporary file backing the history.
 * @param config - extra plugin config (row caps).
 * @returns `{ get, post }`.
 */
const makeHost = (usageFile, config = {}, holder = { current: PROJECT }) => {
  let handler
  const ctx = {
    get: (name) => {
      if (name === 'tools') {
        return {
          execute: async (input) => ({
            results: [{
              callId: input.calls[0].id,
              result: { isError: false, content: [{ type: 'text', text: MARKER + JSON.stringify(holder.current) }] },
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
      headers: { 'content-type': 'application/json', host: '127.0.0.1:1', ...(body === undefined ? {} : {}) },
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
    raw: (method, path, body, headers) => {
      const chunks = body === undefined ? [] : [Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]
      return new Promise((resolve) => {
        const req = {
          method,
          url: `/blender-refs${path}`,
          headers,
          async *[Symbol.asyncIterator]() { for (const chunk of chunks) yield chunk },
        }
        let status = 200
        const res = { writeHead: (code) => { status = code }, end: (text) => resolve({ status, body: text === '' ? undefined : JSON.parse(text) }) }
        handler(req, res)
      })
    },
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
const favDir = await mkdtemp(join(tmpdir(), 'dsh-blender-refs-fav-'))
const edgeDir = await mkdtemp(join(tmpdir(), 'dsh-blender-refs-edge-'))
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
  check('GET exposes the fields', Object.keys(defaults).sort(), ['frequentCount', 'maxFavorites', 'port', 'recentCount', 'sectionOrder', 'sections', 'serverName'])
  check('default section order', defaults.sectionOrder, ['收藏', '最近使用', '最常使用', '集合', '合成', '物体', '材质'])
  check('defaults shown to the page', [defaults.serverName, defaults.port, defaults.recentCount, defaults.frequentCount, defaults.maxFavorites], ['blender', 9876, 3, 3, 3])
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

  console.log('\n=== favorites ===')
  const favFile = join(favDir, 'usage.json')
  const favHost = makeHost(favFile)
  const favPost = body => favHost.call('POST', '/favorite', body)
  const cubePayload = payloadFor('blender:object/Cube')
  check('favorite on', (await favPost({ ref: 'blender:object/Cube', label: 'Cube', payload: cubePayload })).body.favorite, true)
  const favProject = await favHost.get('project/')
  check('收藏 section appears first', [...new Set(sectionsOf(favProject))][1], '收藏')
  check('the favorite row is marked', rowsOf(favProject).find(c => c.section === '收藏').favorite, true)
  check('a plain row is not marked', rowsOf(favProject).find(c => c.label === 'Props')?.favorite, undefined)
  check('favorite off', (await favPost({ ref: 'blender:object/Cube', label: 'Cube', payload: cubePayload })).body.favorite, false)
  check('收藏 disappears when empty', sectionsOf(await favHost.get('project/')).includes('收藏'), false)

  console.log('\n=== per project ===')
  const projectHolder = { current: PROJECT }
  const switching = makeHost(favFile, {}, projectHolder)
  await switching.call('POST', '/used', { ref: 'blender:object/Cube', label: 'Cube', payload: cubePayload })
  await switching.call('POST', '/favorite', { ref: 'blender:material/Material', label: 'Material', payload: payloadFor('blender:material/Material') })
  const inScene = await switching.get('project/')
  check('project A has its sections', [...new Set(sectionsOf(inScene))].slice(1, 2), ['收藏'])
  projectHolder.current = { ...PROJECT, project: 'other.blend', path: 'C:/blender/other.blend' }
  /* The host caches the project payload for 500 ms; a real project switch is slower. */
  await new Promise(resolve => setTimeout(resolve, 600))
  const inOther = await switching.get('project/')
  check('project B starts empty', [...new Set(sectionsOf(inOther))].includes('收藏'), false)
  check('project B has no history', sectionsOf(inOther).includes('最近使用'), false)

  console.log('\n=== persistence and clearing ===')
  const stored = JSON.parse(await readFile(usageFile, 'utf8'))
  check('history written to disk', Object.keys(stored.projects['C:/blender/scene.blend'].usage).sort(), ['blender:material/Material', 'blender:object/Cube'])
  check('a new instance sees the history', sectionsOf(await makeHost(usageFile).get('project/')).includes('最常使用'), true)
  check('clear accepted', (await host.clear()).status, 200)
  check('history emptied on disk', JSON.parse(await readFile(usageFile, 'utf8')).projects['C:/blender/scene.blend'].usage, {})
  const after = await host.get('project/')
  check('sections gone after clearing', sectionsOf(after).includes('最近使用'), false)

  console.log('\n=== concurrent writes, cross-site posts, favorite cap ===')
  const edgeFile = join(edgeDir, 'usage.json')
  const edge = makeHost(edgeFile, { maxFavorites: 2 })
  await edge.get('project/')
  await Promise.all([
    edge.call('POST', '/favorite', { ref: 'blender:object/A', label: 'A', payload: payloadFor('blender:object/A') }),
    edge.call('POST', '/favorite', { ref: 'blender:object/B', label: 'B', payload: payloadFor('blender:object/B') }),
  ])
  const edgeStored = JSON.parse(await readFile(edgeFile, 'utf8'))
  const edgeFavorites = edgeStored.projects['C:/blender/scene.blend'].favorites.map(item => item.ref).sort()
  check('two parallel picks both land', edgeFavorites, ['blender:object/A', 'blender:object/B'])
  check('the file is never left half-written', edgeStored.version, 2)

  const third = await edge.call('POST', '/favorite', { ref: 'blender:object/C', label: 'C', payload: payloadFor('blender:object/C') })
  check('a full list refuses instead of evicting', [third.body.favorite, third.body.reason, third.body.count], [false, 'limit', 2])
  const afterThird = JSON.parse(await readFile(edgeFile, 'utf8'))
  check('the old favorites survive', afterThird.projects['C:/blender/scene.blend'].favorites.map(item => item.ref).sort(), ['blender:object/A', 'blender:object/B'])

  const plain = await edge.raw('POST', '/used', JSON.stringify({ ref: 'blender:object/X', label: 'X', payload: payloadFor('blender:object/X') }), { 'content-type': 'text/plain', host: '127.0.0.1:1' })
  check('text/plain is refused', plain.status, 415)
  const crossSite = await edge.raw('POST', '/settings', JSON.stringify({ port: 1 }), { 'content-type': 'application/json', host: '127.0.0.1:1', origin: 'https://evil.example' })
  check('a cross-site origin is refused', crossSite.status, 415)
  const sameSite = await edge.raw('POST', '/settings', JSON.stringify({ recentCount: 2 }), { 'content-type': 'application/json', host: '127.0.0.1:1', origin: 'http://127.0.0.1:1' })
  check('our own page is allowed', sameSite.status, 200)

  console.log('\n=== invalid writes are refused ===')
  check('missing fields -> 400', (await host.post({ ref: 'x' })).status, 400)
  check('GET on clear -> 405', (await host.call('GET', '/usage/clear')).status, 405)

  console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
  if (failures > 0) process.exitCode = 1
} finally {
  await rm(dir, { recursive: true, force: true })
  await rm(favDir, { recursive: true, force: true }).catch(() => {})
  await rm(edgeDir, { recursive: true, force: true }).catch(() => {})
}
