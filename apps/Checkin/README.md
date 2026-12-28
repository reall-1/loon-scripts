# 每日签到与 Cookie

[签到订阅](https://raw.githubusercontent.com/reall-1/loon-scripts/main/apps/Checkin/Checkin.plugin) · [Cookie 订阅](https://raw.githubusercontent.com/reall-1/loon-scripts/main/apps/Checkin/Cookie.plugin)

- 签到合集只运行定时任务。切换时停用重复的旧定时任务。默认开启 11 项，什么值得买默认关闭。起点、移动、什么值得买的时间和原有选项分别保留。
- 默认每天 11:30 汇总一次，可调整时间。关闭统一通知后恢复各自通知。优先使用原通知明细，缺少明细时采用状态记录。旧记录附日期，尚未运行的显示暂无记录。没有战报网页或外部跳转。
- Cookie 合集只用于获取登录信息。需要获取凭证时开启整个插件和 MITM，收到保存提示后关闭插件。AgentRouter 沿用原账号配置，无抓取规则。
- 登录数据保存在设备上，勿将实际凭证提交到仓库。

## 来源和更新

[签到图标](https://github.com/MaYIHEI/pin/blob/main/app/paperclip-checkin.png) 与 Cookie 图标来自 [MaYIHEI / pin](https://github.com/MaYIHEI/pin/blob/main/app/paperclip-cookie.png)，随各自的上游插件更新。

[MaYIHEI / Paperclip](https://github.com/MaYIHEI/paperclip) 提供途虎养车、QQ 音乐、小米商城、小黑盒、一点万象、拼多多、万达电影、AgentRouter 的签到和适用的 Cookie 规则，以及 WPS 的 Cookie 规则。[WPS 签到](../WPS/) 使用本仓库修复版。

[起点读书](https://github.com/Yuheng0101/X/tree/main/Tasks/QDReader) 来自 Yuheng0101。[中国移动](../CMCC/) 基于 [ZenMoFiShi](https://github.com/ZenMoFiShi/Qx)，[什么值得买](../SMZDM/) 基于 [Cat-zaizai](https://github.com/Cat-zaizai/ZaiZaiCat-Checkin)。这三项的签到脚本在原脚本前增加通知合并逻辑。

[自动同步](https://github.com/reall-1/loon-scripts/actions/workflows/checkin.yml) 每天北京时间 04:23 检查上游配置和起点脚本。直连脚本在 Loon 刷新时更新。移动、什么值得买读取本仓库同步版，WPS 每日同步 [MaYIHEI 原脚本](https://github.com/MaYIHEI/paperclip/tree/main/app/wps)，保留本仓库的用户 ID 精度修复，并校验七天大奖领取逻辑。若上游改动使补丁无法匹配，停止发布并保留原脚本。校验失败保留上一版。
