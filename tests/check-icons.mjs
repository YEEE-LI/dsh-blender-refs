/**
 * Icon-token mapping for the browser half.
 *
 * usage: node tests/check-icons.mjs
 */
import { readFile } from 'node:fs/promises'

const client = await readFile(new URL('../client.js', import.meta.url), 'utf8')

let captured
globalThis.window = { __ModuleLoader__: { load: m => { captured = m } } }
globalThis.document = { addEventListener: () => {}, removeEventListener: () => {} }

const fakeReact = { createElement: (type, props) => ({ type, props }) }
new Function(client)()

const rows = [
  {
    name: 'Cube', label: 'Cube', section: '物体', icon: 'file', blenderIcon: 'outliner_ob_mesh',
    value: JSON.stringify({ ref: 'blender:object/Cube', clipboard: '@blender/object/Cube', appearance: 'file' }),
  },
  {
    name: '未知', label: '未知', section: 'x', icon: 'folder', blenderIcon: 'not_a_real_icon',
    value: JSON.stringify({ ref: 'blender:collection/x', clipboard: '@blender/collection/x', appearance: 'folder' }),
  },
  {
    name: '无图标', label: '无图标', section: 'x', icon: 'file',
    value: JSON.stringify({ ref: 'blender:object/无图标', clipboard: '@blender/object/无图标', appearance: 'file' }),
  },
]

globalThis.fetch = async () => ({ ok: true, json: async () => ({ candidates: rows }) })

let source
const ctx = {
  get: () => ({ registerSource: s => { source = s; return () => {} } }),
  /* The client half also registers a settings section, so it needs a slots service. */
  slots: { inject: (name, fn) => { fn(); return () => {} }, register: () => ({ dispose() {} }) },
  effect: fn => { fn(); return () => {} },
}
captured.factory(() => fakeReact).apply(ctx)

const out = await source.candidates({}, { query: '', signal: undefined })

let failures = 0
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(38), ok ? JSON.stringify(actual) : `${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`)
}

console.log('=== token -> component ===')
check('known token becomes a component', typeof out[0].icon, 'function')
check('component name', out[0].icon.displayName, 'BlenderIcon(outliner_ob_mesh)')
check('unknown token keeps the builtin string', out[1].icon, 'folder')
check('missing token keeps the builtin string', out[2].icon, 'file')

console.log('\n=== rendered glyph ===')
const element = out[0].icon({ size: 14 })
check('renders an svg', element.type, 'svg')
check('size', { width: element.props.width, height: element.props.height }, { width: 14, height: 14 })
check('viewBox kept', element.props.viewBox, '0 0 1600 1600')
const html = element.props.dangerouslySetInnerHTML.__html
check('has a path', html.includes('<path'), true)
check('inherits the theme colour', html.includes('currentColor'), true)
check('cached', out[0].icon === out[0].icon, true)

console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
if (failures > 0) process.exitCode = 1
