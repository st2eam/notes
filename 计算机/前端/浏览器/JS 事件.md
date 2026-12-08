---
originalPath: Web/JavaScript/JS 事件.md
primaryCategory: 计算机/前端/浏览器
categories:
  - path: 计算机/前端/浏览器
    reason: 核心学习对象为“JS 事件”，正文依据：“下面是一些常见的 HTML 事件： 事件”；据其实体与学习对象归入计算机/前端/浏览器。
classificationStatus: confirmed
relations: []
tags: []
---
### 常见的 HTML 事件

下面是一些常见的 HTML 事件：

| 事件          | 描述                |
| ----------- | ----------------- |
| onchange    | HTML 元素已被改变       |
| onclick     | 用户点击了 HTML 元素     |
| onmouseover | 用户把鼠标移动到 HTML 元素上 |
| onmouseout  | 用户把鼠标移开 HTML 元素   |
| onkeydown   | 用户按下键盘按键          |
| onload      | 浏览器已经完成页面加载       |

更完整的列表：[W3School JavaScript 参考手册 HTML DOM 事件。](https://www.w3school.com.cn/jsref/dom_obj_event.asp)

## 观察 target、currentTarget 和事件顺序

让按钮位于带监听器的父元素中，分别点击按钮与其内文字，记录 target 和 currentTarget。再在两层注册捕获与冒泡处理器，核对执行顺序。取消默认动作前确认事件可取消，停止传播则单独核对父级监听器是否收到事件。
