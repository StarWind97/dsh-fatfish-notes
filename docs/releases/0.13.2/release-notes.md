# 肥鱼笔记 0.13.2 · Fatfish Notes

## 简体中文

本版支持 DSH `>=0.3.0-rc.1 <0.4.0-0`，包括后续 0.3.x 预发布版。Windows 桌面和 Web 实测宿主为 0.3.0-rc.2。后续版本仍需逐版核查。

- 恢复在 DSH 0.3 系列中打开、编辑和转存笔记的能力。转存建议优先使用当前会话的模型，未选定时尝试默认模型。
- 首次同步分批读取 Git 文本对象，减少反复启动 Git 的开销。图片、附件和完整性检查沿用原有处理。
- “全部笔记”统计尚未完成或读取失败时隐藏总数，确认空库后显示 0。编辑摘要时，输入框高度随内容调整。

先备份本机笔记资料夹和 `DSH_HOME/fatfish-notes`，再将 `dsh-fatfish-notes.tgz` 安装到原来的 DSH 资料中。若旧插件在新宿主上无法打开，无需重置笔记库或重新绑定私库。使用 DSH `>=0.2.2-rc.3 <0.2.3-0` 时继续使用 [0.13.1](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.1)。

[安装与升级](../../../README.md#安装与升级) · [图解](../../user-guide.zh.md) · [验收范围](review.zh.md)

## English

This release targets DSH `>=0.3.0-rc.1 <0.4.0-0`, including later 0.3.x prereleases. Windows desktop and Web were tested with 0.3.0-rc.2. Later builds still need individual verification.

- Open, edit and capture notes on DSH 0.3. Optional capture suggestions use the session model first and try the default model when none is selected.
- Initial sync reads Git text objects in batches to reduce process launches. Image and attachment handling and integrity checks stay in place.
- **All notes** hides its count while the initial total is unknown or a request fails. A confirmed empty library shows zero. The summary field expands as you edit.

Back up your local note folder and `DSH_HOME/fatfish-notes`, then install `dsh-fatfish-notes.tgz` in your existing DSH profile. If the old plugin no longer opens on the new host, keep your library and repository binding. For DSH `>=0.2.2-rc.3 <0.2.3-0`, keep [0.13.1](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.1).

[Installation](../../../README.en.md#installation-and-upgrade) · [Guide](../../user-guide.en.md) · [Verification](review.zh.md)
