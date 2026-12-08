---
originalPath: Web/React/Next.js/Next.js里使用antd-mobile.md
primaryCategory: 计算机/前端/React
categories:
  - path: 计算机/前端/React
    reason: >-
      核心学习对象为“Next.js里使用antd-mobile”，正文依据：“在 Next.js 中使用 antd-mobile 需要做一些额外的配置。
      首先，需要安装 next-transpile-modules 依赖：”；据其实体与学习对象归入计算机/前端/React。
classificationStatus: confirmed
relations: []
tags:
  - 实体/React
---
## Next.js

在 Next.js 中使用 antd-mobile 需要做一些额外的配置。

首先，需要安装 next-transpile-modules 依赖：

```bash
$ npm install --save-dev next-transpile-modules
# or
$ yarn add -D next-transpile-modules
# or
$ pnpm add -D next-transpile-modules
```

然后在 next.config.js 中进行配置：

```js
/** @type {import('next').NextConfig} */
const withTM = require('next-transpile-modules')(['antd-mobile'])

const nextConfig = {
  reactStrictMode: true,
  swcMinify: true
}

module.exports = withTM(nextConfig)
```

## 检查依赖和配置是否仍需要旧插件

上面的 next-transpile-modules 示例对应旧版 Next.js。工程版本支持内置 transpilePackages 时，可先判断依赖是否真的需要转译，再按当前文档配置，并核对旧 swcMinify 选项。实际验收包含生产构建、首屏服务端/客户端输出一致，以及组件样式导入后在真机上生效。[Next.js transpilePackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/transpilePackages)
