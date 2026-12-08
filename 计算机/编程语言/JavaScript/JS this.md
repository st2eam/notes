---
originalPath: Web/JavaScript/JS this.md
primaryCategory: 计算机/编程语言/JavaScript
categories:
  - path: 计算机/编程语言/JavaScript
    reason: >-
      核心学习对象为“JS this”，正文依据：“在对象方法中，this 指的是此方法的“拥有者”。 在单独使用时，拥有者是全局对象，因此 this
      指的是全局对象。”；据其实体与学习对象归入计算机/编程语言/JavaScript。
classificationStatus: confirmed
relations: []
tags:
  - 实体/JavaScript
---
### 方法中的 this

在对象方法中，用 `obj.method()` 调用普通函数时，this 取这次调用中的接收者 obj。

### 单独的 this

浏览器传统脚本的顶层 this 是全局 this，ES 模块的顶层 this 是 undefined。

在浏览器窗口中，全局对象是 [object Window]

### 函数中的 this（默认）

普通函数裸调用时，严格函数收到 undefined。非严格普通函数会将这种默认接收者转换为所在 Realm 的全局 this。

### 函数中的 this（严格模式）

JavaScript 严格模式不允许默认绑定。

因此，在函数中使用时，在严格模式下，this 是未定义的（undefined）。

### 事件处理程序中的 this

在 HTML 事件处理程序中，this 指的是接收此事件的 HTML 元素

```html
<button onclick="this.style.display='none'">
  点击来删除按钮
</button>
```

### 对象方法绑定

this 是 person 对象（person 对象是该函数的“拥有者”）

显式函数绑定
call() 和 apply() 方法是预定义的 JavaScript 方法。

它们都可以用于将另一个对象作为参数调用对象方法。

您可以在本教程后面阅读有关 call() 和 apply() 的更多内容。

在下面的例子中，当使用 person2 作为参数调用 person1.fullName 时，this 将引用 person2，即使它是 person1 的方法：

实例

```js
var person1 = {
  fullName: function() {
    return this.firstName + " " + this.lastName;
  }
}
var person2 = {
  firstName:"Bill",
  lastName: "Gates",
}
person1.fullName.call(person2);  // 会返回 "Bill Gates"
```

## 用同一个函数观察三种调用

先调用 `obj.method()`，再取出 `const fn = obj.method` 单独调用，最后执行 `fn.call(obj)`。用严格普通函数可清楚对照第一次和第三次接收 obj、第二次接收 undefined。箭头函数引用定义时可见的外层 this。
