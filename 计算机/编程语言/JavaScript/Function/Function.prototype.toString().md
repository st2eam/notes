---
originalPath: Web/JavaScript/Function/Function.prototype.toString().md
primaryCategory: 计算机/编程语言/JavaScript
categories:
  - path: 计算机/编程语言/JavaScript
    reason: 正文为空或仅为占位内容；依据标题“Function.prototype.toString()”暂归此类，待补充正文后复核。
classificationStatus: provisional
relations: []
tags:
  - 实体/JavaScript
---
# Function.prototype.toString()

## 区分源码文本和运行时状态

在运行时保留源码的情况下，普通用户定义函数的字符串表示包含原有空格和注释。内置函数和绑定函数通常只提供带 `[native code]` 的表示。输出不会包含闭包捕获的值，也无法据此恢复原来的运行环境。调试时同时记录函数名、调用参数和必要的运行时状态。
