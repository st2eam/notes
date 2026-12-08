---
originalPath: Web/CSS/CSS变量.md
primaryCategory: 计算机/前端/CSS
categories:
  - path: 计算机/前端/CSS
    reason: >-
      核心学习对象为“CSS变量”，正文依据：“CSS 变量可以访问 DOM，这意味着您可以创建具有局部或全局范围的变量，使用 JavaScript
      来修改变量，以及基于媒体查询来修改变量。 var() 函数用于插入 CSS 变量的值。”；据其实体与学习对象归入计算机/前端/CSS。
classificationStatus: confirmed
relations: []
tags:
  - 实体/CSS
---
### CSS变量

CSS 自定义属性通过选择器参与层叠，可在媒体查询中覆盖，也可以用 JavaScript 设置或读取。

### var() 函数的语法

var() 函数用于插入 CSS 变量的值。

```
var(name, value)
```

| 值     | 描述                    |
| ----- | --------------------- |
| name  | 必需。变量名（以两条破折号（--）开头）。 |
| value | 可选。回退值（在未找到变量时使用）。    |

### var() 如何工作

首先：CSS 变量可以有全局或局部作用域。

声明在 :root 上的自定义属性通常可被后代继承。组件根部的声明也可传给后代，同名值仍按层叠决定。

如需创建具有全局作用域的变量，请在 :root 选择器中声明它。 :root 选择器匹配文档的根元素。

如需创建具有局部作用域的变量，请在将要使用它的选择器中声明它。

```css
:root {
  --blue: #1e90ff;
  --white: #ffffff;
}

body { background-color: var(--blue); }

h2 { border-bottom: 2px solid var(--blue); }

.container {
  color: var(--blue);
  background-color: var(--white);
  padding: 15px;
}

button {
  background-color: var(--white);
  color: var(--blue);
  border: 1px solid var(--blue);
  padding: 5px;
}
```

使用 var() 有如下优势：

- 使代码更易于阅读（更容易理解）
- 使修改颜色值更加容易

### 使用 JavaScript 更改变量

```js
<script>
// 获取根元素
var r = document.querySelector(':root');

// 创建获取变量值的函数
function myFunction_get() {
  // Get the styles (properties and values) for the root
  var rs = getComputedStyle(r);
  // Alert the value of the --blue variable
  alert("The value of --blue is: " + rs.getPropertyValue('--blue'));
}

// 创建设置变量值的函数
function myFunction_set() {
  // Set the value of variable --blue to another value (in this case "lightblue")
  r.style.setProperty('--blue', 'lightblue');
}
</script>
```

## 用两个组件验证继承和回退

可在 :root 定义共享色值，再只给其中一个组件覆盖色值，核对两个后代各自继承到的结果。普通自定义属性缺失时可用 `var(--accent, blue)` 回退。若 `--accent` 存在且取值为 `20px`，把它代入 color 会在计算值时无效，不能期待 var 自动选用 blue。
