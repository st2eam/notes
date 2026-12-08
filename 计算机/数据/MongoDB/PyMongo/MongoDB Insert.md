---
originalPath: Python/PyMongo/MongoDB Insert.md
primaryCategory: 计算机/数据/MongoDB/PyMongo
categories:
  - path: 计算机/数据/MongoDB/PyMongo
    reason: >-
      核心学习对象为“MongoDB Insert”，正文依据：“要在 MongoDB 中把记录或我们所称的文档插入集合，我们使用
      insert_one() 方法。 insert_one()
      方法的第一个参数是字典，其中包含希望插入文档中的每个字段名称和值。”；据其实体与学习对象归入计算机/数据/MongoDB/PyMongo。
classificationStatus: confirmed
relations: []
tags:
  - 实体/MongoDB
  - 实体/PyMongo
---
## 插入集合

要在 MongoDB 中把记录或我们所称的文档插入集合，我们使用 `insert_one()` 方法。

`insert_one()` 方法的第一个参数是字典，其中包含希望插入文档中的每个字段名称和值。

在 "customers" 集合中插入记录：

```python
import pymongo

myclient = pymongo.MongoClient("mongodb://localhost:27017/")
mydb = myclient["mydatabase"]
mycol = mydb["customers"]

mydict = { "name": "Bill", "address": "Highway 37" }

x = mycol.insert_one(mydict)
```

### 返回 _id 字段

`insert_one()` 方法返回 `InsertOneResult` 对象，该对象拥有属性 `inserted_id`，用于保存插入文档的 id。

```python
print(x.inserted_id)
```

## 插入多个文档

要将多个文档插入 MongoDB 中的集合，我们使用 `insert_many()` 方法。

`insert_many()` 方法的第一个参数是包含字典的列表，其中包含要插入的数据：

```python
import pymongo

myclient = pymongo.MongoClient("mongodb://localhost:27017/")
mydb = myclient["mydatabase"]
mycol = mydb["customers"]

mylist = [
    {"name": "Amy", "address": "Apple st 652"},
    {"name": "Hannah", "address": "Mountain 21"},
    {"name": "Michael", "address": "Valley 345"},
    {"name": "Sandy", "address": "Ocean blvd 2"},
    {"name": "Betty", "address": "Green Grass 1"},
    {"name": "Richard", "address": "Sky st 331"},
    {"name": "Susan", "address": "One way 98"},
    {"name": "Vicky", "address": "Yellow Garden 2"},
    {"name": "Ben", "address": "Park Lane 38"},
    {"name": "William", "address": "Central st 954"},
    {"name": "Chuck", "address": "Main Road 989"},
    {"name": "Viola", "address": "Sideway 1633"}
]

x = mycol.insert_many(mylist)

# 打印被插入文档的  _id 值列表：
print(x.inserted_ids)
```

`insert_many()` 方法返回 `InsertManyResult` 对象，该对象拥有属性 `inserted_ids`，用于保存被插入文档的 id。

## 批量插入失败后先确认已有行

默认有序插入中，中间发生重复键错误，之前的文档仍可能已经写入。可按预先指定的唯一业务标识或 _id 核对已存在的文档，再处理剩余条目。若通过业务唯一性实现重试，应同时校验已有记录的内容是否符合本次请求。[PyMongo 插入文档](https://www.mongodb.com/docs/languages/python/pymongo-driver/current/crud/insert/)
