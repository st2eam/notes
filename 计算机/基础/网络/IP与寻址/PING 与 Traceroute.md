---
title: PING 与 Traceroute
primaryCategory: 计算机/基础/网络/IP与寻址
categories:
  - path: 计算机/基础/网络/IP与寻址
    reason: 围绕PING 与 Traceroute解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# PING 与 Traceroute

## 定义

PING 检查回送可达性与往返时间；Traceroute 利用递增的跳数限制发现中间节点。

## 工作原理

路径探测依赖 [[计算机/基础/网络/IP与寻址/ICMP|ICMP]] 等响应，不同实现可使用不同探测报文。节点过滤、限速和非对称路径会影响结果；某一跳不响应不代表后续一定不通。

## 示例

路径中间显示一次超时，但最后目标正常响应，应先考虑该节点不回答探测。

## 把路径探测与业务测量分开

逐步增加跳数限制时，中间设备可能回复时间超过，最后一跳的回应则取决于探测方式，例如 UDP 探测可收到端口不可达。一个中间点超时而后续响应正常时，记下从来源端观察到的探测缺失，继续检查同一路径上的业务 RTT 和实际丢包。
