---
originalPath: Web/库/ora.md
primaryCategory: 计算机/工程化/命令行工具
categories:
  - path: 计算机/工程化/命令行工具
    reason: 核心学习对象为“ora”，正文依据：“Elegant terminal spinner”；据其实体与学习对象归入计算机/工程化/命令行工具。
classificationStatus: confirmed
relations: []
tags: []
---
# ora

> Elegant terminal spinner

<img src="https://raw.githubusercontent.com/sindresorhus/ora/HEAD/screenshot.svg" title="" alt="" data-align="center">

## Install

```shell
npm install ora
```

## Usage

```js
import ora from 'ora';

const spinner = ora('Loading unicorns').start();

setTimeout(() => {
    spinner.color = 'yellow';
    spinner.text = 'Loading rainbows';
}, 1000);
```

## 让进度状态随任务结束

原例只更新了运行中的颜色和文案。挂接实际任务后，要在成功、失败或取消分支结束 spinner，并保留真实错误与退出状态。将输出重定向到普通文件再跑一次测试，检查无交互终端的条件下仍能看到能读懂的结果。[ora 官方项目](https://github.com/sindresorhus/ora)
