---
title: 浏览器存储
primaryCategory: 计算机/数据/浏览器存储
categories:
  - path: 计算机/数据/浏览器存储
    reason: 该笔记汇总分类的父级、子分类和成员，提供明确的知识层级入口。
categoryOverview: 计算机/数据/浏览器存储
classificationStatus: confirmed
relations: []
---
# 浏览器存储

计算机/数据/浏览器存储的分类入口。

## 分类导航

- 上级：[[计算机/数据/index|计算机/数据]]


## 分类成员

- [[计算机/数据/浏览器存储/IndexedDB|IndexedDB]]
- [[计算机/数据/浏览器存储/Dexie|Dexie]]

## 按离线数据需要决定读取顺序

先用 [[计算机/数据/浏览器存储/IndexedDB]] 确定对象仓库、索引和事务范围，再用 [[计算机/数据/浏览器存储/Dexie]] 看增加查询和界面订阅时的写法。只在本地保留的内容应考虑用户清理、浏览器回收与应用升级后的恢复。
