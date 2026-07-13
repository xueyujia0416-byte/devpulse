import React, { useState, useEffect, useCallback } from 'react';

const API = '/api';

function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState('all');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState(null);

  const categories = ['综合', 'AI / 机器学习', '前端开发', '后端 / 基础设施', '开发工具', '开源 / 社区', '编程语言'];
  const sources = [
    { key: 'all', label: '全部来源', icon: '🌐' },
    { key: 'hn', label: 'Hacker News', icon: '📰' },
    { key: 'devto', label: 'Dev.to', icon: '💻' },
  ];

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ source, category, limit: 50 });
      if (search) params.set('search', search);
      const res = await fetch(`${API}/feed?${params}`);
      const data = await res.json();
      if (data.success) setItems(data.items);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [source, category, search]);

  useEffect(() => {
    fetchFeed();
    // 每 5 分钟自动刷新
    const interval = setInterval(fetchFeed, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchFeed]);

  useEffect(() => {
    fetch(`${API}/stats`)
      .then(r => r.json())
      .then(d => { if (d.success) setStats(d); })
      .catch(() => {});
  }, []);

  function formatTime(iso) {
    const d = new Date(iso);
    const now = new Date();
    const diff = Math.floor((now - d) / 1000 / 60);
    if (diff < 60) return `${diff} 分钟前`;
    if (diff < 1440) return `${Math.floor(diff / 60)} 小时前`;
    return `${Math.floor(diff / 1440)} 天前`;
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <h1 className="logo">
            <span className="logo-icon">📡</span>
            DevPulse
          </h1>
          <p className="subtitle">开发者社区热点追踪 · 实时聚合 Hacker News & Dev.to</p>
        </div>
      </header>

      {/* Stats Bar */}
      {stats && (
        <div className="stats-bar">
          {stats.sources.map(s => (
            <span key={s.name} className="stat-chip">
              {s.name} <strong>{s.status === 'active' ? '✅' : '⚠️'}</strong>
            </span>
          ))}
          <span className="stat-chip">更新于 {formatTime(stats.lastUpdated)}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="toolbar">
        {/* Source Tabs */}
        <div className="source-tabs">
          {sources.map(s => (
            <button
              key={s.key}
              className={`tab ${source === s.key ? 'tab-active' : ''}`}
              onClick={() => setSource(s.key)}
            >
              {s.icon} {s.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="search-box">
          <input
            type="text"
            placeholder="🔍 搜索关键词..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="category-bar">
        <button
          className={`cat-chip ${category === 'all' ? 'cat-active' : ''}`}
          onClick={() => setCategory('all')}
        >
          全部
        </button>
        {categories.map(c => (
          <button
            key={c}
            className={`cat-chip ${category === c ? 'cat-active' : ''}`}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Feed List */}
      <main className="feed">
        {loading ? (
          <div className="loading">
            <div className="spinner" />
            <p>正在抓取最新内容...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="empty">
            <p>😕 没有找到匹配的内容</p>
            <p className="hint">试试更换来源或分类</p>
          </div>
        ) : (
          <>
            <p className="result-count">共 {items.length} 条内容</p>
            {items.map(item => (
              <article key={item.id} className="card">
                <div className="card-body">
                  <div className="card-meta">
                    <span className="source-badge">
                      {item.sourceIcon} {item.source}
                    </span>
                    <span className="category-tag">{item.category}</span>
                  </div>
                  <h2 className="card-title">
                    <a href={item.url} target="_blank" rel="noopener noreferrer">
                      {item.title}
                    </a>
                  </h2>
                  {item.summary && (
                    <p className="card-summary">{item.summary}</p>
                  )}
                  <div className="card-footer">
                    <span>👤 {item.author}</span>
                    <span>👍 {item.points}</span>
                    <span>💬 {item.commentCount}</span>
                    <span>🕐 {formatTime(item.time)}</span>
                  </div>
                </div>
              </article>
            ))}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="footer">
        <p>
          DevPulse — 开发者社区热点追踪器 | 数据来源：
          <a href="https://news.ycombinator.com" target="_blank">Hacker News</a>
          {' & '}
          <a href="https://dev.to" target="_blank">Dev.to</a>
        </p>
      </footer>
    </div>
  );
}

export default App;
