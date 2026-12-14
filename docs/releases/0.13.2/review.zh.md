# 肥鱼笔记 0.13.2 发版验收记录

## 候选与验证范围

[实施规划](../../plans/2026-12-14-release-0132.zh.md) · [双语发布说明](release-notes.md) · [发布 SOP](../../release-sop.zh.md)

2026-12-14 在本地分支 `codex/release-0132` 准备，基线 `db82c67755206e358c8d84cadc3e0de99aee1ff1`。准备时的上一公开版为 [0.13.1](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.1)。[0.13.2 发布页](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.2) · [最新发布和市场记录](https://github.com/StarWind97/dsh-fatfish-notes/blob/main/docs/releases/0.13.2/review.zh.md)

- 冻结包归档于主目录的 `dist/release-0.13.2-lf/`。固定名称 `dsh-fatfish-notes.tgz`，校验文件同名加 `.sha256`，带版本名副本为 `dsh-fatfish-notes-0.13.2.tgz`。两份归档完全一致，共 18,311,383 字节、279 个文件。SHA-256 为 `f6bc0d5254987e6be96be185b00470ee7dd260f392c088327eef890ea045df3e`。发布前验收证据已逐文件校验并归档到主目录的 `output/playwright/release-0132/`，下文按相对路径标注。
- 从上一开发包 0.13.2-rc.4（`94b8cf36ebcd9825fde20ff1d78bf7e04ff59c1383b38654b4c840972fe22f4d`）到初包，只有 `package.json`、`README.md`、`README.en.md`、`lib/client.js`、`lib/standalone.js` 五项改变。两个 JS 仅代码高亮 worker 的构建路径注释不同。版本、兼容范围和文档更新，运行逻辑与 RC4 相同。
- 初包保留在 `dist/release-0.13.2/`，18,311,450 字节，SHA-256 为 `53a24a89d5f8d31d840749beb65f4385ac955aed072f52083fd01f909d5c22e0`。Windows 自动转为 CRLF，首次升级测试发现手册附件哈希变化。冻结包采用 LF，所有手册文件与公开版相同。两包无增删，逐项断言以下 41 个成员仅有 CRLF 转 LF 的变化。复核时保留此工作树的原字节，直接校验冻结包，不用默认 Windows 检出重新打包替换。

`assets/fonts/OFL-CascadiaCode.txt`、`assets/fonts/OFL.txt`、`assets/fonts/source.json`、`assets/handbook/01-welcome.md`、`assets/handbook/02-write.md`、`assets/handbook/03-materials.md`、`assets/handbook/04-capture.md`、`assets/handbook/05-find.md`、`assets/handbook/06-deliver.md`、`assets/handbook/checklist.md`、`assets/handbook/en/v5/01-welcome.md`、`assets/handbook/en/v5/02-materials.md`、`assets/handbook/en/v5/03-deliver.md`、`assets/handbook/en/v5/checklist.md`、`assets/handbook/en/v5/width-check.csv`、`assets/handbook/en/v6/01-welcome.md`、`assets/handbook/en/v6/02-materials.md`、`assets/handbook/en/v6/03-deliver.md`、`assets/handbook/README.md`、`assets/handbook/v2/01-welcome.md`、`assets/handbook/v2/02-materials.md`、`assets/handbook/v2/03-deliver.md`、`assets/handbook/v3/01-welcome.md`、`assets/handbook/v4/01-welcome.md`、`assets/handbook/v4/03-deliver.md`、`assets/handbook/v5/02-materials.md`、`assets/handbook/v6/01-welcome.md`、`assets/handbook/v6/02-materials.md`、`assets/handbook/v6/03-deliver.md`、`assets/handbook/width-check.csv`、`assets/licenses/fflate-MIT.txt`、`assets/licenses/html-to-image-MIT.txt`、`assets/licenses/mdast-util-gfm-table-MIT.txt`、`assets/licenses/micromark-extension-gfm-table-MIT.txt`、`assets/licenses/paper-client.txt`、`assets/licenses/pdfkit-MIT.txt`、`assets/licenses/yaml-ISC.txt`、`cordis.patch.yml`、`README.en.md`、`README.md`、`THIRD_PARTY_NOTICES.md`。

## 宿主与兼容性

- 本机安装的 Windows DSH 内置 CLI、[官方 GitHub 预发布](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.2)、[npm latest 和 next](https://registry.npmjs.org/-/package/@deepseek-ai/dsh/dist-tags) 都是 0.3.0-rc.2，alpha 为 0.3.0-alpha.1。[Windows stable](https://download.deepseek.com/dsh-desk/feeds/win-x64/stable.yml) 和 [nightly](https://download.deepseek.com/dsh-desk/feeds/win-x64/nightly.yml) 都是 RC2，投放比例 100%，releaseDate 为 2026-12-14T07:47:37.226Z。
- [DSH 检查器](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.2/packages/boot/app-boot/src/plugin-compatibility.ts)与[市场 1.88.2](https://github.com/dsh-market/dsh-market/blob/v1.88.2/src/discovery-compatibility.ts)优先读 engines.dsh，比较包含预发布。市场另检查普通依赖是否覆盖宿主提供的包。本版没有将 DSH 作为普通依赖。引擎、17 个 DSH peer 和根锁文件同步为 `>=0.3.0-rc.1 <0.4.0-0`，开发依赖版本未变。
- 本机检查器读取三个实包的清单。0.13.1（`7365e9a8311c1ed803607beab26158b25eb326520e36c182c13052deabb92419`）在 RC2 被拒，单看 peer 有 16 项不满足。RC4 与本包均通过。对本包分别以完整清单、仅 peer 判断，均接受 RC1、RC2、模拟 RC3、0.3.0、0.3.1-alpha.1、0.3.1、0.3.99，拒绝 0.2.2-rc.5、0.3.0-alpha.1、0.4.0-alpha.1、0.4.0-rc.1 和 0.4.0。见 `gate.log` 和 [边界回归](../../../test/host-peers.test.ts)。仅 RC2 做本包运行时验证。
- 沿用[同日 RC2 接口与机会评估](../../plans/2026-12-14-dsh-030-rc2.zh.md#宿主与市场评估)。笔记文件和 Git 同步由插件实现。宿主鉴权、会话和文件读取、模型选择、侧栏与输入框仍需跟踪。公开接口还不能从文件创建可供指定会话使用的草稿附件，保留文本引用方式。市场源码判断通过，隔离桌面原有的 dshmarket 1.73.15 自身被拒载，未豁免、未替换，未验证它的自动升级。

## 安装与升级

- 使用项目下 `.dsh-home/pure-001/`，检查占用、备份安装配置后串行安装。初包在 `release12-desktop`、`release12-web` 从 RC4 升级，在 `bilingual-20261122/runtime/desktop` 和 `bilingual-20261122/runtime/web` 从公开 0.13.1 升级。随后四处都通过官方 CLI 换为同一份冻结包。release12 Web 沿用原资料的 pnpm 10，其余使用 pnpm 11。安装有 peer 警告，宿主检查和启动无需版本豁免。工作树、归档、四处安装各 279 文件，缺失、多余及内容差异均为 0，见 `verify-all.log`。
- `upgrade-and-handbook.mjs` 直接对比解包的公开版与冻结包，使用本机临时 Git 库和模拟账号。中英文分别在旧版编辑并同步，升级后保留笔记 ID、修订、编辑正文，重新打开无覆盖。外观文件沿用，已处理的操作去重，排队操作生效。新库自动初始化和手动添加都各得 3 章、6 条有效章节内链、可读封面和 2 个附件。中文附件 596 和 239 字节，英文 637 和 257 字节。两种语言都用未在正文出现的 CSV 名称命中对应章节。见 `upgrade-and-handbook.json`。
- 上一候选另测过全新资料、未登录与跨站拒绝，见[RC4 记录](../../plans/2026-12-14-dsh-030-rc2.zh.md)。本包没有将旧宿主重新安装运行，也没有在四份验收资料上创建新远端仓库。

## 图文核对

| 文件 | 处理依据 |
| --- | --- |
| README.md | 更新声明、实测版本、备份与旧宿主固定下载入口，保留现有操作与截图 |
| README.en.md | 同步英文兼容区间、安装升级、旧版回退和验证记录 |
| user-guide.zh.md | 更新版本及前版导读，实机对照转存、筛选、属性和导出入口 |
| user-guide.en.md | 更新版本及发布说明，沿用英文保存选项和标签图 |
| user-guide-reference.zh.md | 更新版本与升级提示，澄清正文文件及补充附件位置，历史验证单列 |
| user-guide-reference.en.md | 调整版本、同资料升级及降级备份说明，保留阅读、快捷切换与反馈步骤 |
| assets/handbook/v6 和 en/v6 | 两种语言逐章核对开始使用、图片及转存、保存及阅读。入口与练习仍有效，沿用 v6 |
| docs/README.md 和 notes-design.zh.md | 记录新策略、候选和验收入口，旧记录保留当时结论 |

已打开截图清单对应的中英文 10 图与图解目录 12 图，逐图检查展示预览及图注。未发现本版操作变化要求重拍。没有新增或修改公开图片。本轮未对全部历史原图重复逐像素审查，原尺寸审阅沿用 [0.13.1 记录](../0.13.1/review.zh.md)。

| 图片（同名中英文逐张核查） | 结论 |
| --- | --- |
| 0.13.0 的 zh、en 各自 01-image | 沿用，摘要、标签、图片和目录可见 |
| 0.13.0 的 zh、en 各自 02-conversation | 沿用，对话和转存的两张图片同时可见 |
| 0.13.1 的 zh、en 各自 03-code | 沿用，暗色代码高亮和带链接表格完整 |
| 0.13.0 的 zh、en 各自 04-settings | 沿用，三种布局和六个色板可辨 |
| 0.13.1 的 zh、en 各自 05-code-display | 沿用，代码字号、字重、换行和行号可见 |
| conversation-entries | 沿用，会话及关联笔记入口并列 |
| export-formats | 沿用，ZIP 与 PNG、PDF 的附件差异正确 |
| first-setup | 沿用，新库、已有库均先完成首次同步 |
| reuse-in-conversation | 沿用，引用确认与加入输入框可见 |
| save-and-sync | 沿用，草稿、本机保存与同步分开 |
| save-conversation | 沿用，回答下方两种入口及下一步顺序有效 |
| save-options-0110 | 历史留档，缺当前缩略图和取消入口，现行图解没有引用 |
| tag-management | 沿用，合并方向及正文预览可见 |
| workspace-map | 沿用，附件名命中与筛选栏可辨 |
| en/save-options、zh/save-options | 分别沿用，三栏、缩略图、取消和保存均在取景内 |
| en/tags | 沿用，标签列表、合并及预览语言一致 |

## 四种实际组合

冻结包在 Windows DSH 0.3.0-rc.2 上串行验证。Web 用 Chrome，桌面用隔离 Electron。独立窗口通过同一进程的本机服务在独立 Chromium 页面访问，未测试系统置前。脚本为 `quick-verification.cjs` 和 `appearance.cjs`，详见 `quick-{desktop,web}/receipt.json` 与 `appearance-{desktop,web}/receipt.json`。

| 组合 | 手册、属性与错误 | 转存弹窗宽 / 窄（px） | ZIP 字节 / 附件 | PNG 像素 / 字节 | 未捕获页面异常 |
| --- | --- | --- | --- | --- | --- |
| 桌面中文 | 已有、取消、中文重名提示 | 1280 / 556 | 4194593 / 2 | 788 × 794 / 118438 | 0 |
| 桌面英文 | 已有、取消、英文重名提示 | 1280 / 556 | 4194612 / 2 | 788 × 824 / 117225 | 0 |
| Web 中文 | 已有、取消、中文重名提示 | 1280 / 556 | 4194593 / 2 | 788 × 794 / 117545 | 0 |
| Web 英文 | 已有、取消、英文重名提示 | 1280 / 556 | 4194612 / 2 | 788 × 824 / 116347 | 0 |

- 四组均从帮助进入已有手册，解码封面，按 CSV 名称查找并核对附件命中标记，打开编辑属性后取消。重名提示在切换后语种正确。反馈链接核对可见名称和目标地址，未对外提交。
- 主界面编辑、保存、阅读与历史代码字体，主视图和独立窗口空搜索，多选移走最后一条再撤销，回收站筛空及确认范围通过。主界面 Alt+K 进入，Esc 关闭，再打开为空且有焦点，Enter 进入目标正文。独立页跟随语言变化。会话侧栏核对转存标题、图片、空组保留选择与退出。
- 真实会话转存核对宽布局、切到窄布局时标题和底部按钮、还原、两张缩略图、取消再选、保存并读回正文和两个资源。桌面另探测到 520 × 760 原生窗口，窄转存使用 Electron 渲染视口，Web 窄视口为 720 × 770。导出截取实际生成的 Blob，解压 ZIP 核对正文特征与两个附件条目，检查 PNG 签名与尺寸。未核验系统下载目录或 PDF 的完整打印流程。
- 外观均查到 3 种布局、6 个色板，浅深色及代码字重、字号、折行、行号预览正常。Web 520 px 视口下设置卡宽 470 px，桌面 860 px 视口下卡宽 520 px，控件未越界，代码水平溢出均为 0。双语资料完成后恢复中文、浅色及原代码偏好，各自清理 4 条临时记录。未捕获异常为零只描述页面异常计数。

## 工程验证

本地冻结提交 `e304748a8141e6da90a88a8a36ce6f12cf420560`。用独立依赖运行 `npm run typecheck`、`npm run build` 与宿主依赖专项 2 项通过。初包全量回归 457 项通过。恢复文本换行后在冻结包工作树重跑 `npm test`，457 项全部通过，失败、跳过、取消均为零，耗时 948.1 秒。见 `full.log`、`final-full.log`。两包间未改动编译输入和运行逻辑。

- 三项浏览器专项重跑通过。表格 PNG 可容纳时生成，溢出时提示调整。快速切换、混合键鼠、滚动可见性及侧栏挂载顺序通过。弹窗长短内容、嵌套和极小尺寸的保存入口可达。词表和图片路径专项 6 项通过。另以 `verify-release-links.mjs` 核查 13 份文档的相对链接、锚点和 5 对公开图。公开下载与市场指向待阶段二验证。

## 指定私库双向验证

测试仅用同一台 Windows 上的两个隔离资料，GitHub 仓库 ID `1440762952`，运行前确认身份与私有状态。首次联网脚本的进程枚举语句拼接错误，已有锁检查仍生效。随后独立核对 Web 进程及父进程与写锁一致，未见其他隔离宿主占用。后续步骤重新使用完整进程检查。时间为北京时间，以下各同步完成状态均为 `idle` 且 `pending: false`。

| 时间 | 记录 |
| --- | --- |
| 22:24:53 | Web 创建 `01M9TF1DVNE6SN30K90P45223T`，写入正文与 4097 字节二进制附件，推送修订 `066e89cbfc564305de557b1676c0442e99292592f87b79ab25b5a97687dc7110` |
| 22:25:59 | 桌面拉取，在界面读回正文，逐字节核验附件 |
| 22:26:35 | 桌面追加正文，保留附件，推送修订 `c396e4307732cf38e3592ff69dbe0484c68cc5bfb6355f2bdc2ced778e6b02f3` |
| 22:27:38 | Web 拉取，页面读到两个方向的正文，修订号与桌面一致，附件逐字节通过 |
| 22:29:28 | Web 再次核对专用标题、两段内容和附件后移入回收站并同步，实见该条目 |

见 `rt-{create,revise,verify}.log` 和 `recycle.log`。同步由宿主实际服务触发，不据此判断跨设备网络表现。

## 离线性能参考

RC2 Web 1540 × 960，独立窗口 1280 × 860。演示资料首批返回 60 条，开始时断网，状态 error、有待同步项。普通正文 759 字符、长文 18238 字符。每项首次 1 次，后续 5 次。按首次、后续中位数、后续最大值记录毫秒。普通正文 387 / 255 / 266，长文 195 / 235 / 312，Alt+K 为 89 / 51 / 58，切本 110 / 141 / 177，保存至另一窗口出现新文本 925 / 1433 / 1902。打开从点结果到标题可见及正文结束加载，快捷面板从按键到可见，切本从选择到目标条目可见且加载提示消失。见 `offline-ui-performance.cjs` 与同名 JSON。以下联网抽查单列，不作前后提速比较。

## 联网空闲性能抽查

以下每行均在同一 Windows DSH RC2 Web 验证。主窗口 1540 × 960，独立页 1280 × 860。指定私库首次查询返回 60 条且有下一页，普通正文 4072 字符，临时长文初始 16558 字符。前四行开始、结束都是 idle 且无待同步项，最后一行从同样空闲状态开始，看到新文本时正在同步。各行首次仅 1 次，后续 5 次。首次是本轮第一次操作，宿主启动及预先筛选结果不计时。单位为毫秒。

| 实际操作与完成信号 | 首次 n=1 | 后续中位数 n=5 | 后续最大值 |
| --- | ---: | ---: | ---: |
| 单击普通笔记至标题可见且正文结束加载 | 267 | 186 | 245 |
| 单击长文至标题可见且正文结束加载 | 163 | 158 | 206 |
| Alt+K 至面板可见 | 48 | 24 | 27 |
| 两本间切换至指定笔记本请求成功、加载结束且列表匹配 | 157 | 106 | 107 |
| 主窗口点击完成编辑至独立页出现本次新文本 | 1401 | 1900 | 1914 |

原始样本见 `online-idle-performance.json` 及同名 CJS。6 次均自动刷新，未见页面异常。保存后另一窗口显示内容仍有接近两秒的等待，后续可以分段测量通知与读取开销，本轮未改刷新机制。临时笔记 `01M9TFCZ6GV7FJRVHA4Q4ZHNN0` 已移入回收站，22:35:16 同步完成，恢复了测试前没有独立窗口端点文件的状态。

## 最终复核与交付

- `npm run test:sidebar` 单独在联网隔离 Web 通过，实际侧栏分别为 611 × 882、343 × 822、343 × 582，限定笔记本查询得到 31 条结果。证据见 `sidebar.log` 与 `output/playwright/search-sidebar/run-Cmvm7a/`。
- 附加桌面复核首次连接本机渲染器返回 502，独立启动测试进程并为本机回环地址设置进程内 NO_PROXY 后通过。22:37:48 桌面端同步至空闲且无待同步内容，确认双向测试笔记回收修订 `922cd0e4919931c8220672f455bfec741d94e02ea55a64f4ad5d7307d4227f24` 和性能笔记回收修订 `f34ebad844149894787a84055b1e14d49ce2a7c4af192be9918da257a11201db`。见 `confirm-second.log`。 最后检查未发现遗留的自动化宿主或写锁，四套资料无任何版本豁免，`verified-final.log` 再次确认冻结包与实装内容相同。
- 尚未验证未来 0.3.x 的实际运行、macOS、两台物理设备长期使用、真实外部模型生成、宿主内市场自动升级和原生输入框附件全链路。保留原有数据、权限与操作。升级后出现新的接口变动时先排查鉴权、会话和扩展入口，再决定适配或收窄范围。
- 主目录 [Open-Fatfish-Notes.cmd](../../../scripts/Open-Fatfish-Notes.cmd) 对应本机 `D:\DSH-Workspace\dsh-github-notebook\scripts\Open-Fatfish-Notes.cmd`。从主目录启动，使用 `.dsh-home/pure-001/release12-desktop` 的 0.13.2 与独立 shell，不使用日常资料。第一阶段在独立分支完成，待复核阶段未更改远端。

## 发布前复核

2026-12-14 用户确认复核通过后发布。重新审阅从 0.13.1 至 0.13.2 的鉴权、模型回退、Git 文本分批与界面变更。核对冻结提交和归档、279 个成员对应的 Git 对象（文本允许检出换行差异）、历史手册字节、锁文件、17 项宿主 peer 和原始双语记录。重跑宿主访问、依赖边界、模型建议、批量读取、计数及本地化共 25 项通过。完整安装比对再次通过，保留已验收的原始包。GitHub、npm latest / next、两个 Windows 更新源及本机 CLI 仍为 DSH 0.3.0-rc.2。发布说明 6 处相对链接已转换为固定版本的绝对链接。

## 发布与市场

2026-12-14 23:05:52（北京时间）[0.13.2](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.2) 正式公开并设为 GitHub Latest。标签 `v0.13.2` 对应提交 `d7a241452e9c64c0bb6906ca647ec8e5c33e79c9`。从冻结提交到发布提交只补充了文档。草稿附件只含固定名安装包和校验文件，GitHub 两项摘要与本机一致，发布后确认非预发布、非草稿。

- 23:11 分别从[版本入口](https://github.com/StarWind97/dsh-fatfish-notes/releases/download/v0.13.2/dsh-fatfish-notes.tgz)和[最新版入口](https://github.com/StarWind97/dsh-fatfish-notes/releases/latest/download/dsh-fatfish-notes.tgz)匿名完整下载。首次限时请求传输未完成，换用允许较长传输的独立请求后，两份包均与冻结包逐字节一致。18,311,383 字节，279 个普通文件，清单版本 0.13.2，范围 `>=0.3.0-rc.1 <0.4.0-0`。两份 89 字节的 [SHA-256 校验文件](https://github.com/StarWind97/dsh-fatfish-notes/releases/download/v0.13.2/dsh-fatfish-notes.tgz.sha256)也完全一致。
- 匿名 Chrome 访问主分支两份 README，均显示新版本和范围，各 5 张截图可加载。实访[中文市场](https://awesome-dsh-plugin.com/zh/p/StarWind97/dsh-fatfish-notes/)和[英文市场](https://awesome-dsh-plugin.com/p/StarWind97/dsh-fatfish-notes/)，两页 HTTP 200，各 5 张对应语种图片加载成功。首次部分页面跳转超时，调整等待后从详情页点击两语共 6 个图解链接，全部返回 HTTP 200，标题和 4 个章节锚点核对通过。
- [条目](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/data/plugins/StarWind97__dsh-fatfish-notes.yml)沿用固定安装链接，分类、描述、图标和配图清单无变更，未提 PR。[市场目录](https://awesome-dsh-plugin.com/plugins.json)的安装命令使用已实测的 Latest，未固定插件版本。23:07 详情正文和验收链接仍为 0.13.1。[最近一次重建](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/actions/runs/49199393196)早于本次发布。[上游定时构建](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/.github/workflows/build-site.yml)计划在每天 UTC 02:23 触发，实际完成时间由上游决定。仍需在重建后检查中英文正文、版本和验收链接。宿主内市场自动升级未实测。
- 发布证据位于本机主目录 `output/playwright/release-0132-publication/`，含 `github-published.json`、`public-verified.json`、`market-catalog.json`、`pages-*.json` 与 `guides-retry.json`。
