/**
 * The star each menu row ends with, without a browser.
 *
 * The menu draws its rows itself, so the star is appended to the row element
 * after the trailing drill hint. A tiny DOM stands in for the page.
 *
 * usage: node tests/check-stars.mjs
 */
import { readFile } from 'node:fs/promises'

const client = await readFile(new URL('../client.js', import.meta.url), 'utf8')

let captured
globalThis.window = { __ModuleLoader__: { load: m => { captured = m } } }

/* ------------------------------------------------------------------ fake DOM */
const makeElement = (tag) => {
  const element = {
    tagName: String(tag).toUpperCase(),
    style: {},
    attributes: new Map(),
    children: [],
    textContent: '',
    listeners: new Map(),
    id: '',
    setAttribute(name, value) { this.attributes.set(name, String(value)) },
    getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null },
    appendChild(child) { this.children.push(child); return child },
    addEventListener(type, handler) { this.listeners.set(type, handler) },
    querySelector(selector) {
      if (selector === '[data-blender-star]') return this.children.find(child => child.attributes?.has('data-blender-star')) ?? null
      return null
    },
  }
  return element
}

const options = [
  Object.assign(makeElement('div'), { id: 'dsh-slash-option-blender-0' }),
  Object.assign(makeElement('div'), { id: 'dsh-slash-option-blender-1' }),
  /* The row text does not match row 2: a star here would sit on the wrong candidate. */
  Object.assign(makeElement('div'), { id: 'dsh-slash-option-blender-2', textContent: 'Something else' }),
  /* A different source's row must be left alone. */
  Object.assign(makeElement('div'), { id: 'dsh-slash-option-file-0' }),
]

globalThis.document = {
  body: makeElement('body'),
  createElement: tag => makeElement(tag),
  querySelectorAll: selector => (selector === '[role="option"]' ? options : []),
  addEventListener: () => {},
  removeEventListener: () => {},
}
globalThis.requestAnimationFrame = (fn) => { fn(); return 1 }
globalThis.cancelAnimationFrame = () => {}

/* ---------------------------------------------------------------- the plugin */
const rows = [
  {
    name: 'Cube', label: 'Cube', section: '物体', icon: 'file',
    value: JSON.stringify({ ref: 'blender:object/Cube', clipboard: '@blender/object/Cube', appearance: 'file' }),
  },
  {
    name: 'Material', label: 'Material', section: '材质', icon: 'file', favorite: true,
    value: JSON.stringify({ ref: 'blender:material/Material', clipboard: '@blender/material/Material', appearance: 'file' }),
  },
]

const requests = []
globalThis.fetch = async (url, options) => {
  if (typeof url === 'string' && url.startsWith('/blender-refs/favorite')) {
    requests.push(JSON.parse(options.body))
    return { ok: true, json: async () => ({ favorite: true, count: 1 }) }
  }
  return { ok: true, json: async () => ({ candidates: rows }) }
}

new Function(client)()

let source
const effects = []
const ctx = {
  get: (name) => (name === 'slots'
    ? { inject: (n, fn) => { fn(); return () => {} }, register: () => ({ dispose() {} }) }
    : { registerSource: (s) => { source = s; return () => {} } }),
  effect: (fn) => { effects.push(fn()); return () => {} },
}
captured.factory(() => ({ createElement: (type, props) => ({ type, props }) })).apply(ctx)

await source.candidates({}, { query: '', signal: undefined })

let failures = 0
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(44), ok ? JSON.stringify(actual) : `${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`)
}

const starOf = index => options[index].children.find(child => child.attributes?.has('data-blender-star'))

console.log('=== the star is the row\'s last child ===')
check('row 0 ends with a star', starOf(0) !== undefined, true)
check('the star is appended last', options[0].children[options[0].children.length - 1], starOf(0))
check('the star carries its reference', starOf(0).getAttribute('data-blender-star'), 'blender:object/Cube')
check('the star carries the payload', starOf(0).getAttribute('data-blender-payload'), rows[0].value)
check('an un-favorited row is hollow', starOf(0).textContent, '☆')
check('a favorited row is lit', starOf(1).textContent, '★')
check('the lit star is yellow', starOf(1).style.color, '#f5b301')
check('the star is bigger than the row text', starOf(0).style.fontSize, '17px')
check('a label mismatch gets no star', starOf(2), undefined)
check('another source\'s row is untouched', options[3].children.length, 0)

console.log('\n=== every write carries a JSON content-type ===')
const posts = [...client.matchAll(/method: 'POST'/g)].map(m => m.index)
const missing = posts.filter(index => !client.slice(Math.max(0, index - 400), index + 400).includes('content-type'))
check('all POST calls send JSON', missing.length, 0)

console.log('\n=== a press on the star is a toggle, not a pick ===')
const star = starOf(0)
const event = { type: 'mousedown', preventDefault() { this.prevented = true }, stopPropagation() { this.stopped = true } }
star.listeners.get('mousedown')(event)
await new Promise(resolve => setTimeout(resolve, 10))
check('the press was swallowed', [event.prevented, event.stopped], [true, true])
check('one favorite request', requests.map(r => r.ref), ['blender:object/Cube'])
check('the star repainted', star.textContent, '★')

console.log('\n=== rerendering keeps exactly one star ===')
await source.candidates({}, { query: '', signal: undefined })
const stars = options[0].children.filter(child => child.attributes?.has('data-blender-star'))
check('still one star', stars.length, 1)

console.log('\n=== disposal ===')
for (const dispose of effects) if (typeof dispose === 'function') dispose()
console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
if (failures > 0) process.exitCode = 1
