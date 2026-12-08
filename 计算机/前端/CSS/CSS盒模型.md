---
originalPath: Web/CSS/CSS盒模型.md
primaryCategory: 计算机/前端/CSS
categories:
  - path: 计算机/前端/CSS
    reason: >-
      核心学习对象为“CSS盒模型”，正文依据：“CSS box-sizing 属性允许我们在元素的总宽度和高度中包括内边距（填充）和边框。
      默认情况下，元素的宽度和高度是这样计算的：”；据其实体与学习对象归入计算机/前端/CSS。
classificationStatus: confirmed
relations: []
tags:
  - 实体/CSS
---
## 盒模型

### CSS Box Sizing

CSS box-sizing 属性允许我们在元素的总宽度和高度中包括内边距（填充）和边框。

#### 假如不指定 CSS box-sizing 属性

默认情况下，元素的宽度和高度是这样计算的：

width + padding + border = 元素的实际宽度
height + padding + border = 元素的实际高度

![image](https://www.w3school.com.cn/i/css/boxmodel.gif)

#### 如果使用 CSS box-sizing 属性

box-sizing 属性允许我们在元素的总宽度和高度中包括内边距和边框。

如果在元素上设置了 box-sizing: border-box;，则宽度和高度会包括内边距和边框：

```css
* {
  box-sizing: border-box;
}
```

### CSS 内边距

CSS padding 属性用于在任何定义的边界内的元素内容周围生成空间。

### CSS 外边距

CSS margin 属性用于在任何定义的边框之外，为元素周围创建空间。

如果 margin 属性有四个值：

```
margin: 25px 50px 75px 100px;
```

上外边距是 25px  
右外边距是 50px  
下外边距是 75px  
左外边距是 100px  

### auto 值

您可以将 margin 属性设置为 auto，以使元素在其容器中水平居中。

## 用同一宽度复算边框盒

当 width 为 200px、两侧 padding 各 10px、两侧边框各 2px 时，content-box 的边框盒为 224px，border-box 的边框盒为 200px。外边距不计入此宽度，正常块布局里的垂直外边距还可能折叠。需要全组件统一 box-sizing 时也要检查伪元素是否参加规则。
