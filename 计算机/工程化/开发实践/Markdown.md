---
title: Markdown
aliases: [Markdown 格式, Markdown 语法]
primaryCategory: 计算机/工程化/开发实践
categories:
  - path: 计算机/工程化/开发实践
    reason: 正文解释用于技术文档与笔记编写的纯文本标记语法。
classificationStatus: confirmed
relations: []
---
# Markdown

Markdown 是一种便于直接阅读和编写的纯文本标记语法，也指其最初的文本转 HTML 工具。标题、列表、引用、链接和代码块等标记用于表达文档的基本结构。

在 AI 知识管理中，Markdown 便于提取文字、检查逐行修改和迁移正文。它通常不保存原文档的字体、坐标和分页；需要精确版式时仍应保留原件。双链、插件组件和扩展语法的兼容性也需要单独检查。

来源：[Markdown 原始说明](https://daringfireball.net/projects/markdown/)。导入笔记中的使用场景整理于 2026-10-14。

## 在源文件和渲染端各检查一次

迁移一页后，可在目标渲染器逐项检查标题层级、内部链接、代码块与表格。相对链接按新的文件位置重新解析，双链和嵌入组件可能需要目标工具提供扩展。记录文档采用的语法实现以及不能直接转换的位置。[CommonMark 规范](https://spec.commonmark.org/)
