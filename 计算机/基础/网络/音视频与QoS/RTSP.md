---
title: RTSP
primaryCategory: 计算机/基础/网络/音视频与QoS
categories:
  - path: 计算机/基础/网络/音视频与QoS
    reason: 围绕RTSP解释单一网络概念的定义、工作机制与适用条件。
classificationStatus: confirmed
relations: []
tags:
  - 计算机网络
---
# RTSP

## 定义

实时流式协议 RTSP 用来控制媒体会话，如建立、播放、暂停与结束。

## 工作原理

它承担播放控制，不直接等同于媒体数据运输。控制通道与媒体通道可以分离，暂停命令也不意味着改变所有媒体数据报的格式。

## 示例

播放器发送 PAUSE 请求，媒体服务调整发送状态，之后再以 PLAY 继续。

## 从会话建立追到暂停与恢复

播放器通常先获得资源描述，再用 SETUP 确定会话及媒体运输参数。PLAY 发起播放，PAUSE 在支持的会话中暂停，TEARDOWN 可结束并释放相应状态。排查暂停仍有声画时，应检查服务端响应、尚未消耗的客户端缓存和当时使用的媒体传送方式。[RFC 7826](https://www.rfc-editor.org/rfc/rfc7826)
