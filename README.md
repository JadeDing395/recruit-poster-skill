# 招聘海报工作台 · Recruit Poster Studio

本机运行的招聘海报编辑器：导入岗位清单，按品牌和大类自动排版，导出招聘长图、公众号封面或单张创意海报。

![工作台预览](docs/preview.png)

## 特点

- **纯本地**：Node 静态服务 + 浏览器，无账号、无云端、默认不联网。
- **零依赖**：不需要 `npm install`，Node 18+ 即可。
- **可被 AI 驱动**：`SKILL.md` 让 WorkBuddy、Codex、Cindy、Claude Code 等工具知道如何启动、导入和导出。
- **可编辑画布**：拖动、缩放、改字、改色、撤销重做、图层与对齐。
- **数据自带**：岗位用 JSON / CSV 导入，不内置任何公司岗位或内部资料。

## 快速开始

```bash
cd app
node server.js
```

打开 <http://127.0.0.1:4174>，在「岗位」页导入：

```json
[{"brand":"星海工作室","category":"研发大类","title":"前端开发工程师","urgent":true}]
```

更多示例见 [`examples/jobs.example.json`](examples/jobs.example.json)。

## 作为 AI Skill 使用

把整个仓库放进你的 Skills 目录（或直接告诉 AI 工具仓库路径），让它读取 [`SKILL.md`](SKILL.md)。它会按说明启动服务、导入岗位并导出图片。

## 可选 AI

编辑和导出不需要 AI。需要 AI 生图或自动排版时：

```bash
GEMINI_API_KEY=... node server.js
# 或
OPENAI_API_KEY=... OPENAI_BASE_URL=... node server.js
```

## 目录

```
SKILL.md            给 AI 工具的操作说明
app/                工作台（静态页面 + 本地服务）
examples/           岗位数据示例
docs/preview.png    界面预览
```

## 许可

MIT
