---
originalPath: Web/React/react-router/V6/Router Auth.md
primaryCategory: 计算机/前端/React
categories:
  - path: 计算机/前端/React
    reason: >-
      核心学习对象为“Router Auth”，正文依据：“src\components\RouterGuard
      src\components\RouterView”；据其实体与学习对象归入计算机/前端/React。
classificationStatus: confirmed
relations: []
tags:
  - 实体/React
---
## Auth Example

src\components\RouterGuard

```tsx
import { Navigate } from "react-router-dom";
interface Props {
  guard: boolean;
  element: JSX.Element;
}
export default function RouterGuard(props: Props) {
  const authed = props.guard;
  return (
    authed ? props.element : < Navigate to="/login" replace />
  )
}
```

src\components\RouterView

```tsx
import './style.css';
import Home from '../../pages/Home';
import Login from '../../pages/Login';
import NotFound from '../../pages/NotFound';
import RouterGuard from '../RouterGuard';
import { Routes, Route, Outlet } from "react-router-dom";

export default function RouterView() {
  return (
    <div className="router-view">
      <Routes>
        <Route path="/" element={<RouterGuard guard={false} element={<Home />} />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Outlet />
    </div>
  );
}
```

## 覆盖检查中、已登录和未登录三条路径

示例以布尔值直接模拟鉴权。真实界面可先展示检查中状态，避免会话未加载就被重定向。对未登录用户记录原目标和跳转方式，登录完成后核对是否返回原路由。路由守卫负责界面导航，资源访问仍需由服务端按会话执行授权。
