---
originalPath: Python/NumPy/NumPy数据类型.md
primaryCategory: 数学/科学计算/NumPy
categories:
  - path: 数学/科学计算/NumPy
    reason: >-
      核心学习对象为“NumPy数据类型”，正文依据：“NumPy 有一些额外的数据类型，并通过一个字符引用数据类型，例如 i 代表整数，u
      代表无符号整数等。 以下是 NumPy 中所有数据类型的列表以及用于表示它们的字符。”；据其实体与学习对象归入数学/科学计算/NumPy。
classificationStatus: confirmed
relations: []
tags:
  - 实体/NumPy
---
## NumPy 中的数据类型

`dtype` 指定数组元素的数值类别、字节数以及适用时的字节序。以下是分类字段 `dtype.kind` 的例子，它的字母与构造类型时的单字符别名不完全相同。布尔型建议传 `bool` 或 `np.bool_`。

| `dtype.kind` | 类别 | 例子 |
| --- | --- | --- |
| `b` | 布尔 | `np.bool_` |
| `i`、`u` | 有符号、无符号整数 | `np.int32`、`np.uint8` |
| `f`、`c` | 浮点、复数 | `np.float64`、`np.complex128` |
| `M`、`m` | 日期时间、时间差 | `datetime64[D]`、`timedelta64[h]` |
| `S`、`U` | 固定长度字节串、Unicode 字符串 | `S4`、`U4` |
| `O`、`V` | Python 对象引用、原始记录存储 | `object`、`V8` |

### 检查数组的数据类型

先运行 `import numpy as np`。下例原行注释显示 `int32`，该宽度随平台及版本而异，读取 `arr.dtype`、`arr.itemsize` 得到实际值。

```python
arr = np.array([1, 2, 3, 4])

print(arr.dtype)# int32
```

### 用已定义的数据类型创建数组

明确需要 32 位整数时，可写 `np.array([1, 2, 3], dtype=np.int32)`。原例的 `S` 表示固定长度字节串；`i8` 表示 8 字节的有符号整数。

```python
arr = np.array([1, 2, 3, 4], dtype='S')

print(arr)
print(arr.dtype)
```

```python
arr = np.array([1, 2, 3, 4], dtype='i8')

print(arr)
print(arr.dtype)# int64
```

### 假如值无法转换会怎样？

一般不能解析的内容会报错，而超范围或有损类型转换的具体行为需按输入与版本检查。检查整数边界可用 `np.iinfo(np.int8).max`，其值为 127。若 `x = np.array([120], dtype=np.int8)`，则 `(x + x).tolist()` 为 `[-16]`；先转成 `np.int32` 再乘 2 则得到 `[240]`。

### 转换已有数组的数据类型

浮点转整数向零截断；非零值转布尔型通常为真。以下先把浮点转为整数，再转布尔型，因此中间的 0.1 已变为 0。若直接将原数组 `arr.astype(bool)`，结果三个元素均为真。要求类型层面可安全转换时可用 `astype(target, casting="safe")`；默认通常返回副本，允许复用时可以使用 `copy=False`。

```python
import numpy as np
arr = np.array([1.1, 0.1, 3.1])

newarr = arr.astype('i')

print(newarr)
print(newarr.dtype)

newarr2 = newarr.astype(bool)

print(newarr2)
print(newarr2.dtype)

```

- [NumPy 官方类型指南](https://numpy.org/doc/stable/user/basics.types.html)和[数据类型对象](https://numpy.org/doc/stable/reference/arrays.dtypes.html)。
