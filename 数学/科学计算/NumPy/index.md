---
originalPath: Python/NumPy/index.md
primaryCategory: 数学/科学计算/NumPy
categories:
  - path: 数学/科学计算/NumPy
    reason: >-
      核心学习对象为“index”，正文依据：“NumPy 是用于处理数组的 python 库。
      它还拥有在线性代数、傅立叶变换和矩阵领域中工作的函数。”；据其实体与学习对象归入数学/科学计算/NumPy。
classificationStatus: confirmed
relations: []
tags:
  - 实体/NumPy
categoryOverview: 数学/科学计算/NumPy
---
## 什么是 NumPy？

NumPy 提供带形状和类型的多维数组（`ndarray`）及数组运算，还支持线性代数和傅立叶变换。

## 为何使用 NumPy？

数值数组适合批量处理同一类型的数据。普通列表可容纳不同类型的对象，更灵活。运行时间取决于元素数量、数据类型、临时数组和选用的运算，应在相同任务与输入规模下测量。

## 为什么 NumPy 比列表快？

典型数值数组每个元素具有相同的 `dtype`，许多循环可在底层执行。连续布局有利于访问相邻元素；转置或切片也可能形成非连续视图。检查 `shape`（轴长）、`strides`（沿轴移一步跨过的字节数）及 `dtype` 有助于理解访问成本。

## NumPy 用哪种语言编写？

NumPy 的 Python 接口调用包括 C 等语言实现的底层计算。用 Python 逐个处理元素与调用一个批量运算的表现可能不同。

## NumPy 源码

- [NumPy 源码](https://github.com/numpy/numpy)、[官方入门](https://numpy.org/doc/stable/user/absolute_beginners.html)及[视图和副本](https://numpy.org/doc/stable/user/basics.copies.html)。

## 分类导航

- 上级：[[数学/科学计算/index|数学/科学计算]]


## 分类成员

- [[数学/科学计算/NumPy/NumPy数据类型|NumPy数据类型]]
- [[数学/科学计算/NumPy/快速开始|快速开始]]

- [[计算机/编程语言/Python/index|Python]] · 交叉分类
