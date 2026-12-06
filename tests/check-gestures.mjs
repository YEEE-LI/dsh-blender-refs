/**
 * Gesture mapping for the browser half, without a browser.
 *
 * usage: node tests/check-gestures.mjs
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

/* Usage reporting goes through fetch; record it instead of hitting the network. */
const requests = []
globalThis.fetch = async (url, options) => {
  requests.push({ url, options })
  return { ok: true, json: async () => ({ candidates: [] }) }
}

new Function(client)()

const effects = []
let source
const ctx = {
  get: () => ({ registerSource: (s) => { source = s; return () => {} } }),
  /* The client half also registers a settings section, so it needs a slots service. */
  slots: { inject: (name, fn) => { fn(); return () => {} }, register: () => ({ dispose() {} }) },
  effect: (fn) => { effects.push(fn()); return () => {} },
}
captured.factory(() => ({ createElement: (type, props) => ({ type, props }) })).apply(ctx)

const click = () => {
  /* A press whose target sits inside a menu row (role="option"). */
  const row = { closest: selector => (selector === '[role="option"]' ? {} : null) }
  for (const fn of listeners) fn({ target: row })
}
const clickOutside = () => {
  const elsewhere = { closest: () => null }
  for (const fn of listeners) fn({ target: elsewhere })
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

let failures = 0
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(38), ok ? JSON.stringify(actual) : `${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`)
}

console.log('=== gesture -> outcome ===')
check('Tab on a drillable row', source.onPick({ candidate: drillable, action: 'drill' }), { text: '@collection/Collection/', continue: true })
check('Tab on a plain row', source.onPick({ candidate: plain, action: 'drill' }), undefined)
click()
check('click on a drillable row', source.onPick({ candidate: drillable, action: 'pick' }), { text: '@collection/Collection/', continue: true })
check('Enter on a drillable row', source.onPick({ candidate: drillable, action: 'pick' }), {
  insert: {
    source: 'blender',
    ref: 'blender:collection/Collection',
    label: 'Collection',
    appearance: 'folder',
    clipboardText: '@blender/collection/Collection',
  },
})
click()
check('click on a plain row', source.onPick({ candidate: plain, action: 'pick' }), {
  insert: { source: 'blender', ref: 'blender:object/Cube', label: 'Cube', appearance: 'file', clipboardText: '@blender/object/Cube' },
})
check('Enter on a plain row', source.onPick({ candidate: plain, action: 'pick' }), {
  insert: { source: 'blender', ref: 'blender:object/Cube', label: 'Cube', appearance: 'file', clipboardText: '@blender/object/Cube' },
})

console.log('\n=== a press outside the menu is not a pick ===')
clickOutside()
check('Enter right after clicking elsewhere', source.onPick({ candidate: drillable, action: 'pick' }), {
  insert: {
    source: 'blender',
    ref: 'blender:collection/Collection',
    label: 'Collection',
    appearance: 'folder',
    clipboardText: '@blender/collection/Collection',
  },
})

console.log('\n=== usage reporting ===')
requests.length = 0
source.onPick({ candidate: plain, action: 'pick' })
check('an insert reports one record', requests.map(r => r.url), ['/blender-refs/used'])
check('the record carries the reference', JSON.parse(requests[0].options.body).ref, 'blender:object/Cube')
check('the record carries the payload', JSON.parse(requests[0].options.body).payload, plain.value)
requests.length = 0
source.onPick({ candidate: drillable, action: 'drill' })
check('a drill reports nothing', requests.length, 0)

console.log('\n=== breadcrumbs ===')
check('collection level', source.header({}, { query: 'collection/Collection/' }), [
  { label: '项目', value: 'project/' },
  { label: 'Collection', value: 'collection/Collection/', current: true },
])
check('backspace to the parent', source.header({}, { query: 'collection/Collection' }), [{ label: '项目', value: 'project/', current: true }])
check('gn level', source.header({}, { query: 'gn/Obj/Mod/' }), [
  { label: '项目', value: 'project/' },
  { label: 'Obj', value: 'object/Obj/' },
  { label: 'Mod', value: 'gn/Obj/Mod/', current: true },
])
check('top level', source.header({}, { query: '' }), undefined)

console.log('\n=== disposal ===')
for (const dispose of effects) if (typeof dispose === 'function') dispose()
check('mousedown listener removed', listeners.size, 0)

console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
if (failures > 0) process.exitCode = 1
