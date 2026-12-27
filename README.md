# Silly Game

## English overview

Silly Game is a mini-game extension for SillyTavern, currently at **v2.6.1**, with **29 playable games**, optional AI-powered character companions, local gameplay, saved progress, and compatibility support for Tauri Tavern.

### Features

- Card and board games, puzzles, arcade games, a small farm, and a virtual cat.
- Optional AI character companions in supported card and board games, with up to three characters selected from character profiles or world-book entries. Character actions are validated against the game rules.
- Local AI and single-player gameplay without calls to the companion API.
- Mobile-friendly controls, light and dark themes, customizable names and avatars, and a draggable floating launcher.
- Automatic and manual saves stored in the current browser or WebView.

### Installation

1. In SillyTavern, open **Extensions → Install extension**.
2. Enter `https://github.com/akari-taomini/Silly-Game.git` and install.
3. Refresh SillyTavern and open the floating launcher, or press `Alt+G`.

Existing users can update through the extension manager. No build step is required for installation.

### Community and maintenance

The project is maintained in response to feedback from the SillyTavern community, including gameplay reports, feature requests, and usability suggestions such as sound effects and improved color differentiation.

Community snapshot, December 27, 2026:

- GitHub Traffic: **91 clones and 68 unique cloners** over the preceding 14 days.
- Discord community release thread: **120 flower reactions**.
- Documented community feedback from September through November 2026.

These figures are a historical snapshot of repository activity and community engagement, not a count of active users or verified installations.

