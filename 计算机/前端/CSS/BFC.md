---
originalPath: Web/CSS/BFC.md
primaryCategory: 计算机/前端/CSS
categories:
  - path: 计算机/前端/CSS
    reason: >-
      核心学习对象为“格式化上下文简介”，正文依据：“格式化上下文的概念，其中有几种类型，包括 块格式化上下文 block formatting
      contexts”；据其实体与学习对象归入计算机/前端/CSS。
classificationStatus: confirmed
relations: []
tags:
  - 实体/CSS
---
# 格式化上下文简介

格式化上下文的概念，其中有几种类型，包括

- 块格式化上下文 block formatting contexts
- 内联格式化上下文  inline formatting contexts
- 灵活格式化上下文 flex formatting  contexts

页面上的所有内容都是**格式化上下文 formatting context** 的一部分，或者是一个以特定方式显示的区域。**块格式上下文（BFC）**将根据块布局规则布局子元素，**灵活格式上下文 flex formatting context** 将其子元素布局为灵活项[flex items](https://developer.mozilla.org/zh-CN/docs/Glossary/Flex_Item)等。每个格式上下文在其上下文中都有特定的布局规则。

## Block formatting contexts 块格式化上下文

文档最外层元素使用块布局规则或称为**初始块格式上下文**。这意味着`<html>`元素块中的每个元素都是按照正常流程遵循块和内联布局规则进行布局的。参与 BFC 的元素使用 CSS 框模型概述的规则，该模型定义了元素的边距、边框和填充如何与同一上下文中的其他块交互。

**BFC是一个独立的布局环境，BFC内部的元素布局与外部互不影响**

### 如何触发BFC？

| 元素或属性 | 属性值                         |
| ---------- | ------------------------------ |
| 根元素     | /                              |
| 普通块盒   | overflow 为 auto、scroll 或 hidden |
| float      | left、right                    |
| position   | absolute、fixed                  |
| display    | flow-root、inline-block、table-cell |

### 参考文档

<https://developer.mozilla.org/zh-CN/docs/Web/Guide/CSS/Block_formatting_context>

## 用浮动元素核对格式化上下文

给只含浮动子盒的父元素设置 `display: flow-root`，对照开启前后的父元素高度及旁边文本的流动。单独使用 `overflow: clip` 不建立 BFC，sticky 也不是独立触发条件。flex 和 grid 盒的内部按各自的格式化规则布局。
