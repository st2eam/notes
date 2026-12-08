---
title: RTP
aliases:
  - 实时运输协议
primaryCategory: 计算机/基础/网络/音视频与QoS
categories:
  - path: 计算机/基础/网络/音视频与QoS
    reason: 围绕RTP解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# RTP

## 定义

实时运输协议 RTP 为媒体分组增加序号、时间戳和载荷类型等信息，通常运行在 [[计算机/基础/网络/UDP|UDP]] 之上。

## 工作原理

序号帮助识别丢失与乱序，时间戳表达采样时刻和播放关系，载荷类型说明相应编码解释。RTP 本身不预留带宽，也不保证按时或可靠到达。

## 相关概念

[[计算机/基础/网络/UDP|UDP]]、[[计算机/基础/网络/服务质量QoS|服务质量QoS]]。

## 用 20 ms 音频算时间戳

在 RTP 时钟速率为 48 kHz 的音频流里，20 ms 对应 960 个时钟单位。相邻两个包的 RTP 序号通常加一，时间戳之差反映对应媒体时刻。不同源先用 SSRC 区分，时钟速率应按载荷格式和会话协商理解。需要与另一媒体流同步时，再结合 RTCP 发送报告。[RFC 3550](https://www.rfc-editor.org/rfc/rfc3550)
