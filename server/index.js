const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

// ============================================================
// 1. Hacker News API（免费，无需 Key）
// ============================================================
const HN_BASE = 'https://hacker-news.firebaseio.com/v0';

async function fetchHNTopStories(limit = 30) {
  try {
    // 先拿热门文章 ID 列表
    const { data: ids } = await axios.get(`${HN_BASE}/topstories.json`);
    const topIds = ids.slice(0, limit);

    // 并发拉取每篇文章的详情
    const stories = await Promise.all(
      topIds.map(id =>
        axios.get(`${HN_BASE}/item/${id}.json`).then(r => r.data)
      )
    );

    return stories
      .filter(s => s && s.url) // 只保留有链接的文章
      .map(s => ({
        id: `hn-${s.id}`,
        title: s.title,
        url: s.url,
        source: 'Hacker News',
        sourceIcon: '📰',
        author: s.by,
        points: s.score || 0,
        commentCount: s.descendants || 0,
        time: new Date(s.time * 1000).toISOString(),
        summary: `${s.score} 分 | ${s.descendants || 0} 条评论`,
        category: detectCategory(s.title),
      }));
  } catch (err) {
    console.error('HN fetch error:', err.message);
    return [];
  }
}

// ============================================================
// 2. Dev.to API（免费，无需 Key）
// ============================================================
async function fetchDevToArticles(limit = 30) {
  try {
    const { data: articles } = await axios.get('https://dev.to/api/articles', {
      params: { per_page: limit, tag: 'programming' },
    });

    return articles.map(a => ({
      id: `dev-${a.id}`,
      title: a.title,
      url: a.url,
      source: 'Dev.to',
      sourceIcon: '💻',
      author: a.user?.name || a.user?.username || 'unknown',
      points: a.positive_reactions_count || 0,
      commentCount: a.comments_count || 0,
      time: a.published_at || a.created_at,
      summary: a.description?.substring(0, 120) || '',
      category: detectCategory(a.title + ' ' + (a.tag_list?.join(' ') || '')),
      tags: a.tag_list || [],
    }));
  } catch (err) {
    console.error('Dev.to fetch error:', err.message);
    return [];
  }
}

// ============================================================
// 分类检测：基于标题关键词简单分类
// ============================================================
function detectCategory(text) {
  const lower = text.toLowerCase();
  const rules = [
    { cat: 'AI / 机器学习', keys: ['ai', 'llm', 'gpt', 'machine learning', 'claude', 'openai', 'copilot', 'neural', 'transformer', 'deep learning', '人工智能'] },
    { cat: '前端开发', keys: ['react', 'vue', 'css', 'javascript', 'frontend', '前端', 'tailwind', 'next.js', 'component', 'html', 'ui'] },
    { cat: '后端 / 基础设施', keys: ['api', 'backend', 'database', 'server', 'kubernetes', 'docker', 'aws', 'cloud', 'linux', 'rust', 'go', 'microservice', '后端'] },
    { cat: '开发工具', keys: ['git', 'vscode', 'cli', 'terminal', 'debug', 'tool', 'ide', 'workflow', 'devtools', 'productivity', '开发工具'] },
    { cat: '开源 / 社区', keys: ['open source', 'github', 'community', 'contribution', '开源', '社区', 'license'] },
    { cat: '编程语言', keys: ['python', 'typescript', 'golang', 'java', 'rust', 'c++', '编程语言', 'compiler', 'interpreter'] },
  ];

  for (const rule of rules) {
    if (rule.keys.some(k => lower.includes(k))) return rule.cat;
  }
  return '综合';
}

// ============================================================
// API 端点
// ============================================================

// GET /api/feed — 聚合内容
app.get('/api/feed', async (req, res) => {
  try {
    const source = req.query.source || 'all'; // all | hn | devto
    const category = req.query.category || 'all';
    const search = req.query.search || '';
    const limit = parseInt(req.query.limit) || 50;

    let items = [];

    if (source === 'all' || source === 'hn') {
      const hnItems = await fetchHNTopStories(limit);
      items = items.concat(hnItems);
    }

    if (source === 'all' || source === 'devto') {
      const devItems = await fetchDevToArticles(limit);
      items = items.concat(devItems);
    }

    // 按时间排序
    items.sort((a, b) => new Date(b.time) - new Date(a.time));

    // 分类过滤
    if (category !== 'all') {
      items = items.filter(i => i.category === category);
    }

    // 搜索过滤
    if (search) {
      const kw = search.toLowerCase();
      items = items.filter(
        i =>
          i.title.toLowerCase().includes(kw) ||
          i.summary.toLowerCase().includes(kw) ||
          (i.tags && i.tags.some(t => t.toLowerCase().includes(kw)))
      );
    }

    res.json({
      success: true,
      total: items.length,
      timestamp: new Date().toISOString(),
      items: items.slice(0, limit),
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/categories — 返回所有分类
app.get('/api/categories', (req, res) => {
  res.json({
    success: true,
    categories: [
      '综合',
      'AI / 机器学习',
      '前端开发',
      '后端 / 基础设施',
      '开发工具',
      '开源 / 社区',
      '编程语言',
    ],
  });
});

// GET /api/stats — 简要统计
app.get('/api/stats', async (req, res) => {
  try {
    const [hn, devto] = await Promise.all([
      fetchHNTopStories(5),
      fetchDevToArticles(5),
    ]);
    res.json({
      success: true,
      sources: [
        { name: 'Hacker News', count: hn.length, status: 'active' },
        { name: 'Dev.to', count: devto.length, status: 'active' },
      ],
      lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================
// 生产环境：托管前端静态文件
// ============================================================
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(clientDist, 'index.html'));
  }
});

// ============================================================
// 启动
// ============================================================
app.listen(PORT, () => {
  console.log(`DevPulse Server running at http://localhost:${PORT}`);
  console.log(`API: http://localhost:${PORT}/api/feed`);
  console.log(`API: http://localhost:${PORT}/api/categories`);
  console.log(`API: http://localhost:${PORT}/api/stats`);
});
