---
title: DiffServ
primaryCategory: 计算机/基础/网络/音视频与QoS
categories:
  - path: 计算机/基础/网络/音视频与QoS
    reason: 围绕DiffServ解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# DiffServ

## 定义

区分服务 DiffServ 把业务归入不同类别，以每跳行为提供差异化转发。

## 工作原理

边界节点分类、标记和管制，内部节点按 DSCP 等类别处理，减少逐流管理负担。EF、AF 等定义不同处理目标；分类转发仍需容量规划，不能保证超出物理能力的服务。

## 沿同一个分组核对服务类别

入口按业务规则分类并设置或检查 DSCP。进入各设备后，要确认该值在当地映射到哪个队列、调度和丢弃策略。跨越管理域时，标记可能被保留、重新映射或清除。入口显示已标记，只说明该设备对报文做了分类。[RFC 2475](https://www.rfc-editor.org/rfc/rfc2475)
