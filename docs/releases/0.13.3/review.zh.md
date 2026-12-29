# 肥鱼笔记 0.13.3 发布验收

[实施规划](../../plans/2026-12-29-release-0133.zh.md) · [双语发布说明](release-notes.md) · [发布流程](../../release-sop.zh.md)

[已正式发布，查看独立复核、下载与市场记录](#发布与市场)

2026-12-29，阶段一快照。本地分支 `codex/release-0133`，基线 `567cc40df03959512f02e59c1fde85c7ba2b3bed`，冻结提交 `573f549ae0cbeca7269f3bf2b22ce7ef889dd3f7`。待独立复核 / 待阶段二发布确认。上一公开版为 [0.13.2](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.2)。未合回、未推送、未打标签、未创建发布草稿或正式版、未更改市场。说明中的 0.13.3 指定下载地址须在正式发布后验证。

## 冻结包

- 主目录 `dist/release-0.13.3/dsh-fatfish-notes.tgz`、同名加 `.sha256` 的校验文件和同内容的 `dsh-fatfish-notes-0.13.3.tgz`。18,314,115 字节，283 个文件，SHA-256 为 `de7f43ea6ac4eef05e3d229021cca6f06029a86b153631abc9cffd10384b74ac`。确认后应使用原归档。以下验收证据相对主目录 `output/playwright/release-0133/`，不提交隔离资料。
- 从 Git 以 LF 检出。工作区打包预览、冻结提交中 283 个 Git 对象和两份归档均按字节比对。检查成员路径、常见凭据及私钥标记，未发现异常。使用 npm pack --ignore-scripts 及 npm run verify:candidate，详见 pack.log、verify-source.log、git-verify.log。
- RC5 为 18,314,495 字节，SHA-256 为 `fc1e66a6b1c6251b4a145226056e96798ff25b980b8d1b61d130799ec086b8e2`。同一文件集有 85 处字节差异。80 个成员只改换行，README.md 和 README.en.md 更新发布与升级说明，package.json 更新版本，lib/client.js 和 lib/standalone.js 只变更代码高亮工作线程中的构建路径注释。核对两个 JS 替换工作树名后内容相同。相对上版正式包 `f6bc0d5254987e6be96be185b00470ee7dd260f392c088327eef890ea045df3e`，新增 4 个文件，无移除，手册 28 个文件全部相同。完整成员差异附后。
- 四份资料都从 RC5 通过官方 CLI 安装此最终包，无肥鱼笔记版本豁免。release12-desktop、release12-web、bilingual-20261122/runtime/desktop、bilingual-20261122/runtime/web 均核对 283 个文件，缺失、多出、变化各 0。详见 install-*.log、verify-all.log。安装日志中的旧版 dshmarket 1.73.15 与当前宿主不兼容，未更改其豁免或升级该插件。

## 宿主与兼容范围

- [官方 GitHub 预发布](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-rc.1)和本机 Windows 安装版内置 DSH CLI 均为 0.4.0-rc.1。[Windows stable](https://download.deepseek.com/dsh-desk/feeds/win-x64/stable.yml) 和 [nightly](https://download.deepseek.com/dsh-desk/feeds/win-x64/nightly.yml) 都是同版本，stagingPercentage 为 100，releaseDate 为 2026-12-26T16:15:14.778Z。[npm 官方标签](https://registry.npmjs.org/-/package/@deepseek-ai/dsh/dist-tags)首次直连超时，经现有本机代理读取，latest 和 next 为 0.4.0-rc.1，alpha 为 0.4.0-alpha.3，见 npm-tags.json。未改系统网络设置。
- 沿用[同日宿主评估与适配](../../plans/2026-12-29-dsh-04.zh.md)，未发现更新宿主。侧栏引用仍插入读取说明，未改成原生草稿附件或自动发送。沿用[双窗口通知](../../plans/2026-12-29-refresh-b.zh.md)及[局部校验优化](../../plans/2026-12-29-local-checks.zh.md)，不做完整队列改造。鉴权、存储及私库同步边界不变。
- 实际安装的 DSH 兼容函数确认 0.13.2 被 0.4.0-rc.1 拒绝，唯一不符项为 engines.dsh。0.13.3 的 engines.dsh 与 17 项同版本 peer 为 `>=0.3.0-rc.1 <1.0.0-0`，根锁一致。DSH 0.4.0-rc.1 内置 evaluatePluginCompatibility 与本机 dshmarket 1.89.1 的 manifestFacts、deriveHostCompatibility，分别用完整清单和移除 engines 的清单测试。两者均允许 0.3.0-rc.1、0.4.0-rc.1 和模拟的 0.9.0-alpha.3，拒绝 0.3.0-rc.0、1.0.0-0、1.0.0-rc.1、1.0.0。见 host-gate.log、market-gate.log。版本判断不能代替未来版本的运行验收。
- 复查[中文市场](https://awesome-dsh-plugin.com/zh/p/StarWind97/dsh-fatfish-notes/)和[英文市场](https://awesome-dsh-plugin.com/p/StarWind97/dsh-fatfish-notes/)，均返回 200，正文已有 0.13.2、旧范围、各五张对应语种图片、对应图解和固定 Latest 地址，见 sources.log。英文使用无语言前缀的入口。未测试市场内自动更新。

## 用户文档与图片核查

| 资料 | 处理和依据 |
| --- | --- |
| [中文首页](../../../README.md) | 更新范围、实测宿主、指定版本地址和原资料升级路径。保留 0.2 系列指引，注明退回 0.13.2 的宿主和备份条件。 |
| [英文首页](../../../README.en.md) | 对齐声明与 Windows 实测、原库升级和回退，检查安装方法、独立窗口和引用限制。 |
| [中文图解](../../user-guide.zh.md) | 更新适用版本和说明链接，转存、侧栏、查找、标签、同步和导出步骤可继续使用。 |
| [英文图解](../../user-guide.en.md) | 更新版本和说明，检查图片语言、快捷切换、布局配色、帮助与导出。 |
| [中文操作参考](../../user-guide-reference.zh.md) | 更新安装条件、验收链接和两窗本地更新，保留编辑交接、备份与问题反馈说明。 |
| [英文操作参考](../../user-guide-reference.en.md) | 对齐范围和通知中断后的行为，保留既有窗口、账户、图片文件及恢复说明。 |
| 开发入口和产品设计 | 标明冻结阶段与兼容策略、刷新、存储边界，保留历次版本实测记录。 |
| 随包 v6 | 两语首章的新建、属性和按文件名搜索，第二章的图片、转存和导出，第三章的同步、阅读和反馈均沿用。本次没有改按钮、截图、示例或手册内容版本。 |

对照 screenshots.json、两语 README 和图解，逐张查看现用展示图及图解目录。未新拍或改图，沿用下列文件，目视索引见 sheet-0.png 至 sheet-3.png。下表中的公开图每行均包含 zh 和 en 两张独立实拍。

| 公开图及版本 | 沿用理由 |
| --- | --- |
| 0.13.0/01-image | 新建按钮、列表分段、选中条、标签和图文正文可见。 |
| 0.13.0/02-conversation | 左侧会话、右侧侧栏与已保存图片对应，引用入口保留。 |
| 0.13.1/03-code | 深色代码顶栏、表格和文件链接可见。 |
| 0.13.0/04-settings | 三种布局、六种配色和同步状态对应。 |
| 0.13.1/05-code-display | 字重、字号、折行、行号和预览对应。 |

| 图解目录内文件 | 处理和依据 |
| --- | --- |
| conversation-entries.png | 沿用，回答下的保存入口和会话笔记面板对应。 |
| export-formats.png | 沿用，区分 Markdown 原件与 PDF、PNG 的展示。 |
| first-setup.png | 沿用，区分新建、换机和首次同步。 |
| reuse-in-conversation.png | 沿用，引用确认及加入输入框按钮可见。 |
| save-and-sync.png | 沿用，区分草稿、本机正式保存与已同步。 |
| save-conversation.png | 沿用，选轮、下一步与最终保存顺序仍适用。 |
| save-options-0110.png | 仅保留旧版历史图，不用于当前说明。 |
| tag-management.png | 沿用，中文标签合并预览及影响范围对应。 |
| workspace-map.png | 沿用，新建、筛选和文件名命中可见。 |
| en/save-options.png | 沿用，英文转存三栏、双图、标题及底部操作对应。 |
| zh/save-options.png | 沿用，中文转存选轮、缩略图和取消按钮可见。 |
| en/tags.png | 沿用，英文标签目录、匹配及正文预览对应。 |

## 手册与升级

实测解包后的 0.13.2 → 0.13.3。两种语言分别编辑旧手册，升级后核对章节 ID、用户编辑、当前修订和旧历史。外观配置沿用，历史操作去重，待写操作继续生效。新空库用本地 Git 和模拟的远端服务自动初始化，另测手动添加。每语种 3 章、6 处章节互链、PNG 封面及两份附件均通过。中文清单 596 字节、CSV 239 字节，英文清单 637 字节、CSV 257 字节。确认 CSV 文件名未写入正文，按附件名查询只命中第二章。见 upgrade-and-handbook.json。

## 工程与真实宿主交互

- 最终代码使用独立离线依赖。类型检查和构建通过。安装器提示 esbuild postinstall 未列在 allowScripts，未新增授权或改设置，实际两项构建和浏览器测试能运行。单独的本地化 6 项通过。阅读表格验证可容纳的导出及超宽拒绝。快捷切换与侧栏验证键鼠混用、滚动和挂载顺序。弹窗尺寸测试包括极小视口保存入口。见 typecheck.log、build.log、localization.log、reading-tables.log、switcher-sidebar.log、dialog-sizes.log。
- 同一冻结包在四种组合实装。主应用由真实 DSH 加载，独立页由无头 Chrome 连接本机独立窗口服务。双语演示资料离线，桌面通过隔离 Electron 渲染页面操作。未使用个人输入或账号资料。Web 匿名请求返回 401，跨站请求返回 403。
- 四组均从帮助打开已有对应语种第一章，封面成功解码。中文查找「阅读区宽度检查.csv」，英文查找「Reading width check.csv」，验证附件名命中。打开编辑属性后取消。重复笔记本名提示分别为「已有同名笔记本，请使用其他名称。」和 “A notebook with this name already exists. Choose another name.”。快捷面板 Alt+K 打开，空结果按 Esc 退出，重开输入框为空且获焦，回车后读到指定篇目。核对空列表及撤销、过滤回收站、独立页空状态、侧栏切换空分组保留选择和退出。
- DSH 会话转存均检查预填标题、宽布局 1280 像素、窄布局 556 像素、底部按钮范围、取消和重新保存、两张缩略图及两份保存后的图片。窄视口为 Web 720×770、桌面 885×660。侧栏打开后向草稿插入引用并撤销，未发送。下表为实际导出字节数。解包核对 Markdown 示例片段和两个附件条目，PNG 核对文件签名和宽高。未将 PNG 尺寸检查作为全文逐像素比对。

| 宿主与语言 | Markdown ZIP 字节 | PNG 字节 | PNG 像素 |
| --- | ---: | ---: | ---: |
| Web 中文 | 4194593 | 119246 | 788×794 |
| Web 英文 | 4194612 | 118058 | 788×824 |
| 桌面中文 | 4194593 | 119211 | 788×794 |
| 桌面英文 | 4194612 | 118073 | 788×824 |

- Web 两语首轮通过。桌面首轮英文列表在字体探测时报告找不到已渲染的拉丁文字，截图中正文内联代码可见。首轮整体标记为未通过。只修改外部测量脚本，等待可见且含目标文字的元素后，桌面两语列表、字体和撤销均通过。断言浏览器实际渲染自定义 Cascadia Code 且字形数大于 0，四组阅读态均为 11 个字形。各组未捕获页面异常为 0，该计数只覆盖页面未捕获异常。详见 extended-web/receipt.json、extended-desktop/receipt.json、extended-desktop/en-list-failure.png、list-repeat-desktop/receipt.json。已确认临时笔记清理，语言恢复为简体中文。
- 两端双语外观均验证 3 套布局、6 种配色、明暗主题、代码显示与字体、帮助页反馈链接。切换语言后复查设置和提示。未提交反馈。见 appearance-web/receipt.json 和 appearance-desktop/receipt.json，均记录恢复 zh-CN 和 light。
- 全量 npm test 共 472 项全部通过，失败、取消、跳过均为 0，耗时约 1302 秒。包括读取失败恢复、外部变动、协作窗口的写入校验、通知异常与回退、编辑锁、仓库身份与完整性。见 full.log。
- 单独执行 npm run test:sidebar，第一次在 40 秒内未取得启动入口，未走到界面，原因未确定。原脚本与同包再跑通过，Web 1360×920，侧栏 611×882、343×822、343×582，范围内结果 31 条。见 sidebar.log、sidebar-retry.log 和主目录 output/playwright/release-0133/search-sidebar/run-2k0Vsu。

- 额外在主应用的独立页按 1280×860、720×770 各测一次两种语言的快捷切换。桌面与 Web 共八组均核对 Alt+K 打开、无结果、Esc 关闭、重开清空并获焦、回车选中后正文结束加载。错误计数均为 0，语言恢复为 zh-CN。见 separate.cjs 和 separate-{web,desktop}.json。
- 隔离 Web 的真实宿主载入合成会话，解析相对和绝对文件路径。两份预览均与原始 5541 字节一致。在源文件追加一个字节后，使用原标识请求预览得到 404。仅验证预览与失效保护。合成会话和对应测试文件已移至证据目录。见 delivery4.cjs 和 delivery4.log。

## 断网双窗口与恢复

用 release12 两端的本地资料，禁用测试进程联网。Web 主窗口 1540×960，桌面主窗口为 Electron 既有大小，未另记精确尺寸。独立页均为 1280×860。在同一篇临时短文上双向交替保存，计时从保存点击事件到对端观察到新段落且有可见布局。首次为每个方向第一笔，后五次为热操作。表内均为毫秒。此组供通知与回退诊断，不与联网性能表或历史样本合并。

| 运行端 | 保存端 → 接收端 | 首次 n=1 | 热中位 n=5 | 热最大 |
| --- | --- | ---: | ---: | ---: |
| Web | 主窗口 → 独立页 | 370 | 491 | 495 |
| Web | 独立页 → 主窗口 | 406 | 361 | 376 |
| 桌面 | 主窗口 → 独立页 | 291 | 294 | 367 |
| 桌面 | 独立页 → 主窗口 | 352 | 343 | 418 |

两端各 12 次常规保存均见接收端通知成功。模拟中断独立页的等待请求后仍读到更新，Web 1158、桌面 834 毫秒。恢复后下一次分别为 309、268 毫秒，均收到了通知。各端 14 条追加内容全部读回。未注册的等待请求返回 409 window_expired。两端临时样本已清理，页面异常计数均为 0。见 actual.cjs、actual-web.json、actual-desktop.json。

## 指定私库在线双向同步

使用官方宿主和同一包。核对仓库 ID 为 1440762952 且为私有。Web 新建测试笔记并保存，桌面同步读回、修改正文并保存，Web 再同步并核对两段正文和唯一修订头。检查文件名和下载后全部 4097 字节，创建后、修改前后、反向读回及回收前均相同。已在界面将该样本移入回收站，完成同步后复查回收站可见。各步无未捕获页面异常，未清空回收站。下表为 2026-12-29 UTC 时间，所列各步均返回 HTTP 200、idle 且 pending 为 false。见 rt.cjs、cleanup.cjs、rt-{create,revise,verify,cleanup}.log。

笔记 ID 为 `01MB0BDHA4N5NKGJ5ZDQ83A5YM`。

| 步骤 | 最后同步成功 UTC | 修订 |
| --- | --- | --- |
| Web 创建 | 07:32:41.438 | `acbffbaee0851147490b3758a632c3dd0d7bbd89759a953ff39bd6ec04764625` |
| 桌面修改 | 07:34:54.662 | `4a705750888a257607b344842e0a97640b404b19195d77291fa2f096feee6fc4` |
| Web 读回 | 07:36:03.703 | `4a705750888a257607b344842e0a97640b404b19195d77291fa2f096feee6fc4` |
| Web 回收并同步 | 07:38:22.057 | 回收状态已核对，未单独记录新修订号 |

## 同步空闲时的性能抽查

Windows DSH 0.4.0-rc.1 Web，指定私库首批返回 60 条，还有下一页。下表每行的「主」均为 1540×960，「独立」为 1280×860。每行的「空闲」指 idle 且 pending 为 false。首次表示本轮该操作的第一个样本，不含宿主启动与预先筛选。单位为毫秒。各行原始数据和脚本均在本轮证据目录的 `online-idle-performance.json` 与 `online-idle-performance.cjs`，末列为对应的 metrics 键名。

| 操作及计时边界 | 宿主和窗口 | 资料规模 | 同步状态 | 首次 n=1 | 热中位 n=5 | 热最大 | 记录 |
| --- | --- | --- | --- | ---: | ---: | ---: | --- |
| 普通笔记，点结果到标题可见且正文结束加载 | Web 主 | 60+ 条，4072 字符 | 开始和结束均空闲 | 289 | 506 | 2472 | ordinary |
| 长文，同上 | Web 主 | 60+ 条，16558 字符 | 开始和结束均空闲 | 415 | 455 | 553 | long |
| 切换笔记本，选择到目标列表返回且条目可见、加载提示消失 | Web 主 | 60+ 条，2 个非空本 | 开始和结束均空闲 | 399 | 321 | 389 | notebooks |
| Alt+K，按键到面板可见 | Web 主 | 60+ 条 | 开始和结束均空闲 | 86 | 139 | 164 | altK |
| 保存操作开始至独立页显示新增段落 | Web 主 → 独立 | 60+ 条，从 16558 字符逐次追加 | 起点空闲，终点有待同步项 | 1626 | 1643 | 2224 | passive |

五项均满足样本数。没有因同步状态变化而丢弃读样本。双窗口热样本依次为 1643、2224、1960、957、1631 毫秒，6 次保存全都自动读回。读到新段落时两次为 pending，四次为 syncing，均尚未同步完毕。独立页的显示不代表 GitHub 已同步。临时长文 `01MB0BV6WKJEW9QQV77JS6ZQ8Y` 移入回收站后于 07:45:30.933 UTC 同步成功，状态回到 idle、pending 为 false。已收回临时端口记录，未见未捕获页面异常。

本轮普通笔记热样本为 527、241、2472、431、506 毫秒。普通笔记和切本的中位数超过[早期目标](../../plans/2026-11-10-performance.zh.md)约 100–300 毫秒。原始样本没有逐次记录网络请求耗时，无法归因于某个接口或渲染步骤。联网长文的保存仍需关注。该计时包含点击前等待、长文保存和跨窗口显示，资料、窗口和同步状态均不同于断网短文，不能据此算出通知或校验优化的提速比例。

### 慢例复查

- 联网阅读用同一隔离 Web、1540×960、首批 60 条且有后续、同步开始和结束均空闲。按相同筛选规则取 4072 字符的普通笔记，与另一篇 1942 字符笔记交替打开。记录一次首样和 10 次热操作。点结果到标题及正文就绪为首次 608 毫秒，热中位数 398、最大 588 毫秒。每次可见一次正文 /notes/get 请求，浏览器资源计时为首次 65 毫秒，热中位数 58.5、最大 175 毫秒。见 read-repeat.cjs、read-repeat.json。未复现 2472 毫秒的等待，不能排除偶发慢例。两组交替对象不同，单列结果。请求之外还包含自动化点击等待、页面状态与显示等待，未单独测纯渲染时间。
- 从解包的 0.13.3 在 Node 中只读调用仓库 load([], true)，使用演示 Web 笔记资料，每次重建仓库实例，共 6 次。每次 974 次逻辑读取，含 82 条历史，635 条修订、50 个笔记本，无资料问题。分别为 6144、4009、3107、2791、3036、2638 毫秒，中位数 3071.5、最大 6144 毫秒。见 real-cold.cjs、real-cold.json。此项不含 DSH 启动、同步网络或单笔记显示。首次有数秒等待，样本不足以判断是磁盘、系统负载还是逻辑本身造成。建议后续优先分段测量后台首次加载、保存及长文刷新。没有发现必须先改整体队列才能解决的正确性问题。

## 复核与发布决定

- 本包实测覆盖上文的工程、兼容判断、四份实装、升级和双语手册、桌面与 Web、双窗口、转存、导出、在线私库和性能。最终复核 13 份文档中的 304 个本地引用（含 80 个锚点）及 5 对截图，未见路径或锚点错误。归档与冻结提交的 283 个文件、四份实装及当前打包清单均无差异。自动验收进程已退出。见 links-final.log、verify-final.log 及 git-verify-final.log。
- 沿用早期候选的 DSH 接口调查、通知与轮询的对照试验、重复读取次数及后台首开慢例调查。前次后台加载曾出现单次慢例，交替复测未稳定复现。本包未对后台首开做专门压力测试，未实施完整队列改造。无新增或受影响的公开图片需要重拍或双尺度复核，未重拍全部历史图。
- 未验证其他操作系统和未发布的 DSH 版本、真实付费模型请求、日常账号的市场自动升级。阶段一结束时 Latest 仍是 0.13.2。公开下载和市场更新只能在发布后验收。建议保留本包，独立复核通过且用户明确确认后再按阶段二推进。若复核时发现宿主或主分支变化，先评估差异再决定是否重新验收。
- 本地入口为主目录 [Open-Fatfish-Notes.cmd](../../../scripts/Open-Fatfish-Notes.cmd)，绝对路径 `D:\DSH-Workspace\dsh-github-notebook\scripts\Open-Fatfish-Notes.cmd`，对应项目隔离资料 `.dsh-home\pure-001\release12-desktop`，安装 0.13.3。日常资料未变。需要撤回本次候选时保留原资料并在隔离环境恢复 RC5。退回 0.13.2 须同时具备匹配的 0.3.x 宿主与升级前备份。

## 发布与市场

2026-12-29 16:01:22（北京时间）[肥鱼笔记 0.13.3](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.3) 已正式公开并设为 GitHub Latest。标签 `v0.13.3` 对应提交 `5dd5b8faad5f2a28cdf1daf6ae3493c1b8d1c92a`，与冻结提交之间只更新了三份开发文档。下文时间为北京时间。

### 发布前独立复核

对照 v0.13.2 至发布提交的 12 个提交，分别核查项目规范与批准需求。再次查询官方 GitHub、Windows stable 和 nightly（均 100%）、npm latest 和 next，仍为 DSH 0.4.0-rc.1。内置兼容判断的 7 个边界与阶段一相符。复跑鉴权、宿主版本、转存、模型建议、通知、文件校验等 7 个测试文件，58 项全部通过。重新核对 4 处实装和 283 个 Git 对象，并从原始记录交叉检查双语、打断与恢复、私库修订、附件、回收和性能统计。保留阶段一全量 472 项的结果。

- **规范复核**提出两处边界。插件信任宿主返回的 peer 对象，单独传入空对象的测试桩不完整。核查本机 0.4.0-rc.1 的官方实现和最低版开发依赖，两者在返回前均先访问 peer.signal.aborted。空对象在该路径抛错，插件拒绝授权。正常的 401、403 与鉴权服务异常均有覆盖。建议改进测试桩并持续核查后续宿主的授权契约。
- **需求复核**未发现阻断发布的偏差。两路复核都指出，通知正常但随后正文读取失败时，当前变更序号已被消费，同序号心跳不会自动重试正文。0.13.2 已有这个行为。可重新打开该笔记恢复，后续宜增加失败重试测试。这与已验证的通知中断后自动回退不同。
- 两项均未发现本次新增的发布阻断问题。沿用冻结包，不扩大方案 C。

### 公开下载与页面

- 草稿和正式版仅含 `dsh-fatfish-notes.tgz` 与 `dsh-fatfish-notes.tgz.sha256`，GitHub 附件摘要、长度及双语正文均与本机一致。从[版本下载](https://github.com/StarWind97/dsh-fatfish-notes/releases/download/v0.13.3/dsh-fatfish-notes.tgz)和[Latest](https://github.com/StarWind97/dsh-fatfish-notes/releases/latest/download/dsh-fatfish-notes.tgz)分别匿名下载包与校验文件。两套均逐字节相同，包为 18,314,115 字节、283 个文件、0.13.3，SHA-256 为 `de7f43ea6ac4eef05e3d229021cca6f06029a86b153631abc9cffd10384b74ac`，校验文件 89 字节。
- 主分支中英文 README 均已显示 0.13.3、对应兼容范围及验收链接，各 5 张截图加载成功。16:03 访问[中文详情](https://awesome-dsh-plugin.com/zh/p/StarWind97/dsh-fatfish-notes/)和[英文详情](https://awesome-dsh-plugin.com/p/StarWind97/dsh-fatfish-notes/)，均返回 200，分别加载 5 张对应语种图片。两语共 6 个图解入口逐项点击后均返回 200，标题和 4 个章节锚点核对通过。
- [上游条目](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/data/plugins/StarWind97__dsh-fatfish-notes.yml)分类、描述、图标、安装入口均沿用，仓库截图清单未变。兼容声明由插件清单提供。未提市场 PR。[市场目录](https://awesome-dsh-plugin.com/plugins.json)未锁定版本，安装命令指向上述已核验的 Latest。未实测日常 DSH 自动升级。
- 两语市场正文仍显示 0.13.3-rc.3 和旧正式版 0.13.2，验收链接仍为 0.13.2。[上次重建](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/actions/runs/52434922331)于 15:19:57 结束，早于本次发布。[上游计划](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/.github/workflows/build-site.yml)每天 UTC 02:23 触发，实际完成时间由上游决定。待重建后补验。
- 阶段二本地证据在主目录 `dist/release-0.13.3/publication/`，含 independent.log、candidate.log、recheck.log、published.json、public-verified.json、pages-*.json、market-guides-chrome.json、market-catalog.json 及 upstream.log。

## 附录 · 冻结归档的成员差异

按解包后的文件内容比对，未列出的文件相同。两组均无移除。

### 与 0.13.3-rc.5 比较（85 个文件）

内容变化（3）

```text
README.en.md
README.md
package.json
```

仅构建路径注释（2）

```text
lib/client.js
lib/standalone.js
```

仅换行（80）

```text
LICENSE
THIRD_PARTY_NOTICES.md
assets/brand/fatfish-brand-square-dark.svg
assets/brand/fatfish-brand-square-light.svg
assets/brand/fatfish-brand-transparent-dark.svg
assets/brand/fatfish-brand-transparent-light.svg
assets/brand/fatfish-icon-c0-dark.svg
assets/brand/fatfish-icon-c0-light.svg
assets/brand/fatfish-icon-d1-dark.svg
assets/brand/fatfish-icon-d1-light.svg
assets/brand/fatfish-icon-d2-dark.svg
assets/brand/fatfish-icon-d2-light.svg
assets/brand/fatfish-icon-dark.svg
assets/brand/fatfish-icon-light.svg
assets/brand/fatfish-icon-small-dark.svg
assets/brand/fatfish-icon-small-light.svg
assets/brand/fatfish-mark-c0-dark.svg
assets/brand/fatfish-mark-c0-mono.svg
assets/brand/fatfish-mark-c0.svg
assets/brand/fatfish-mark-d1-dark.svg
assets/brand/fatfish-mark-d1-mono.svg
assets/brand/fatfish-mark-d1.svg
assets/brand/fatfish-mark-d2-dark.svg
assets/brand/fatfish-mark-d2-mono.svg
assets/brand/fatfish-mark-d2.svg
assets/brand/fatfish-mark-dark.svg
assets/brand/fatfish-mark-mono.svg
assets/brand/fatfish-mark-small-dark.svg
assets/brand/fatfish-mark-small-mono.svg
assets/brand/fatfish-mark-small.svg
assets/brand/fatfish-mark.svg
assets/brand/favicon.svg
assets/brand/showcase-20261117/fatfish-brand-transparent-dark.svg
assets/brand/showcase-20261117/fatfish-brand-transparent-light.svg
assets/fonts/OFL-CascadiaCode.txt
assets/fonts/OFL.txt
assets/fonts/cascadia-source.json
assets/fonts/source.json
assets/handbook/01-welcome.md
assets/handbook/02-write.md
assets/handbook/03-materials.md
assets/handbook/04-capture.md
assets/handbook/05-find.md
assets/handbook/06-deliver.md
assets/handbook/README.md
assets/handbook/checklist.md
assets/handbook/en/v5/01-welcome.md
assets/handbook/en/v5/02-materials.md
assets/handbook/en/v5/03-deliver.md
assets/handbook/en/v5/checklist.md
assets/handbook/en/v5/width-check.csv
assets/handbook/en/v6/01-welcome.md
assets/handbook/en/v6/02-materials.md
assets/handbook/en/v6/03-deliver.md
assets/handbook/v2/01-welcome.md
assets/handbook/v2/02-materials.md
assets/handbook/v2/03-deliver.md
assets/handbook/v3/01-welcome.md
assets/handbook/v4/01-welcome.md
assets/handbook/v4/03-deliver.md
assets/handbook/v5/02-materials.md
assets/handbook/v6/01-welcome.md
assets/handbook/v6/02-materials.md
assets/handbook/v6/03-deliver.md
assets/handbook/width-check.csv
assets/licenses/code-highlighting.txt
assets/licenses/fflate-MIT.txt
assets/licenses/html-to-image-MIT.txt
assets/licenses/mdast-util-gfm-table-MIT.txt
assets/licenses/micromark-extension-gfm-table-MIT.txt
assets/licenses/paper-client.txt
assets/licenses/pdfkit-MIT.txt
assets/licenses/yaml-ISC.txt
cordis.patch.yml
icon.svg
lib/host/focus-window.ps1
lib/host/window-native.cs
lib/onboarding/cli.js
locale/en.json
locale/zh.json
```

### 与 0.13.2 比较（67 个文件）

新增（4）

```text
lib/host/workspace-changes.d.ts
lib/host/workspace-changes.js
lib/notes/record-checks.d.ts
lib/notes/record-checks.js
```

内容变化（22）

```text
README.en.md
README.md
lib/client.js
lib/contracts/workspace.d.ts
lib/host/application.d.ts
lib/host/application.js
lib/host/conversation-files.d.ts
lib/host/conversation-files.js
lib/host/host-routes.js
lib/host/note-conversation.d.ts
lib/host/note-conversation.js
lib/host/note-history.d.ts
lib/host/note-history.js
lib/host/note-model.js
lib/host/routes.d.ts
lib/host/routes.js
lib/notes/inventory.d.ts
lib/notes/inventory.js
lib/notes/repository.d.ts
lib/notes/repository.js
lib/standalone.js
package.json
```

仅换行（41）

```text
LICENSE
assets/brand/fatfish-brand-square-dark.svg
assets/brand/fatfish-brand-square-light.svg
assets/brand/fatfish-brand-transparent-dark.svg
assets/brand/fatfish-brand-transparent-light.svg
assets/brand/fatfish-icon-c0-dark.svg
assets/brand/fatfish-icon-c0-light.svg
assets/brand/fatfish-icon-d1-dark.svg
assets/brand/fatfish-icon-d1-light.svg
assets/brand/fatfish-icon-d2-dark.svg
assets/brand/fatfish-icon-d2-light.svg
assets/brand/fatfish-icon-dark.svg
assets/brand/fatfish-icon-light.svg
assets/brand/fatfish-icon-small-dark.svg
assets/brand/fatfish-icon-small-light.svg
assets/brand/fatfish-mark-c0-dark.svg
assets/brand/fatfish-mark-c0-mono.svg
assets/brand/fatfish-mark-c0.svg
assets/brand/fatfish-mark-d1-dark.svg
assets/brand/fatfish-mark-d1-mono.svg
assets/brand/fatfish-mark-d1.svg
assets/brand/fatfish-mark-d2-dark.svg
assets/brand/fatfish-mark-d2-mono.svg
assets/brand/fatfish-mark-d2.svg
assets/brand/fatfish-mark-dark.svg
assets/brand/fatfish-mark-mono.svg
assets/brand/fatfish-mark-small-dark.svg
assets/brand/fatfish-mark-small-mono.svg
assets/brand/fatfish-mark-small.svg
assets/brand/fatfish-mark.svg
assets/brand/favicon.svg
assets/brand/showcase-20261117/fatfish-brand-transparent-dark.svg
assets/brand/showcase-20261117/fatfish-brand-transparent-light.svg
assets/fonts/cascadia-source.json
assets/licenses/code-highlighting.txt
icon.svg
lib/host/focus-window.ps1
lib/host/window-native.cs
lib/onboarding/cli.js
locale/en.json
locale/zh.json
```
