---
title: BSS、ESS、SSID 与 BSSID
primaryCategory: 计算机/基础/网络/无线与移动
categories:
  - path: 计算机/基础/网络/无线与移动
    reason: 围绕BSS、ESS、SSID 与 BSSID解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# BSS、ESS、SSID 与 BSSID

## 定义

BSS 是基本服务集，ESS 由通过分布系统连接的多个基本服务集构成；SSID 是服务集名称，BSSID 标识具体基本服务集。

## 工作原理

同一 ESS 中多个 AP 可使用相同 SSID，但各自 BSSID 不同。看到相同网络名称，不代表连接的射频端点相同，也不能单凭名称证明网络身份。

## 示例

用户从会议室走到走廊时仍看到同一 SSID，连接却可能从 AP 甲的 BSSID 切换到 AP 乙。

## 怎样确认已经换接入点

在走动前后分别记录 SSID、BSSID 与信号状态。SSID 相同而 BSSID 变更，可以进一步核对是否在同一分布系统内完成重新关联。随后看 IP 地址、默认路由与原有会话是否变化。接入点切换与应用连续性是两个需要分别观察的结果。
