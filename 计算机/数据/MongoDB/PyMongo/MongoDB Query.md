---
originalPath: Python/PyMongo/MongoDB Query.md
primaryCategory: 计算机/数据/MongoDB/PyMongo
categories:
  - path: 计算机/数据/MongoDB/PyMongo
    reason: >-
      核心学习对象为“MongoDB Query”，正文依据：“find_one() 方法返回选择中的第一个匹配项。 find()
      方法返回选择中的所有匹配项。”；据其实体与学习对象归入计算机/数据/MongoDB/PyMongo。
classificationStatus: confirmed
relations:
  - target: 计算机/基础/编程概念/正则表达式.md
    type: similar
    label: 正文概念对照
    reason: 原笔记明确讨论“正则表达式”：### 使用正则表达式来筛选；目标笔记专门说明该概念，具体接口与适用条件仍需区分。
    evidence: 源笔记正文：### 使用正则表达式来筛选；目标笔记：正则表达式是构成搜索模式（search pattern）的字符序列。
    status: inferred
tags:
  - 实体/MongoDB
  - 实体/PyMongo
---
## MongoDB 查询

`find_one()` 返回一个匹配文档，未匹配时返回 None。需要指定第一项的含义时应排序。

`find()` 返回用于遍历匹配文档的 Cursor，通常按批次从服务端读取。

在集合中查找文档时，您能够使用 query 对象过滤结果。

`find()` 方法的第一个参数是 query 对象，用于限定搜索。

查找地址为 "Park Lane 38" 的文档：

```python
mydoc = mycol.find({ "address": "Park Lane 38" })
for x in mydoc:
  print(x)
```

### 只返回某些字段

`find()` 方法的第二个参数是描述包含在结果中字段的对象。

此参数是可选的，如果省略，则所有字段都将包含在结果中。

只返回姓名和地址，而不是 _ids：

```python
for x in mycol.find({},{ "_id": 0, "name": 1, "address": 1 }):
  print(x)
```

## 高级查询

如需进行高级查询，可以使用修饰符作为查询对象中的值。

`{"$gt": "S"}` 是按比较规则筛选严格大于字符串 S 的地址，而前缀条件可使用下节的正则。字符串比较还取决于排序规则。

以下演示严格大于 S 的范围条件。

```python
mydoc = mycol.find({ "address": { "$gt": "S" } })
```

### 使用正则表达式来筛选

您也可以将正则表达式用作修饰符。

正则表达式只能用于查询字符串。

如果只查找 "address" 字段以字母 "S" 开头的文档，请使用正则表达式 `{"$regex": "^S"}`：

查找地址以字母 "S" 开头的文档：

```python
mydoc = mycol.find({ "address": { "$regex": "^S" } })
```

### 限定结果

要限制 MongoDB 中的结果，我们使用 `limit()` 方法。

`limit()` 方法接受一个参数，定义的数字表示返回的文档数。

把结果限定为只返回 5 个文档：

```python
myresult = mycol.find().limit(5)
```

### 结果排序

`sort()` 方法为 "fieldname"（字段名称）提供一个参数，为 "direction"（方向）提供一个参数（升序是默认方向）

```python
sort("name", 1) # 升序
sort("name", -1) # 降序
```
按姓名的字母顺序对结果进行排序：
```python
mydoc = mycol.find().sort("name")
```

## 让取前五条的结果可重现

先指定排序，例如以 name 为主键序、以 _id 作为同名时的第二排序字段，再限制条数。查询只返回所需字段时，可用包含型投影并单独去掉默认包含的 _id。核对选择条件本身的命中数和最后返回页的条数。[PyMongo：筛选和排序](https://www.mongodb.com/docs/languages/python/pymongo-driver/current/crud/query/specify-documents-to-return/)
