---
originalPath: Web/JavaScript/Ajax/AJAX 响应.md
primaryCategory: 计算机/基础/网络
categories:
  - path: 计算机/基础/网络
    reason: >-
      核心学习对象为“AJAX 响应”，正文依据：“通过 XMLHttpRequest 对象，您可以定义当请求接收到应答时所执行的函数。 这个函数是在
      XMLHttpResponse 对象的 onreadystatechange 属性中定义的”；据其实体与学习对象归入计算机/基础/网络。
classificationStatus: confirmed
relations: []
tags: []
---
### XMLHttpRequest 对象属性

<table>
  <tbody>
    <tr>
      <th>属性</th>
      <th>描述</th>
    </tr>
    <tr>
      <td><code>onreadystatechange</code></td>
      <td>定义当 readyState 属性发生变化时被调用的函数</td>
    </tr>
    <tr>
      <td><code>readyState</code></td>
      <td>
        <p>保存 XMLHttpRequest 的状态。</p>
        <ul>
          <li>0：请求未初始化</li>
          <li>1：已调用 open()</li>
          <li>2：已发送，请求已有响应首部和状态</li>
          <li>3：正在接收响应体</li>
          <li>4：操作已结束，可能成功或失败</li>
        </ul>
      </td>
    </tr>
    <tr>
      <td><code>responseText</code></td>
      <td>以字符串返回响应数据</td>
    </tr>
    <tr>
      <td><code>responseXML</code></td>
      <td>以 XML 数据返回响应数据</td>
    </tr>
    <tr>
      <td><code>status</code></td>
      <td>
        <p>返回请求的状态号</p>
        <ul>
          <li>200: "OK"</li>
          <li>403: "Forbidden"</li>
          <li>404: "Not Found"</li>
        </ul>
      </td>
    </tr>
    <tr>
      <td><code>statusText</code></td>
      <td>返回状态文本（比如 "OK" 或 "Not Found"）</td>
    </tr>
  </tbody>
</table>

### onreadystatechange 属性

通过 XMLHttpRequest 对象，您可以定义当请求接收到应答时所执行的函数。

通过 XMLHttpRequest 对象的 onreadystatechange 属性注册这个函数。

每当 readyState 发生变化时就会调用 onreadystatechange 函数。

此处示例只显示普通 200 的结果。实际处理还应按接口识别其他成功状态，并分别处理网络错误、超时与取消。

```js
function loadDoc() {
    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function() {
        if (this.readyState == 4 && this.status == 200) {
            document.getElementById("demo").innerHTML =
            this.responseText;
       }
    };
    xhttp.open("GET", "ajax_info.txt", true);
    xhttp.send(); 
} 
```

### 使用回调函数

回调函数是一种作为参数被传递到另一个函数的函数。

如果您的网站中有多个 AJAX 任务，那么您应该创建一个执行 XMLHttpRequest 对象的函数，以及一个供每个 AJAX 任务的回调函数。

该函数应当包含 URL 以及当响应就绪时调用的函数。

```js
loadDoc("url-1", myFunction1);

loadDoc("url-2", myFunction2);
```

### responseXML 属性

XML HttpRequest 对象有一个內建的 XML 解析器。

responseXML 可返回解析出的文档，不能解析或响应类型不合适时可能为 null。调用节点方法前先确认存在文档。

使用此属性，您可以把响应解析为 XML DOM 对象：

```js
var xhttp, xmlDoc, txt, x, i;
xhttp = new XMLHttpRequest();
xhttp.onreadystatechange = function() {
  if (this.readyState == 4 && this.status == 200) {
    xmlDoc = this.responseXML;
    txt = "";
    x = xmlDoc.getElementsByTagName("ARTIST");
    for (i = 0; i < x.length; i++) {
      txt = txt + x[i].childNodes[0].nodeValue + "<br>";
    }
    document.getElementById("demo").innerHTML = txt;
  }
};
xhttp.open("GET", "/demo/music_list.xml", true);
xhttp.send();
```

### 获取JSON对象

下面的旧片段末尾省略了结束回调的 `};`。完整处理还需区分空响应与无效 JSON。也可在发送前配置 `responseType = "json"`，再读取 `response`。将普通文本显示到页面时，可用 `textContent`，避免把收到的文本解释成 HTML。

```js
var url = "data/task.json";
var request = new XMLHttpRequest();
request.open("get", url);
request.send(null);
request.onload = function () {
if (request.status == 200) {
  var json = JSON.parse(request.responseText);
}
```

### getAllResponseHeaders() 方法

`getAllResponseHeaders()` 方法返回脚本可见的响应头。跨源时还受 CORS 的暴露规则限制。

```html
<!DOCTYPE html>
<html>
<body>

<h1>XMLHttpRequest 对象</h1>

<p>getAllResponseHeaders() 函数返回资源的所有头信息，如长度，服务器类型，内容类型，最后修改等：</p>

<p id="demo"></p>

<script>
var xhttp = new XMLHttpRequest();
xhttp.onreadystatechange = function() {
  if (this.readyState == 4 && this.status == 200) {
    document.getElementById("demo").innerHTML =
    this.getAllResponseHeaders();
  }
};
xhttp.open("GET", "/demo/js/ajax_info.txt", true);
xhttp.send();
</script>

</body>
</html>
```

### getResponseHeader() 方法

`getResponseHeader()` 方法返回来自服务器响应的特定头部信息。

```js
this.getResponseHeader("Last-Modified");
```

## 用事件和状态给结果分类

本地测试可以准备 200 JSON、204 空内容、404 和延迟响应四种情况。load 表示已完成一次响应读取，仍需检查 HTTP 状态。没有可用响应时查看 error、timeout 或 abort，status 可能为 0。[MDN readyState](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/readyState) · [MDN responseXML](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/responseXML)
