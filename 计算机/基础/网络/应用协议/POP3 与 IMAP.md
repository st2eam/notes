---
title: POP3 与 IMAP
primaryCategory: 计算机/基础/网络/应用协议
categories:
  - path: 计算机/基础/网络/应用协议
    reason: 围绕POP3 与 IMAP解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# POP3 与 IMAP

## 定义

POP3 侧重把邮箱中的邮件取到客户；IMAP 允许客户管理和同步服务器上的邮件及文件夹状态。

## 工作原理

读取与投递是不同任务，不能用 POP3 或 IMAP 代替 [[计算机/基础/网络/应用协议/SMTP|SMTP]] 的服务器间发送功能。POP3 是否保留副本可由配置影响，不能直接理解为取信必然删除。

## 示例

手机读过的邮件需要在电脑上同步为已读，IMAP 的服务器状态模型更贴合这一需求。

## 从两台设备复核服务器状态

IMAP 客户端可修改服务器上的已读标志，另一设备刷新后看到相应状态。用 IMAP UID 匹配邮件，还需处在同一邮箱且 UIDVALIDITY 未改。POP3 客户端若发出删除命令，通常先作标记，之后正常进入更新阶段才真正删除。[RFC 1939](https://www.rfc-editor.org/rfc/rfc1939) · [RFC 9051](https://www.rfc-editor.org/rfc/rfc9051)
