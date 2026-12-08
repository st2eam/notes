---
title: ZigBee 与低速传感网络
primaryCategory: 计算机/基础/网络/无线与移动
categories:
  - path: 计算机/基础/网络/无线与移动
    reason: 围绕ZigBee 与低速传感网络解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# ZigBee 与低速传感网络

## 定义

ZigBee 面向低速、低功耗的监测和控制，建立在 IEEE 802.15.4 等底层能力之上。

## 工作原理

以较低数据速率换取较小能耗与较低复杂度，可按相应角色组织多跳网络。它与承载高清视频的高速局域网目标不同。

## 应用：低功耗传感器

温度计隔一段时间上传少量读数，对峰值吞吐量要求低，却需要较长电池寿命。

## 从电池传感器追到网关

网络协调器负责形成网络。可转发的路由设备维持部分中继路径，休眠终端通常通过父设备交换数据，并按业务节奏唤醒。验证续航时记录发送周期、重试和唤醒时长。测试覆盖时分别检查与父设备的链路和逐跳经过的路由。[Connectivity Standards Alliance Zigbee 规范](https://csa-iot.org/wp-content/uploads/2023/04/05-3474-23-csg-zigbee-specification-compressed.pdf)
