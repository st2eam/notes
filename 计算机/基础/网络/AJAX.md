---
originalPath: Web/JavaScript/Ajax/AJAX.md
primaryCategory: 计算机/基础/网络
categories:
  - path: 计算机/基础/网络
    reason: >-
      核心学习对象为“AJAX”，正文依据：“AJAX = Asynchronous JavaScript And XML. AJAX
      仅仅组合了：”；据其实体与学习对象归入计算机/基础/网络。
classificationStatus: confirmed
relations:
  - target: 计算机/基础/网络/WebSocket/index.md
    type: similar
    label: 主题对照
    reason: 共同处理浏览器与服务端通信；AJAX 请求响应与 WebSocket 双向长连接的通信模型不同。
    evidence: >-
      源笔记：AJAX = Asynchronous JavaScript And XML. AJAX 仅仅组合了：；目标笔记：WebSocket 是
      HTML5 开始提供的一种在单个 TCP 连接上进行全双工通讯的协议。 WebSocket
      使得客户端和服务器之间的数据交换变得更加简单，允许服务端主动向客户端推送数据。在 WebSocket API
      中，浏览器和服务器只需要完成一次握手，两者之间就直接可以创建持久性的连接，并进行双向数据传输。
    status: inferred
tags: []
---
## 什么是 AJAX？

AJAX = Asynchronous JavaScript And XML.

早期教程中的 AJAX 示例组合了：

- 浏览器内建的 XMLHttpRequest 对象（从 web 服务器请求数据）
- JavaScript 和 HTML DOM（显示或使用数据）

### AJAX如何工作

- 网页中发生一个事件（页面加载、按钮点击）
- 由 JavaScript 创建 XMLHttpRequest 对象
- XMLHttpRequest 对象向 web 服务器发送请求
- 服务器处理该请求
- 服务器将响应发送回网页
- 由 JavaScript 读取响应
- 由 JavaScript 执行正确的动作（比如更新页面）

### Ajax 的核心是 XMLHttpRequest 对象

`XMLHttpRequest` 对象用于同幕后服务器交换数据。这意味着可以更新网页的部分，而不需要重新加载整个页面。

```js
variable = new XMLHttpRequest();
```

老版本的 Internet Explorer（IE5 和 IE6）使用 ActiveX 对象：

```js
variable = new ActiveXObject("Microsoft.XMLHTTP");
```

用下面这个

```js
var xhttp;
if (window.XMLHttpRequest) {
    xhttp = new XMLHttpRequest();
    } else {
    // code for IE6, IE5
     xhttp = new ActiveXObject("Microsoft.XMLHTTP");
}
```

### 跨域访问

浏览器的同源规则按方案、主机和端口判断来源。跨源读取响应可由服务端配置 CORS。浏览器是否预检、是否允许发送凭据及脚本能否读取响应，还要结合请求的具体条件。HTTP 状态与业务权限仍由服务器独立判断。[MDN CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

AJAX 的名称保留了 XML，但处理的内容可以是 JSON、文本或其他格式。现代浏览器也常用 Fetch 发出异步请求。ActiveX 分支仅用于阅读旧教程。
