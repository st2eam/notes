---
originalPath: Web/JavaScript/JS 循环.md
primaryCategory: 计算机/编程语言/JavaScript
categories:
  - path: 计算机/编程语言/JavaScript
    reason: >-
      核心学习对象为“JS 循环”，正文依据：“JavaScript 支持不同类型的循环： for -
      多次遍历代码块”；据其实体与学习对象归入计算机/编程语言/JavaScript。
classificationStatus: confirmed
relations: []
tags:
  - 实体/JavaScript
---
## 循环

JavaScript 支持不同类型的循环：

- for - 多次遍历代码块

- for/in - 遍历对象属性

- while - 当指定条件为 true 时循环一段代码块

- do/while - 当指定条件为 true 时循环一段代码块

- for of 语句循环遍历可迭代对象的值

break 语句“跳出”循环。

continue 语句“跳过”循环中的一个迭代。

### for of

for...of 循环可以使用的范围包括：

1. 数组
2. Set
3. Map
4. 类数组对象，如 arguments 对象、DOM NodeList 对象
5. Generator 对象
6. 字符串

## 对照属性名和元素值

对数组使用 for...of 得到元素值。for...in 枚举可枚举的字符串属性名，还可能读到继承项，且索引以字符串形式出现。普通对象可用 `Object.entries(obj)` 转为自身可枚举字符串键值对，断言不会遍历样例中的继承属性。
