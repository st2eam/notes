---
originalPath: Web/JavaScript/JS 正则表达式.md
primaryCategory: 计算机/编程语言/JavaScript
categories:
  - path: 计算机/编程语言/JavaScript
    reason: >-
      核心学习对象为“JS 正则表达式”，正文依据：“正则表达式是构成搜索模式（search pattern）的字符序列。
      当您搜索文本中的数据时，您可使用搜索模式来描述您搜索的内容。”；据其实体与学习对象归入计算机/编程语言/JavaScript。
classificationStatus: confirmed
relations:
  - target: 计算机/基础/编程概念/正则表达式.md
    type: similar
    label: 正文概念对照
    reason: 原笔记明确讨论“正则表达式”：正则表达式可用于执行所有类型的文本搜索和文本替换操作。；目标笔记专门说明该概念，具体接口与适用条件仍需区分。
    evidence: 源笔记正文：正则表达式可用于执行所有类型的文本搜索和文本替换操作。；目标笔记：正则表达式是构成搜索模式（search pattern）的字符序列。
    status: inferred
tags:
  - 实体/JavaScript
---
## 什么是正则表达式？

正则表达式是构成搜索模式（search pattern）的字符序列。

当您搜索文本中的数据时，您可使用搜索模式来描述您搜索的内容。

正则表达式可以是单字符，或者更复杂的模式。

正则表达式可用于执行所有类型的文本搜索和文本替换操作。

### 语法

```js
/pattern/modifiers;
```

### 使用字符串方法

在 JavaScript 中，正则表达式常用于两个字符串方法:

- `search()` 方法使用表达式来搜索匹配，然后返回匹配的位置。

- `replace()` 方法返回模式被替换处修改后的字符串。

### 正则表达式修饰符

- `i`--执行对大小写不敏感的匹配。

- `g`--执行全局匹配。

- `m`--执行多行匹配。

### 正则表达式模式

- `[abc]`--查找方括号之间的任何字符。
- `[0-9]`--查找任何从 0 至 9 的数字。
- `(x|y)`--查找由 | 分隔的任何选项。

### 元字符（Metacharacter）

- `\d`--查找数字。
- `\s`--查找空白字符。
- `\b`--匹配单词边界。
- `\uxxxx`--查找以十六进制数 xxxx 规定的 Unicode 字符。

### Quantifiers 定义量词

- `n+`--匹配任何包含至少一个 n 的字符串。
- `n*`--匹配任何包含零个或多个 n 的字符串。
- `n?`--匹配任何包含零个或一个 n 的字符串。

### 使用 RegExp 对象

在 JavaScript 中，`RegExp` 对象是带有预定义属性和方法的正则表达式对象。

### 使用 test()

`test()` 是一个正则表达式方法。

它通过模式来搜索字符串，然后根据结果返回 true 或 false。

```js
var patt = /e/;
patt.test("The best things in life are free!"); 
```

### 使用 exec()

`exec()` 方法是一个正则表达式方法。

它通过指定的模式（pattern）搜索字符串，并返回已找到的文本。

如果未找到匹配，则返回 null。

```js
/e/.exec("The best things in life are free!");
```

## 用同一实例重复搜索

`const re = /a/g` 后连续两次执行 `re.test("a")`，依次得到 true、false。带 g 或 y 的 test 和 exec 会利用并更新 lastIndex。独立验证多个输入时可用不带这些标记的表达式，确需重复使用时先重置起点。
