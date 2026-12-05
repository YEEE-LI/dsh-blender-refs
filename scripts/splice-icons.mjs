/**
 * Splice the generated icon table into the client half.
 *
 * usage: node splice-icons.mjs <client.js> <icons-data.js>
 */
import { readFile, writeFile } from 'node:fs/promises'

const [clientPath, dataPath] = process.argv.slice(2)
const client = await readFile(clientPath, 'utf8')
const data = await readFile(dataPath, 'utf8')

const literal = data.replace(/^const ICONS = /, '').trim().replace(/;$/, '')
const marker = /(\/\* ICON_TABLE_START \*\/\n)[\s\S]*?(\n[ \t]*\/\* ICON_TABLE_END \*\/)/
if (!marker.test(client)) {
  throw new Error('icon table markers not found')
}
const next = client.replace(marker, (m, start, end) => `${start}    const ICONS = ${literal}${end}`)
await writeFile(clientPath, next, 'utf8')
console.log('spliced', literal.length, 'bytes into', clientPath)
