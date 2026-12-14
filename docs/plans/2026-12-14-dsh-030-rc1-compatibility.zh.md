# DSH 0.3.0-rc.1 与肥鱼笔记 0.13.1 兼容检查

2026-12-14，Windows x64。以 `main` 的 `0a3284b0282a` 为代码基线。范围包括正式包全新安装、既有隔离资料升级、客户端与 Host 接口、真实宿主和独立窗口、离线回归及原生附件。没有调整产品、依赖锁、兼容声明或发布渠道。

**结论为不兼容。** 新安装会回滚，既有安装的内嵌服务不可用。临时允许旧版加载后仍会遇到 HTTP 503。不要建议用户重装、重新绑定私库、重置笔记或开启豁免。先适配 Host，再用无豁免候选重验。

## 样本与分发

- 本机桌面文件版本和内置 CLI 均为 `0.3.0-rc.1`，宿主携带 Cordis 4.2.0。[官方 GitHub](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.1) 于 12 月 12 日标为预发布。[npm](https://registry.npmjs.org/-/package/@deepseek-ai/dsh/dist-tags) 的 latest 和 next 均为此版，alpha 为 0.3.0-alpha.1。[Windows stable](https://download.deepseek.com/dsh-desk/feeds/win-x64/stable.yml) 和 [nightly](https://download.deepseek.com/dsh-desk/feeds/win-x64/nightly.yml) 均为此版，stagingPercentage 均为 100。未读取日常资料的插件状态。
- [0.13.1 公开包](../releases/0.13.1/review.zh.md) 的 SHA-256 为 `7365e9a8311c1ed803607beab26158b25eb326520e36c182c13052deabb92419`。两端临时安装和联网测试副本各 279 个文件，逐字节与此包一致。原 release12 双端的同版本包摘要以 `1e1135ca` 开头，含发布后的摘要框调整。两处均与该安装包一致，主目录与包间的 42 项字节差异只涉及换行。与公开包比较，忽略换行后只有 client.js 和 standalone.js 有差异。
- [市场页](https://awesome-dsh-plugin.com/zh/p/StarWind97/dsh-fatfish-notes/) 仍列出旧区间并指向 GitHub Latest。[官方判断规则](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/packages/boot/app-boot/src/plugin-compatibility.ts) 优先使用 engines.dsh，缺失时才考察 DSH peer。[本插件](../../package.json) 的 engines.dsh 和 16 个 DSH peer 均为 `>=0.2.2-rc.3 <0.2.3-0`，另有 Cordis ~4.1.0、可选 React 与 React DOM ^18.3.1。未实测日常插件市场自动更新。

## 实测结果

| 场景 | 观察 |
| --- | --- |
| 默认安装公开包 | 新建隔离 Web 和桌面资料，桌面先初始化并退出。官方 CLI 两次都在 pnpm 解包成功后以 engines.dsh 不满足拒绝，退出码 1。恢复清单、锁文件及安装目录，确认插件不存在。 |
| 默认升级 | release12 双端均能启动 DSH。Web 日志明确跳过插件。两端注册请求均为 405，没有有效的服务注册。 |
| 仅测试时允许精确版本 | 公开包双端安装成功，工作区注册均返回 503。Web 返回 host_access_unavailable。既有资料重测也失败，Web 的个人状态、桌面的笔记、笔记本和会话上下文均有 503。桌面响应未取得同名业务码。两端均未完成正常内嵌读写。 |
| 独立窗口 | 旧桌面隔离资料已有独立监听地址，能列出 161 篇笔记。原 Web 隔离资料没有已记录地址。后续在纯测试副本中预置独立窗口地址，经无头 Chrome 访问真实插件本机服务，未走故障中的内嵌打开按钮。 |
| 离线读写 | 公开包桌面副本模拟同步暂停，独立窗口新建笔记、完成编辑、刷新后打开并核对正文、修改标题后放弃，原标题保留。本轮该页面未捕获异常。 |
| 会话转存 | 公开包桌面隔离副本，以独立窗口同源接口调用 selection、capture、get。两段已有会话分别选出 20 和 4 条消息，材料清单有 24 和 1 项。按可用且有大小、低于 10 MB 的材料筛选，两次均报告 complete、缺失资源 0。读回核对来源 ID 和非空正文，重用请求 ID 返回同一笔记。未逐字比对全部材料，未走内嵌按钮、调用模型或发送会话消息。 |
| 指定私库 | 先经 GitHub CLI 核对 StarWind97/dsh-community-private-test，私有，仓库 ID 1440762952。使用两份独立的旧资料快照和同一公开包，Web 独立窗口新建一篇测试笔记，桌面独立窗口读到原文并追加，重启 Web 宿主读回两段正文。同步由独立窗口同源请求触发和核对，4 次成功响应均为 idle、pending=false，三个测试页面均未捕获异常。保留该篇测试笔记。即时截图中顶栏仍显示正在同步，未等下一轮状态刷新，未验证最终徽标。 |
| 工程回归 | 原锁文件下 npm run typecheck 通过，npm test 共 448 项通过，0 失败和 0 跳过，含构建一致性、存储与真实本地 Git 克隆测试。三个独立浏览器脚本均通过，覆盖表格 PNG 导出、快速切换、侧栏和弹窗尺寸。这些结果不代表新版内嵌验收通过。 |

测试证据保存在主目录忽略路径 `output/playwright/dsh030-20261214/`。临时资料、测试前备份和隔离副本位于 `.dsh-home/pure-001/compat-030-20261214/`。

所有实装均在项目内 pure-001 隔离资料完成。临时豁免限定本轮插件与宿主的精确版本，测试后六份资料复查均为空，未留测试进程或写锁。未在日常资料安装、测试或更改任何插件。

独立窗口同步的首次尝试在新建前超过脚本的 135 秒等待上限。延长脚本等待后，Web 新建保存后的请求耗时 148.3 秒，桌面进程首次请求 144.8 秒，同进程修订后请求 21.9 秒，重开 Web 后请求 139.2 秒。三个进程各取首次成功请求，中位数 144.8 秒，最大值 148.3 秒。请求可能加入后台同步，计时不含启动，也不等于本地保存耗时。各阶段仅一次，不能据此断定宿主升级引起退化。检查快照时 Git 提示部分 commit-graph 文件找不到，未修复测试缓存，未发现本次读回失败。

初次诊断用例中，模拟暂停值格式不对使独立监听无法启动，随后按配置契约更正。首次按目录名截掉会话前缀会收到 internal_error，修正为读取测试会话头完整 ID 后再测。上述两项属于测试准备问题。

## 适配建议

1. **P0，先修请求入口。** [现有入口](../../src/host/host-routes.ts) 调用已移除的 requestRejection，捕获异常后统一返回 503。新版 [HostConnectionHandle](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/packages/client/connection/src/rpc.ts) 的 admit 返回 peer 或 rejection。按拒绝码处理 401、403、503，缺服务或异常继续拒绝，保留本机来源、正文、窗口租约和仓库身份检查。不得扩大远程访问。优先在这一个入口做最小适配，暂不整体迁移路由。成本中，风险高。需补真实来源、失效身份、重启及双窗口测试。
2. **P0，迁移宿主与客户端依赖。** 新 SDK 的 Host 检查产生 5 条诊断，根因集中在上述访问检查和 [模型选择](../../src/host/note-model.ts) 的 modelCatalog。已有会话模型优先使用，只有缺省回退依赖旧方法。依据[模型目录迁移说明](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/docs/upgrade-guide/v0.2.3-alpha.3/models-remote/guide.zh.md)，Host 侧应核验 [ctx.modelController.catalog()](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/packages/api/settings-controller/src/models.ts) 的可用性，缺服务时保留明确的不可用反馈。没有模型时仍允许原样转存。成本中，风险中。
3. **P0，升级 React 类型并检查真实交互。** [官方 React 19 指南](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/docs/upgrade-guide/v0.2.3-alpha.2/react-19-client-runtime/guide.zh.md)要求客户端共享 React 19。统一到一份 @types/react 19.3.3 后有 9 条 ref 可空性诊断，分布在 ConversationNotes、NoteEditor、NotesPage、NoteTabs。首次混用 React 18/19 类型另报的两条 Markdown 错误未复现。验证组件挂载、关闭后焦点、快速切换和转存弹窗。按[动态插件包指南](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/docs/upgrade-guide/v0.2.3-alpha.2/client-packages-dynamic-plugins/guide.zh.md)复核 slots 导入。成本中，风险中。类型报错不等于已观察到对应界面崩溃。
4. **P1，让错误提示指向可执行的处理方式。** 本次页面提示检查网络或重开 DSH，容易引导用户排查私库。对已确认的访问接口缺失显示宿主版本、插件版本和更新指引，登录失效、暂不可用、私库同步失败分开显示。插件完全未加载时只能依靠宿主或市场提示。[工作区](../../src/client/workspace.ts) 每 2 秒轮询，[同步状态](../../src/client/notebook-sync.ts) 每 3 秒刷新。对连续相同的注册失败退避并合并请求，手动重试或恢复时立即重连，持有编辑租约时保持续租。成本小至中，风险是误判或恢复变慢。先测空闲失败请求数与恢复时间，再决定参数。

### P1，先测批量读取删除标记的收益

同步前指定测试库快照有 1,323 个文件，其中 696 个修订、227 个删除标记、198 份正文、31 个图片对象、55 个附件。新建后再次核对清单，删除标记仍为 227 个。[快照读取](../../src/notes/sync.ts) 已批量预读修订和正文，删除标记仍走单项 read。[Git 后端](../../src/git/backend.ts) 冷读每项分别检查大小和读取正文。在没有命中缓存、标记都有效时，仅这一段按代码推算需 454 次 Git 调用。复用现有每批 8 项的 readBatch 预计可降至 29 次。这里的次数是静态推算，不能据此承诺整次同步缩短多少时间。

建议先用相同快照记录分段耗时和 Git 调用次数，再评估是否批量化。保留单个 1 KiB 上限、路径、对象类型、哈希、删除 ID 和完整性校验。至少各测 5 次冷、热同步，补测缺失、截断、取消、并发编辑及离线旧副本，避免旧笔记复活。成本小至中，涉及同步，回归风险高。不得缓存跳过身份检查。

## 引用、附件与新机会

- **P1，值得试验文件引用标签。** [SessionInput](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/packages/client/ui-conversation/src/client/contract/input.ts) 提供 conversation.input.for(actx)、canInsertReferences 和 addReferences。可考虑将当前长路径说明改成有文件名的引用，优先针对已经落地、用户确认可给会话读取的 Markdown 副本。保留草稿修订检查、会话身份和现有文字回退。验证文件权限、切换会话、撤销、同名文件与失效副本。仅静态判断，成本中，风险为路径可读性或附错会话。
- **原生上传附件仍有缺口。** [内部装配](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/packages/client/ui-conversation/src/client/apply.ts) 通过主输入栏接收 File，区分路径引用与上传，再创建草稿。[IConversation](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/packages/client/ui-conversation/src/client/service.ts) 未向普通侧栏插件暴露 createDrafts。公开 addAttachments 依赖已登记的 DraftAttachmentId，removeAttachment 也需要该 ID。未找到普通侧栏把笔记、图片或文件字节登记到目标会话的完整公开链路。可见、移除、发送后读取均未实测，继续保留[现有引用](../../src/client/use-note-reference.tsx)。
- **P2，转存时标清来源。** 本版新增导入 DeepSeek 对话和实验性侧栏对话。可在选择区显示会话标题和选中范围，若宿主提供可靠关系再显示父会话。默认只存当前选择，避免用户误以为分支内容已合并。先核对导入会话历史事件、权限和去重，成本中，风险为漏存或跨会话误收。依据见本页官方发布说明，未实测新会话类型。

## 建议的最小修复范围（已批准）

后续开发与验收见[首轮适配记录](2026-12-14-dsh-030-implementation.zh.md)。本页保留适配前的检查结果。

建议优先面向当前官方 0.3.0-rc.1 做一个修复候选。替代方案是同时维护两套宿主适配，旧包可继续服务原有宿主，但双轨开发会增加认证和 UI 运行时组合。当前没有足够的旧版复测依据，建议先验证新版，另议市场切换与旧版保留方式。

预计 1 至 2 个开发日，加上双端验收时间。批准后先落盘实施规划。预计涉及 package.json、锁文件、Host 入口和请求鉴权、默认模型回退、客户端 ref 类型及相关测试、构建产物和必要说明。第一轮不改存储格式、同步算法或默认授权，不引入新功能。错误提示改动另行核定双语文案。开发阶段保留已发布安装包，失败时丢弃候选并还原隔离安装和测试快照。既有包在 0.3.0-rc.1 上仍不兼容，回退包本身不能恢复新版宿主的服务。

## 下一步验收

兼容区间随候选验证，不单独修改版本上限。以同一无豁免候选在隔离双端重走安装与升级、内嵌新建和重开、私库双向同步、转存和引用、独立窗口、双语及异常恢复。兼容声明只覆盖验证过的范围。正式发版、旧版支持策略和新功能另议。
