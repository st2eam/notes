# 世界政权参照图层

原作者为 **Cliopatria — Seshat Global History Databank and contributors**。本项目使用 [v0.2.2](https://github.com/Seshat-Global-History-Databank/cliopatria/releases/tag/v0.2.2) 的 [GeoJSON 压缩包](https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/v0.2.2/cliopatria.geojson.zip)，依照 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 分发经过下述处理的数据。[上游许可](https://github.com/Seshat-Global-History-Databank/cliopatria/blob/v0.2.2/LICENSE.md)逐字节保存在 [LICENSE.txt](LICENSE.txt)。参见[数据论文](https://doi.org/10.1038/s41597-025-04516-9)。

## 适用范围

世界政权图用于比较同一时期的不同地区。公元前 3400 年至公元 2024 年的每个非零年份都有数据，覆盖范围和精度随年代、地区而异。空白表示来源没有相应区域。政权之间可能重叠，区域轮廓和起止年代可能有争议。数据分期不能直接作为建国、灭亡或逐年边界变动的证据。

公元前 400 年可见 32 个独立区域，包括秦、楚、齐、燕、赵、魏、韩。此时秦的图形沿用前 404 年至前 351 年的同一条记录。与项目中的地名坐标对照，雍城落在已绘区域之外，安邑落在韩，蓟城落在赵。这类差异需要另行考证。此图层不用于判定城邑归属，也不与其他历史地图拼接、补面或替代其点击区域。

## 派生方式

- 读取原包中的 `cliopatria.geojson`。从 13,246 条记录中排除 377 条 `RELATION` 和 1,365 条组合区域（有 `Components` 或名称以左圆括号开头），保留 11,504 条独立 `POLITY` 记录。组合区域与成员同时展示会导致重复覆盖。
- 按 `FromYear` 到 `ToYear` 的闭区间筛选。公元前年份用负数，公元后年份用正数。来源有 5 条记录止于 0，显示时将终点记为前 1 年。没有插值或回退到邻近年份。
- 记录按时间分片，跨片有效的记录随片保留。片内复用相同的政权元数据和坐标环。坐标使用 WGS 84，经纬度保留五位小数，按 GeoJSON 右手规则整理环方向。存储时省去重复的闭合点，以纬度、经度顺序进行差分编码。读取后恢复为闭合的 `[经度, 纬度]`。没有裁切、平滑或额外抽稀。标签取最大多边形内部的点，不代表都城坐标。
- `sourceIndex` 是原始要素数组中的零起始下标。政权 ID 由来源的 `Wikidata` 字段和原名的 SHA-256 前 12 位组成，只用于同一来源内的识别。不同分期可共享同一政权 ID。
- 原名保存在 `originalName`。本项目在 [names.zh.json](names.zh.json) 中补充了部分中文显示名，依据原名、来源的百科标识和项目已有译名整理。部分现代译名按 Wikidata 标识匹配自 [Natural Earth 5.1.1 的 NAME_ZH](../sources/modern/SOURCES.md)，只使用名称。未提供中文名称时保留来源原文。

## 五位小数精度下的几何校验

原始压缩包中入选的 11,504 条记录均为有效几何。其中 7 条在逐点四舍五入时出现边界自交。仅对下表中的记录，从原始高精度几何出发，使用 Shapely 2.1.2 的 `set_precision(grid_size=0.00001, mode="valid_output")` 处理，再按统一规则编码。其他 11,497 条记录沿用原先的逐点舍入结果。

| 原始下标 | 来源原名 | 来源分期（公元） |
| --- | --- | --- |
| 1857 | Scandinavian minor kingdoms | 523–792 |
| 3134 | Old Kingdom of Norway | 870–874 |
| 4607 | Pala Empire | 1111–1146 |
| 7174、7344、7937 | Songhai Empire | 1475–1496、1497–1563、1564–1594 |
| 9412 | Holy Roman Empire Minor States | 1741–1743 |

下标 1857 的组成多边形从 45 个变为 43 个，仍保留两个孔洞。其他 6 条的多边形数和孔洞数均未变化。7 条记录在经纬度平面上与原始几何的面积相对差均小于 0.0002%。这一数值只用于检查处理损耗，不能衡量历史疆界的可信度。所有标签位置保持不变。

## 复核与构建

原包 SHA-256 为 `20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003`。[manifest.json](manifest.json) 记录各片时间范围、字节数和校验值。原始压缩包不随站点分发。

在仓库根目录执行下列命令。默认校验随站点提供的许可和分片。拓扑检查与重新构建使用 `scripts/history/requirements-territories.txt` 中固定的 Python 依赖。浏览器解码不需要这些依赖。

`--check-topology` 离线解码各分片，校验面有效性、标签位置和跨片一致性。`--archive` 从本地原包重新计算并逐字节比较。最后一条命令会下载固定版本，校验后重新生成分片。

```sh
python3 -I scripts/geo/build-clio-world.py
python3 -I scripts/geo/build-clio-world.py --check-topology
python3 -I scripts/geo/build-clio-world.py --archive /path/to/cliopatria.geojson.zip
node --test tests/clio-world.test.mjs
python3 -I scripts/geo/build-clio-world.py --download --write --check-topology
```
