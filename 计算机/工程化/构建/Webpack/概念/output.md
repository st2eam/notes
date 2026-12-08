---
originalPath: Web/Webpack/概念/output.md
primaryCategory: 计算机/工程化/构建/Webpack
categories:
  - path: 计算机/工程化/构建/Webpack
    reason: >-
      核心学习对象为“输出(4)”，正文依据：“可以通过配置 output 选项，告知 webpack 如何向硬盘写入编译文件。注意，即使可以存在多个
      entry 起点，但只能指定一个 output 配置。 在 webpack 配置中，output
      属性的最低要求是，将它的值设置为一个对象，然后为将输出文件的文件名配置为一个
      output.filename：”；据其实体与学习对象归入计算机/工程化/构建/Webpack。
classificationStatus: confirmed
relations: []
tags:
  - 实体/Webpack
---
# 输出(4)

可以通过配置 output 选项，告知 webpack 如何向硬盘写入编译文件。注意，即使可以存在多个 entry 起点，但只能指定一个 output 配置。

## 用法

在 webpack 配置中，output 属性的最低要求是，将它的值设置为一个对象，然后为将输出文件的文件名配置为一个 output.filename：

webpack.config.js

```js
module.exports = {
  output: {
    filename: 'bundle.js',
  },
};
```

此配置将一个单独的 bundle.js 文件输出到 dist 目录中。

## 多个入口起点

如果配置中创建出多于一个 "chunk"（例如，使用多个入口起点或使用像 CommonsChunkPlugin 这样的插件），则应该使用 占位符(substitutions) 来确保每个文件具有唯一的名称。

```js
module.exports = {
  entry: {
    app: './src/app.js',
    search: './src/search.js',
  },
  output: {
    filename: '[name].js',
    path: __dirname + '/dist',
  },
};
// 写入到硬盘：./dist/app.js, ./dist/search.js
```

## 高级进阶

以下是对资源使用 CDN 和 hash 的复杂示例：

config.js

```js
module.exports = {
  //...
  output: {
    path: '/home/proj/cdn/assets/[fullhash]',
    publicPath: '<https://cdn.example.com/assets/[fullhash>]/',
  },
};
```

如果在编译时，不知道最终输出文件的 publicPath 是什么地址，则可以将其留空，并且在运行时通过入口起点文件中的 __webpack_public_path__ 动态设置。

```js
__webpack_public_path__ = myRuntimePublicPath;

// 应用程序入口的其余部分
```

## 用动态加载验证发布前缀

output.path 是磁盘上的输出目录，publicPath 用来生成浏览器请求路径。多入口可用 [name]，需要内容变化时区分 [contenthash] 与整个构建的哈希。上例 publicPath 行中的尖括号是旧排版残留，按普通 URL 与完整的 [fullhash] 占位符理解。发布后触发一次动态加载，核对它请求的路径和状态。[Webpack Output](https://webpack.js.org/configuration/output/)
