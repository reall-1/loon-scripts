# 每日签到与 Cookie

[签到订阅](https://raw.githubusercontent.com/reall-1/loon-scripts/main/apps/Checkin/Checkin.plugin) · [Cookie 订阅](https://raw.githubusercontent.com/reall-1/loon-scripts/main/apps/Checkin/Cookie.plugin)

- 签到合集只运行定时任务。切换时停用重复的旧定时任务。保留起点读书、QQ 音乐、小黑盒、一点万象、拼多多、WPS 共 6 项。
- 默认每天 11:30 汇总一次，可调整时间。任务静默执行。优先使用原通知明细，缺少明细时采用状态记录。旧记录附日期，尚未运行的显示暂无记录。没有战报网页或外部跳转。
- Cookie 合集只用于获取登录信息。需要获取凭证时开启整个插件和 MITM，收到保存提示后关闭插件。
- 登录数据保存在设备上，勿将实际凭证提交到仓库。

## 来源和更新

[签到图标](https://github.com/MaYIHEI/pin/blob/main/app/paperclip-checkin.png) 与 Cookie 图标来自 [MaYIHEI / pin](https://github.com/MaYIHEI/pin/blob/main/app/paperclip-cookie.png)，随各自的上游插件更新。

[MaYIHEI / Paperclip](https://github.com/MaYIHEI/paperclip) 提供 QQ 音乐、小黑盒、一点万象、拼多多的签到和 Cookie 规则，以及 WPS 的 Cookie 规则。[WPS 签到](../WPS/) 使用本仓库修复版。

[起点读书](https://github.com/Yuheng0101/X/tree/main/Tasks/QDReader) 来自 Yuheng0101。签到脚本增加通知合并逻辑。

## 自动更新

[每日同步记录](https://github.com/reall-1/loon-scripts/actions/workflows/checkin.yml) 计划每天北京时间 04:23 运行。Loon 刷新插件和脚本后使用更新。

| 来源 | 同步范围 |
| --- | --- |
| Paperclip | 4 项签到脚本同步至本仓库。每天重新提取所选定时任务、Cookie 规则和两个图标。 |
| WPS | 每天单独同步 [原脚本](https://github.com/MaYIHEI/paperclip/tree/main/app/wps)，保留本仓库用户 ID 精度修复并校验七天领奖逻辑。 |
| 起点读书 | 每天同步上游脚本和插件配置，保留通知合并。 |

通知汇总由本仓库维护。校验失败会保留对应的旧版并在运行记录中标红。WPS 独立发布。
