---
originalPath: Web/React/基础/React diff算法.md
primaryCategory: 计算机/前端/React
categories:
  - path: 计算机/前端/React
    reason: >-
      核心学习对象为“React diff算法”，正文依据：“跟Vue一致，React通过引入Virtual
      DOM的概念，极大地避免无效的Dom操作，使我们的页面的构建效率提到了极大的提升 React diff 作为 Virtual DOM
      的加速器，其算法上的改进优化是 React 整个界面渲染的基础，以及性能提高的保障，同时也是 React
      源码中最神秘、最不可思议的部分，本文从源码入手，深入剖析 React diff
      的不可思议之处。”；据其实体与学习对象归入计算机/前端/React。
classificationStatus: confirmed
relations: []
tags:
  - 实体/React
---
## 是什么

跟`Vue`一致，`React`通过引入`Virtual DOM`的概念，极大地避免无效的`Dom`操作，使我们的页面的构建效率提到了极大的提升

React diff 作为 Virtual DOM 的加速器，其算法上的改进优化是 React 整个界面渲染的基础，以及性能提高的保障，同时也是 React 源码中最神秘、最不可思议的部分，本文从源码入手，深入剖析 React diff 的不可思议之处。

React 中最值得称道的部分莫过于 Virtual DOM 与 diff 的完美结合，特别是其高效的 diff 算法，让用户可以无需顾忌性能问题而”任性自由”的刷新页面，让开发者也可以无需关心 Virtual DOM 背后的运作原理，因为 React diff 会帮助我们计算出 Virtual DOM 中真正变化的部分，并只针对该部分进行实际 DOM 操作，而非重新渲染整个页面，从而保证了每次操作更新后页面的高效渲染，因此 Virtual DOM 与 diff 是保证 React 性能口碑的幕后推手。

传统diff算法通过循环递归对节点进行依次对比，效率低下，算法复杂度达到 O(n^3)，`react`将算法进行一个优化，复杂度降为`O(n)`，两者效率差距如下图：

![img](https://static.vue-js.com/a43c9960-ec91-11eb-ab90-d9ae814b240d.png)

## 用类型和 key 验证状态复用

把 O(n) 当作旧调和策略的教学口径，运行成本还包括各组件渲染及提交。对同一父级下的有状态子项，分别验证稳定 key 下重排、变更 key 和变更组件类型。观察本地状态是否延续，再区分更新和重新挂载。
