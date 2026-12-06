/**
 * Mention round-trip between the two halves, for names that contain the
 * characters closing the mention delimiters.
 *
 * The browser half escapes, the host half unescapes; a name like `Cube (copy)`
 * used to truncate the key at the first `)`.
 *
 * usage: node tests/check-mentions.mjs
 */
import { readFile } from 'node:fs/promises'

const clientSource = await readFile(new URL('../client.js', import.meta.url), 'utf8')
const hostSource = await readFile(new URL('../index.js', import.meta.url), 'utf8')

/* Browser half: load it and register the source. */
let captured
globalThis.window = { __ModuleLoader__: { load: m => { captured = m } } }
globalThis.document = { addEventListener: () => {}, removeEventListener: () => {} }
new Function(clientSource)()

let source
captured.factory(() => ({ createElement: (type, props) => ({ type, props }) })).apply({
  get: () => ({ registerSource: s => { source = s; return () => {} } }),
  /* The client half also registers a settings section, so it needs a slots service. */
  slots: { inject: (name, fn) => { fn(); return () => {} }, register: () => ({ dispose() {} }) },
  effect: fn => { fn(); return () => {} },
})

/* Host half: expose the parser pieces the pre-step uses. */
const host = new Function('connect', `${hostSource
  .replace(/^import .*$/gm, '')
  .replace(/^export const /gm, 'const ')
  .replace(/^export function /gm, 'function ')}
  return { MENTION, unescapeMention }
`)(() => ({ once() {}, setTimeout() {}, destroy() {} }))

let failures = 0
const check = (label, actual, expected) => {
  const ok = actual === expected
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(22), JSON.stringify(actual), ok ? '' : `(expected ${JSON.stringify(expected)})`)
}

const roundtrip = async (name, kind) => {
  const ref = `blender:${kind}/${name}`
  const candidate = {
    name,
    label: name,
    value: JSON.stringify({ ref, clipboard: `@blender/${kind}/${name}`, appearance: 'file' }),
  }
  const pick = source.onPick({ candidate, action: 'pick' })
  const wire = await source.codec.serialize(pick.insert.ref)
  host.MENTION.lastIndex = 0
  const match = host.MENTION.exec(wire)
  if (match === null) {
    check(name, 'NO MATCH', 'a match')
    return
  }
  check(name, host.unescapeMention(match[2]), `${kind}/${name}`)
  const messageText = wire.replace(host.MENTION, (_all, label) => `@${host.unescapeMention(label)}`)
  check(`${name} (message)`, messageText, `@${name}`)
}

console.log('=== mention round-trip ===')
await roundtrip('Cube', 'object')
await roundtrip('Cube (copy)', 'object')
await roundtrip('[Wall] a', 'object')
await roundtrip('50% off', 'object')
await roundtrip('Node (BSDF))', 'material')
await roundtrip('Weird\nLine', 'object')

console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
if (failures > 0) process.exitCode = 1
