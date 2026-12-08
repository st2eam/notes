---
originalPath: Python/基础/python语法.md
primaryCategory: 计算机/编程语言/Python
categories:
  - path: 计算机/编程语言/Python
    reason: >-
      核心学习对象为“python语法”，正文依据：“缩进指的是代码行开头的空格。 在其他编程语言中，代码缩进仅出于可读性的考虑，而 Python
      中的缩进非常重要。”；据其实体与学习对象归入计算机/编程语言/Python。
classificationStatus: confirmed
relations: []
tags:
  - 实体/Python
---
## Python 缩进

缩进指的是代码行开头的空格。

在其他编程语言中，代码缩进仅出于可读性的考虑，而 Python 中的缩进非常重要。

Python 使用缩进来指示代码块。空格数取决于程序员，但至少需要一个。您必须在同一代码块中使用相同数量的空格，否则 Python 会出错。

## Python 变量

在 Python 中，Python 没有声明变量的命令，变量是在为其赋值时创建的：

Python 中的变量不需要使用任何特定类型声明，甚至可以在设置后更改其类型。

```python
x = 6
x = "Hello, World!" #字符串变量可以使用单引号或双引号进行声明
```

Python 允许您在一行中为多个变量赋值：

```python
x, y, z = "Orange", "Banana", "Cherry"
print(x)
print(y)
print(z)
```

您也可以在一行中为多个变量分配相同的值：

```python
x = y = z = "Orange"
print(x)
print(y)
print(z)
```

### global 关键字

通常，在函数内部创建变量时，该变量是局部变量，只能在该函数内部使用。

要在函数内部创建全局变量，您可以使用 global 关键字。

```python
def myfunc():
  global x
  x = "fantastic"

myfunc()

print("Python is " + x)
```

## Python 注释

Python 拥有对文档内代码进行注释的功能。

注释以 ＃ 开头，Python 将其余部分作为注释呈现：

```python
#This is a comment.
print("Hello, World!")
```

## 多行注释

Python 实际上没有多行注释的语法。

要添加多行注释，您可以为每行插入一个 `＃`：

```python
#This is a comment
#written in
#more than just one line
print("Hello, World!")
```

或者，以不完全符合预期的方式，您可以使用多行字符串。

由于 Python 将忽略未分配给变量的字符串文字，因此您可以在代码中添加多行字符串（三引号），并在其中添加注释：

```python
"""
This is a comment
written in 
more than just one line
"""
print("Hello, World!")
```

只要字符串未分配给变量，Python 就会读取代码，然后忽略它，这样您就已经完成了多行注释。

## Python 输入输出

**输入**

```python
x = input()
```

**输出**

```python
print("Hello ", x)
```

## 从缩进判断块，再确认名字绑定

对可读代码通常统一使用四空格，避免混用制表符。函数内给名称赋值通常产生局部绑定，修改模块变量才用 global，修改外层函数绑定则是 nonlocal。input 返回 str，转成整数要处理失败。独立三引号文本是字符串表达式，只有在约定位置可当作文档字符串。
