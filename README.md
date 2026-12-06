# dsh-blender-refs

> 当前版本 **1.0.0**（稳定）。

在 DeepSeek Harness（DSH）的 `@` 菜单里加入 **Blender** 来源：按层级浏览当前打开的
Blender 场景，引用物体、集合、材质、几何节点，发送时把一份只读快照注入模型上下文。

- 菜单是**层级导航**，不是平铺列表：项目 → 集合 → 物体 → 材质 / 几何节点 / 父子级
- 支持**下钻**（Tab / 左键）、**上级**（退格）、**整层搜索**（直接打字）
- 一条消息可以引用多个对象，快照会合并成一块
- 图标用 Blender 自己的大纲图标

## 依赖

**DSH 侧全部自带**，不需要额外安装任何 DSH 插件：

| 依赖 | 说明 |
|---|---|
| `webServer` / `tools` / `mcpManager` | DSH 自带服务 |
| `@deepseek-ai/dsh-client-ui-input-trigger` | DSH 自带的 `@` 触发器注册表 |
| `react` | 浏览器模块表提供，不要自己装 |

**你需要自备的三样**：

1. Blender 里安装并启用 **MCP for Blender** 插件（`blender_mcp.py`）
2. [`uv`](https://docs.astral.sh/uv/)（提供 `uvx`）
3. 在 DSH profile 里为这个 Blender 配一个 MCP 服务器条目（见下）

## 安装

### 1. Blender 侧

```bash
uvx mcp-for-blender install-addon
```

然后在 Blender 里 `Preferences → Add-ons` 启用 **MCP for Blender**。
它的 `Auto-Start Server` 默认开，端口默认 `9876`，Blender 一启动就在监听。

### 2. DSH 侧配置 MCP 服务器

编辑你的 profile 里的 `cordis.patch.yml`（通常
`~/.dsh/profiles/<profile>/cordis.patch.yml`），加入一个 `mcp-manager` 条目：

```yaml
- id: mcp-manager
  name: "@deepseek-ai/dsh-mcp-manager"
  config:
    servers:
      blender:
        transport: stdio
        command: 'C:\path\to\uvx.exe'   # 换成你机器上的 uvx（在 PATH 里就直接写 uvx）
        args: [ 'mcp-for-blender' ]
        env:
          BLENDER_PORT: '9876'
        startupTimeoutMs: 60000
```

`blender` 这个键名就是本插件默认使用的服务器名。

### 3. 安装本插件

先拿到代码：

```bash
git clone https://github.com/YEEE-LI/dsh-blender-refs.git
```

两种方式任选：

**用界面**：DSH → Plugins → **Add plugin** → 选择本目录（含 `package.json` 的那一层）。

**用命令行 / 让 agent 装**：`plugin_manager` 的 `install_bundle`，`target` 填本目录的绝对路径。

装完**刷新 Web 页面**（客户端那一半要重新加载）。

## 使用

输入 `@`，菜单最上方就是 Blender 分组。

```
@                    项目（.blend 文件名）
└─ 项目               顶层集合 / 合成 / 未归类物体 / 材质
   ├─ 集合            该集合的物体 + 子集合
   │  └─ 物体         材质 / 几何节点 / 父级 / 子级
   ├─ 合成            5.3+ 每个合成器一行 → 节点；旧版直接是节点
   ├─ 未归类物体       不在任何集合里的物体
   └─ 材质            全部材质 → 节点
```

**合成器按版本分三种形态**：5.3+ 是可叠加的命名栈（`scene.compositor_effects`），
所以多一层「合成器名字」；5.0–5.2 是单个 `scene.compositing_node_group`；
更早是 `scene.node_tree`。后两种点进去直接就是节点。

### 操作

| 手势 | 可下钻的行 | 不可下钻的行 |
|---|---|---|
| `Tab` | 下钻 | 选中 |
| 左键点击 | 下钻 | 选中 |
| `回车` | **选中这一行本身** | 选中 |
| `退格` | 回上一级 | 回上一级 |

- 每一层的第一行是**「当前」**：点它就是引用整个集合 / 物体 / 材质，不再往下钻。
- **收藏 / 最近使用 / 最常使用**：在**项目**层里（`@` → Tab 进项目），当前行下面三组，默认各 3 条。
  **按 `.blend` 项目分别记录**：换一个工程文件就是另一套记录。
- 每一行最右边有个小星星（悬停「进入目录」时也不会被挤走）：灰色 `☆` 点一下变黄色 `★` 即收藏，再点取消；点星星不会插入引用。
  数据存在 `~/.dsh/blender-refs-usage.json`（`libraryFile` 可覆盖），重启 DSH、换端口都不丢。

### 设置

**插件 → 已安装插件 → blender 引用**，页面底部有本插件的设置区块：

- MCP 服务器名、Blender 端口
- 「最近使用」「最常使用」「收藏」条数（0 = 隐藏）
- **@ 菜单分类顺序**：拖动条目调整，松手即保存
- 清空当前项目的使用记录

改动即时生效，不需要重启 DSH。
- **节点组单独排在最上面**，显示组名而不是 `Group.001`；同名多实例用括号带出实例名。
  引用仍然指向该实例，快照里也会给出它所属的组。
- 直接打字是**搜索**：`@cube` 跨集合、物体、材质一起匹配；项目行始终固定在第一位。
- 同名会区分：集合 `地` 与材质 `地` 显示为 `地（集合）` / `地（材质）`。
- 一个消息里引用多个：插入一个后再按 `@` 继续，发送时合并成一块 `referenced-blender`。

## 配置

在该插件行里可覆盖默认值：

```yaml
- id: blender-refs
  name: '@local/dsh-blender-refs'
  config:
    serverName: blender   # MCP 服务器名，默认 blender
    port: 9876            # Blender 插件监听端口，默认 9876
    libraryFile: ''       # 收藏/最近/最常的记录文件，默认 ~/.dsh/blender-refs-usage.json
    recentCount: 3        # 「最近使用」条数，0 = 隐藏
    frequentCount: 3      # 「最常使用」条数，0 = 隐藏
    maxFavorites: 3       # 「收藏」上限，0 = 隐藏
```

## 排错

| 现象 | 处理 |
|---|---|
| `@` 菜单里没有 Blender 分组 | 页面是否刷新；DSH 控制台有无模块加载错误 |
| 分组里只有「Blender 未连接」 | 看括号里的原因：端口未监听 / MCP 重连中 / MCP 未配置。启动 Blender 后重新输入 `@` |
| 下钻后是空的 | 该集合确实没有内容，或该物体没有材质/几何节点/父子级 |
| 选中了但发送时没有快照 | 宿主没生效：重载插件（`plugin_manager` 关一次再开），确认 `/blender-refs/health` 正常 |
| 端口不是 9876 | Blender 偏好设置里改 Port，同时改本插件配置的 `port` 与 MCP 条目的 `BLENDER_PORT` |

自检接口：`http://127.0.0.1:<DSH端口>/blender-refs/health`。

## 开发

```
index.js        宿主半边（路由 + agent/pre-step 注入）
client.js       浏览器半边（@ 来源、图标、手势）
icons-src/      Blender 原始图标 SVG
scripts/        重新生成内联图标表
tests/          无需浏览器的自检脚本
```

重新生成图标（`build-icons` 输出内联表，`splice-icons` 拼进 `client.js`）：

```bash
node scripts/build-icons.mjs icons-src .tmp/icons-data.js
node scripts/splice-icons.mjs client.js .tmp/icons-data.js
node scripts/preview-icons.mjs .tmp/icons-data.js .tmp/preview.html   # 生成预览页
```

跑自检（只需 Node，不需要 Blender）：

```bash
node tests/check-gestures.mjs    # 手势 → 下钻/选中，面包屑，清理node tests/check-icons.mjs       # 图标令牌 → 组件
node tests/check-scopes.mjs      # 作用域解析 + 层内过滤 + 退格
node tests/check-mentions.mjs    # 含 ) ] % 换行的名字的转义往返
node tests/check-compositor.mjs  # 合成器两种形态（5.3 栈 / 5.0-5.2 单树）
node tests/check-usage.mjs       # 收藏/最近/最常：排序、按项目隔离、坏数据
node tests/check-stars.mjs       # 每行的星标：位置、点亮、不触发插入
node tests/check-multi.mjs       # 多引用合并、24 条上限、并发上限
```

每个脚本都有断言，失败会以非零码退出。

改宿主 `index.js` 需要重载插件；改客户端 `client.js` 需要刷新页面。

## 许可

本插件以 **GPL-2.0-or-later** 发布，完整文本见 [LICENSE](LICENSE)。

菜单图标取自 Blender 源码 `release/datafiles/icons_svg`（原始 SVG 保留在
`icons-src/`），版权归 Blender Foundation，同样以 GPL-2.0-or-later 授权；
再分发时请保留 [NOTICE](NOTICE) 中的署名。

---

## English quick start

Adds a hierarchical `@blender` source to DeepSeek Harness. Requires the **MCP for
Blender** addon enabled in Blender (port `9876`), an `mcp-manager` server entry
named `blender` in your DSH profile, and this bundle installed as a local
directory. Refresh the web page afterwards.

Click or `Tab` drills, `Enter` selects the row itself, `Backspace` walks up, and
typing searches every kind at once. Licensed GPL-2.0-or-later.
