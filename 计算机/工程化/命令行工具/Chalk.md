---
originalPath: Web/库/Chalk.md
primaryCategory: 计算机/工程化/命令行工具
categories:
  - path: 计算机/工程化/命令行工具
    reason: "核心学习对象为“Chalk”，正文依据：“IMPORTANT:\_Chalk 5 is ESM. If you want to use Chalk with TypeScript or a build tool, you will probably want to use Chalk 4 for now.\_Read more. Chalk comes with an easy to use composable API where you ”；据其实体与学习对象归入计算机/工程化/命令行工具。"
classificationStatus: confirmed
relations: []
tags: []
---
<img src="https://raw.githubusercontent.com/chalk/chalk/HEAD/media/logo.svg" title="" alt="Chalk" data-align="center">

## Install

```shell
npm install chalk
```

**IMPORTANT:** Chalk 5 is ESM. If you want to use Chalk with TypeScript or a build tool, you will probably want to use Chalk 4 for now. [Read more.](https://github.com/chalk/chalk/releases/tag/v5.0.0)

## [Usage](https://www.npmjs.com/package/chalk#usage)

```ts
  let temp = /\x1B.*?m/g  //正则匹配其前后缀规则
  
  let str = '中123文'

  console.log(str.length) //5

  console.log(chalk.cyan(str).length) //15

  console.log(chalk.cyan(str).replace(temp, '').length) //5

  console.log(chalk.cyan(chalk.white(str)).split("'"))
  //[ '\x1B[36m\x1B[37m中123文\x1B[39m\x1B[36m\x1B[39m' ]

  console.log(chalk.bgBlue(str).split("'"))
  //[ '\x1B[44m中123文\x1B[49m' ]
```

Chalk comes with an easy to use composable API where you just chain and nest the styles you want.

```js
import chalk from 'chalk';

const log = console.log;

// Combine styled and normal strings
log(chalk.blue('Hello') + ' World' + chalk.red('!'));

// Compose multiple styles using the chainable API
log(chalk.blue.bgRed.bold('Hello world!'));

// Pass in multiple arguments
log(chalk.blue('Hello', 'World!', 'Foo', 'bar', 'biz', 'baz'));

// Nest styles
log(chalk.red('Hello', chalk.underline.bgBlue('world') + '!'));

// Nest styles of the same type even (color, underline, background)
log(chalk.green(
    'I am a green line ' +
    chalk.blue.underline.bold('with a blue substring') +
    ' that becomes green again!'
));

// ES2015 template literal
log(`
CPU: ${chalk.red('90%')}
RAM: ${chalk.green('40%')}
DISK: ${chalk.yellow('70%')}
`);

// Use RGB colors in terminal emulators that support it.
log(chalk.rgb(123, 45, 67).underline('Underlined reddish color'));
log(chalk.hex('#DEADED').bold('Bold gray!'));
```

Easily define your own themes:

```js
import chalk from 'chalk';

const error = chalk.bold.red;
const warning = chalk.hex('#FFA500'); // Orange color

console.log(error('Error!'));
console.log(warning('Warning!'));
```

Take advantage of console.log [string substitution](https://nodejs.org/docs/latest/api/console.html#console_console_log_data_args):

```js
import chalk from 'chalk';

const name = 'Sindre';
console.log(chalk.green('Hello %s'), name);
// => 'Hello Sindre'
```

## 同时验收彩色和无色输出

Chalk 5 是 ESM，TypeScript 或打包工具能否直接使用取决于项目生成和运行的模块格式。需要 CommonJS 兼容时应先核对锁定版本。输出到日志或管道时比较是否仍清楚、是否遗漏必要级别。可把机器可读的正常输出与供人阅读的诊断分开。[Chalk 官方项目](https://github.com/chalk/chalk)
