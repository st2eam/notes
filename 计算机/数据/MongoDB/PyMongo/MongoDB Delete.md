---
originalPath: Python/PyMongo/MongoDB Delete.md
primaryCategory: 计算机/数据/MongoDB/PyMongo
categories:
  - path: 计算机/数据/MongoDB/PyMongo
    reason: >-
      核心学习对象为“MongoDB Delete”，正文依据：“要删除一个文档，我们使用 delete_one() 方法。 delete_one()
      方法的第一个参数是 query 对象，用于定义要删除的文档。”；据其实体与学习对象归入计算机/数据/MongoDB/PyMongo。
classificationStatus: confirmed
relations: []
tags:
  - 实体/MongoDB
  - 实体/PyMongo
---
## 删除文档

要删除一个文档，我们使用 `delete_one()` 方法。

`delete_one()` 方法的第一个参数是 query 对象，用于定义要删除的文档。

**注释：**如果查询找到了多个文档，则仅删除第一个匹配项。

```python
mycol.delete_one({ "address": "Mountain 21" })
```

## 删除多个文档

要删除多个文档，请使用 `delete_many()` 方法。

`delete_many()` 方法的第一个参数是一个查询对象，用于定义要删除的文档。

删除地址以字母 S 开头的所有文档：

```python
x = mycol.delete_many({ "address": {"$regex": "^S"} })

print(x.deleted_count, " documents deleted.")
```

## 删除集合中的所有文档

要删除集合中的所有文档，请把**空的查询对象**传递给 `delete_many()` 方法：

删除 "customers" 集合中的所有文档：

```python
x = mycol.delete_many({})

print(x.deleted_count, " documents deleted.")
```

## 用同一个筛选条件预览和复核

对单条数据优先按唯一标识匹配。对批量数据可以先按同一筛选预览几个样本并确认范围，再检查操作结果中的 deleted_count。预览之后集合可能继续写入，结果不一定和刚才的计数相同。删除所有文档后集合和索引一般仍保留，删除集合是另一项操作。[PyMongo 删除文档](https://www.mongodb.com/docs/languages/python/pymongo-driver/current/crud/delete/)
