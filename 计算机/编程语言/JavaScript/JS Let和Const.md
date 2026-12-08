---
originalPath: Web/JavaScript/JS Let和Const.md
primaryCategory: 计算机/编程语言/JavaScript
categories:
  - path: 计算机/编程语言/JavaScript
    reason: >-
      核心学习对象为“JS Let和Const”，正文依据：“默认使用 const，只有当确实需要改变变量的值的时候才使用
      let。这是因为大部分的变量的值在初始化后不应再改变，而预料之外的变量的修改是很多 bug 的源头。 通过 var
      关键词声明的变量没有块作用域。”；据其实体与学习对象归入计算机/编程语言/JavaScript。
classificationStatus: confirmed
relations: []
tags:
  - 实体/JavaScript
---
## let和const

默认使用 const，只有当确实需要改变变量的值的时候才使用 let。这是因为大部分的变量的值在初始化后不应再改变，而预料之外的变量的修改是很多 bug 的源头。

```js
// bad
var foo = 'bar';

// good
let foo = 'bar';

// better
const foo = 'bar';
```

## 块作用域

- 通过 var 关键词声明的变量没有块作用域。

- 用 var 在普通块中声明的变量受最近函数体、模块或脚本规则约束，普通块本身不限制其范围。

- 浏览器传统脚本的顶层 var 一般可成为全局对象属性。ES 模块里的顶层 var 局限在模块。

- 允许在程序的任何位置使用 var 重新声明 JavaScript 变量

- 使用 let 关键字重新声明变量可以解决这个问题。

- 在块中重新声明变量不会重新声明块外的变量

- 在块作用域内使用 const 声明的变量与 let 变量相似。

- const 变量必须在声明时赋值

- 您可以更改、添加常量对象的属性，但是您无法重新为常量对象赋值

- 您可以更改常量数组的元素，但是您无法重新为常量数组赋值

## 提升

- 通过 var 声明的变量会提升到顶端。

您可以在声明变量之前就使用它：

```js
// 在声明之前，您可以使用 carName
var Name;
```

- let 的绑定在所属作用域开始时存在，但到声明执行前处于暂时性死区。

在声明 let 变量之前就使用它会导致 ReferenceError。

变量从块的开头一直处于“暂时死区”，直到声明为止：

- 通过 const 定义的变量不会被提升到顶端。

const 变量不能在声明之前使用

## 用遮蔽和对象修改各验证一次

在已有同名外层绑定的块中，读取块内声明前的 `let` 或 `const` 会抛出 `ReferenceError`。再用一个 const 对象对照修改字段与重新给变量赋值，前者可行，后者抛出 `TypeError`。
