---
title: IntServ 与 RSVP
primaryCategory: 计算机/基础/网络/音视频与QoS
categories:
  - path: 计算机/基础/网络/音视频与QoS
    reason: 围绕IntServ 与 RSVP解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# IntServ 与 RSVP

## 定义

综合服务 IntServ 按单个会话提供服务模型；RSVP 用于传达和维护路径上的资源预留请求。

## 工作原理

分类器、调度器、接纳控制和预留信令共同工作，路由器需要保存相应状态。精细控制的代价是每流状态与信令负担；RSVP 本身不是路由协议。

## 画出请求与预留的方向

发送方的 PATH 沿数据方向建立路径状态，接收方根据需要沿返回方向发送 RESV。沿途设备依据资源与策略处理请求，预留状态需要周期性刷新。路径改变后应核对新路径是否建立相应状态。信令是否到达与资源是否获批可以分别观测。[RFC 2205](https://www.rfc-editor.org/rfc/rfc2205)
