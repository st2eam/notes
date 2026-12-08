---
originalPath: Web/React/基础/组合 vs 继承.md
primaryCategory: 计算机/前端/React
categories:
  - path: 计算机/前端/React
    reason: >-
      核心学习对象为“组合 vs 继承”，正文依据：“React 有十分强大的组合模式。我们推荐使用组合而非继承来实现组件间的代码重用。
      有些组件无法提前知晓它们子组件的具体内容。在 Sidebar（侧边栏）和
      Dialog（对话框）等展现通用容器（box）的组件中特别容易遇到这种情况。”；据其实体与学习对象归入计算机/前端/React。
classificationStatus: confirmed
relations:
  - target: 计算机/架构/设计模式/结构型/组合模式.md
    type: similar
    label: 正文概念对照
    reason: >-
      原笔记明确讨论“组合模式”：React
      有十分强大的组合模式。我们推荐使用组合而非继承来实现组件间的代码重用。；目标笔记专门说明该概念，接口与适用条件仍需区分。
    evidence: 源笔记正文：React 有十分强大的组合模式。我们推荐使用组合而非继承来实现组件间的代码重用。；目标笔记：结构型设计模式
    status: inferred
tags:
  - 实体/React
---
## 组合 vs 继承

React 有十分强大的组合模式。我们推荐使用组合而非继承来实现组件间的代码重用。

### 包含关系

有些组件无法提前知晓它们子组件的具体内容。在 Sidebar（侧边栏）和 Dialog（对话框）等展现通用容器（box）的组件中特别容易遇到这种情况。

我们建议这些组件使用一个特殊的 children prop   (插槽) 来将他们的子组件传递到渲染结果中：

```js
function FancyBorder(props) {
  return (
    <div className={'FancyBorder FancyBorder-' + props.color}>
      {props.children}
    </div>
  );
}
```

这使得别的组件可以通过 JSX 嵌套，将任意组件作为子组件传递给它们。

```js
function WelcomeDialog() {
  return (
    <FancyBorder color="blue">
      <h1 className="Dialog-title">
        Welcome
      </h1>
      <p className="Dialog-message">
        Thank you for visiting our spacecraft!
      </p>
    </FancyBorder>
  );
}
```

### 多个children

这种情况下，我们可以不使用 children，而是自行约定：将所需内容传入 props，并使用相应的 prop。

```js
function SplitPane(props) {
  return (
    <div className="SplitPane">
      <div className="SplitPane-left">
        {props.left}
      </div>
      <div className="SplitPane-right">
        {props.right}
      </div>
    </div>
  );
}

function App() {
  return (
    <SplitPane
      left={
        <Contacts />
      }
      right={
        <Chat />
      } />
  );
}
```

`<Contacts />`和`<Chat />` 之类的 React 元素本质就是对象（object），所以你可以把它们当作 props，像其他数据一样传递。这种方法可能使你想起别的库中“槽”（slot）的概念，但在 React 中没有“槽”这一概念的限制，你可以将任何东西作为 props 进行传递。

### 特例关系

有些时候，我们会把一些组件看作是其他组件的特殊实例，比如 WelcomeDialog 可以说是 Dialog 的特殊实例。

在 React 中，我们也可以通过组合来实现这一点。“特殊”组件可以通过 props 定制并渲染“一般”组件：

```js
function Dialog(props) {
  return (
    <FancyBorder color="blue">
      <h1 className="Dialog-title">
        {props.title}
      </h1>
      <p className="Dialog-message">
        {props.message}
      </p>
    </FancyBorder>
  );
}

function WelcomeDialog() {
  return (
    <Dialog
      title="Welcome"
      message="Thank you for visiting our spacecraft!" />
  );
}
```

类似继承关系

### 那么继承呢？

在 Facebook，我们在成百上千个组件中使用 React。我们并没有发现需要使用继承来构建组件层次的情况。

Props 和组合为你提供了清晰而安全地定制组件外观和行为的灵活方式。注意：组件可以接受任意 props，包括基本数据类型，React 元素以及函数。

如果你想要在组件间复用非 UI 的功能，我们建议将其提取为一个单独的 JavaScript 模块，如函数、对象或者类。组件可以直接引入（import）而无需通过 extend 继承它们。

## 用三个调用方替换同一个内容区

用 children 承接单个开放内容区，多处独立区域可以用显式的 React 节点 props。分别用两种不同内容和空内容验证布局和焦点位置。共享有状态行为时可提取 Hook，再用两个实例检查各自状态是否独立。
