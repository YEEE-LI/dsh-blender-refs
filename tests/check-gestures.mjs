/**
 * Gesture mapping checks for the browser half, without a browser.
 *
 * usage: node check-gestures.mjs
 */
import { readFile } from 'node:fs/promises'

const client = await readFile(new URL('../client.js', import.meta.url), 'utf8')

let captured
globalThis.window = { __ModuleLoader__: { load: m => { captured = m } } }

/* Minimal DOM stand-in: the source installs one capture-phase mousedown listener. */
const listeners = new Set()
globalThis.document = {
  addEventListener: (type, fn) => { if (type === 'mousedown') listeners.add(fn) },
  removeEventListener: (type, fn) => { if (type === 'mousedown') listeners.delete(fn) },
}

new Function(client)()

const effects = []
let source
const ctx = {
  get: () => ({ registerSource: (s) => { source = s; return () => {} } }),
  effect: (fn) => { effects.push(fn()); return () => {} },
}
const fakeReact = { createElement: (type, props) => ({ type, props }) }
captured.factory(() => fakeReact).apply(ctx)

const click = () => {
  /* A press whose target sits inside a menu row (role="option"). */
  const row = { closest: selector => (selector === '[role="option"]' ? {} : null) }
  for (const fn of listeners) fn({ target: row })
}

const drillable = {
  name: 'Collection',
  label: 'Collection',
  value: JSON.stringify({
    ref: 'blender:collection/Collection',
    clipboard: '@blender/collection/Collection',
    appearance: 'folder',
    drill: 'collection/Collection/',
  }),
}
const plain = {
  name: 'Cube',
  label: 'Cube',
  value: JSON.stringify({ ref: 'blender:object/Cube', clipboard: '@blender/object/Cube', appearance: 'file' }),
}

const show = (label, outcome) => console.log(label.padEnd(34), JSON.stringify(outcome))

console.log('=== 手势 → 结果 ===')
show('Tab / 箭头（drill） 可下钻', source.onPick({ candidate: drillable, action: 'drill' }))
show('Tab（drill） 不可下钻', source.onPick({ candidate: plain, action: 'drill' }))

click()
show('左键点击 可下钻', source.onPick({ candidate: drillable, action: 'pick' }))

show('回车 可下钻（无指针）', source.onPick({ candidate: drillable, action: 'pick' }))

click()
show('左键点击 不可下钻', source.onPick({ candidate: plain, action: 'pick' }))

show('回车 不可下钻', source.onPick({ candidate: plain, action: 'pick' }))

console.log('\n=== 退格：路径缺尾斜杠 → 上级 ===')
for (const q of ['collection/Collection/', 'collection/Collection', 'collection/', 'gn/Obj/Mod', 'gn/Obj/Mod/', 'object/Cube', 'material/Mat']) {
  console.log('  ', q.padEnd(24), JSON.stringify(source.header({}, { query: q })))
}

console.log('\n=== 清理 ===')
console.log('disposers registered:', effects.length, ' mousedown listeners now:', listeners.size)
for (const dispose of effects) if (typeof dispose === 'function') dispose()
console.log('after dispose, mousedown listeners:', listeners.size)
