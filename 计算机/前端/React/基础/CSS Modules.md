---
originalPath: Web/React/基础/CSS Modules.md
primaryCategory: 计算机/前端/React
categories:
  - path: 计算机/前端/React
    reason: >-
      核心学习对象为“CSS Modules”，正文依据：“create-react-app 会把 .module.css 或者 .module.scss
      结尾的文件当成 CSS Modules 来处理，所以如果我们想要使用该功能，只需要将组件的css文件命名为 style.module.css
      这种结构，然后在组件中这样来引用 后面的用法和之前就完全一样了，对于不是以 .module.css
      结尾的css文件，会被当做普通css处理，不会做类名转换。”；据其实体与学习对象归入计算机/前端/React。
classificationStatus: confirmed
relations: []
tags:
  - 实体/React
---
### CSS Modules

`create-react-app` 会把 `.module.css` 或者 `.module.scss` 结尾的文件当成 `CSS Modules` 来处理，所以如果我们想要使用该功能，只需要将组件的css文件命名为 `style.module.css` 这种结构，然后在组件中这样来引用

```ts
import styles from './style.module.css'
```

后面的用法和之前就完全一样了，对于不是以 `.module.css` 结尾的css文件，会被当做普通css处理，不会做类名转换。

ComponentA/index.tsx

```jsx
import style from './style.module.css'
export default function ComponentA() {
  return (
    <div className="ComponentA">
      <div className={style.children}>
        <h1 className={style.title}>A</h1>
      </div>
    </div>
  );
}
```

ComponentA/style.module.css

```css
.children .title {
  color: red;
  font-size: 2em;
  font-weight: bold;
  text-align: center;
}
```

类似 Vue 的 scope

## 用两个模块的同名类验证隔离

两个组件分别导入自己的 .module.css 文件，并使用各自导出的同名键。核对 DOM 中的类名和生效样式。全局选择器、继承值和自定义属性仍需按 CSS 层叠检查。需要共享样式时验证构建器支持的组合语法和打包结果。
