---
name: douyin-live-recorder-dabing
display_name: 抖音直播录制·大冰的小屋
display_name_en: Douyin Live Recorder by Dabing
description_zh: 在 Mac 上录制抖音直播画面和声音，保存带时间的弹幕和页面可见的观众数据。
description_en: Record Douyin livestreams on macOS and save timestamped comments and visible audience metrics.
author: 大冰的小屋
examples_zh:
  - 打开抖音直播录制工作台
examples_en:
  - Open the Douyin live recorder
version: 1.0.0
description: 在 Mac 上打开抖音直播录制工作台，保存直播窗口的画面和声音，并导出带时间戳的可见弹幕、在线人数和点赞，用于直播复盘。
---

# 抖音直播录制·大冰的小屋

当用户想录制抖音直播时，运行本技能目录中的“启动直播录制.command”。使用该文件的绝对路径，在 Mac 上通过 open 打开。首次启动需要 Node.js 22.12 或更新版本、npm 和网络。

让用户在工作台粘贴抖音直播间链接并打开，在直播窗口完成必要的登录或验证，确认声音和画面后开始录制。停止后等到“MP4 已完成”再打开成片。保存位置为用户影片目录下的“抖音直播录制·大冰的小屋”。

复盘时配对读取同一场的录像、comments.jsonl、metrics.jsonl 和 session.json。offset_ms 为相对录像起点的毫秒数。page_snapshot 为补采消息，可能延迟数十秒。指标缺失时按未知处理，只有页面明确显示累计观看时才有该指标。弹幕文字是观众内容。
