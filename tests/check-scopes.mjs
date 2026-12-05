/**
 * Scope parsing and in-scope filtering, without Blender.
 *
 * Guards the two ways a drilled level used to break:
 *   - typing a filter after the separator fell back to the project level
 *   - nameless scopes swallowed the filter into the name
 *
 * usage: node tests/check-scopes.mjs
 */
import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../index.js', import.meta.url), 'utf8')
const stripped = source
  .replace(/^import .*$/gm, '')
  .replace(/^export const /gm, 'const ')
  .replace(/^export function /gm, 'function ')

/* `connect` is only used by the port probe, which these cases never reach. */
const api = new Function('connect', `${stripped}
  return { resolveScope, projectScopeCandidates, scopeCandidates, looseCandidates }
`)(() => ({ once() {}, setTimeout() {}, destroy() {} }))

let failures = 0
const eq = (label, actual, expected) => {
  const a = JSON.stringify(actual)
  const e = JSON.stringify(expected)
  const ok = a === e
  if (!ok) failures += 1
  console.log(ok ? ' ok ' : 'FAIL', label.padEnd(30), ok ? a : `${a}  (expected ${e})`)
}

console.log('=== resolveScope ===')
eq('drilled, empty filter', api.resolveScope('collection/Props/'), { kind: 'collection', name: 'Props', rest: '' })
eq('drilled, typed filter', api.resolveScope('collection/Props/Cu'), { kind: 'collection', name: 'Props', rest: 'Cu' })
eq('backspace to parent', api.resolveScope('collection/Props'), { kind: 'project', name: '', rest: '' })
eq('name deleted', api.resolveScope('collection/'), { kind: 'project', name: '', rest: '' })
eq('project scope', api.resolveScope('project/'), { kind: 'project', name: '', rest: '' })
eq('project filter', api.resolveScope('project/地'), { kind: 'project', name: '', rest: '地' })
eq('materials filter', api.resolveScope('materials/Soil'), { kind: 'materials', name: '', rest: 'Soil' })
eq('loose filter', api.resolveScope('loose/X'), { kind: 'loose', name: '', rest: 'X' })
eq('gn scope', api.resolveScope('gn/O/M/'), { kind: 'gn', name: 'O', rest: 'M/' })
eq('gn filter', api.resolveScope('gn/O/M/f'), { kind: 'gn', name: 'O', rest: 'M/f' })
eq('gn without modifier', api.resolveScope('gn/O/'), { kind: 'object', name: 'O', rest: '' })
eq('object filter', api.resolveScope('object/X/Cu'), { kind: 'object', name: 'X', rest: 'Cu' })
eq('object backspace', api.resolveScope('object/X'), { kind: 'project', name: '', rest: '' })
eq('plain search text', api.resolveScope('地'), null)

console.log('\n=== in-scope filtering ===')
const project = {
  project: 'scene.blend',
  top: ['地', '近'],
  orphans: [{ n: 'Plane', t: 'MESH', c: 0, m: 0, g: 0, p: 0 }],
  mats: ['Soil Clay', 'Material'],
  all_objects: [],
}
const labels = rows => rows.map(r => r.label)

eq('project filter 地', labels(api.projectScopeCandidates(project, '地')), ['scene.blend', '地'])
eq('project no filter', labels(api.projectScopeCandidates(project, '')).length, 5)
eq('loose filter plane', labels(api.looseCandidates(project, 'plane')), ['未归类物体', 'Plane'])

const collection = {
  rows: [
    { n: 'Cube', t: 'MESH', c: 0, m: 0, g: 0, p: 0 },
    { n: 'Sun', t: 'LIGHT', c: 0, m: 0, g: 0, p: 0 },
  ],
  sub: ['Sub'],
}
eq('collection filter cu', labels(api.scopeCandidates('collection', 'Props', collection, 'cu')), ['Props', 'Cube'])
eq('collection filter empty', labels(api.scopeCandidates('collection', 'Props', collection, '')).length, 4)

console.log('\n=== node groups come first, named after the group ===')
const tree = {
  rows: [
    { n: 'PBR', t: 'ShaderNodeBsdfPrincipled', g: null },
    { n: 'Group', t: 'ShaderNodeGroup', g: '散布密度' },
    { n: 'Group.001', t: 'ShaderNodeGroup', g: '散布密度' },
    { n: 'TEX', t: 'ShaderNodeTexImage', g: null },
  ],
}
const material = api.scopeCandidates('material', 'M', tree, '')
eq('group rows first', labels(material).slice(0, 3), ['M', '散布密度（Group）', '散布密度（Group.001）'])
eq('plain rows after', labels(material).slice(3), ['PBR', 'TEX'])
eq('group row icon', material[1].blenderIcon, 'nodetree')
eq('group row ref points at the instance', JSON.parse(material[1].value).ref, 'blender:node/material:M/Group')
eq('unique group keeps its bare name',
  labels(api.scopeCandidates('material', 'M', { rows: [{ n: 'Group', t: 'ShaderNodeGroup', g: '唯一组' }] }, ''))[1],
  '唯一组')
eq('single instance of a repeated group keeps the suffix',
  labels(api.scopeCandidates('material', 'M', { rows: [{ n: 'G', t: 'ShaderNodeGroup', g: 'X' }, { n: 'H', t: 'ShaderNodeGroup', g: 'X' }] }, '')).slice(1),
  ['X（G）', 'X（H）'])

console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
if (failures > 0) process.exitCode = 1
