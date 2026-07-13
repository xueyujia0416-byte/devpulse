# DevPulse — 开发者社区热点追踪器

实时聚合 Hacker News 和 Dev.to 的技术热点内容，支持来源切换、分类筛选与关键词搜索。

## 技术栈

- **前端**：React 18 + Vite
- **后端**：Node.js + Express
- **数据源**：Hacker News API / Dev.to API（均为免费公开 API）
- **协作工具**：Git + GitHub

## 快速启动

```bash
# 1. 安装依赖
npm install
cd client && npm install && cd ..

# 2. 同时启动前后端
npm run dev
```

- 前端：http://localhost:5173
- 后端 API：http://localhost:3001/api/feed

## 功能

- 📰 聚合 Hacker News & Dev.to 热门内容
- 🏷️ 智能分类（AI/机器学习、前端、后端、开发工具、开源、编程语言）
- 🔍 关键词搜索
- 🔄 每 5 分钟自动刷新
- 📱 响应式设计（支持手机浏览）

## 项目结构

```
devpulse/
├── server/
│   └── index.js      # Express API 服务
├── client/
│   └── src/
│       ├── App.jsx    # 主界面组件
│       └── App.css    # 样式
├── package.json
└── README.md
```
