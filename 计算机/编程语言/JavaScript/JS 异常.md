---
originalPath: Web/JavaScript/JS 异常.md
primaryCategory: 计算机/编程语言/JavaScript
categories:
  - path: 计算机/编程语言/JavaScript
    reason: >-
      核心学习对象为“JS 异常”，正文依据：“try 语句使您能够测试代码块中的错误。 catch
      语句允许您处理错误。”；据其实体与学习对象归入计算机/编程语言/JavaScript。
classificationStatus: confirmed
relations: []
tags:
  - 实体/JavaScript
---
## [JS异常](https://www.w3school.com.cn/js/js_errors.asp)

- try 语句使您能够测试代码块中的错误。

- catch 语句允许您处理错误。

- throw 语句允许您创建自定义错误。

- finally 使您能够执行代码，在 try 和 catch 之后，无论结果如何。

## 分别验证同步抛出和 Promise 拒绝

用 `throw new Error("输入无效")` 产生带消息和堆栈的错误。在同一 try 中 `await` 会拒绝的 Promise，catch 才能通过这次 await 处理该拒绝。finally 适合释放资源，避免在其中 return 或抛出与清理无关的异常，以免覆盖原结果。
