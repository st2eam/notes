---
originalPath: C++/QT/QT 网络编程.md
primaryCategory: 计算机/前端/桌面应用/Qt
categories:
  - path: 计算机/前端/桌面应用/Qt
    reason: 正文为空或仅为占位内容；依据标题“QT 网络编程”暂归此类，待补充正文后复核。
classificationStatus: provisional
relations: []
tags:
  - 实体/Qt
---
Nothing

## 一次异步 HTTP 请求的记录顺序

用所属线程中可处理事件的 QNetworkAccessManager 创建请求，由 QNetworkReply 报告完成。完成时记录网络错误、HTTP 状态、读取结果及是否已收到主动取消，再安排 reply 的 deleteLater。Qt 6 的构建配置需链接 Qt Network。用本地测试服务分别验证成功、HTTP 错误、连接失败、超时或主动取消，避免在 GUI 线程阻塞等待。[Qt QNetworkAccessManager](https://doc.qt.io/qt-6/qnetworkaccessmanager.html)
