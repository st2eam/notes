---
originalPath: Web/JavaScript/Ajax/axios.md
primaryCategory: 计算机/基础/网络
categories:
  - path: 计算机/基础/网络
    reason: >-
      核心学习对象为“axios”，正文依据：“axios 是一个知名的http请求库，同时支持浏览器端和Node.js端，axios
      提供了很多功能强大的API，比如拦截器、取消请求、传输进度等，非常方便我们对网络请求进行控制，后面的项目中我们都会使用这个库来请求API。 文档
      https://www.axios-http.cn/docs/intro源码
      https://github.com/axios/axios”；据其实体与学习对象归入计算机/基础/网络。
classificationStatus: confirmed
relations:
  - target: 计算机/基础/网络/AbortController.md
    type: similar
    label: 主题对照
    reason: 都涉及 HTTP 请求取消；axios 是请求库，AbortController 是可供支持该信号的 API 使用的取消机制。
    evidence: >-
      源笔记：axios 是一个知名的http请求库，同时支持浏览器端和Node.js端，axios
      提供了很多功能强大的API，比如拦截器、取消请求、传输进度等，非常方便我们对网络请求进行控制，后面的项目中我们都会使用这个库来请求API。 文档
      https://www.axios-http.cn/docs/intro源码
      https://github.com/axios/axios；目标笔记：AbortController
      接口表示一个控制器对象，允许你根据需要中止一个或多个 Web 请求。
    status: inferred
tags: []
---
## axios

`axios` 是一个知名的http请求库，同时支持浏览器端和Node.js端，`axios` 提供了很多功能强大的API，比如拦截器、取消请求、传输进度等，非常方便我们对网络请求进行控制，后面的项目中我们都会使用这个库来请求API。

文档 <https://www.axios-http.cn/docs/intro>  
源码 <https://github.com/axios/axios>

## 用请求结果判断下一步

同一测试端点分别模拟 200、404、连接不可用及主动取消。默认状态验证会将多数非 2xx 响应归为错误，可从 `error.response` 查状态。未取得响应时，核对网络、超时和取消原因。请求若支持 `signal`，每次独立重试需要新的 AbortController 或未取消的信号。请求拦截器应在相关实例范围内配置。[Axios 错误处理](https://axios-http.com/docs/handling_errors) · [Axios 取消请求](https://axios-http.com/docs/cancellation)
