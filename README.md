# 凯凯集团 · 3D 总部

**[进入办公楼](https://ianuzziciancio98-ship-it.github.io/kaikai-hq/)**　·　[编辑站点和模型预设](https://github.com/ianuzziciancio98-ship-it/kaikai-hq/edit/main/docs/company.json)

使用桌面或手机浏览器打开站点。点楼层看办公室，点人物或名牌分派任务。手机可双指缩放，电脑可滚轮缩放、右键拖动平移。若未开启 WebGL 2，仍能用静态预览和工作台。

## 谁可以看到什么

任何持有链接的人都可以看这座楼。初始任务和汇报为虚构示例。每个浏览器独立管理个人体验记录，不能写入别人的工作区。修改任务不会提交 GitHub，也不会跨设备同步。记录可从「我的工作区」导出。请勿在公用电脑录入私人材料。

## 提问方式

- **云端协作**　用「模型连接 → 连接 Puter」授权自己的账号，或在「下达任务」中连接。先核对所选模型和预计调用次数，确认后才发送必要的任务文字、已有汇报和修改要求。使用者承担自己的调用额度或费用。以个人账号的权限、地区与模型目录为准。参见 [Puter 登录](https://docs.puter.com/Auth/signIn/) 和 [AI Chat 接口](https://docs.puter.com/AI/chat/)。
- **本机千问**　在「下达任务」中仅选一岗，切换为本机轻量模式，无需账号。首次使用从 Hugging Face、jsDelivr 下载约 550 MB 模型及组件。建议内存充足的电脑与 Wi-Fi。问题在本机浏览器处理。使用 [Qwen2.5-0.5B-Instruct ONNX](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct)，上限含角色上下文 2048 词元，最多生成 384 词元，适合简单草稿。请独立复核计算和重要判断。
- **仅建任务**　手动记录和审批，全程无需模型。前置任务通过后再决定何时启动后续任务。

多岗协作保留独立意见，由第二人复核、第一人汇总。全选九岗完整执行为 11 次请求，首轮最多三路并行。出错时保留已完成的记录，停止操作不保证撤销已发出的请求或费用。重新解答会重跑整轮。程序不会自动降级至小模型或更换供应商。

## 云端预设

2026 年 12 月 29 日按 [Puter 目录](https://api.puter.com/puterai/chat/models) 核对。下单前能看到各岗位选用的型号。完整路由保存在 [company.json](docs/company.json)，其中豆包、Muse、DeepSeek 和备选 Kimi K3.2 Flash 通过 OpenRouter 转接。目录上架不保证个人账号有调用权限。

| 岗位 | 站点预设与厂商说明 | 选择依据或备选 |
|---|---|---|
| Codex | [GPT-6.3 Astra](https://developers.openai.com/codex/models/) | 编程与复杂工程任务 |
| Claude | [Claude Opus 5.6](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) | 可快捷切换 Claude Fable 5.2 |
| Gemini | [Gemini 4 Carbon](https://ai.google.dev/gemini-api/docs/models) | 推理与策划 |
| DeepSeek | [DeepSeek V4.1 Flash 1214](https://api-docs.deepseek.com/quick_start/pricing/) | 指定 1214 版本 |
| 豆包 | [Seed 2.1 Turbo](https://docs.volcengine.com/docs/ark/model-release-announcement?lang=zh) | 核对时 Puter 未列出 Seed 2.2 Turbo |
| Muse | [Meta Muse Wonder](https://ai.meta.com/tools/muse/) | 创意方案与文案 |
| WorkBuddy | [Qwen4-Max](https://www.alibabacloud.com/help/en/model-studio/qwen4-max) | 千问代岗 |
| Kimi | [Kimi K3.1 Pro](https://platform.kimi.com/docs/guide/kimi-k3-2-flash-quickstart) | 深度审查优先，可快捷切换更新的 K3.2 Flash |
| Mini Max Code | [MiniMax M4](https://platform.minimax.io/docs/guides/text-generation) | 测试方案与复核 |

在「模型连接」中点「核对目录」可查询当前型号。输入框只接受模型标识。手动选择会标为「本机自选」，点击「恢复站点预设」可清除本机的全部型号选择。更新只影响后续调用，已保存的汇报保留当时的来源。修改站点预设后刷新即可生效。若要新增显示名称或快捷按钮，可编辑 [src/models.js](src/models.js) 并重新构建。

## 怎样修改

1. 直接在 GitHub 编辑 [docs/company.json](docs/company.json)，提交至 main。可以改页眉名称、短标题、九个岗位的 title 与默认 model。只填写 [Puter 公共模型目录](https://api.puter.com/puterai/chat/models) 里的完整模型标识。保留九个岗位键名。**所有文件均公开，严禁写入密钥、私人记录、账号令牌。**
2. 等 Pages 构建完成再刷新。浏览器手动选择过的模型优先，点击「恢复站点预设」取消本机覆盖。修改页面标题不会重画楼顶的立体字。
3. 前端源码在 [src](src)。场景、楼顶字、室内和园区依次在 scene.js、letters.js、interiors.js、grounds.js。角色与示例在 data.js，云端协议和本机推理分别在 cloud.js 和 device.js。变更源码后在项目目录运行以下命令，检查成功后将 src 与重新生成的 docs 一起提交。

```sh
npm ci
npm run build
npm start
```

启动本机预览后访问 http://127.0.0.1:4173/kaikai-hq/ 。测试需要 Edge，执行 `npm test`，云端调用使用本地模拟响应，覆盖九岗分配、复核与汇总。GitHub Pages 从 main 分支 /docs 发布。静态站点不连接个人电脑上的命令行或私有 API 密钥。

## 岗位分工

| 中心 | 岗位 |
|---|---|
| 4F 董事长 | 提问、选人、追问、审批、退回、导出 |
| 3F 战略运营 | Claude 决策、Kimi 研究、WorkBuddy 运营 |
| 2F 技术研发 | Codex 工程、DeepSeek 分析、Mini Max Code 测试 |
| 1F 品牌创意 | 豆包文案、Muse 设计、Gemini 分镜 |

WorkBuddy 是岗位名称，借用 Qwen 云端模型做文字运营建议，未对接 WorkBuddy 客户端。Muse 暂按 Meta Muse 预设。Codex 岗位使用文字接口，不在来访者电脑上执行代码。通过「核对目录」可以读取公开列表并修改本机预设。目录存在不代表账号已开通。第三方软件授权说明见 [licenses.txt](docs/licenses.txt)。

