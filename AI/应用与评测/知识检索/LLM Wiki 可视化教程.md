---
title: LLM Wiki
aside: false
originalPath: AI/LLM Wiki 可视化教程.md
primaryCategory: AI/应用与评测/知识检索
categories:
  - path: AI/应用与评测/知识检索
    reason: >-
      核心学习对象为“LLM Wiki”，正文依据：“前置：RAG
      与检索质量。目标：比较“提问时检索”与“提前整理知识页面”的流程。最后核对：2026-09-29。
      下方保留原有互动页。它展示一种知识整理方案，不代表生成内容天然准确；来源、版本和人工核验仍需保留。”；据其实体与学习对象归入AI/应用与评测/知识检索。
classificationStatus: confirmed
relations: []
tags: []
---

<script setup>
import { onBeforeUnmount, onMounted } from 'vue'

let frame
function resizeEmbeddedPage(event) {
  if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) return
  if (event.data?.type === 'llmwiki-embed-height' && Number.isFinite(event.data.height)) {
    frame.style.height = `${Math.max(900, event.data.height)}px`
  }
}
onMounted(() => {
  frame = document.getElementById('llm-wiki-frame')
  window.addEventListener('message', resizeEmbeddedPage)
})
onBeforeUnmount(() => window.removeEventListener('message', resizeEmbeddedPage))
</script>

# LLM Wiki 可视化教程

> 前置：RAG 与检索质量。目标：比较“提问时检索”与“提前整理知识页面”的流程。最后核对：2026-09-29。

下方保留原有互动页。它展示一种知识整理方案，不代表生成内容天然准确；来源、版本和人工核验仍需保留。

<iframe
  id="llm-wiki-frame"
  src="/notes/embeds/llm-wiki-tutorial.html?embed=true"
  title="LLM Wiki"
  loading="lazy"
  style="display:block;width:100%;height:900px;border:0;border-radius:16px;background:transparent"
></iframe>

参考：[Anthropic Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval)、[OpenAI Retrieval 指南](https://developers.openai.com/api/docs/guides/retrieval)。

## 用同一条问题比较两条流程

选两篇写法不同、同时含原始出处的材料，再选一个必须同时用到两篇材料的问题。第一轮在收到问题时检索原文，第二轮先整理带来源的主题页，再用主题页回答。记录两轮引用能否支持结论、哪一轮遗漏了限定条件。之后改动一份原件，观察各流程何时反映更新。这个对照可以在互动页外用纸笔或 Markdown 完成。
