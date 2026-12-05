/**
 * Turn the downloaded Blender icon sheet files into one inline table the client
 * half can render, without shipping 26 separate assets.
 *
 * usage: node build-icons.mjs <svg-dir> <out-file>
 *
 * Every glyph is normalized to a single `currentColor` fill so it inherits the
 * host theme, and keeps its own viewBox (a few icons are wider than 1600).
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const dir = process.argv[2]
const outFile = process.argv[3]

const files = (await readdir(dir)).filter(file => file.endsWith('.svg')).sort()
const icons = {}

for (const file of files) {
  const name = file.slice(0, -4)
  let text = await readFile(join(dir, file), 'utf8')
  const match = /<svg([^>]*)>([\s\S]*)<\/svg>/i.exec(text)
  if (match === null) {
    console.warn('skip (no svg root):', name)
    continue
  }
  const viewBox = /viewBox="([^"]+)"/.exec(match[1])?.[1] ?? '0 0 1600 1600'
  let body = match[2]
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<sodipodi:namedview[\s\S]*?<\/sodipodi:namedview>/gi, '')
    .replace(/<inkscape:[^>]*\/>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<defs[^>]*\/>/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
  /* Some hand-authored files wrote `fill="fff"` without the hash. */
  body = body
    .replace(/\bfill="#fff{1,6}"/gi, 'fill="currentColor"')
    .replace(/\bfill="fff"/gi, 'fill="currentColor"')
    .replace(/\bfill="white"/gi, 'fill="currentColor"')
  icons[name] = {
    viewBox,
    body: body.startsWith('<g fill="currentColor">') ? body : `<g fill="currentColor">${body}</g>`,
  }
}

const literal = `const ICONS = ${JSON.stringify(icons, null, 0)}\n`
await writeFile(outFile, literal, 'utf8')
console.log('icons:', Object.keys(icons).length, 'bytes:', literal.length)
for (const name of Object.keys(icons)) {
  console.log(' ', name.padEnd(28), icons[name].viewBox, String(icons[name].body.length) + 'B')
}
