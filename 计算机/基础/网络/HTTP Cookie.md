---
originalPath: Web/JavaScript/Network/HTTP Cookie.md
primaryCategory: 计算机/基础/网络
categories:
  - path: 计算机/基础/网络
    reason: >-
      核心学习对象为“HTTP Cookie”，正文依据：“HTTP Cookie（也叫 Web Cookie 或浏览器
      Cookie）是服务器发送到用户浏览器并保存在本地的一小块数据，它会在浏览器下次向同一服务器再发起请求时被携带并发送到服务器上。通常，它用于告知服务端两个请求是否来自同一浏览器，如保持用户的登录状态。Cookie
      使基于无状态的 HTTP 协议记录稳定的状态信息成为了可能。 Cookie
      主要用于以下三个方面：”；据其实体与学习对象归入计算机/基础/网络。
classificationStatus: confirmed
relations: []
tags: []
---
# HTTP Cookie

HTTP Cookie（也叫 Web Cookie 或浏览器 Cookie）是服务器发送到用户浏览器并保存在本地的一小块数据，之后浏览器按域、路径、传输安全及站点策略决定是否把它随请求发送。通常，它用于告知服务端两个请求是否来自同一浏览器，如保持用户的登录状态。Cookie 使基于[无状态](https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview#http_is_stateless_but_not_sessionless)的 HTTP 协议记录稳定的状态信息成为了可能。

Cookie 主要用于以下三个方面：

- 会话状态管理（如用户登录状态、购物车或其它需要记录的信息）
- 个性化设置（如用户自定义设置、主题等）
- 浏览器行为跟踪（如跟踪分析用户行为等）

Cookie 曾一度用于客户端数据的存储，因当时并没有其它合适的存储办法而作为唯一的存储手段，但现在随着现代浏览器开始支持各种各样的存储方式，用于纯本地持久化时，也可以选用其它存储方式。浏览器会在满足 Cookie 适用条件的请求里携带它，会带来额外的性能开销（尤其是在移动环境下）。新的浏览器 API 已经允许开发者直接将数据存储到本地，如使用 [Web storage API](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Storage_API "DOM Storage") （本地存储和会话存储）或 [IndexedDB](https://developer.mozilla.org/zh-CN/docs/Web/API/IndexedDB_API) 。

## [创建 Cookie](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Cookies#%E5%88%9B%E5%BB%BAcookie "Permalink to 创建 Cookie")

当服务器收到 HTTP 请求时，服务器可以在响应头里面添加一个 [`Set-Cookie`](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Headers/Set-Cookie) 选项。浏览器收到响应后通常会保存下 Cookie，之后在匹配范围的请求中通过  [`Cookie`](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Headers/Cookie) 请求头部将 Cookie 信息发送给服务器。另外，Cookie 的过期时间、域、路径、有效期、适用站点都可以根据需要来指定。

### Set-Cookie 响应头部和Cookie 请求头部

服务器使用 `Set-Cookie`响应头部向用户代理（一般是浏览器）发送 Cookie 信息。一个简单的 Cookie 可能像这样：

```http
Set-Cookie: <cookie 名>=<cookie 值>
```

服务器通过该头部告知客户端保存 Cookie 信息。

```http
HTTP/1.0 200 OK
Content-type: text/html
Set-Cookie: yummy_cookie=choco
Set-Cookie: tasty_cookie=strawberry

[页面内容]
```

对符合这些 Cookie 发送条件的新请求，浏览器会将保存的信息通过 [`Cookie`](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Headers/Cookie) 请求头部再发送给服务器。

```http
GET /sample_page.html HTTP/1.1
Host: www.example.org
Cookie: yummy_cookie=choco; tasty_cookie=strawberry
```

如何在Node.js服务端程序中设置 `Set-Cookie` 响应头信息

```ts
response.setHeader('Set-Cookie', ['type=ninja', 'language=javascript']);
```

### [定义 Cookie 的生命周期](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Cookies#%E5%AE%9A%E4%B9%89_cookie_%E7%9A%84%E7%94%9F%E5%91%BD%E5%91%A8%E6%9C%9F "Permalink to 定义 Cookie 的生命周期")

Cookie 的生命周期可以通过两种方式定义：

- 会话期 Cookie 是最简单的 Cookie：浏览器关闭之后它会被自动删除，也就是说它仅在会话期内有效。会话期 Cookie 不需要指定过期时间（`Expires`）或者有效期（`Max-Age`）。需要注意的是，有些浏览器提供了会话恢复功能，这种情况下即使关闭了浏览器，会话期 Cookie 也会被保留下来，就好像浏览器从来没有关闭一样，这会导致 Cookie 的生命周期无限期延长。
- 持久性 Cookie 的生命周期取决于过期时间（`Expires`）或有效期（`Max-Age`）指定的一段时间。

```http
Set-Cookie: id=a3fWa; Expires=Wed, 21 Oct 2015 07:28:00 GMT;
```

## 会话标识与传输保护

服务器通过响应字段设置 Cookie，浏览器按域、路径及其他属性判断何时发送。Cookie 可以只保存会话标识，实际用户数据保存在服务器中。

Cookie 本身不是加密机制，不能单独提供传输保密。

## 分别验证保存、发送和服务端会话

浏览器收到 Set-Cookie 后要核对它是否被接收保存，后续请求再核对实际发出的 Cookie。Secure 限定安全传输，HttpOnly 限制脚本直接读取，SameSite 影响跨站发送。若既配置 Max-Age 又配置 Expires，通常优先使用 Max-Age。浏览器保存会话标识与服务端仍认定会话有效也是两件事，应按业务检查过期和注销。[RFC 6265](https://www.rfc-editor.org/rfc/rfc6265) · [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)
