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
  return { resolveScope, projectScopeCandidates, scopeCandidates, looseCandidates, compositorEffectCandidates, compositorNodeCandidates }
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
eq('gn modifier without separator walks up', api.resolveScope('gn/O/M'), { kind: 'object', name: 'O', rest: '' })
eq('gn without modifier', api.resolveScope('gn/O/'), { kind: 'object', name: 'O', rest: '' })
eq('object filter', api.resolveScope('object/X/Cu'), { kind: 'object', name: 'X', rest: 'Cu' })
eq('object backspace', api.resolveScope('object/X'), { kind: 'project', name: '', rest: '' })
eq('plain search text', api.resolveScope('地'), null)
eq('compositor folder', api.resolveScope('compositor/'), { kind: 'compositor', name: '', rest: '' })
eq('compositor effect', api.resolveScope('compositor/Scene%20Effect/'), { kind: 'compositor', name: 'Scene%20Effect', rest: '' })
eq('compositor keeps the tail for the route', api.resolveScope('compositor/Scene%20Effect'), { kind: 'compositor', name: 'Scene%20Effect', rest: '' })
eq('compositor effect filter', api.resolveScope('compositor/Scene%20Effect/Cu'), { kind: 'compositor', name: 'Scene%20Effect', rest: 'Cu' })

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

console.log('\n=== compositor: 5.3 stack vs legacy single tree ===')
const modern = {
  project: 'scene.blend',
  top: [],
  orphans: [],
  mats: [],
  all_objects: [],
  compositor: { modern: true, effects: [{ n: 'Scene Effect', g: 'Scene Compositor' }, { n: '第二层', g: 'Tree B' }] },
}
const legacy = {
  project: 'old.blend',
  top: [],
  orphans: [],
  mats: [],
  all_objects: [],
  compositor: { modern: false, effects: [{ n: null, g: 'Composite' }] },
}
eq('project lists 合成 (5.3)', labels(api.projectScopeCandidates(modern, '')).includes('合成'), true)
eq('project lists 合成 (legacy)', labels(api.projectScopeCandidates(legacy, '')).includes('合成'), true)
eq('no compositor, no folder', labels(api.projectScopeCandidates({ ...modern, compositor: { modern: true, effects: [] } }, '')).includes('合成'), false)
eq('effect rows', labels(api.compositorEffectCandidates(modern, '')), ['合成', 'Scene Effect', '第二层'])
eq('effect drill path', JSON.parse(api.compositorEffectCandidates(modern, '')[2].value).drill, 'compositor/%E7%AC%AC%E4%BA%8C%E5%B1%82/')

const stackPayload = { rows: [{ n: 'Render Layers', t: 'CompositorNodeRLayers', g: null }], tree: 'Scene Compositor' }
eq('effect scope: self + nodes', labels(api.compositorNodeCandidates('Scene Effect', stackPayload, '')), ['Scene Effect', 'Render Layers'])
eq('effect scope self ref', JSON.parse(api.compositorNodeCandidates('Scene Effect', stackPayload, '')[0].value).ref, 'blender:compositor/Scene Effect')
eq('node ref uses the tree', JSON.parse(api.compositorNodeCandidates('Scene Effect', stackPayload, '')[1].value).ref, 'blender:node/compositor:Scene Compositor/Render Layers')

const legacyPayload = { rows: [{ n: 'Composite', t: 'CompositorNodeComposite', g: null }], tree: 'Composite' }
eq('legacy goes straight to nodes', labels(api.compositorNodeCandidates(null, legacyPayload, '')), ['合成', 'Composite'])
eq('legacy node ref', JSON.parse(api.compositorNodeCandidates(null, legacyPayload, '')[1].value).ref, 'blender:node/compositor:Composite/Composite')

console.log(failures === 0 ? '\nall good' : `\n${failures} failure(s)`)
if (failures > 0) process.exitCode = 1
