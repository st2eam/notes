---
originalPath: Web/JavaScript/Function/Function.prototype.call().md
primaryCategory: 计算机/编程语言/JavaScript
categories:
  - path: 计算机/编程语言/JavaScript
    reason: 正文为空或仅为占位内容；依据标题“Function.prototype.call()”暂归此类，待补充正文后复核。
classificationStatus: provisional
relations: []
tags:
  - 实体/JavaScript
---
# Function.prototype.call()

## 逐项传递参数

`function format(prefix) { return prefix + this.name }` 可以通过 `format.call({ name: "Ada" }, "Hi ")` 返回 `"Hi Ada"`。call 逐项传入实参。已有类数组时可用 apply。接收者也必须满足方法自己的要求，例如 Map 的实例方法期望可用的 Map 接收者。箭头函数会沿用外层的 this。
