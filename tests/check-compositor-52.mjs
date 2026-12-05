/**
 * Legacy compositor path, driven by payloads captured from a real Blender 5.2.5.
 *
 * Blender 5.2 has neither `compositor_effects` (5.3+) nor `scene.node_tree`
 * (pre-3.0); it hangs the compositor on `scene.compositing_node_group`. The
 * payloads below are verbatim output from the plugin's own generated snippets
 * running inside 5.2, so this test locks that shape without needing Blender.
 *
 * usage: node tests/check-compositor-52.mjs
 */
import { EventEmitter } from 'node:events'
import { readFile } from 'node:fs/promises'

const MARKER = '@@BLENDER_REFS@@'

/* Captured from Blender 5.2.5 with one compositor named "Test Compositor". */
const PAYLOADS = {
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

let handler
const ctx = {
  get: (name) => {
    if (name === 'tools') {
      return {
        execute: async (input) => {
          const { code } = JSON.parse(input.calls[0].arguments)
          const payload = code.includes('all_objects') && code.includes('compositor_effects')
            ? PAYLOADS.project
            : code.includes('effect_name')
              ? PAYLOADS.compositor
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

const get = async (query) => new Promise((resolve) => {
  const chunks = []
  const res = {
    writeHead: () => {},
    end: (text) => resolve(JSON.parse(text)),
  }
  handler({ method: 'GET', url: `/blender-refs/candidates?q=${encodeURIComponent(query)}` }, res)
  void chunks
})

let failures = 0
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(34), ok ? JSON.stringify(actual) : `${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`)
}

console.log('=== Blender 5.2 single-tree compositor ===')
const project = await get('project/')
const labels = project.candidates.map(c => c.label)
check('合成 folder present', labels.includes('合成'), true)
const folder = project.candidates.find(c => c.label === '合成')
check('合成 folder drills into compositor/', JSON.parse(folder.value).drill, 'compositor/')
check('合成 folder description', folder.description, '合成器 · Tab 展开')

const scope = await get('compositor/')
check('legacy opens straight onto nodes', scope.candidates.map(c => c.label), ['合成', 'Render Layers', 'Blur'])
check('node ref uses the tree name', JSON.parse(scope.candidates[2].value).ref, 'blender:node/compositor:Test Compositor/Blur')

const back = await get('compositor/Blur')
check('backspace still leaves the node level', back.candidates.map(c => c.label), ['合成', 'Render Layers', 'Blur'])

console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
if (failures > 0) process.exitCode = 1
