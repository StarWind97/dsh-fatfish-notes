# 肥鱼笔记 0.13.3 · Fatfish Notes

## 简体中文

- 修复 DSH 升级至 0.4.0-rc.1 后肥鱼笔记无法载入的问题。会话转存适配新版宿主的消息和文件读取方式。无法使用模型建议时，仍可手动填写标题、摘要和标签。
- 主窗口和独立窗口同时阅读同一篇笔记时，保存后另一窗口会收到更新通知并优先刷新正文。通知中断时仍会定期检查。正在编辑的内容继续受编辑锁和修订检查保护。
- 减少重复读取未变化的历史记录。实际清理前仍核对相关原件。笔记格式和私库同步协议保持不变。

声明兼容 DSH `>=0.3.0-rc.1 <1.0.0-0`，涵盖此范围内的 0.x 预发布版。本次实测为 Windows 桌面及 Web 的 0.4.0-rc.1。后续宿主仍需逐版验证。

升级前尽量完成同步，关闭独立窗口与 DSH，备份笔记资料夹和 `DSH_HOME/fatfish-notes`。将 `dsh-fatfish-notes.tgz` 安装到原资料中，重启 DSH。旧插件若已无法打开，请保留原库，无需重置或重新绑定。回退至 [0.13.2](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.2) 需要匹配的 0.3.x 宿主和升级前备份。DSH `>=0.2.2-rc.3 <0.2.3-0` 请继续使用 [0.13.1](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.1)。

[安装与升级](https://github.com/StarWind97/dsh-fatfish-notes/blob/main/README.md#安装与升级) · [图解](https://github.com/StarWind97/dsh-fatfish-notes/blob/main/docs/user-guide.zh.md) · [验收记录](https://github.com/StarWind97/dsh-fatfish-notes/blob/main/docs/releases/0.13.3/review.zh.md)

## English

- Fatfish Notes loads again after upgrading DSH to 0.4.0-rc.1. Conversation capture now uses the updated message and file APIs. You can still enter the title, summary and tags manually when model suggestions are unavailable.
- When both windows display the same note, saving in one notifies the other and refreshes the body first. Periodic checks cover interruptions. Edit locks and revision checks continue to protect work in progress.
- Unchanged history records require fewer reads. Cleanup still checks the original files. The note format and private repository sync protocol are unchanged.

The declared DSH range is `>=0.3.0-rc.1 <1.0.0-0`, including 0.x prereleases in that range. This build was tested on Windows desktop and Web with DSH 0.4.0-rc.1. Future builds still need verification.

Sync if possible, close the separate window and DSH, and back up the note folder and `DSH_HOME/fatfish-notes`. Install `dsh-fatfish-notes.tgz` into the existing profile and restart DSH. If the previous plugin no longer loads, keep the library and repository connection. Returning to [0.13.2](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.2) requires a compatible 0.3.x host and the pre-upgrade backup. For DSH `>=0.2.2-rc.3 <0.2.3-0`, keep [0.13.1](https://github.com/StarWind97/dsh-fatfish-notes/releases/tag/v0.13.1).

[Installation](https://github.com/StarWind97/dsh-fatfish-notes/blob/main/README.en.md#installation-and-upgrade) · [Illustrated guide](https://github.com/StarWind97/dsh-fatfish-notes/blob/main/docs/user-guide.en.md) · [Verification](https://github.com/StarWind97/dsh-fatfish-notes/blob/main/docs/releases/0.13.3/review.zh.md)
