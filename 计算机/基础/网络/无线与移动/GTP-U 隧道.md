---
title: GTP-U 隧道
primaryCategory: 计算机/基础/网络/无线与移动
categories:
  - path: 计算机/基础/网络/无线与移动
    reason: 围绕GTP-U 隧道解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# GTP-U 隧道

## 定义

GTP-U 在蜂窝承载网络中封装用户 [[计算机/基础/网络/IP协议|IP]] 分组，以隧道端点标识 TEID 区分相应承载上下文。

## 工作原理

内层保留用户与外部服务器的地址，外层使用 eNB、S-GW、P-GW 等隧道端点地址。接入位置变化时可更新隧道映射，不要求外部互联网随每次小区切换重新学习用户的物理位置。

## 示例

UE 保持业务 IP 关系，核心网改将下行分组送入通向新 eNB 的隧道。

## 从一份用户数据看两组端点

常见 LTE 路径中，eNB 与 S-GW 之间有一段用户面隧道，S-GW 到 P-GW 还有另一段。内层是 UE 与业务端点间的信息，外层用于抵达当前隧道端点。解读 TEID 时同时记录接收端点和报文方向。切换时需要检查受影响的是哪一段与哪个承载。[3GPP TS 29.281](https://www.3gpp.org/dynareport/29281.htm)
