---
title: TCP 状态机
primaryCategory: 计算机/基础/网络/运输与可靠性
categories:
  - path: 计算机/基础/网络/运输与可靠性
    reason: 围绕TCP 状态机解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# TCP 状态机

## 定义

[[计算机/基础/网络/TCP|TCP]] 用状态与事件的组合约束连接管理，如 LISTEN、SYN-SENT、ESTABLISHED、FIN-WAIT、CLOSE-WAIT 等。

## 工作原理

相同控制位在不同状态下可能触发不同处理；状态机帮助处理超时、同时关闭和异常复位。CLOSE-WAIT 表示已收到对方 FIN，但本地应用尚未完成自身关闭。

## 示例

服务器持续积累 CLOSE-WAIT，应检查应用为何没有结束本地连接，而不能直接归因于对方未发送 FIN。

## 用状态定位等待的是谁

通常主动关闭一方在发送 FIN 后进入 FIN-WAIT-1，FIN 被确认而对端还未关闭时进入 FIN-WAIT-2。先收到 FIN 的一方进入 CLOSE-WAIT，等本地应用关闭自己的发送方向后进入 LAST-ACK。排查时把 FIN、对应 ACK 和应用本地关闭的时间对齐。若双方都已主动关闭，还可能经过 CLOSING。[RFC 9293](https://www.rfc-editor.org/rfc/rfc9293)
