/**
 * Compositor menu shapes, driven through the real host handler.
 *
 * Blender 5.3 stacks named compositors (`scene.compositor_effects`); 5.0–5.2
 * hang a single tree on `scene.compositing_node_group`; older versions use
 * `scene.node_tree`. The fixtures below are the plugin's own generated payloads:
 * the legacy ones were captured from a real Blender 5.2.5, the modern ones match
 * the 5.3 shape.
 *
 * usage: node tests/check-compositor.mjs
 */
import { EventEmitter } from 'node:events'
import { readFile } from 'node:fs/promises'

const MARKER = '@@BLENDER_REFS@@'

/* Captured from Blender 5.2.5 with one compositor named "Test Compositor". */
const LEGACY = {
  project: {
    project: '未命名.blend', objects: 3, collections: 1, materials: 2,
    top: ['Collection'], orphans: [], all_objects: [],
    mats: ['Dots Stroke', 'Material'],
    compositor: { modern: false, effects: [{ n: null, g: 'Test Compositor' }] },
  },
  compositor: {
    rows: [
      { n: 'Render Layers', t: 'CompositorNodeRLayers', g: null },
      { n: 'Blur', t: 'CompositorNodeBlur', g: null },
    ],
    tree: 'Test Compositor', effect: null, modern: false,
  },
}

const MODERN = {
  project: {
    project: 'scene.blend', objects: 0, collections: 0, materials: 0,
    top: [], orphans: [], all_objects: [], mats: [],
    compositor: {
      modern: true,
      effects: [{ n: 'Scene Effect', g: 'Scene Compositor' }, { n: '第二层', g: 'Tree B' }],
    },
  },
  compositor: {
    rows: [{ n: 'Group Output', t: 'NodeGroupOutput', g: null }],
    tree: 'Scene Compositor', effect: 'Scene Effect', modern: true,
  },
}

const source = await readFile(new URL('../index.js', import.meta.url), 'utf8')
const stripped = source
  .replace(/^import .*$/gm, '')
  .replace(/^export const /gm, 'const ')
  .replace(/^export function /gm, 'function ')

/* The port probe only needs a socket that reports a successful connect. */
const fakeConnect = () => {
  const socket = new EventEmitter()
  socket.setTimeout = () => {}
  socket.destroy = () => {}
  queueMicrotask(() => socket.emit('connect'))
  return socket
}

const api = new Function('connect', `${stripped}
  return { apply }
`)(fakeConnect)

/**
 * A fresh plugin instance per fixture: the host caches listings for 500 ms, so
 * swapping the payloads inside one instance would keep serving the old level.
 * @param payloads - the fixture pair for this phase.
 * @returns `(query) => candidates response`.
 */
const makeHost = (payloads) => {
  let handler
  const ctx = {
    get: (name) => {
      if (name === 'tools') {
        return {
          execute: async (input) => {
            const { code } = JSON.parse(input.calls[0].arguments)
            const payload = code.includes('all_objects') && code.includes('compositor_effects')
              ? payloads.project
              : code.includes('effect_name')
                ? payloads.compositor
                : {}
            return {
              results: [{
                callId: input.calls[0].id,
                result: { isError: false, content: [{ type: 'text', text: MARKER + JSON.stringify(payload) }] },
              }],
            }
          },
        }
      }
      if (name === 'mcpManager') return { list: () => [{ name: 'blender', status: { state: 'connected' } }] }
      return undefined
    },
    effect: fn => { fn(); return () => {} },
    on: () => {},
    webServer: { register: (route) => { handler = route.handler; return () => {} } },
  }
  api.apply(ctx, {})
  return async (query) => new Promise((resolve) => {
    const res = { writeHead: () => {}, end: (text) => resolve(JSON.parse(text)) }
    handler({ method: 'GET', url: `/blender-refs/candidates?q=${encodeURIComponent(query)}` }, res)
  })
}

let failures = 0
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(40), ok ? JSON.stringify(actual) : `${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`)
}

const labelsOf = result => result.candidates.map(c => c.label)

console.log('=== Blender 5.0-5.2: one tree, no effect level ===')
const getLegacy = makeHost(LEGACY)
const legacyProject = await getLegacy('project/')
check('合成 folder present', labelsOf(legacyProject).includes('合成'), true)
const legacyFolder = legacyProject.candidates.find(c => c.label === '合成')
check('合成 drills into compositor/', JSON.parse(legacyFolder.value).drill, 'compositor/')
check('合成 description', legacyFolder.description, '合成器 · Tab 展开')
check('opens straight onto nodes', labelsOf(await getLegacy('compositor/')), ['合成', 'Render Layers', 'Blur'])
check('node ref uses the tree name', JSON.parse((await getLegacy('compositor/')).candidates[2].value).ref, 'blender:node/compositor:Test Compositor/Blur')
check('typing filters the node list', labelsOf(await getLegacy('compositor/Blur')), ['合成', 'Blur'])
check('filter with no match keeps the self row', labelsOf(await getLegacy('compositor/zz')), ['合成'])

console.log('\n=== Blender 5.3+: named stack ===')
const getModern = makeHost(MODERN)
const modernProject = await getModern('project/')
const modernFolder = modernProject.candidates.find(c => c.label === '合成')
check('合成 description counts compositors', modernFolder.description, '2 个合成器 · Tab 展开')
check('effect list', labelsOf(await getModern('compositor/')), ['合成', 'Scene Effect', '第二层'])
check('typing filters the effect list', labelsOf(await getModern('compositor/Sc')), ['合成', 'Scene Effect'])
check('no match keeps the self row', labelsOf(await getModern('compositor/zz')), ['合成'])
check('a known name without separator walks up', labelsOf(await getModern('compositor/Scene Effect')), ['合成', 'Scene Effect', '第二层'])
check('drilling into an effect shows its nodes', labelsOf(await getModern('compositor/Scene Effect/')), ['Scene Effect', 'Group Output'])
/* Filtering inside an effect must stay inside it: the text is not a backspace. */
check('filtering inside an effect keeps its nodes', labelsOf(await getModern('compositor/Scene Effect/gr')), ['Scene Effect', 'Group Output'])
check('a filter with no match keeps the effect row', labelsOf(await getModern('compositor/Scene Effect/zz')), ['Scene Effect'])
check('a bare effect name still walks up', labelsOf(await getModern('compositor/Scene Effect')), ['合成', 'Scene Effect', '第二层'])
check('effect node ref uses the tree', JSON.parse((await getModern('compositor/Scene Effect/')).candidates[1].value).ref, 'blender:node/compositor:Scene Compositor/Group Output')

console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
if (failures > 0) process.exitCode = 1
