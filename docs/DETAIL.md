# Blender references

Adds a second `@` menu source, `@blender`, that walks the live Blender scene as
a hierarchy instead of dumping everything at once. Whatever you cite gets a
read-only snapshot in the model's context.

The menu lists one group per source, ordered by each source's `order`. This one
registers with a negative order, so Blender rows sit at the top of the `@` menu
instead of below the built-in file and session list.

## The hierarchy

```
@                              the open project (.blend file)
└─ 项目                         Tab →
   ├─ 集合                      Tab → 物体 / 子集合
   │  └─ 物体                   Tab → 材质 / 几何节点 / 父级 / 子级
   ├─ 合成                      Tab → 合成器 → 节点   (5.3+: one row per compositor)
   ├─ 未归类物体                 Tab → the objects outside every collection
   └─ 材质                      Tab → every material
```

Nothing is listed flat. At `@` you see one row — the project. Objects and
materials never appear at the project level themselves: they sit one level down,
inside the 未归类物体 and 材质 folders, which show their counts. A folder with
nothing in it is omitted.

## Typing a name

Typing after `@` searches every kind at once — the project, top-level
collections, every object, and every material — so a known name does not need
the hierarchy walked first. The project row stays pinned at the top whatever the
query is, so the way back into the hierarchy never disappears while typing.

Blender allows the same name for different data-blocks: a collection and a
material can both be called `地`. Rows whose names collide gain their kind
(`地（集合）` / `地（材质）`) so the chip and the sent message say which one was
cited. Unique names stay bare.

## 最近使用 / 最常使用

Inside the **project** level — `@`, Tab, then below the 当前 row — the menu offers
what this user reaches for. The host records every insert (not every drill) in
`blender-refs-usage.json`: the calling profile when `DSH_PROFILE_DIR` is exposed,
else `~/.dsh/`; `usageFile` overrides the path. Up to 200 references are kept,
each with a count and a timestamp.

| Section | Order | Rows |
|---|---|---|
| 最近使用 | most recent first | `recentCount`, default 6 |
| 最常使用 | count first, then recency | `frequentCount`, default 6 |

A remembered row keeps its original payload, so a drillable collection stays
drillable; a deleted or renamed target simply reports "not found" in the
snapshot. The sections are hidden while a filter is typed.

## Settings page

The bundle registers a section in `plugins.detail.section`, so 插件 → 已安装插件
→ blender 引用 shows its settings at the bottom of the page. It edits the MCP
server name, the port, both row caps (0 hides a section) and the `@` menu section
order, which is a drag-and-drop list; the order is applied by a stable sort that
pins 当前 first and leaves unknown sections last. It also clears the usage
history — the in-menu clear row is gone.

Values live in `blender-refs-settings.json` next to the usage history and apply
immediately: the host keeps them in memory and the config only supplies the
defaults, so changing the port or a cap does not need a restart.

## Several references in one message

Insert a chip, press `@` again, and repeat. Each chip is an independent
reference, and the menu closes after every pick, so the next `@` starts a new
one. On send, every citation in the message is collected in order and merged
into a single `<referenced-blender>` block, so the model sees them together.

Citing the same row twice produces two entries; there is no de-duplication.
Each message resolves up to 24 references in parallel; beyond that the extra
ones are reported as omitted.

Blender names may contain `(`, `)`, `]` or `%`. Those characters are escaped in
the serialized mention (`Cube (copy)` travels as `Cube %28copy%29`) and restored
on the host, so a name never cuts the mention apart.

## Gestures

| Gesture | On a drillable row | On a plain row |
|---|---|---|
| `Tab` | drill down | insert |
| left click | drill down | insert |
| `Enter` | **insert** the row itself | insert |
| `Backspace` | walk up one level | walk up one level |

`Enter` is the only way to insert a collection, object, or material without
descending: it selects the highlighted row instead of opening it.

A row that cannot drill shows no chevron and says why in its description:

| Description tail | Meaning |
|---|---|
| `Tab 展开` | drilling opens a level |
| `无可展开内容，回车选中` | the object holds no parent, children, materials, or geometry nodes, so its scope would be empty |
| `不可下钻，回车选中` | a leaf — a shader/geometry node or a modifier input |

There is no chevron-only distinction between click and `Enter` in the trigger
contract — both arrive as the same pick — so the browser half times pointer
presses to tell the two gestures apart.

`Backspace` walks up by deleting the trailing separator: a scope path only
counts while it ends with `/`. The draft text is not rewritten (a trigger source
cannot edit the draft), so the menu changes level as soon as the slash goes. The
parent is derived from the kind — object/collection/material go back to the
project, a geometry-nodes scope goes back to its object — because the path does
not record the trail that led there.

## What each level gives you

