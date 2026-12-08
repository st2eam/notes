---
title: 标准与 RFC
primaryCategory: 计算机/基础/网络/体系与性能
categories:
  - path: 计算机/基础/网络/体系与性能
    reason: 围绕标准与 RFC解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# 标准与 RFC

## 定义

RFC 是互联网技术文档系列，IETF 通过开放讨论与技术审查推动协议规范。

## 工作原理

RFC 既包含标准轨道文档，也包含实验性、信息性等文档；“有 RFC 编号”不等于“已成为互联网标准”。互操作依赖双方遵循一致规范。

## 怎样顺着规范沿革找现行文档

先在 RFC Editor 页面检查文档类别，再查 Obsoletes、Updates 和 Errata 记录。这个顺序可以区分取代全文、补充某部分和对错误的修正。例如查 TCP 基础规范时可从 RFC 9293 读起，再按具体问题查看拥塞控制或扩展的专门文档。核验实现时应注明采用的版本。[RFC 9293](https://www.rfc-editor.org/rfc/rfc9293) · [RFC 6410](https://www.rfc-editor.org/rfc/rfc6410)