Bug reports and feature suggestions are welcome through [GitHub Issues](https://github.com/akari-taomini/Silly-Game/issues).

### Development and license

Development requires Node.js 18 or later. Use `npm run build` to regenerate the entry point after editing `src/`, and `npm test` to run the tests. See the [development documentation](docs/development.md), [game rules](docs/game-rules.md), and [changelog](docs/CHANGELOG.md) for more information.

The repository includes the [GNU Affero General Public License v3.0](LICENSE).

---

## 中文说明

SillyTavern 小游戏扩展，当前版本 **v2.6.1**，包含 **29 个可玩项目**与角色陪玩功能，提供 Tauri Tavern 兼容支持。

<p>
  <img src="docs/lobby.png" width="300" alt="大厅与继续上局" align="top">
  <img src="docs/mines.png" width="300" alt="手机竖屏的中级扫雷" align="top">
</p>

## 功能一览

| 分类 | 内容 |
| --- | --- |
| 纸牌 | UNO、斗地主、蜘蛛纸牌 |
| 棋类 | 五子棋、围棋、国际象棋、中国象棋、飞行棋、黑白棋、跳棋 |
| 益智 | 扫雷、2048、推箱子、数独、数字华容道、数方、果园翻翻乐 |
| 消除与街机 | 俄罗斯方块、倒水瓶、叠蛋糕、消灭星星、连连看、三消、贪吃蛇、打砖块、钓鱼、台球 |
| 经营 | 小农场、养猫 |

- **角色陪玩**：可选择最多 3 名角色，使用普通角色简介或指定世界书条目；在已接入的纸牌与棋类游戏中参与对局，独立选择 API 连接配置。
- **本地游玩**：本地 AI 与单人游戏无需调用陪玩 API。
- **界面设置**：支持日间／夜间主题、自定义名字与头像、可拖动和收纳的悬浮入口。
- **进度保存**：各游戏在关闭、返回大厅、切换页面时保存，存档保存在当前浏览器／WebView 中。

## 安装

1. 打开酒馆的 **扩展 → 安装扩展**。
2. 粘贴下方仓库地址并安装。
3. 刷新酒馆，点击悬浮入口，或按 `Alt+G` 打开小游戏。

```text
https://github.com/akari-taomini/Silly-Game.git
```

已安装的用户在扩展管理中检查并更新，然后刷新酒馆即可。无需清除数据，也不要重复安装多个副本。

手动安装时，将项目文件放入酒馆扩展目录；`manifest.json`、`index.js` 和 `style.css` 应直接位于该扩展目录内。手动覆盖更新时保留原目录名。

## 角色陪玩

在“角色陪玩”页面选择角色和 API 连接配置。普通角色读取名字与简介；需要世界书角色时，可单独选择条目。具体游戏按支持的席位使用角色，未选满时由本地 AI 补位。角色行动仍需通过游戏规则校验。

## v2.6.1｜华莱士的新花色

养猫小屋和大厅图标更新了华莱士的花纹。金棕色虎斑沿着额头延伸到耳朵，白鼻梁两侧各有一块焦糖色。白背、后腿和尾巴也有各自的斑纹。已有存档、名字和亲密度保持不变。

<img src="docs/kitty.png" width="300" alt="养猫小屋里的华莱士">

## v2.6.0｜华莱士的小屋与六款新游戏

- 养猫可以取名字、摸头、喂金枪鱼、玩毛线和打盹。离线期间状态不变。亲密度达到 5 和 10 可切换晚霞和星夜窗景。
- 打砖块可拖动挡板，钓鱼要抓准提竿和收线时机，六球台球支持触摸瞄准和调节力度。切到后台或打开存档菜单时自动暂停。
- 飞行棋采用双机竞速规则，跳棋支持连续跳，黑白棋会提示可落子位置。三款均与本地电脑对战，不调用陪玩 API。
- 七款游戏都能续玩并各有一种农场奖励。农场现有 28 种作物。

![七款新游戏的手机界面，部分为演示进度](docs/games-260.png)

## v2.5.0｜贪吃蛇、果园翻翻乐与三消滑动

- 贪吃蛇支持滑动、屏幕方向键和键盘。可以随时暂停换速，切到后台或打开存档菜单时自动暂停。吃到 10 颗苹果解锁梨子。
- 果园翻翻乐每局随机选 8 种水果。配齐 8 对解锁柠檬。只翻开一张就退出也能接着玩。
- 三消支持上下左右滑动和鼠标拖动，原来的两次点选仍可用。一次滑动最多交换一格，无法消除时不扣步。手机上四个道具放在一排。

## v2.4.1｜游戏内绘图和扫雷缩放

- 七个扫雷难度各自记住最后一次倍率。首次游玩默认看全盘，用「＋」「−」或双指缩放，点「全盘」回到 100%。修复同难度重开后画面和实际保存倍率不一致的问题。
- 20 款游戏的对局区域都更新了绘图。小农场绘制 21 种作物及生长阶段，叠蛋糕加入小镇和四种夹心，三消、连连看、消灭星星分别换上软糖、带高光的图案和表情星。
- 更新了棋子、棋盘、牌背、花色、木箱、数字、扫雷标记与水瓶等图案。俄罗斯方块改用 Canvas 绘制切面和落点预览。

![游戏内画面预览，农场为演示进度](docs/gameplay.webp)

## v2.4.0 更新

- 大厅增加「继续上局」、分类和「已存档」。20 款游戏都有独立图标，推箱子、连连看等图案随扩展加载。
- 游戏右上角显示保存状态。点「已保存」可另存一个手动存档，或读取先前留的进度。每个游戏各有一份，读取前会确认。
- 扫雷七种难度默认整盘显示，可放大拖动，点「全盘」复位。关闭后保留雷区、已翻开的格子、标记、模式、时间和视野。切换难度或重开进行中的对局会先确认。
- 小农场把未解锁的种子收进列表。叠蛋糕恢复分数和重开按钮，修复结束后再来一局可能不移动的问题。数字华容道与数独恢复时接着计时。

完整记录见 [更新日志](docs/CHANGELOG.md)。

## 文档

| 文档 | 内容 |
| --- | --- |
| [玩法与奖励](docs/game-rules.md) | 各游戏胜利条件、作物解锁、存档范围 |
| [Tauri Tavern 兼容](docs/tauri.md) | 宿主兼容处理、原生快照与限制 |
| [开发与验证](docs/development.md) | 文件结构、测试命令、验证范围 |
| [更新日志](docs/CHANGELOG.md) | 版本记录 |

## 开发检查

安装扩展无需构建。开发时使用 Node.js 18 或更新版本，修改 `src/` 后重新生成入口文件并运行测试。

```sh
npm run build
npm test
```

浏览器检查需要额外安装 Playwright 和 Chromium，步骤见 [开发文档](docs/development.md)。

## 存档与兼容说明

点游戏右上角 × 后，在同一页面再打开会回到刚才那局。返回大厅或刷新酒馆后，可点「继续上局」。旧版没有最近游玩的记录，第一次更新后直接点对应游戏即可读取原有存档。

自动存档和手动存档都保存在当前站点和浏览器或 WebView 中。切换浏览器、账号环境或网址时，看到的存档可能不同。清除站点数据会删除存档，更新前已丢失的进度无法补回。若出现「暂存中」，先别刷新页面，释放空间后点它，再点「立即保存」。
