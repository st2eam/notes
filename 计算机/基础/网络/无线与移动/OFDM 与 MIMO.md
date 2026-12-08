---
title: OFDM 与 MIMO
primaryCategory: 计算机/基础/网络/无线与移动
categories:
  - path: 计算机/基础/网络/无线与移动
    reason: 围绕OFDM 与 MIMO解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# OFDM 与 MIMO

## 定义

OFDM 用多个正交子载波组织数据传输；MIMO 利用多个发送和接收天线进行空间处理。

## 工作原理

OFDM 便于应对频率选择性信道，MIMO 可用于提高可靠性或传送多个空间数据流。实际收益依赖信道、天线与收发双方能力，不等于天线数量简单乘以速率。

## 两个维度分别核对

OFDM 把信号分布到多个子载波，接收端处理不同频点上的信道变化。循环前缀或其它保护结构仍会消耗符号时间。MIMO 发送两条空间流时，接收端必须能区分它们，天线可用数量、信道和配置共同决定实际空间流数。
