---
originalPath: Tools/Hosts与DNS.md
primaryCategory: 计算机/基础/网络
categories:
  - path: 计算机/基础/网络
    reason: >-
      核心学习对象为“Hosts与DNS”，正文依据：“通过该网站来查询https://www.ipaddress.com/
      以下网址的ip地址”；据其实体与学习对象归入计算机/基础/网络。
classificationStatus: confirmed
relations: []
tags: []
---
## 修改 Hosts 解决 Github 访问失败的问题

本节是旧排障记录，其中列出的地址和域名用于还原当时的做法。服务提供方可变更地址、区域调度和服务端点，实际诊断应先查看当前系统解析结果及服务状态。未经验证的固定地址会使系统长期使用过期的解析映射。

通过该网站来查询
[https://www.ipaddress.com/](https://www.ipaddress.com/)

以下网址的ip地址

```shell
github.com
assets-cdn.github.com
github.global.ssl.fastly.net
```

将得到的地址写入Hosts里

```shell
140.82.113.3 github.com
185.199.108.153 assets-cdn.github.com
151.101.193.194 github.global.ssl.fastly.net
```

旧浏览器页面的这两个操作针对连接池。DNS 缓存和连接池属于不同层，操作入口和是否存在随浏览器版本改变。应分别核对系统名称解析、浏览器名称解析以及是否复用了已建立的连接。

[edge://net-internals/#sockets](edge://net-internals/#sockets)  
[chrome://net-internals/#sockets](chrome://net-internals/#sockets)  

## [阿里云公共DNS](https://alidns.com/)

```shell
223.5.5.5

223.6.6.6
```

## 从本机覆盖到实际使用的地址

可用保留域名在本地演示：先检查系统解析得到的值，再比较 DNS 查询工具直接发送请求得到的值。系统查询可能遵循 hosts 和本机解析配置，直接 DNS 工具通常绕开这部分。清理实验映射后重测，确认恢复正常解析。若浏览器使用独立解析或代理，还要看它最终的连接目标。
