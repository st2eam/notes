---
originalPath: Python/PyMongo/index.md
primaryCategory: 计算机/数据/MongoDB/PyMongo
categories:
  - path: 计算机/数据/MongoDB/PyMongo
    reason: >-
      核心学习对象为“index”，正文依据：“Python 需要 MongoDB 驱动程序来访问 MongoDB 数据库。 要在 MongoDB
      中创建数据库，首先要创建 MongoClient 对象，然后使用正确的 IP 地址和要创建的数据库的名称指定连接
      URL。”；据其实体与学习对象归入计算机/数据/MongoDB/PyMongo。
classificationStatus: confirmed
relations: []
tags:
  - 实体/MongoDB
  - 实体/PyMongo
categoryOverview: 计算机/数据/MongoDB/PyMongo
---
## PyMongo

Python 需要 MongoDB 驱动程序来访问 MongoDB 数据库。

```shell
python -m pip install pymongo
```

### 创建数据库

要在 MongoDB 中创建数据库，首先要创建 MongoClient 对象，然后使用正确的 IP 地址和要创建的数据库的名称指定连接 URL。

取数据库句柄本身不会创建数据库。驱动通常在实际操作时确认服务器能否访问。

```python
import pymongo

myclient = pymongo.MongoClient("mongodb://localhost:27017/")

mydb = myclient["mydatabase"]
```

可以显式创建集合，也可在首次写入时由 MongoDB 创建此前不存在的集合。

#### 检查数据库是否存在

```python
dblist = myclient.list_database_names()
if "mydatabase" in dblist:
  print("The database exists.")
```

### 创建集合

要在 MongoDB 中创建集合，请使用数据库对象并指定要创建的集合的名称。

这里取得集合句柄。实际创建取决于显式建集合或写入等服务器操作。

```python
mycol = mydb["customers"]
```

检查 "customers" 集合是否存在：

```python
collist = mydb.list_collection_names()
if "customers" in collist:
  print("The collection exists.")
```

### 如何使用

用法与其他语言驱动程序都大致相同。


## 分类导航

- 上级：[[计算机/数据/MongoDB/index|计算机/数据/MongoDB]]


## 分类成员

- [[计算机/数据/MongoDB/PyMongo/MongoDB Delete|MongoDB Delete]]
- [[计算机/数据/MongoDB/PyMongo/MongoDB Insert|MongoDB Insert]]
- [[计算机/数据/MongoDB/PyMongo/MongoDB Query|MongoDB Query]]
- [[计算机/数据/MongoDB/PyMongo/MongoDB Update|MongoDB Update]]

- [[计算机/编程语言/Python/index|Python]] · 交叉分类

## 从连接检查到首次读回

持有 MongoClient 后，可用 `client.admin.command("ping")` 确认服务能响应。需要校验或特殊集合选项时，先显式创建集合。对教学数据写入后，用返回的 `_id` 进行读取。列库和列集合还受身份权限影响。[MongoDB：数据库和集合](https://www.mongodb.com/docs/manual/core/databases-and-collections/)
