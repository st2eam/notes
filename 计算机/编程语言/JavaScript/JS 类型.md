---
originalPath: Web/JavaScript/JS 类型.md
primaryCategory: 计算机/编程语言/JavaScript
categories:
  - path: 计算机/编程语言/JavaScript
    reason: >-
      核心学习对象为“JS 类型”，正文依据：“在 JavaScript 中 有 5
      种不同的可以包含值的数据类型：”；据其实体与学习对象归入计算机/编程语言/JavaScript。
classificationStatus: confirmed
relations: []
tags:
  - 实体/JavaScript
---
## 类型

在 JavaScript 中

有 5 种不同的可以包含值的数据类型：

- string
- number
- boolean
- object
- function

有 6 种类型的对象：

- Object
- Date
- Array
- String
- Number
- Boolean

以及 2 种不能包含值的数据类型：

- null
- undefined

### constructor 属性

`constructor` 属性返回所有 JavaScript 变量的构造函数。

```js
"Bill".constructor                // 返回 function String()  {[native code]}
(3.14).constructor                // 返回 function Number()  {[native code]}
false.constructor                 // 返回 function Boolean() {[native code]}
[1,2,3,4].constructor             // 返回 function Array()   {[native code]}
{name:'Bill',age:19}.constructor  // 返回 function Object()  {[native code]}
new Date().constructor            // 返回 function Date()    {[native code]}
function () {}.constructor        // 返回 function Function(){[native code]}
```

## 类型转换

JavaScript 类型转换表

下表中列出了将不同 JavaScript 值转换为数字、字符串和布尔的结果：

|原始值| 转换为数字 |转换为字符串| 转换为逻辑|
|---|---|---|---|
|false |0 |"false" |false|
|true |1 |"true" |true|
|0| 0 |"0" |false|
|1 |1 |"1" |true|
|"0" |0 |"0" |true|
|"000" |0 |"000" |true|
|"1"| 1 |"1" |true|
|NaN| NaN |"NaN" |false|
|Infinity| Infinity |"Infinity" |true|
|-Infinity| -Infinity |"-Infinity" |true|
|"" |0 |"" |false|
|"20" |20 |"20" |true|
|"twenty"| NaN |"twenty" |true|
|[ ] |0 |"" |true|
|[20] |20 |"20" |true|
|[10,20] |NaN |"10,20" |true|
|["twenty"]| NaN |"twenty" |true|
|["ten","twenty"]| NaN |"ten,twenty" |true|
|`function(){}`| NaN |"`function(){}`" |true|
|{ }| NaN |"[object Object]" |true|
|null| 0 |"null" |false|
|undefined| NaN |"undefined" |false|

## 用七种原始类型校准旧表

JavaScript 原始类型是 undefined、null、boolean、number、bigint、string、symbol，另有 object。旧表按 typeof 的显示结果与案例分组，参照时需区分两套口径。`typeof null` 为 "object"，`typeof (() => {})` 为 "function"，`typeof []` 也是 "object"。判断数组使用 Array.isArray。constructor 一般能从原型链继承或被重写，不能当通用的类型判定。
