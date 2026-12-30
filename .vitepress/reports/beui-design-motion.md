# 知识库设计与动效规范

本规范服务于 VitePress 正式站。信息架构、中文排版及绿色主题沿用本项目的导航原型。动效与控件依据 [beUI 动效指南](https://beui.dev/docs/motion-patterns)、[组件索引](https://beui.dev/r)、各演示页和公开安装包。下文覆盖和导航、阅读、可视化、实验相关的 38 个 Web 组件，逐项说明迁移边界。原站的 React 组件由 Vue 和 Motion 实现相同的交互意图，浏览器无需连接 beUI。

**读表方法**

- **文** 指官方文档或演示页说明。组件名称链接到相应页面，用于核对触发条件和动作。
- **码** 指从该行官方源码中提取。表内代码链接打开注册表 JSON，按 `files[].path` 找到文件，行号从该文件 `content` 首行算起。主文件后的短指纹取内容 SHA-256 的前 9 位，用于发现上游变化。文件名另列时在同一包中查找。秒数乘 1000 换算为 ms。
- **测** 指本次浏览器观测。除专列的本站复测，均来自官方演示。宽高取布局框，颜色、字号和圆角取计算样式，时序来自 Web Animations API。连续帧上的结果只代表该轮采样。
- **站** 指本仓库源码或本站实测。取值属于本站实现，不能用于反推官方参数。同一表格行的来源单元格覆盖本行所有数值。组件编号 C01–C38 用于跨表定位，P0–P2 是落地顺序。

## 一、视觉语言

### 1.1 材质、颜色和投影

|对象|浅色|深色|来源|
|---|---|---|---|
|页面 / 正文|`oklch(99% 0 0)` / `oklch(15% 0 0)`|`#151515` / `oklch(96% 0 0)`|码 [theme.css](https://beui.dev/theme.css) `--background`、`--foreground`|
|卡片 / 次级文字|`oklch(97% 0 0)` / `oklch(50% 0 0)`|`#1c1c1c` / `oklch(62% 0 0)`|码 [theme.css](https://beui.dev/theme.css) `--card`、`--muted-foreground`|
|强调色|`oklch(72% 0.18 195)`|`oklch(80% 0.18 195)`|码 [theme.css](https://beui.dev/theme.css) `--accent`|
|边线 / 加强边线|`oklch(15% 0 0 / 0.06)` / `oklch(15% 0 0 / 0.12)`|`rgb(255 255 255 / 0.05)` / `rgb(255 255 255 / 0.1)`|码 [theme.css](https://beui.dev/theme.css) `--border`、`--border-strong`|
|玻璃底 / 边线|`oklch(99% 0 0 / 0.55)` / `oklch(15% 0 0 / 0.08)`|`rgb(28 28 28 / 0.55)` / `rgb(255 255 255 / 0.08)`|码 [theme.css](https://beui.dev/theme.css) `--glass-bg`、`--glass-border`|
|玻璃底加强 / 减弱|`rgb(255 255 255 / 0.7)` / `rgb(255 255 255 / 0.45)`|`rgb(28 28 28 / 0.6)` / `rgb(21 21 21 / 0.45)`|码 [theme.css](https://beui.dev/theme.css) `--glass-strong-bg`、`--glass-thin-bg`|

|对象|数值|来源|
|---|---|---|
|玻璃表面|背景模糊 20px，饱和度 160%，边线 1px。内高光 `inset 0 1px 0 0 rgb(255 255 255 / 0.06)`，外阴影 `0 24px 60px -24px rgb(0 0 0 / 0.45)`|码 [theme.css](https://beui.dev/theme.css) `.glass`|
|加强 / 减弱玻璃|背景模糊 16px / 12px，后者边线 1px|码 [theme.css](https://beui.dev/theme.css) `.glass-strong`、`.glass-thin`|
|圆角|标签指示器声明 9999px，选择器触发按钮 20px、面板 16px，消息容器 22px|码 [tabs.tsx 644](https://beui.dev/r/tabs.json)、[select.tsx 61–62](https://beui.dev/r/select.json)、[animated-toast-stack.tsx 521](https://beui.dev/r/animated-toast-stack.json)|
|胶囊有效半径|标签 16px，文件树 18px，开关 14px。按短边的一半计算，避免把浏览器极大的圆角上限当作绘制半径|测 §4.1 的标签、文件树、开关尺寸|

### 1.2 本站映射

|角色|浅色|深色|来源|
|---|---|---|---|
|页面 / 侧栏 / 面板|`#fdfdfb` / `#f4f5f1` / `#ffffff`|`#191e1c` / `#202523` / `#222825`|站 [主题变量](../../public/ui/notes-theme.css)|
|正文 / 次级文字 / 线|`#242d29` / `#606d67` / `#e4e7e2`|`#e3e9e6` / `#adbab2` / `#363f3a`|站 [主题变量](../../public/ui/notes-theme.css)|
|强调 / 选中 / 悬停|`#216752` / `#dfebe3` / `#eff2ed`|`#94d1b9` / `#284439` / `#2d3531`|站 [主题变量](../../public/ui/notes-theme.css)|
|遮罩 / 玻璃|`rgb(25 38 33 / 0.24)` / `rgb(255 255 255 / 0.7)`|`rgb(0 0 0 / 0.48)` / `rgb(28 28 28 / 0.6)`|站 [主题变量](../../public/ui/notes-theme.css)|
|弹层 / 抽屉阴影|`0 16px 48px -12px rgb(0 0 0 / 0.25)` / `0 8px 24px -8px rgb(0 0 0 / 0.16)`|`0 16px 48px -12px rgb(0 0 0 / 0.55)` / `0 8px 24px -8px rgb(0 0 0 / 0.5)`|站 [主题变量](../../public/ui/notes-theme.css)|
|续读封面底色，按出现位置|`#e4efe8` / `#f6ebdf` / `#e5edf5`|`#223c33` / `#45352c` / `#26384b`|站 [workspace.css](../theme/components/vault/workspace.css) `.tone0` 至 `.tone2`|
|图谱节点 / 连线|`#528c79` / `#97b7ac`|`#86bea8` / `#466359`|站 [visuals.css](../theme/components/vault/visuals.css) `.vault-graph`|
|图谱工具栏、地图卡片和底栏|两种主题都用 20px 背景模糊与 160% 饱和度|浮层圆角 14px，地图详情 16px|站 [visuals.css](../theme/components/vault/visuals.css)、[workspace.css](../theme/components/vault/workspace.css)|

## 二、组件核心交互

“演示”列提供官方页面，“迁移”列描述正式站采用的范围。动作的参数和出处与下一节按编号对应。参数中的交互阈值同样按编号追溯。

|编号|组件与演示（文）|主要动作|本站迁移（站）|
|---|---|---|---|
|C01|[侧栏 · animated-sidebar](https://beui.dev/components/motion/animated-sidebar)|折叠到图标宽度或移出视口，子菜单跟随选中项|桌面整栏展开，移动端用抽屉|
|C02|[文件树 · file-tree](https://beui.dev/components/motion/file-tree)|箭头展开或折叠一级，选择文件夹或文件|点名称浏览，点箭头展开，箭头另转 90°|
|C03|[标签页 · tabs](https://beui.dev/components/motion/tabs)|点选切页，横向溢出可滚动，指示条对齐当前项|笔记标签只移动下划线，左右键切换|
|C04|[展开标签 · expandable-tabs](https://beui.dev/components/blocks/expandable-tabs)|选中项展开名称，其他项收回|仅参考，移动导航始终保留名称|
|C05|[面包屑 · breadcrumb](https://beui.dev/components/motion/breadcrumb)|按层跳转，收纳超长路径的中间项|路径按钮与省略菜单|
|C06|[共享背景 · shared-layout-bg](https://beui.dev/components/motion/shared-layout-bg)|在同组按钮间移动高亮背景|主导航与分段选择|
|C07|[按钮 · button-base](https://beui.dev/components/motion/button)|按下缩小，释放或取消恢复，禁用不触发|按不同宽度适配缩放|
|C08|[输入框 · input](https://beui.dev/components/motion/input)|聚焦改边框，编辑后按状态显示辅助图标|搜索有聚焦描边，输入法组字期间不提交|
|C09|[开关 · switch](https://beui.dev/components/motion/switch)|点击或空格切换，滑块横移|自动续读开关采用滑块弹簧|
|C10|[复选框 · checkbox](https://beui.dev/components/motion/checkbox)|点选、取消或进入部分选中，绘制勾线|图谱与地图保留原生多选|
|C11|[单选 · radio](https://beui.dev/components/motion/radio)|组内只选一项，指示点移位|实验选项保留原生单选或分段按钮|
|C12|[选择器 · select](https://beui.dev/components/motion/select)|展开项目，选中后收回并替换文字|排序、文件夹、深度使用原生 select|
|C13|[范围滑块 · range-slider](https://beui.dev/components/motion/range-slider)|拖动更新数值，填充长度与手柄同步|时间与实验数值实时更新|
|C14|[颜色选择 · color-picker](https://beui.dev/components/motion/color-picker)|拖动色板取色，按住显示放大镜|色彩实验保留教学取色器|
|C15|[前后对比 · before-after-slider](https://beui.dev/components/motion/before-after-slider)|拖动分割线，首次提示向两侧扫动|摄影实验保留原有比较逻辑|
|C16|[卡片 · card](https://beui.dev/components/motion/card)|按下卡片再松开，切换边框与阴影|续读封面与实验入口|
|C17|[表格 · table](https://beui.dev/components/motion/table)|选择行、按列排序或调整列宽|笔记列表只采用排序与行高亮|
|C18|[折叠区 · collapsible](https://beui.dev/components/motion/collapsible)|点击标题在展开和收起间切换|文件夹导读、关联笔记|
|C19|[手风琴 · bouncy-accordion](https://beui.dev/components/motion/bouncy-accordion)|展开一行，同时移动相邻行并吸收间隙|仅参考，树的同级分支可并存|
|C20|[侧边抽屉 · drawer](https://beui.dev/components/motion/drawer)|从边缘进场，点击遮罩或 Esc 关闭|手机左右栏|
|C21|[底部面板 · bottom-sheet](https://beui.dev/components/motion/bottom-sheet)|从底部展开，沿手柄拖动或关停|手机设置采用滑入时长，不实现拖拽关停|
|C22|[浮层 · popover](https://beui.dev/components/motion/popover)|锚定触发器，悬停或点击后呈现|面包屑与链接预览|
|C23|[提示 · tooltip](https://beui.dev/components/motion/tooltip)|悬停或键盘聚焦显示，离开关闭|图标 title 交给浏览器|
|C24|[模态框 · morphing-modal](https://beui.dev/components/motion/morphing-modal)|触发后扩展面板，将焦点限制在窗口中|设置与标签管理采用原生 dialog 配合弹簧|
|C25|[下拉菜单 · dropdown-menu](https://beui.dev/components/motion/dropdown-menu)|方向键移动，确认选项，Esc 返回按钮|更多操作和折叠路径菜单|
|C26|[上下文菜单 · context-menu](https://beui.dev/components/motion/context-menu)|右键或长按打开，靠近边缘时避让|保留右键及键盘菜单，触屏使用系统菜单|
|C27|[命令面板 · command-palette](https://beui.dev/components/blocks/command-palette)|键入筛选，方向键选择，回车执行，Esc 取消|Ctrl / ⌘ + P 命令与快速切换|
|C28|[更多动作 · overflow-actions](https://beui.dev/components/blocks/overflow-actions)|展开剩余按钮，折叠回单个入口|操作收入更多菜单|
|C29|[堆叠消息 · animated-toast-stack](https://beui.dev/components/motion/animated-toast-stack)|新增、自动消失或滑走，指向时展开|站内状态使用单条 live region|
|C30|[主题切换 · theme-toggle](https://beui.dev/components/motion/theme-toggle)|切换根主题，视图快照揭示新主题|采用矩形，缺 API 时直接切换|
|C31|[加载指示 · loader](https://beui.dev/components/motion/loader)|数据未完成时循环，完成即停|本站使用状态文字与重试|
|C32|[数字 · animated-number](https://beui.dev/components/motion/number)|数值变化时插值到目标，可等到进入视口再开始|仅参考，篇数直接显示最终值|
|C33|[滚动进度 · scroll-progress](https://beui.dev/components/motion/scroll-animation)|将当前滚动比例映射到进度条|按真实历史位置绘制续读卡|
|C34|[时间轴 · timeline](https://beui.dev/components/motion/timeline)|拖动定位，松手后惯性停到事件|拖动按年直达，跳年标线使用该弹簧|
|C35|[排序堆栈 · sortable-stack](https://beui.dev/components/motion/sortable-stack)|拖起、占位、松开后重排|仅参考，不改变实体文件顺序|
|C36|[滑动列表 · swipeable-list](https://beui.dev/components/blocks/swipeable-list)|侧滑露出操作区，按释放距离与速度决定停点|仅参考，列表保留浏览器滚动|
|C37|[柱图 · bar-chart](https://beui.dev/charts/bar-chart)|值变化时重排柱，触摸直接跟随，突出当前值|概率与评测沿用原数据，统一控件外观|
|C38|[折线图 · line-chart](https://beui.dev/charts/line-chart)|初次绘线，指针沿横轴吸附数据点|仅参考，保留数学与摄影图表的坐标和数值|

### 站内操作约定

- 文件夹的名称进入该目录，箭头仅操作本级展开状态。上下键移动，左右键展开或返回父级，Home / End 定位首尾。目录导读通过原有的 `index.md` 渲染。见 [FileTree.vue](../theme/components/vault/FileTree.vue) 与 [LibraryPane.vue](../theme/components/vault/LibraryPane.vue)。
- Ctrl 或 ⌘ 配合 K、O、P 分别打开搜索、快速切换和命令面板。搜索支持全文和标题模式。标题模式只在标题中匹配普通词，仍可叠加路径和标签条件。快速切换保留别名、路径和模糊查找。方向键移动，Enter 打开，中文输入法组字时不提交。Ctrl 或 ⌘ 点击笔记保留现有标签。Esc 依次处理当前最上层操作。见 [VaultLayout.vue](../theme/components/vault/VaultLayout.vue) 和 [search.mjs](../vault/search.mjs)。
- 首页初始没有虚构的阅读记录。最多显示 3 张续读卡，记录保留最近 20 条。记录含有效滚动范围时，用已滚动像素除以可滚动范围，距底部不超过 1px 记为读完。缺少历史范围时只给继续入口。自动续读默认关闭，可在设置开启。来源为站 [workspace.mjs](../vault/workspace.mjs)、[library.mjs](../vault/library.mjs)、[LibraryPane.vue](../theme/components/vault/LibraryPane.vue)。
- 图谱只显示实体文件夹筛选器。旧图谱筛选仍能恢复和清除，旧分类查询保留在搜索语法中。地图详情和实验控件保留领域数据、图例和键盘交互。见 [graph.mjs](../vault/graph.mjs)、[VaultNoteMap.vue](../theme/components/vault/VaultNoteMap.vue) 和 [实验清单](../theme/components/vault/labs.mjs)。

## 三、动画参数

### 3.1 缓动与弹簧

`K(k,c,m)` 的三个无量纲配置依次为 Motion 的 stiffness、damping、mass。B 表示 duration 与 bounce，V 表示 visualDuration 与 bounce，两个时间字段在表中都已换算成 ms。O、I、IO、D 均为三次贝塞尔曲线。未指定曲线的过渡见 §3.4。

|标识|参数|来源|
|---|---|---|
|O / I|`cubic-bezier(0.16,1,0.3,1)` / `cubic-bezier(0.55,0,1,0.45)`|码 [lib/ease.ts 5–7](https://beui.dev/r/tabs.json)|
|IO / D|`cubic-bezier(0.77,0,0.175,1)` / `cubic-bezier(0.32,0.72,0,1)`|码 [lib/ease.ts 8–9](https://beui.dev/r/tabs.json)|
|P 按压 / S 替换|K(500,30,0.6) / K(460,30,0.55)|码 [lib/ease.ts 15–19、31–35](https://beui.dev/r/tabs.json)|
|Q 面板 / L 布局|K(420,40,0.5) / K(360,32,0.6)|码 [lib/ease.ts 39–51](https://beui.dev/r/tabs.json)|
|G 跟手|K(700,50,0.5)|码 [lib/ease.ts 62–66](https://beui.dev/r/tabs.json)|
|CSS 关键字|`ease-out` 对应 `cubic-bezier(0,0,0.58,1)`，`linear` 对应 `cubic-bezier(0,0,1,1)`|文 [CSS Easing Functions](https://www.w3.org/TR/css-easing-1/#valdef-cubic-bezier-easing-function-ease-out)|

### 3.2 逐组件参数与源码定位

每行末列是该行参数的代码来源。行号默认取链接指向的主文件。如附带子文件名，按子文件的行号查找。所有可变参数都按官方默认值或明确列出的变体记录。

|编号|组件|时序、位移或阈值（码）|官方注册表、文件、行号与主文件指纹|
|---|---|---|---|
|C01|侧栏|360ms D，按下 0.98 倍 P|[components/motion/animated-sidebar.tsx](https://beui.dev/r/animated-sidebar.json) motion.ts 5–6，menu-button.tsx 166 · `156b8e77c`|
|C02|文件树|入场 220ms O，延迟 min(序号×25ms,100ms)，枝线 300ms O，图标 0.75→1 倍、±8°→0°|[components/motion/file-tree.tsx](https://beui.dev/r/file-tree.json) 122–123、219–221、377 · `33bbbea3c`|
|C03|标签页|指示条 K(245,36,1.2)，图标 0.6→1 倍 S，图文间距 6px|[components/motion/tabs.tsx](https://beui.dev/r/tabs.json) 79–82、501、526–528 · `254f44c80`|
|C04|展开标签|外壳 B(580ms,0.06)，切换 B(460ms,0.04)，标签开 B(380ms,0.03)、关 160ms O|[components/motion/expandable-tabs.tsx](https://beui.dev/r/expandable-tabs.json) 81–97 · `5bd14cc00`|
|C05|面包屑|显隐 200ms O，重排 L，颜色 150ms|[components/motion/breadcrumb.tsx](https://beui.dev/r/breadcrumb.json) 131、157 · `adc6f51b7`|
|C06|共享背景|位置与尺寸 L，减少动态时 0ms|[components/motion/shared-layout-bg.tsx](https://beui.dev/r/shared-layout-bg.json) 122–123 · `550b04c91`|
|C07|按钮|0.97→1 倍 P|[components/motion/button/base.tsx](https://beui.dev/r/button-base.json) 69–71、80、134–135 · `4f5636815`|
|C08|输入框|颜色 200ms，成功标记 350ms O|[components/motion/input.tsx](https://beui.dev/r/input.json) 152、204–216 · `3acf288c3`|
|C09|开关|K(800,80,4)，色变 200ms，挤压 0.9 倍|[components/motion/switch.tsx](https://beui.dev/r/switch.json) 11、61、82、91 · `de6271456`|
|C10|复选框|P，显隐 160ms O，等待 40ms 后画勾 300ms O 或横线 200ms O|[components/motion/checkbox.tsx](https://beui.dev/r/checkbox.json) 92–97、127、134–142 · `e26be2bf2`|
|C11|单选|按下 0.92 倍，组内 L|[components/motion/radio.tsx](https://beui.dev/r/radio.json) 122、239–243 · `548576321`|
|C12|选择器|展开 V(200ms,0.12)，收起 150ms O，文字进 180ms O、出 120ms O|[components/motion/select.tsx](https://beui.dev/r/select.json) 47–64 · `9863f8274`|
|C13|范围滑块|跟随 G，可选弹动 K(500,14,0.7)|[components/motion/range-slider.tsx](https://beui.dev/r/range-slider.json) 19、45–50、80 · `f9173a24c`|
|C14|颜色选择|跟随 G，抬起 K(520,24,0.6)，落下 120ms O，变形 B(500ms,0.2)|[components/motion/color-picker.tsx](https://beui.dev/r/color-picker.json) 265、352–353、437 · `0af8177e6`|
|C15|前后对比|提示 1600ms IO，往返幅度上限各 10 个百分点，弯曲 K(200,15,0.3)，归位 G|[components/motion/before-after-slider.tsx](https://beui.dev/r/before-after-slider.json) 68–77、137、169、197 · `4fbd82fcf`|
|C16|卡片|0.985→1 倍 P，边框、背景和阴影 200ms|[components/motion/card.tsx](https://beui.dev/r/card.json) 88、101、115–116 · `841358089`|
|C17|表格|表头按压 P，显隐 180ms O|[components/motion/table/index.tsx](https://beui.dev/r/table.json) index.tsx 34，table-header.tsx 253、293–294 · `7017520fe`|
|C18|折叠区|布局 L，透明度开 180ms O、关 120ms O|[components/motion/collapsible.tsx](https://beui.dev/r/collapsible.json) 278、298 · `bbfc13c45`|
|C19|手风琴|行与关闭 B(550ms,0.38)，内容展开 B(580ms,0.32)，淡变 180ms O|[components/motion/bouncy-accordion.tsx](https://beui.dev/r/bouncy-accordion.json) 75–103 · `323776890`|
|C20|侧边抽屉|进 450ms D，出 300ms D，遮罩 250ms O / 200ms O|[components/motion/drawer.tsx](https://beui.dev/r/drawer.json) 21–22、125–126 · `7b6f2fa30`|
|C21|底部面板|滑入 500ms D，减少动态时 180ms D|[components/motion/bottom-sheet.tsx](https://beui.dev/r/bottom-sheet.json) 25、183、209 · `3bf93ddd3`|
|C22|浮层|悬停等待开 100ms、关 120ms，开 V(300ms,0.15)、关 V(210ms,0.15)，淡入 150ms、淡出 120ms|[components/motion/popover.tsx](https://beui.dev/r/popover.json) 48–63 · `63d182819`|
|C23|提示|等待 120ms，关闭等待 0ms，跳过延迟窗口 300ms，进 180ms O、出 120ms O|[components/motion/tooltip.tsx](https://beui.dev/r/tooltip.json) 58，tooltip-surface.tsx 8–10 · `4e0eebeb2`|
|C24|模态框|遮罩进 200ms O、出 150ms O，内容 180ms O / 240ms O|[components/motion/morphing-modal.tsx](https://beui.dev/r/morphing-modal.json) 127–128、163、191–201 · `5a9997ecc`|
|C25|下拉菜单|面板进 200ms O、出 120ms O，选中标记 Q，减少动态时 100ms|[components/motion/dropdown-menu.tsx](https://beui.dev/r/dropdown-menu.json) 309、376，menu-panel.tsx 26–30 · `504b43917`|
|C26|上下文菜单|长按等待 520ms，允许偏移 10px，变形 300ms O，关闭 200ms O|[components/motion/context-menu.tsx](https://beui.dev/r/context-menu.json) 43–47、499–504 · `b4705266d`|
|C27|命令面板|进 180ms O，出 140ms O，高亮 150ms O|[components/motion/command-palette.tsx](https://beui.dev/r/command-palette.json) 114–126 · `08a55bdf4`|
|C28|更多动作|K(220,17,0.85)，显隐 180ms O|[components/motion/overflow-actions.tsx](https://beui.dev/r/overflow-actions.json) 101–117 · `0df34d6f8`|
|C29|堆叠消息|停留 4000ms，进 220ms O，出 160ms O，淡化 120ms O，收叠等待 120ms，滑动阈值 48px|[components/motion/animated-toast-stack.tsx](https://beui.dev/r/animated-toast-stack.json) 67、122–135、187 · `e02f1d968`|
|C30|主题切换|矩形 400ms ease-out，圆形 700ms cubic-bezier(0.4,0,0.2,1)，百叶 700ms O|[components/motion/theme-toggle.tsx](https://beui.dev/r/theme-toggle.json) 49、57、66–70、100 · `670954c38`|
|C31|加载指示|形态循环 1400ms IO，旋转型用 linear 和 speed 参数|[components/motion/loader.tsx](https://beui.dev/r/loader.json) 65、146、184–187 · `dd6756209`|
|C32|数字|1200ms O|[components/motion/animated-number.tsx](https://beui.dev/r/animated-number.json) 24、43–44 · `30272af1a`|
|C33|滚动进度|K(120,30,0.6)|[components/motion/scroll-progress.tsx](https://beui.dev/r/scroll-progress.json) 17、50、88–93 · `9ec4a4ec8`|
|C34|时间轴|阈值 4px，动量 0.3，最多跨 4 个事件，K(120,24,1)|[components/motion/timeline.tsx](https://beui.dev/r/timeline.json) 31–47 · `01fc90f10`|
|C35|排序堆栈|位置 L，减少动态时 0ms|[components/motion/sortable-list.tsx](https://beui.dev/r/sortable-stack.json) sortable-list.tsx 335、351 · `a67a26394`|
|C36|滑动列表|K(560,48,0.82)，开合比 0.46 / 0.72，速度 720 / 320px/s，最小甩动 14px|[components/motion/swipeable-list.tsx](https://beui.dev/r/swipeable-list.json) 143–154、571 · `f926f8b7c`|
|C37|柱图|位置 L，触摸 0ms，透明度 100ms O / 150ms O|[components/charts/bar-chart.tsx](https://beui.dev/r/bar-chart.json) plot.tsx 123、176–177、215 · `df18452ff`|
|C38|折线图|等待 120ms 后绘线 700ms O，横移 L，标记显隐 180ms O / 150ms O|[components/charts/line-chart.tsx](https://beui.dev/r/line-chart.json) plot.tsx 172、202、237、270 · `cada344ca`|

### 3.3 正式站的实现与实测

|对象|行为与参数|来源|
|---|---|---|
|点击与滑块|按钮 0.97 倍，导航 0.98 倍，宽度大于 150px 的普通行和封面 0.985 倍，释放回 1 倍。按压 P，开关手柄 K(800,80,4) 横移 20px|站 [motion.mjs](../theme/components/vault/motion.mjs) `bindPress`、[WorkspaceTools.vue](../theme/components/vault/WorkspaceTools.vue)，码 C01、C07、C09、C16|
|目录展开|行 220ms O，按序延迟 25ms，上限 100ms，展开周期 320ms。枝线 300ms O，箭头 90°、200ms O，收起上移 4px、140ms O|站 [FileTree.vue](../theme/components/vault/FileTree.vue)、[workspace.css](../theme/components/vault/workspace.css)，码 C02|
|切换标签|单行标签下划线高 2px，两端各缩入 8px，以 K(245,36,1.2) 平移并缩放。分段高亮 L|站 [VaultLayout.vue](../theme/components/vault/VaultLayout.vue) `positionTabIndicator`、[vault.css](../theme/components/vault/vault.css)、[motion.mjs](../theme/components/vault/motion.mjs) `vGlide`，码 C03、C06|
|侧栏与面板|桌面展开 360ms D，手机侧栏 450ms D / 300ms D，遮罩 250ms O / 200ms O。桌面设置从 0.96 倍和向下 8px 回到 1 倍和 0px，弹簧 Q。手机面板由底部滑入 500ms D，关闭直接释放焦点|站 [workspace.css](../theme/components/vault/workspace.css)、[vault.css](../theme/components/vault/vault.css)、[WorkspaceTools.vue](../theme/components/vault/WorkspaceTools.vue)，码 C01、C20、C21、C24|
|命令与上下文|命令面板垂直偏移 −8px，进出 180ms O / 140ms O，右键菜单透明度 300ms O / 200ms O|站 [vault.css](../theme/components/vault/vault.css)，码 C26、C27|
|封面与进度|悬停上移 3px、240ms O，线稿放大至 1.045 倍、320ms O。进度横向比例从 0 到实际百分比，K(120,30,0.6)|站 [workspace.css](../theme/components/vault/workspace.css)、[LibraryPane.vue](../theme/components/vault/LibraryPane.vue)，码 C33|
|主题与时间轴|主题揭示 400ms ease-out。年份拖动时标线无滞后，跳年时 K(120,24,1)，地图与实际年份同步|站 [vault.css](../theme/components/vault/vault.css)、[HistoryTimeline.vue](../theme/components/history/HistoryTimeline.vue)，码 C30、C34|
|地图与实验室|工具面板淡入并从下方 6px 归位，180ms O。按钮颜色 150ms O。地图用户定位不插值，实验数值与原模型同步|站 [visuals.css](../theme/components/vault/visuals.css)、[VaultNoteMap.vue](../theme/components/vault/VaultNoteMap.vue)|
|现场复测|首次展开“计算机”时，Chrome 返回箭头 200ms、枝线 300ms、各行 220ms。切换自动续读时，观察到颜色 150ms、面板 550ms、开关 600ms。后两项是 Motion 本轮生成的播放时长|站测，生产预览 1440×900px，DPR 1，触发后分别等待 75ms、50ms 读取 `getAnimations({subtree:true})`|

中断时，`move` 会停止同一 DOM 元素上一次动画，`pointerup`、`pointercancel` 和失焦都触发释放。开启减少动态效果时，导航与阅读直接写入最终样式，抽屉、主题揭示与非必要过渡停用，地图停用缩放动画及惯性，力导向图先计算静态位置。实验自身的教学动画由原组件控制。见 [motion.mjs](../theme/components/vault/motion.mjs)、[VaultGraph.vue](../theme/components/vault/VaultGraph.vue)、[VaultNoteMap.vue](../theme/components/vault/VaultNoteMap.vue)。

### 3.4 无法给出单一数值的项

- **弹簧结束时刻**。K 的稳定时间取决于起点、初始速度、阈值与中断。B 与 V 是官方直接配置，源码未同时给出刚度、阻尼和质量，无法唯一换算。§3.3 的本站采样只说明该次播放。
- **浏览器和系统原生行为**。原生下拉、取色、滚动惯性、标题提示、系统长按菜单的动画不受页面完整控制。对应行记录了 beUI 的实现参数，本站无法保证原生层使用同样曲线。
- **未显式指定的缓动**。只写时长的 CSS 工具类和 Motion 透明度过渡会继承主题或运行时默认设置。表内保留可核实的时长，没有强配一条曲线。演示未暴露可计时动画时，也不能认定其时长为零。
- **图形与实验内容**。力导向图的稳定时刻随节点数量和关系密度变化，地图投影、各时代疆域、色彩及曝光实验的结果由数据和用户输入决定，不能固定成单个时长或色值。外壳、选择状态和图例之外的实验色不做主题替换。

## 四、布局规则

### 4.1 官方演示实测

测量环境为 Chrome、视口 1440×900px、DPR 1，页面根字号 16px。每页等待组件渲染后读取布局框和计算样式，将目标滚入视口并点击。在相邻祖先元素上逐帧采样，最多 65 帧或 1100ms。来源为测量脚本设置。演示框宽度包含页面容器约束。

|目标与测量选择器|实际宽 × 高|计算样式|点击观测|来源|
|---|---|---|---|---|
|Activity，`[role=tab]`|79×32px|字号 14px，上下 6px、左右 14px，文字 `oklch(0.62 0 0)`|未读出固定时长，按 C03 核对弹簧|测 [Tabs 演示](https://beui.dev/components/motion/tabs)|
|app，`[role=treeitem]`|304×36px|字号 14px，间距 8px，上下 0px、左右 12px，文字 `oklch(0.62 0 0)`|可见 150ms、300ms，最后活跃样本约 297ms。行入场另见 C02|测 [File Tree 演示](https://beui.dev/components/motion/file-tree)|
|开关，`[role=switch]`|48×28px|上下 0px、左右 4px，背景 `rgb(245 245 245)`|200ms，滑块弹簧见 C09|测 [Switch 演示](https://beui.dev/components/motion/switch)|
|复选框，`[role=checkbox]`|20×20px|圆角 6px，背景 `rgb(245 245 245)`|160ms、200ms，绘线路径见 C10|测 [Checkbox 演示](https://beui.dev/components/motion/checkbox)|
|范围滑块，`[role=slider]`|384×40px|控件外框圆角 8px|未读出固定时长，跟随参数见 C13|测 [Range Slider 演示](https://beui.dev/components/motion/range-slider)|

复测时，先在对应演示页的开发者工具中选中目标控件，再运行下列代码。脚本读取选中节点的布局框，记录该节点与相邻元素的活动动画。采样上限沿用本节的测试条件。弹簧的物理参数以注册表为准。

```js
async function sampleControl(element) {
  element.scrollIntoView({ block: "center", behavior: "instant" })
  const root = element.parentElement.parentElement
  const cs = getComputedStyle(element)
  const box = {
    width: element.offsetWidth, height: element.offsetHeight,
    padding: cs.padding, radius: cs.borderRadius, gap: cs.gap,
    font: cs.fontSize, color: cs.color, background: cs.backgroundColor
  }
  const durations = new Set()
  const start = performance.now()
  let lastActive = null
  element.click()
  for (let i = 0; i < 65; i++) {
    await new Promise(requestAnimationFrame)
    const elapsed = performance.now() - start
    for (const animation of root.getAnimations({ subtree: true })) {
      durations.add(animation.effect.getTiming().duration)
      lastActive = Math.round(elapsed)
    }
    if (elapsed > 1100) break
  }
  return { box, durations: [...durations], lastActive }
}
await sampleControl($0)
```

### 4.2 官方代码中的尺寸档位

换算口径为 §4.1 实测 1rem = 16px。常规 Tailwind 间距类按基础步长 0.25rem 换算为 4px。该换算用于阅读源代码，运行时若重设 spacing 或根字号，应优先采用页面计算值。参见文 [Tailwind 间距规则](https://tailwindcss.com/docs/padding)。

|组件|规格|来源|
|---|---|---|
|按钮小 / 中 / 大|高度 32 / 40 / 48px，水平内边距 12 / 20 / 24px，图文间距 6 / 8 / 8px|码 [button/base.tsx 69–71](https://beui.dev/r/button-base.json)|
|侧栏展开 / 图标 / 手机|宽 256 / 68 / 288px，触发按钮 40×40px|码 [animated-sidebar.tsx 170–172、323](https://beui.dev/r/animated-sidebar.json)|
|文件树 / 路径|树缩进 18px，行高 36px、间距 8px。面包屑最小高度 32px、水平内边距 12px、间距 6px|码 [file-tree.tsx 245、404](https://beui.dev/r/file-tree.json)，[breadcrumb.tsx 157](https://beui.dev/r/breadcrumb.json)|
|标签组|胶囊内边距和间距均 4px，分段轨道内边距 2px、间距 0px。可展开标签栏高 52px，按钮宽 32px，横向留白 16px|码 [tabs.tsx 215–217](https://beui.dev/r/tabs.json)，[expandable-tabs.tsx 95–97](https://beui.dev/r/expandable-tabs.json)|
|表单|输入框高 44px，选择器面板间隔 8px，单选和复选均为 20×20px、边框 2px|码 [input.tsx 152](https://beui.dev/r/input.json)，[select.tsx 64](https://beui.dev/r/select.json)，[radio.tsx 243](https://beui.dev/r/radio.json)，[checkbox.tsx 97](https://beui.dev/r/checkbox.json)|
|命令 / 右键菜单|列表内边距常量 16px，组名高 26px、组间距 8px、行高 36px。右键菜单外侧至少 8px、最小宽 224px、内边距 8px|码 [command-palette.tsx 123–126](https://beui.dev/r/command-palette.json)，[context-menu.tsx 43、542](https://beui.dev/r/context-menu.json)|
|底部面板 / 更多操作|手柄 40×6px。小 / 中操作轨道内边距和间距 4 / 6px，按钮高度 32 / 36px，左右内边距 12 / 14px|码 [bottom-sheet.tsx 209](https://beui.dev/r/bottom-sheet.json)，[overflow-actions.tsx 128–139](https://beui.dev/r/overflow-actions.json)|
|对比与滑动|对比手柄半径 20px，触摸容差 6px，侧滑列表最小行高 72px|码 [before-after-slider.tsx 68–70](https://beui.dev/r/before-after-slider.json)，[swipeable-list.tsx 571](https://beui.dev/r/swipeable-list.json)|

### 4.3 本站布局

|区域|尺寸和间距|来源|
|---|---|---|
|侧栏|桌面默认左 250px、右 280px，拖动范围 190–420px。一级行高至少 36px，正文入口至少 32px，每层缩进 13px|站 [VaultLayout.vue](../theme/components/vault/VaultLayout.vue)、[workspace.css](../theme/components/vault/workspace.css)、[workspace.mjs](../vault/workspace.mjs)|
|工作区|顶部 58px，标签高 36px、宽 62–190px。内容最大宽度 1176px，水平边距按视口宽的 5.1% 计算，限定 36–84px。一级标题 31px，二级标题 18px|站 [workspace.css](../theme/components/vault/workspace.css)|
|首页 / 文件夹|首批 40 行，每次再取 40 行，每行至少 54px。续读区 3 列、间距 18px、圆角 13px，高度按视口宽的 11.1% 计算，限定 140–178px。宽度不超过 1130px 时列间距 12px|站 [library.mjs](../vault/library.mjs)、[LibraryPane.vue](../theme/components/vault/LibraryPane.vue)、[workspace.css](../theme/components/vault/workspace.css)|
|阅读|外框最大 968px，默认 17px，可选 15 / 17 / 19 / 21px，行高为字号的 1.9 倍，分别为 28.5 / 32.3 / 36.1 / 39.9px。窄屏正文左右各 20px|站 [workspace.css](../theme/components/vault/workspace.css)、[WorkspaceTools.vue](../theme/components/vault/WorkspaceTools.vue)|
|弹层|桌面最大宽度 430px，且不超过窗口宽的 92%，纵向最多可见区域的 84%，内边距 18px，圆角 20px，选项最小高度 44px。以 1440×900px 视口计算，上限为 430×756px|站 [workspace.css](../theme/components/vault/workspace.css)|
|抽屉断点|宽度 ≤960px，或粗指针宽度 ≤1023px，或粗指针高度 ≤500px。顶部 54px，文件夹与笔记行至少 44px，底部导航按钮高 54px，加上下留白各 4px、顶部边线 1px 和系统安全区|站 [VaultLayout.vue](../theme/components/vault/VaultLayout.vue) `drawerViewportQuery`、[workspace.css](../theme/components/vault/workspace.css)|
|窄屏|宽度 ≤640px，主内容左右 18px，标题 26px，列表双行。卡片横滑，宽度为内容区的 78%，单张时为 100%，高度 136px。宽 390px 时内容区 354px，多张时单卡约 276px。实验入口 2 列，卡高 132px|站 [workspace.css](../theme/components/vault/workspace.css)|
|图谱与时间|局部深度 1–5 层，标签 11–15px，尝试 8 个候选位置，描边 3px，选中环 1.5px。时间轴滑块手柄 20px，轨道 4px，手机地图操作按钮 40×40px|站 [VaultGraph.vue](../theme/components/vault/VaultGraph.vue)、[VaultLayout.vue](../theme/components/vault/VaultLayout.vue)、[visuals.css](../theme/components/vault/visuals.css)|

## 迁移应用方案

原型决定入口和层级，beUI 决定可复用的控件反馈，本站数据模型决定阅读、搜索、地理与实验行为。下面列出本次改造的实施与验收顺序。标记“仅参考”的动作不引入新的数据写入或交互模式。

|优先级|模块和代码|对应规范|落地与验收|
|---|---|---|---|
|P0|[主题变量](../../public/ui/notes-theme.css)、[动效工具](../theme/components/vault/motion.mjs)|§1、§3.1、C06–C09、C30|统一明暗色、按压、滑动背景和减少动态效果。快速连续切换后仍停在当前选项。|
|P0|[导航](../theme/components/vault/WorkspaceRail.vue)、[文件夹](../theme/components/vault/FileTree.vue)、[路由](../theme/components/vault/VaultLayout.vue)|C01–C06、C20、§4.3|只暴露实体文件夹，箭头与名称操作分离。返回保留筛选与滚动，切换手机布局不覆盖桌面侧栏偏好。|
|P0|[笔记列表](../theme/components/vault/LibraryPane.vue)、[工作区状态](../vault/workspace.mjs)|C12、C16–C18、C32、C33|首页显示真实数据，兼容旧阅读位置与标签。按创建或更新时间排序，检查同名前缀的目录边界。|
|P1|[阅读与搜索](../theme/components/vault/VaultLayout.vue)、[设置](../theme/components/vault/WorkspaceTools.vue)、[离线状态](../theme/components/PwaStatus.vue)|C03、C08–C09、C18、C21–C31|正文、目录、双链和搜索各有入口。移动端收纳低频操作。支持安装时在设置显示安装按钮，更新和离线提示独立保留。|
|P1|[知识图谱](../theme/components/vault/VaultGraph.vue)、[地图](../theme/components/vault/VaultNoteMap.vue)、[历史](../theme/components/history/HistoryTimeline.vue)|C10–C14、C18、C22、C34、§4.3|统一画布工具栏、焦点和选中状态。切换事件时传递笔记与年份，保留图谱关系筛选、缩放、地图归属和史料说明。|
|P2|[实验室](../theme/components/vault/LabBrowser.vue)、[实验登记](../theme/components/vault/labs.mjs)、[控件样式](../theme/components/vault/visuals.css)|C07、C10–C16、C37–C38|复用原实验和关联正文。核验 18 个入口、手机布局及实验返回路径，计算模型、演示颜色和原始教学时序不被通用控件覆盖。|
|P2|[回归测试](../../tests/library.test.mjs)、[预览服务器](../preview.mjs)|§2–§4|执行 `npm test`、`npm run docs:check`、`npm run docs:build`，再用生产预览复核键盘、减少动态效果、离线重载、嵌入模式、深浅色与手机抽屉。|
