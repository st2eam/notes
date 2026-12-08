---
originalPath: Web/JavaScript/Function/Function.prototype.bind().md
primaryCategory: 计算机/编程语言/JavaScript
categories:
  - path: 计算机/编程语言/JavaScript
    reason: 正文为空或仅为占位内容；依据标题“Function.prototype.bind()”暂归此类，待补充正文后复核。
classificationStatus: provisional
relations: []
tags:
  - 实体/JavaScript
---
# Function.prototype.bind()

## 绑定接收者与预设参数

设 `function add(x) { return this.base + x }`，`const fn = add.bind({ base: 2 }, 3)` 后，`fn()` 返回 `5`。每次 bind 都返回新函数，注册和移除事件监听时要保存同一个绑定结果。可构造的目标函数经绑定后用 `new` 调用会使用新实例作为 this，预设参数仍然有效。
