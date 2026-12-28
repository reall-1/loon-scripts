# 每日签到合集

[打开 Loon 订阅文件](https://raw.githubusercontent.com/reall-1/loon-scripts/main/apps/Checkin/Checkin.plugin)

使用稳定的 main 分支地址，后续版本沿用同一入口。插件只编排任务，实际脚本由下方列出的仓库提供。

## 切换方式

1. 先停用原 Paperclip 签到合集、WPS、中国移动和起点读书的独立定时任务，避免重复运行。保留原有脚本存储。
2. 导入合集并核对任务开关。各项目可独立停用。QQ 音乐的三个定时任务共用一个开关。
3. 已有登录状态能否复用取决于上游脚本使用的存储键。起点和中国移动的登录信息获取默认关闭，需要更新时再单独开启。其他 Paperclip 项目沿用原项目的凭证获取方式。请勿把凭证写入公开仓库。
4. 默认 11:30 汇总 Paperclip 和 WPS 的最近结果。汇总之后才执行的任务不会立即反映在当天通知里。起点与中国移动各自通知。

## 每日计划

按设备本地时间运行。具体奖励和任务是否可用由对应服务决定。

| 项目 | 默认时间 | 脚本来源 |
| --- | --- | --- |
| 起点读书 | 02:11 | Yuheng0101 |
| 途虎养车 | 07:17 | Paperclip |
| QQ 音乐 | 07:30 日常任务，09:00–10:59 每分钟检查金币，00、08、12、16、20、22 点的第 5 分钟检查红包雨 | Paperclip |
| 中国移动 | 08:05 | 本仓库适配版 |
| 小米商城 | 08:15 | Paperclip |
| 小黑盒 | 08:20 | Paperclip |
| 一点万象 | 08:37 | Paperclip |
| 拼多多 | 08:40 | Paperclip |
| AgentRouter | 09:00 | Paperclip |
| 万达电影 | 09:20 | Paperclip |
| WPS | 10:00 | 本仓库修复版 |

## 作者与引用

- [MaYIHEI / Paperclip](https://github.com/MaYIHEI/paperclip/tree/main/loon/paperclip-checkin) 提供八项任务、汇总通知与战报。合集从原版配置筛选任务，脚本直接引用上游 main 分支。[配套凭证获取说明](https://github.com/MaYIHEI/paperclip/tree/main/loon/paperclip-cookie) · [图标来源](https://github.com/MaYIHEI/pin)
- [Yuheng0101 / X](https://github.com/Yuheng0101/X/tree/main/Tasks/QDReader) 提供起点读书签到与参数配置，直接引用上游脚本。
- [MaYIHEI / WPS](https://github.com/MaYIHEI/paperclip/tree/main/app/wps) 为原作者项目。此处调用[本仓库修复版](../WPS/wps.js)，仅保留一份定时任务。
- [ZenMoFiShi / Qx](https://github.com/ZenMoFiShi/Qx/blob/main/cmcc_sign.js) 为中国移动原脚本。此处调用[本仓库 Loon 适配版](../CMCC/cmcc_sign.js)，不同时执行 Paperclip 的中国移动任务。

本仓库负责筛选、去重和 Loon 配置整合。上游脚本更新后行为可能变化，导入前可通过 [Checkin.plugin](Checkin.plugin) 查看完整引用。
