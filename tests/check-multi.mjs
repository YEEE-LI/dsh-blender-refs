/**
 * Exercise the host half's pre-step expansion with several references in one
 * message, without touching Blender: the tools service is stubbed.
 *
 * usage: node check-multi.mjs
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

const listeners = {}
const calls = []
const ctx = {
  get: (name) => {
    if (name === 'tools') {
      return {
        execute: async (input) => {
          const parsed = JSON.parse(input.calls[0].arguments)
          calls.push(parsed)
          const key = JSON.parse(parsed.code.match(/key = (".*?")/s)?.[1] ?? '"?"')
          return {
            results: [{
              callId: input.calls[0].id,
              result: {
                isError: false,
                content: [{ type: 'text', text: `@@BLENDER_REFS@@${JSON.stringify({ key, resolved: true })}` }],
              },
            }],
          }
        },
      }
    }
    if (name === 'mcpManager') {
      return { list: () => [{ name: 'blender', status: { state: 'connected' } }] }
    }
    return undefined
  },
  effect: () => () => {},
  on: (event, fn) => { listeners[event] = fn },
  webServer: { register: () => () => {} },
}

api.apply(ctx, {})

const message = {
  id: 'm1',
  role: 'user',
  source: { kind: 'user' },
  content: [{
    type: 'text',
    text: '把 @[Cube](blender:object/Cube) 和 @[Sun](blender:object/Sun) 以及 @[材质](blender:material/Material) 一起处理',
  }],
}

const decision = await listeners['agent/pre-step'](
  { agent: { id: 's1' }, messages: [message], turn: 1, step: 1, signal: new AbortController().signal, modelSelection: {} },
  async () => ({ kind: 'enter', messages: [message] }),
)

console.log('=== 消息数 ===', decision.messages.length, '(原文 1 + 上下文 1)')
console.log('\n=== 改写后的用户消息 ===')
console.log(decision.messages[0].content[0].text)
console.log('\n=== 注入的上下文 ===')
console.log(decision.messages[1].content[0].text)
console.log('\n=== 快照调用次数 ===', calls.length)
for (const call of calls) console.log('  key =', call.code.match(/key = (".*?")/s)?.[1])
