# 开发与验证

## 文件结构

- `src/core/catalog.js` 登记每款游戏的入口、旧存档键、保存函数和陪玩需求。
- `src/core/navigation.js` 与 `session.js` 管理加载、退出和最后一次保存。只有当前界面完成挂载才会写入，迟到的异步加载无法覆盖新界面。
- `src/core/pocket.js` 封装新游戏共用的存档、输入、计时和退出逻辑。打砖块、台球和钓鱼使用固定时间步长，重新进入时等待玩家继续。
- `src/core/storage.js` 负责本地读写和可用时的 Tauri 备份。遇到空间不足等错误，当前页优先读内存中的新进度，等待下一次写入成功。
- `src/games/` 每个文件对应一款游戏。`src/companion/` 管理角色陪玩。`src/ui/` 放置大厅、SVG、悬浮入口和存档界面。`src/styles/` 放置按功能拆分的样式。
- `tools/build.cjs` 按固定顺序生成 `index.js`、`style.css`。两份产物与源码一并提交，酒馆通过 `manifest.json` 直接加载。版本号在清单、package.json 和 src/core/state.js 中保持一致。
- `tests/helpers/runtime.cjs`：各回归套件共用的隔离运行环境与 DOM 模拟。
- `tests/`：通用回归、进度／奖励回归、CSS 检查、蜘蛛规则检查，以及可选浏览器检查。
- `artifacts/`：本机生成的测试结果，不提交版本库。

## 命令

用 Node.js 18 或更新版本构建后运行无依赖检查。测试会校验产物与源码是否一致。

```sh
npm run build
npm test
```

浏览器检查为单独的可选命令，先安装开发依赖：

```sh
npm install
CHROMIUM_PATH=/usr/bin/chromium npm run test:browser
```

浏览器套件通过 Playwright 拦截本地测试页面请求，无需启动 HTTP 服务器或连接真实酒馆/API。用 `CHROMIUM_PATH` 指定本机 Chromium 路径。浏览器需要所在环境允许启动子进程及使用本地通信套接字。

## 2.6.0 验证范围

- 43 项原有逻辑与 DOM 模拟回归。
- 46 项进度、退出、长按交互与奖励检查，包含 29 个可玩项目在全新运行环境中恢复存档、棋类退出后的异步回包隔离。
- 新增 7 组规则检查，覆盖球体碰撞、反弹、钓鱼时机、照料状态和三种棋类的合法走法。
- 7 组蜘蛛规则检查，含随机合法操作牌数守恒。
- CSS 语法结构与目标选择器层叠检查。

- 90 项 Chromium 测试覆盖 29 款游戏的关闭重开、刷新恢复、独立手动存档写入、窄屏宽度，以及扫雷七档难度适配、标记与视野恢复、手动回读和本地写入失败后重试。新增用例检查各游戏操作区的绘图、重开与重进后的倍率和格宽、双指缩放和误触。另有触屏用例检查三消滑动与道具、贪吃蛇转向与暂停、果园翻翻乐恢复及通关。七款新增游戏检查了 320×568 竖屏操作区、存档恢复和奖励。部分测试预设临近胜利的局面。

浏览器测试使用模拟宿主和触摸输入，未连接真实陪玩 API，也未覆盖手机上的酒馆主题和 Tauri WebView 实机环境。

新增游戏时，在 `src/games/` 实现渲染、序列化与读档逻辑，在 `src/core/catalog.js` 登记并补充 `src/ui/art.js` 的图标。盘面图案在 `src/ui/sprites.js`，农场和蛋糕绘图在 `src/ui/orchard.js`、`src/ui/patisserie.js`，单独的图案样式在 `src/styles/pieces.css`。退出时释放事件、计时器和异步任务，保留可序列化的状态给统一保存函数。达标处调用 `recordGameWin(gameId)`，并在测试中加入关闭、重开和刷新场景。
