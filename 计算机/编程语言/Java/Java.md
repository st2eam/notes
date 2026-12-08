---
originalPath: Fundamentals/Java.md
primaryCategory: 计算机/编程语言/Java
categories:
  - path: 计算机/编程语言/Java
    reason: >-
      核心学习对象为“Java”，正文依据：“声明语句：声明新的局部变量，该变量的类型必须和数组元素的类型匹配。其作用域限定在循环语句块，其值与此时数组元素的值相等。
      表达式：表达式是要访问的数组名，或者是返回值为数组的方法。”；据其实体与学习对象归入计算机/编程语言/Java。
classificationStatus: confirmed
relations: []
tags:
  - 实体/Java
---
## 增强 for 循环

```java
for(声明语句 : 表达式){
   //代码句子}
```

**声明语句**：声明新的局部变量，该变量的类型必须和数组元素的类型匹配。其作用域限定在循环语句块，其值与此时数组元素的值相等。

**表达式**：表达式可以产生数组，也可以产生适用的 Iterable。循环变量按赋值规则得到每个元素。

```java
public class App {
    public static void main(String[] args) {
        int[] numbers = { 10, 20, 30, 40, 50 };
        for (int i : numbers) {
            System.out.println(i/5);
        }
    }
}
```

> 旧结果记录列出了原数组元素。上面的代码实际执行 i / 5，运行结果依次为 2、4、6、8、10。

```java
10
20
30
40
50
```

## 读入一行字符串

```java
import java.util.Scanner;

Scanner s = new Scanner(System.in);
String Id = s.nextLine();
```

## 从编译到输入检查

把公开类 App 放在 App.java 中，使用对应 JDK 的 javac 检查编译后再运行。Scanner 的 nextLine 读取余下的一整行。若前一步使用 nextInt 或 next，当前行末尾可能仍有内容或换行，应按输入协议处理，不宜将所有空行一律吞掉。[Dev.java：javac](https://dev.java/learn/jvm/tools/core/javac/)
