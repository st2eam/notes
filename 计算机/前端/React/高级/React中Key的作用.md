---
originalPath: Web/React/高级/React中Key的作用.md
primaryCategory: 计算机/前端/React
categories:
  - path: 计算机/前端/React
    reason: >-
      核心学习对象为“React中Key的作用”，正文依据：“跟 Vue 一样，React 也存在
      Diff算法，而元素key属性的作用是用于判断元素是新创建的还是被移动的元素，从而减少不必要的元素渲染
      因此key的值需要为每一个元素赋予一个确定的标识”；据其实体与学习对象归入计算机/前端/React。
classificationStatus: confirmed
relations: []
tags:
  - 实体/React
---
## 作用

跟 `Vue` 一样，`React` 也存在 `Diff`算法，而元素`key`属性的作用是用于判断元素是新创建的还是被移动的元素，从而减少不必要的元素渲染

因此`key`的值需要为每一个元素赋予一个确定的标识

如果列表数据渲染中，在数据后面插入一条数据，`key`作用并不大，如下：

```jsx
this.state = {
    numbers:[111,222,333]
}

insertMovie() {
  const newMovies = [...this.state.numbers, 444];
  this.setState({
    movies: newMovies
  })
}

<ul>
    {
        this.state.movies.map((item, index) => {
            return <li>{item}</li>
        })
    }
</ul>
```

前面的元素在`diff`算法中，前面的元素由于是完全相同的，并不会产生删除创建操作，在最后一个比较的时候，则需要插入到新的`DOM`树中

因此，在这种情况下，元素有无`key`属性意义并不大

下面再来看看在前面插入数据时，使用`key`与不使用`key`的区别：

```js
insertMovie() {
  const newMovies = [000 ,...this.state.numbers];
  this.setState({
    movies: newMovies
  })
}
```

当拥有`key`的时候，`react`根据`key`属性匹配原有树上的子元素以及最新树上的子元素，像上述情况只需要将000元素插入到最前面位置

当没有`key`的时候，所有的`li`标签都需要进行修改

同样，并不是拥有`key`值代表性能越高，如果说只是文本内容改变了，不写`key`反而性能和效率更高

主要是因为不写`key`是将所有的文本内容替换一下，节点不会发生变化

而写`key`则涉及到了节点的增和删，发现旧`key`不存在了，则将其删除，新`key`在之前没有，则插入，这就增加性能的开销

## 总结

良好使用`key`属性是性能优化的非常关键的一步，注意事项为：

- key 应该是唯一的
- key不要使用随机值（随机数在下一次 render 时，会重新生成一个数字）
- 使用 index 作为 key值，对性能没有优化

`react`判断`key`的流程具体如下图：

![img](https://static.vue-js.com/3b9afe10-dd69-11eb-ab90-d9ae814b240d.png)

## 把有状态行重排并比较两种 key

用稳定记录 id 和数组下标各创建一组列表，在一行输入后把该行换位，观察输入状态随记录还是位置移动。组件读取业务 id 时将其作为普通 prop 另传。确认需要丢弃旧状态时再改变 key。