| Row | `Tab` opens | Snapshot |
|---|---|---|
| 项目 | top-level collections, the 未归类物体 and 材质 folders | file path, object/collection/material counts |
| 集合 | its objects and sub-collections | member objects and child collections |
| 未归类物体 | the objects outside every collection | their names and count |
| 材质 | every material in the file | their names and count |
| 合成 | the compositors: one row each on 5.3+, the node list on older versions | effect list, or the tree's node list |
| 合成器 | its compositor nodes | node group name, render/preview flags, node list |
| 物体 | its material slots, geometry-nodes modifiers, parent, children | type, transform, parent/children, material slots, modifiers, vertex/polygon counts |
| 材质 | its shader nodes | `use_nodes` and the node list |
| 几何节点 | the node group's interface inputs and nodes | node group name, input names with current values, node list |
| 节点组 | — | the instance's node tree, its interface inputs, and its sockets |
| 节点 | — | node type, location, every input with its link origin, outputs |
| 几何节点输入 | — | socket identifier, type and current value |

A breadcrumb sits above the group; pick a crumb to walk back out. Typing after
the trailing slash filters inside the open level.

### Node groups

Inside a material or geometry-nodes tree, node-group instances are listed first
and labelled with the **group's name** (`散布密度`), not the instance name
(`Group.001`) — the instance name says nothing about what the group does. The
reference still points at that instance, so the snapshot describes the node in
this tree. When one group is instantiated more than once, each row keeps the
instance name in parentheses (`散布密度（Group.001）`) so they stay distinct.
Filtering matches either the group name or the instance name.

## Icons

Menu rows use Blender's own outliner glyphs, taken from
`release/datafiles/icons_svg` in the Blender source tree (GPL-2.0-or-later) and
inlined into the client half. Object rows show the icon of their `bpy` type —
mesh, camera, light, empty, curve, armature, lattice, metaball, point cloud,
volume, grease pencil, speaker, light probe, image — while collections use the
outliner collection glyph, materials the material sphere, shader nodes the node
glyph, geometry-nodes modifiers the geometry-nodes glyph, and modifier inputs
the properties glyph. Every glyph inherits the menu's text color, so it works in
the light and dark themes alike.

## The `当前` row

Every level starts with one row naming the thing you just opened — the project
inside `项目`, the collection inside a collection, the object inside an object,
and so on. It carries no chevron, so a click or `Enter` selects it: that is how
you cite a whole collection without descending past it, and how you cite an
object you are already inside.

Drill paths percent-encode names (`collection/Industrial%20Barrier/`) because
the `@` token cannot contain whitespace; the breadcrumb shows the name decoded.
Names with spaces are fine everywhere else — inserted chips are atomic.

## Reference keys

```
project/<file>                            collection/<name>
object/<name>                             material/<name>
tree/<name>                               (whole subtree)
loose                                     (the 未归类物体 folder)
materials                                 (the 材质 folder)
compositor                                (the whole 合成 folder)
compositor/<effect>                       (one compositor on 5.3+)
node/material:<material>/<node>           node/geonodes:<group>/<node>
node/compositor:<tree>/<node>             node/world:<world>/<node>
geonodes/object:<object>/<modifier>
geonodes_input/object:<object>/<modifier>/<input>
```

### Compositor versions

The compositor moved twice, so the menu picks the first form that exists:

| Blender | Where the compositor lives | Menu under 合成 |
|---|---|---|
| 5.3+ | `scene.compositor_effects` (a stack, like modifiers) | one row per effect, by name |
| 5.0 – 5.2 | `scene.compositing_node_group` (one tree) | the node list |
| older | `scene.node_tree` | the node list |

On 5.3 the stack means several compositors can be layered, so the name level is
what tells them apart; older versions have exactly one, so drilling goes
straight to its nodes. All three resolve node references through
`node/compositor:<tree>/<node>`.

Node names are only unique inside their tree, so a node reference always
carries the tree it belongs to.

## Limits

- Reading goes through the MCP server's `execute_blender_code` tool, so the MCP
  connection must be up. When Blender is not running the menu is never empty: it
  shows one `Blender 未连接` row naming the reason (Blender closed, MCP
  connecting, or the addon not answering), and recovers on its own once Blender
  is back. A typed mention degrades to plain text instead of failing the step.
- Reachability is checked by connecting to the addon's port (`9876` by default,
  `config.port`), not by the MCP manager's status: the manager keeps reporting
  `connected` while only its socket to Blender is dead.
- Listings are cached for half a second so keystroke filtering does not
  re-enter Blender per character; an edit inside that window shows on the next
  refresh.
- A snapshot is a moment in time. The model is told to re-read the scene with
  the Blender tools before changing anything.
- Names are the reference key: renaming between typing and sending leaves the
  mention unresolvable, and the snapshot reports the miss.
- Modifiers other than geometry nodes are visible in the object snapshot but
  are not separate menu rows.
