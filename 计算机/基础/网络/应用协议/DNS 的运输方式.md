---
title: DNS 的运输方式
primaryCategory: 计算机/基础/网络/应用协议
categories:
  - path: 计算机/基础/网络/应用协议
    reason: 围绕DNS 的运输方式解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# DNS 的运输方式

## 定义

[[计算机/基础/网络/域名系统DNS|DNS]] 查询与响应可以通过 [[计算机/基础/网络/UDP|UDP]] 或 [[计算机/基础/网络/TCP|TCP]] 运输，常用服务端口为 53。

## 工作原理

普通小型查询常用 UDP；当响应截断或进行相应区域传送等操作时会使用 TCP。不能把 DNS 记成“只使用 UDP”，也不能把 UDP 的报文长度与所有 DNS 扩展能力混为一谈。

## 示例

允许 UDP 53 而封锁 TCP 53，可能让一部分名称查询成功、另一部分失败。

## 先核对响应是否截断

小查询可先用 UDP。响应出现 TC 截断标志时，解析器可通过 TCP 重新查询。EDNS 能声明可接收的 UDP 消息大小，仍受路径和配置限制。若客户端用 DoH，请求经 HTTPS 交给解析服务，服务向其他 DNS 服务器采用何种运输还要分别确认。[RFC 6891](https://www.rfc-editor.org/rfc/rfc6891) · [RFC 7766](https://www.rfc-editor.org/rfc/rfc7766) · [RFC 8484](https://www.rfc-editor.org/rfc/rfc8484)
