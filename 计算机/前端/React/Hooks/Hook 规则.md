---
originalPath: Web/React/Hooks/Hook 规则.md
primaryCategory: 计算机/前端/React
categories:
  - path: 计算机/前端/React
    reason: >-
      核心学习对象为“Hook 规则”，正文依据：“Hook 本质就是 JavaScript 函数，但是在使用它时需要遵循两条规则。我们提供了一个
      linter 插件来强制执行这些规则： 不要在循环，条件或嵌套函数中调用 Hook， 确保总是在你的 React
      函数的最顶层调用他们。遵守这条规则，你就能确保 Hook 在每一次渲染中都按照同样的顺序被调用。这让 React 能够在多次的 useState 和
      useEffect 调用之间保持 hoo”；据其实体与学习对象归入计算机/前端/React。
classificationStatus: confirmed
relations: []
tags:
  - 实体/React
---
## Hook 规则

Hook 本质就是 JavaScript 函数，但是在使用它时需要遵循两条规则。我们提供了一个 [linter](https://www.npmjs.com/package/eslint-plugin-react-hooks) 插件来强制执行这些规则：

### 只在最顶层使用 Hook

不要在循环，条件或嵌套函数中调用 Hook， 确保总是在你的 React 函数的最顶层调用他们。
遵守这条规则，你就能确保 Hook 在每一次渲染中都按照同样的顺序被调用。这让 React 能够在多次的 `useState` 和 `useEffect` 调用之间保持 hook 状态的正确。(如果你对此感到好奇，我们在下面会有更深入的解释。)

### 只在 React 函数中调用 Hook

不要在普通的 JavaScript 函数中调用 Hook。你可以：

- ✅ 在 React 的函数组件中调用 Hook
- ✅ 在自定义 Hook 中调用其他 Hook

遵循此规则，确保组件的状态逻辑在代码中清晰可见。

## 把渲染顺序作为普通 Hook 的约束

普通 Hook 每次渲染应按同一顺序调用，也要检查早返回是否跳过下一处调用。自定义 Hook 内同样受该规则约束。React 19 的 use API 可以出现在条件和循环中，但调用位置仍需处于组件或 Hook 内，且不能放进 try/catch。[React Rules of Hooks](https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks)
