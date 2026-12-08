---
originalPath: 'Web/React/Next.js/Next,js 代理.md'
primaryCategory: 计算机/前端/React
categories:
  - path: 计算机/前端/React
    reason: >-
      核心学习对象为“Next,js 代理”，正文依据：“server.js
      package.json”；据其实体与学习对象归入计算机/前端/React。
classificationStatus: confirmed
relations: []
tags:
  - 实体/React
---
 server.js

```ts
const httpProxy = require('http-proxy')
const http = require('http')
const next = require('next')

const isDev = process.env.APP_ENV !== 'production'

const app = next({
  dev: isDev
})
const handle = app.getRequestHandler()
const proxy = httpProxy.createProxyServer({
  changeOrigin: true
})

app
  .prepare()
  .then(() => {
    const server = http.createServer((req, res) => {
      if (req.url.startsWith('/api/')) {
        proxy.web(req, res, {
          target: process.env.API_SERVER
        })
      } else {
        handle(req, res)
      }
    })
    server.listen(process.env.PORT)
  })
  .catch(err => {
    console.trace(err)
  })
```

package.json

```json
  "scripts": {
    "dev": "node server.js",
      ···
  }
```

## 按部署形态验证 API 转发

原例是自管 Node 服务接管 /api 路径，需部署环境支持自定义服务器。固定路径映射可检查 next.config 的 rewrites 是否已经满足需求。Next.js 16 的 Proxy 文件约定针对请求进入匹配路由前的控制。验证转发时记录上游响应、超时和出错回执，同时校验页面及静态文件路径仍由正确的处理器接收。[Next.js rewrites](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites)，[Next.js Proxy](https://nextjs.org/docs/app/getting-started/proxy)
