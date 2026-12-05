/**
 * Pre-step expansion: several references in one message, the per-message cap,
 * and the concurrency limit.
 *
 * usage: node tests/check-multi.mjs
 */
import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../index.js', import.meta.url), 'utf8')
const stripped = source
  .replace(/^import .*$/gm, '')
  .replace(/^export const /gm, 'const ')
  .replace(/^export function /gm, 'function ')

/* `connect` is only used by the port probe, which this test never reaches. */
const api = new Function('connect', `${stripped}
  return { apply }
`)(() => ({ once() {}, setTimeout() {}, destroy() {} }))

const calls = []
let inFlight = 0
let peakInFlight = 0

const ctx = {
  get: (name) => {
    if (name === 'tools') {
      return {
        execute: async (input) => {
          const parsed = JSON.parse(input.calls[0].arguments)
          calls.push(parsed)
          inFlight += 1
          peakInFlight = Math.max(peakInFlight, inFlight)
          await new Promise(resolve => setTimeout(resolve, 5))
          inFlight -= 1
          const key = JSON.parse(parsed.code.match(/key = (".*?")/s)?.[1] ?? '"?"')
          return {
            results: [{
              callId: input.calls[0].id,
              result: { isError: false, content: [{ type: 'text', text: `@@BLENDER_REFS@@${JSON.stringify({ key })}` }] },
            }],
          }
        },
      }
    }
    if (name === 'mcpManager') return { list: () => [{ name: 'blender', status: { state: 'connected' } }] }
    return undefined
  },
  effect: () => () => {},
  on: (event, fn) => { listeners[event] = fn },
  webServer: { register: () => () => {} },
}
const listeners = {}
api.apply(ctx, {})

let failures = 0
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(40), ok ? JSON.stringify(actual) : `${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`)
}

const message = text => ({ id: 'm1', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text }] })
const expand = async (text) => {
  calls.length = 0
  peakInFlight = 0
  const payload = { agent: { id: 's1' }, messages: [message(text)], turn: 1, step: 1, signal: new AbortController().signal, modelSelection: {} }
  return listeners['agent/pre-step'](payload, async () => ({ kind: 'enter', messages: payload.messages }))
}

console.log('=== three references in one message ===')
const three = await expand('把 @[Cube](blender:object/Cube) 和 @[Sun](blender:object/Sun) 以及 @[材质](blender:material/Material) 一起处理')
check('one message plus one context message', three.messages.length, 2)
check('mentions become plain labels', three.messages[0].content[0].text, '把 @Cube 和 @Sun 以及 @材质 一起处理')
check('snapshot calls', calls.length, 3)
check('citation order', calls.map(c => JSON.parse(c.code.match(/key = (".*?")/s)[1])), ['object/Cube', 'object/Sun', 'material/Material'])
const block = three.messages[1].content[0].text
check('context is one block', block.includes('<referenced-blender>') && block.includes('</referenced-blender>'), true)
check('all three cited in order', [...block.matchAll(/"reference": "([^"]+)"/g)].map(m => m[1]), ['object/Cube', 'object/Sun', 'material/Material'])

console.log('\n=== per-message cap and bounded concurrency ===')
const many = Array.from({ length: 30 }, (_, i) => `@[O${i}](blender:object/O${i})`).join(' ')
const capped = await expand(many)
check('30 citations still produce one context message', capped.messages.length, 2)
check('only the first 24 are resolved', calls.length, 24)
const cappedBlock = capped.messages[1].content[0].text
check('the last six report the cap', (cappedBlock.match(/超过每条消息 24 个引用的上限/g) ?? []).length, 6)
check('concurrency stayed bounded', peakInFlight <= 4, true)

console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
if (failures > 0) process.exitCode = 1
