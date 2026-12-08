---
originalPath: Python/基础/pythonPIP.md
primaryCategory: 计算机/工程化/包管理
categories:
  - path: 计算机/工程化/包管理
    reason: >-
      核心学习对象为“pythonPIP”，正文依据：“PIP 是 Python
      包或模块的包管理器，pip之于python，就像npm之于node。pip与npm类似，也有对于python包的查找、下载、安装、卸载的功能。
      **注释：**如果您使用的是 Python 3.4 或更高版本，则默认情况下会包含 PIP。”；据其实体与学习对象归入计算机/工程化/包管理。
classificationStatus: confirmed
relations:
  - target: 计算机/工程化/包管理/使用 NPM 管理软件包.md
    type: similar
    label: 主题对照
    reason: 共同管理包的安装、依赖与版本；pip 和 npm 服务不同语言生态。
    evidence: "源笔记：PIP 是 Python 包或模块的包管理器，pip之于python，就像npm之于node。pip与npm类似，也有对于python包的查找、下载、安装、卸载的功能。 **注释：**如果您使用的是 Python 3.4 或更高版本，则默认情况下会包含 PIP。；目标笔记：npm（Node 包管理工具）是一个命令行工具，用于安装、创建和分享为 Node.js 编写的 JavaScript 代码包。在 npm 上有许多开放源码软件包，所以在项目启动之前，需要一些时间来探索，这样你就不会最后重新创建轮子来处理像日期或从 API 获取数据这样的事项。 Yarn\_是 npm 的一个替代选择。"
    status: inferred
tags: []
---
## 什么是 PIP？

PIP 是 Python 包或模块的包管理器，pip之于python，就像npm之于node。pip与npm类似，也有对于python包的查找、下载、安装、卸载的功能。

**注释：**多数 Python 官方安装包含 pip，系统发行版或精简环境可能需要单独安装。

## 查找包

在 https://pypi.org/，您可以找到更多的包。

## 导出当前环境包

```shell
pip freeze >requirements.txt
```

同时也可以把这个环境文件给别人，可在满足版本和平台条件的环境中按清单尝试安装这些包：`pip install -r requirements.txt`

## 卸载所有的python包

```shell
pip uninstall -r modules.txt -y
```

## 确认在正确环境生成和安装清单

先在虚拟环境中用 `python -m pip --version` 核对 pip 所属解释器，再从该环境提取依赖。freeze 是当前已装包的快照，可能包括本地路径、开发依赖和平台专属包。复现时还应记录 Python 版本、平台和依赖来源。批量卸载仅适用于明确可重建的虚拟环境。[pip 用户指南](https://pip.pypa.io/en/stable/user_guide/)
