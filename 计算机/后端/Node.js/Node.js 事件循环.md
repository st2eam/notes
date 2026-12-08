---
originalPath: Web/服务端/Node.js/Node.js 事件循环.md
primaryCategory: 计算机/后端/Node.js
categories:
  - path: 计算机/后端/Node.js
    reason: >-
      核心学习对象为“Node.js 事件循环”，正文依据：“Node.js 是单进程单线程应用程序，但是因为 V8
      引擎提供的异步执行回调接口，通过这些接口可以处理大量的并发，所以性能非常高。 Node.js 几乎每一个 API
      都是支持回调函数的。”；据其实体与学习对象归入计算机/后端/Node.js。
classificationStatus: confirmed
relations:
  - target: 计算机/架构/设计模式/行为型/观察者模式.md
    type: similar
    label: 正文概念对照
    reason: >-
      原笔记明确讨论“观察者模式”：整个事件驱动的流程就是这么实现的，非常简洁。有点类似于观察者模式，事件相当于一个主题(Subject)，而所有注册到这个事件上的处理函数相当于观察者(Observer)。；目标笔记专门说明该概念，具体接口与适用条件仍需区分。
    evidence: >-
      源笔记正文：整个事件驱动的流程就是这么实现的，非常简洁。有点类似于观察者模式，事件相当于一个主题(Subject)，而所有注册到这个事件上的处理函数相当于观察者(Observer)。；目标笔记：行为型设计模式
    status: inferred
tags: []
---
# Node.js 事件循环

Node.js 是单进程单线程应用程序，但是因为 V8 引擎提供的异步执行回调接口，通过这些接口可以处理大量的并发，所以性能非常高。  

Node.js 几乎每一个 API 都是支持回调函数的。  

Node.js 基本上所有的事件机制都是用设计模式中**观察者模式**实现。  

Node.js 单线程类似进入一个while(true)的事件循环，直到没有事件观察者退出，每个异步事件都生成一个事件观察者，如果有事件发生就调用该回调函数.  

## 事件驱动程序

Node.js 使用事件驱动模型，当web server接收到请求，就把它关闭然后进行处理，然后去服务下一个web请求。  

当这个请求完成，它被放回处理队列，当到达队列开头，这个结果被返回给用户。  

这个模型非常高效可扩展性非常强，因为 webserver 一直接受请求而不等待任何读写操作。（这也称之为非阻塞式IO或者事件驱动IO）  

在事件驱动模型中，会生成一个主循环来监听事件，当检测到事件时触发回调函数。

![](https://www.runoob.com/wp-content/uploads/2015/09/event_loop.jpg)

整个事件驱动的流程就是这么实现的，非常简洁。有点类似于观察者模式，事件相当于一个主题(Subject)，而所有注册到这个事件上的处理函数相当于观察者(Observer)。

Node.js 有多个内置的事件，我们可以通过引入 events 模块，并通过实例化 EventEmitter 类来绑定和监听事件，如下实例：

```js
// 引入 events 模块
var events = require('events');
// 创建 eventEmitter 对象
var eventEmitter = new events.EventEmitter();
```

以下程序绑定事件处理程序：

```js
// 绑定事件及事件的处理程序
eventEmitter.on('eventName', eventHandler);
```

我们可以通过程序触发事件：

```js
// 触发事件
eventEmitter.emit('eventName');
```

### 程序实例

```js
// 引入 events 模块
var events = require("events");
// 创建 eventEmitter 对象
var eventEmitter = new events.EventEmitter();

// 创建事件处理程序
var connectHandler = function connected() {
  console.log("连接成功。");

  // 触发 data_received 事件
  eventEmitter.emit("data_received");
};

// 绑定 connection 事件处理程序
eventEmitter.on("connection", connectHandler);

// 使用匿名函数绑定 data_received 事件
eventEmitter.on("data_received", () => {
  console.log("数据接收成功。");
});

// 触发 connection 事件
eventEmitter.emit("connection");

console.log("程序执行完毕。");
```

运行结果

```bash
node main.js
连接成功。
数据接收成功。
程序执行完毕。
```

## 在回调所在位置解释顺序

EventEmitter 的普通监听器在调用 emit 时同步运行。文件 I/O 的回调则在结果可交付后排队。比较 setTimeout 和 setImmediate 时，应注明是在顶层还是在 I/O 回调内，并记录 Node 版本。定时器延迟表示到期门槛，队列上其它工作会影响实际执行时点。[Node.js 事件循环](https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-nexttick)
