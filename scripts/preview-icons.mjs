/**
 * Render every inlined icon into one HTML sheet so the glyphs can be eyeballed.
 *
 * usage: node preview-icons.mjs <icons-data.js> <out.html>
 */
import { readFile, writeFile } from 'node:fs/promises'

const [dataPath, outPath] = process.argv.slice(2)
const data = await readFile(dataPath, 'utf8')
const icons = new Function(`${data.replace(/^const ICONS = /, 'return ').replace(/;$/, '')}`)()

const cell = (name, icon) => `
  <figure>
    <svg width="44" height="44" viewBox="${icon.viewBox}" aria-hidden>${icon.body}</svg>
    <figcaption>${name}</figcaption>
  </figure>`

const html = `<!doctype html>
<meta charset="utf-8">
<title>Blender icons</title>
<style>
  body { margin: 0; font: 12px system-ui, sans-serif; background: #1b1b1b; color: #ddd; }
  h1 { font-size: 13px; font-weight: 600; margin: 16px; color: #9ab; }
  .grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; padding: 0 16px 20px; }
  figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px;
           background: #262626; border-radius: 6px; padding: 10px 4px; }
  svg { fill: #e6e6e6; }
  figcaption { font-size: 10px; color: #8a8a8a; text-align: center; word-break: break-all; }
  .light { background: #f3f3f3; }
  .light h1 { color: #456; }
  .light figure { background: #fff; }
  .light svg { fill: #222; }
  .light figcaption { color: #777; }
</style>
<h1>Blender UI icons · dark</h1>
<div class="grid">${Object.entries(icons).map(([name, icon]) => cell(name, icon)).join('')}</div>
<div class="light"><h1>Blender UI icons · light</h1>
<div class="grid">${Object.entries(icons).map(([name, icon]) => cell(name, icon)).join('')}</div></div>
`

await writeFile(outPath, html, 'utf8')
console.log('wrote', outPath, 'icons:', Object.keys(icons).length)
