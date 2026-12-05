/**
 * Check that the client half turns the host's glyph tokens into components and
 * leaves everything else untouched.
 *
 * usage: node check-icons.mjs
 */
import { readFile } from 'node:fs/promises'

const client = await readFile(new URL('../client.js', import.meta.url), 'utf8')

let captured
globalThis.window = { __ModuleLoader__: { load: m => { captured = m } } }
globalThis.document = {
  addEventListener: () => {},
  removeEventListener: () => {},
}

const created = []
const fakeReact = {
  createElement: (type, props) => {
    created.push({ type, props })
    return { type, props }
  },
}

new Function(client)()

const rows = [
  {
    name: 'Cube', label: 'Cube', section: '物体', icon: 'file', blenderIcon: 'outliner_ob_mesh',
    description: '物体 · MESH · Tab 展开',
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
  effect: fn => { fn(); return () => {} },
}
captured.factory(name => {
  if (name !== 'react') throw new Error(`unexpected require: ${name}`)
  return fakeReact
}).apply(ctx)

const out = await source.candidates({}, { query: '', signal: undefined })

console.log('=== rows ===')
for (const row of out) {
  console.log(
    String(row.name).padEnd(10),
    'icon type:', typeof row.icon,
    typeof row.icon === 'function' ? '-> ' + row.icon.displayName : '(builtin ' + row.icon + ')',
  )
}

console.log('\n=== render first icon ===')
const element = out[0].icon({ size: 14 })
console.log('tag:', element.type, 'viewBox:', element.props.viewBox, 'size:', element.props.width)
const html = element.props.dangerouslySetInnerHTML.__html
console.log('html bytes:', html.length, '| starts:', html.slice(0, 90) + '…')
console.log('has path:', html.includes('<path'), '| uses currentColor:', html.includes('currentColor'))

console.log('\n=== cache ===')
console.log('same component on second call:', out[0].icon === out[0].icon)
