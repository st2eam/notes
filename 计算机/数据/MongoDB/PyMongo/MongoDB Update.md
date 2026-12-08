---
originalPath: Python/PyMongo/MongoDB Update.md
primaryCategory: 计算机/数据/MongoDB/PyMongo
categories:
  - path: 计算机/数据/MongoDB/PyMongo
    reason: >-
      核心学习对象为“MongoDB Update”，正文依据：“您可以使用 update_one() 方法来更新 MongoDB 中调用的记录或文档。
      update_one() 方法的第一个参数是 query
      对象，用于定义要更新的文档。”；据其实体与学习对象归入计算机/数据/MongoDB/PyMongo。
classificationStatus: confirmed
relations: []
tags:
  - 实体/MongoDB
  - 实体/PyMongo
---
## 更新集合

您可以使用 `update_one()` 方法来更新 MongoDB 中调用的记录或文档。

`update_one()` 方法的第一个参数是 query 对象，用于定义要更新的文档。

注释：如果查询找到多个记录，则仅更新第一个匹配项。第二个参数是定义文档新值的对象。

把地址 "Valley 345" 改为 "Canyon 123"：

```python
mycol.update_one({"address": "Valley 345"},
                 {"$set": {"address": "Canyon 123"}})
```

## 更新多个

如需更新符合查询条件的所有文档，请使用 `update_many()` 方法。

更新地址以字母 "S" 开头的所有文档：

```python
x = mycol.update_many({"address": {"$regex": "^S"}},
                      {"$set": {"name": "Minnie"}})

print(x.modified_count, "documents updated.")
```

## 区分命中目标和确实改变

若目标已经是新地址，matched_count 可能为 1，而 modified_count 为 0。要只改特定用户，可将稳定标识加入过滤器。普通更新找不到目标通常返回 0；启用 upsert 才会按相应规则插入新文档，复核时可检查 upserted_id。[PyMongo 更新文档](https://www.mongodb.com/docs/languages/python/pymongo-driver/current/crud/update/)
