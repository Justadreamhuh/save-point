# SAVE POINT 4.2 · 生活星球

微信开发者工具导入仓库根目录，按需将 touristappid 换为自己的 AppID。首页为 miniprogram/pages/home/index。微信端不依赖 npm。真实 AppID、存档和账号配置不随仓库发布。

## 从今天开始

在家园写一句日记，或在「今日存档」只记一件小事。日历支持补记。「回顾」可以重读好时刻、把日记整理为想法、补充新看法。 
## 和顺风兔玩一会儿

- 家园里轻点兔兔，它会回弹、抖耳朵、眯眼。点旁边的信封读今日来信。有卡或待办计划时才会出现卡片图标。
- 小镇 → 果园。点水壶给树浇水，树下会开花。点「捉虫」，再点树上的三只小虫，送它们回草地。随时可以停下，不计时、不打卡。
- 小镇 → 工作室。点兔兔玩数独。4×4、9×9、困难和专家各自保存进度，支持撤销、擦除和提示。棋盘保存在本机，不写进日记、备份或归档。点「环境音」选择细雨、篝火或溪流，默认音量 30%，可调。

## 分享成长记录

星球 → 成长记录 → 分享给微信好友。快照只携带记录天数、花地数、星星数和收藏种类数。网页预览仅展示分享标题。

## 归档

- 设置、日历或知识库 → Notion 与 Obsidian → 导出联动包。Notion 只收所选日记字段，身心和原文默认不勾选。关闭漂流的日记和相关想法会排除。导出包是明文，请自行妥善保管。
- 将 vault-template 复制到仓库外作为自己的 Obsidian 库。将 SAVE_POINT_VAULT 指向这个副本的绝对路径。运行 `node SavePoint-Link/archive.cjs --local <文件路径>` 即可只导入想法。也可在 Windows 用 PowerShell 7 运行 SavePoint-Link 下的归档启动器。
- 需要日记写入时，在本机设置 SAVE_POINT_NOTION_SOURCE（自己的 Notion 数据源 ID）、SAVE_POINT_NOTION_TOKEN（具备该库读写权限的 API 令牌）及可选的 SAVE_POINT_NOTION_DB（自己的日记本链接）。日记本标题字段为「名称」。运行 `node SavePoint-Link/archive.cjs --sync <文件路径>`。日记按 YYYY-MM-DD 的日记 精确匹配，只维护独立 SAVE POINT 段落。请勿上传密钥、日记或本地笔记库。
- 原版 Markdown 可用 vault-template 中的 HTML 工具导入。两条路径都需要主动操作，均为单向归档。换机前仍请用设置里的完整备份。

## 开发与升级

Node.js 20+ 运行 npm test 检查存档、导出、隐私和模拟归档。npm run preview 生成本机预览。npm run test:ui 还需要 Playwright 和 Chrome。预览使用 checks/wxml.cjs，修改模板后从 miniprogram 目录用微信的 wcc 重新编译 ./pages/home/index.wxml 到 ../checks/wxml.cjs。

4.2 沿用 sp.island.v4，并尝试读取 sp.island.v3。历史公开版 2.5 的存储格式不同，请保留旧版和原始备份，勿直接用旧备份覆盖新版。旧说明及测试可在 [2.5.0 的提交](https://github.com/Justadreamhuh/save-point/tree/dcf64f7a7fa1aa9835bc537f7fa9438d66de2cd0) 查阅。docs 中保留旧版设计记录。