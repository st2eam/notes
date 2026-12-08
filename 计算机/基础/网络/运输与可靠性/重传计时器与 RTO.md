---
title: 重传计时器与 RTO
primaryCategory: 计算机/基础/网络/运输与可靠性
categories:
  - path: 计算机/基础/网络/运输与可靠性
    reason: 围绕重传计时器与 RTO解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# 重传计时器与 RTO

## 定义

RTO 是等待确认后触发重传的超时阈值，根据 RTT 估计及其变化调整。

## 工作原理

过短会产生无谓重传，过长会延迟丢失恢复。常用平滑 RTT 与偏差估计共同决定 RTO；重传会让确认对应哪次发送难以判断，因此 Karn 方法通常不采用存在重传歧义的 RTT 样本，超时后还会退避。

## 用一个首样本算 RTO

按 RFC 6298，若首次无歧义 RTT 样本为 100 ms，平滑 RTT 初值为 100 ms，RTT 偏差初值为 50 ms。若时钟粒度不超过 200 ms，原始阈值为 100 + 4×50 = 300 ms。该 RFC 建议低于 1 s 时上调到 1 s，实际系统可能采用不同细节。超时重新发送后还要对当前超时值执行退避。[RFC 6298](https://www.rfc-editor.org/rfc/rfc6298)
