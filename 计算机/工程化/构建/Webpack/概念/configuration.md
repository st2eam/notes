---
originalPath: Web/Webpack/概念/configuration.md
primaryCategory: 计算机/工程化/构建/Webpack
categories:
  - path: 计算机/工程化/构建/Webpack
    reason: >-
      核心学习对象为“配置（Configuration）”，正文依据：“你可能已经注意到，很少有 webpack 配置看起来完全相同。这是因为
      webpack 的配置文件是 JavaScript 文件，文件内导出了一个 webpack 配置的对象。 webpack
      会根据该配置定义的属性进行处理。 由于 webpack 遵循 CommonJS
      模块规范，因此，你可以在配置中使用：”；据其实体与学习对象归入计算机/工程化/构建/Webpack。
classificationStatus: confirmed
relations: []
tags:
  - 实体/Webpack
---
# 配置（Configuration）

你可能已经注意到，很少有 webpack 配置看起来完全相同。这是因为 **webpack 的配置文件是 JavaScript 文件，文件内导出了一个 webpack [配置的对象](https://webpack.docschina.org/configuration/)。** webpack 会根据该配置定义的属性进行处理。

使用 CommonJS 编写配置时，你可以使用以下能力。Webpack CLI 也支持适当配置的 ESM 文件。

- 通过 `require(...)` 引入其他文件
- 通过 `require(...)` 使用 npm 下载的工具函数
- 使用 JavaScript 控制流表达式，例如 `?:` 操作符
- 对 value 使用常量或变量赋值
- 编写并执行函数，生成部分配置

请在合适的场景，使用这些功能。

虽然技术上可行，**但还是应避免如下操作**：

- 当使用 webpack CLI 工具时，访问 CLI 参数（应编写自己的 CLI 工具替代，或者[使用 `--env`](https://webpack.docschina.org/api/cli/#env)）
- 导出不确定的结果（两次调用 webpack 应产生相同的输出文件）
- 编写超长的配置（应将配置文件拆分成多个）

## 基本配置

**webpack.config.js**

```javascript
const path = require('path');

module.exports = {
  mode: 'development',
  entry: './foo.js',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'foo.bundle.js',
  },
};
```

查看：[配置章节](https://webpack.docschina.org/configuration/)中所有支持的配置选项。

## 多个 target

除了可以将单个配置导出为 object，[function](https://webpack.docschina.org/configuration/configuration-types/#exporting-a-function) 或 [Promise](https://webpack.docschina.org/configuration/configuration-types/#exporting-a-promise) 以外，还可以导出配置数组。数组中的项目可以有不同目标和输出，需避免同名产物覆盖。

查看：[导出多个配置](https://webpack.docschina.org/configuration/configuration-types/#exporting-multiple-configurations)

## 使用其它配置语言

Webpack 支持由多种编程和数据语言编写的配置文件。

查看：[配置语言](https://webpack.docschina.org/configuration/configuration-languages/)

## 用两次相同构建检查输入与产物

先固定当前配置文件、命令参数和依赖锁文件。再记录每个配置选中的 mode、target 和输出目录。变量若来自 CI 或环境配置，应明确默认值和缺值结果；比较时先确认两次构建的实际输入一致。
