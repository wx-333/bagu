const App = {
  topics: [],
  currentTopic: null,

  async init() {
    this.applySettings();
    this.bindEvents();

    try {
      const resp = await fetch('data/topics.json');
      this.topics = await resp.json();
    } catch (e) {
      this.topics = [];
    }

    Search.init();
    this.handleRoute();
    window.addEventListener('hashchange', () => this.handleRoute());
  },

  bindEvents() {
    document.getElementById('back-btn').addEventListener('click', () => {
      history.back();
    });
  },

  applySettings() {
    const theme = Storage.getTheme();
    document.documentElement.setAttribute('data-theme', theme);
    const fontSize = Storage.getFontSize();
    document.documentElement.setAttribute('data-font', fontSize);
  },

  handleRoute() {
    const hash = location.hash || '#/';
    const parts = hash.slice(2).split('/');
    const page = parts[0] || '';
    const param = parts[1];

    document.getElementById('header-actions').innerHTML = '';

    if (page === '' || page === 'home') {
      this.showHome();
    } else if (page === 'topic' && param) {
      this.showTopic(param);
    } else if (page === 'flashcard' && param) {
      this.showFlashcard(param);
    } else if (page === 'favorites') {
      this.showFavorites();
    } else if (page === 'settings') {
      this.showSettings();
    } else if (page === 'search') {
      this.showSearch();
    } else {
      this.showHome();
    }
  },

  showHome() {
    this.setTabBar('home');
    this.setTitle('Java面试八股文');
    this.setBackButton(false);

    const content = document.getElementById('content');
    const totalQuestions = this.topics.reduce((s, t) => s + (t.questionCount || 0), 0);
    const totalStarred = this.topics.reduce((s, t) => s + (t.starCount || 0), 0);
    const totalMastered = Storage.getTotalMasteredCount();

    let html = `
      <div class="search-bar">
        <div class="search-input-wrapper">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input type="text" class="search-input" id="home-search" placeholder="搜索面试题...">
        </div>
      </div>
      <div id="search-results-container"></div>
      <div id="home-content">
        <div class="stats-banner">
          <div class="stat-item">
            <div class="stat-value">${this.topics.length}</div>
            <div class="stat-label">主题</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${totalQuestions}</div>
            <div class="stat-label">题目</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">⭐${totalStarred}</div>
            <div class="stat-label">重点</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${totalMastered}</div>
            <div class="stat-label">已掌握</div>
          </div>
        </div>
        <div class="topic-grid">
    `;

    this.topics.forEach(t => {
      const mastered = Storage.getMasteredCount(t.id);
      const count = t.questionCount || 0;
      const starCount = t.starCount || 0;
      const pct = count > 0 ? Math.round((mastered / count) * 100) : 0;
      const starLabel = starCount > 0 ? ` · ⭐${starCount}` : '';
      html += `
        <div class="topic-card" onclick="location.hash='#/topic/${t.id}'">
          <div class="topic-icon">${t.icon}</div>
          <div class="topic-name">${t.name}</div>
          <div class="topic-count">${count} 题${starLabel} · 已掌握 ${mastered}</div>
          <div class="topic-progress">
            <div class="topic-progress-bar" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    });

    html += '</div></div>';
    content.innerHTML = html;

    // Search functionality
    const searchInput = document.getElementById('home-search');
    const resultsContainer = document.getElementById('search-results-container');
    const homeContent = document.getElementById('home-content');
    let searchTimer;

    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        const kw = searchInput.value.trim();
        if (kw.length >= 2) {
          const results = Search.search(kw);
          homeContent.style.display = 'none';
          resultsContainer.innerHTML = this.renderSearchResults(results, kw);
        } else {
          homeContent.style.display = '';
          resultsContainer.innerHTML = '';
        }
      }, 200);
    });
  },

  renderSearchResults(results, keyword) {
    if (results.length === 0) {
      return '<div class="empty-state"><div class="empty-state-icon">🔍</div><div class="empty-state-text">没有找到相关题目</div></div>';
    }

    let html = `<div style="font-size:13px;color:var(--text-secondary);margin-bottom:8px">找到 ${results.length} 条结果</div><div class="search-results">`;
    results.forEach(r => {
      html += `
        <div class="search-result-item" onclick="location.hash='#/topic/${r.topicId}?q=${r.id}'">
          <div class="search-result-topic">${r.topicIcon} ${r.topicName} · ${r.section}</div>
          <div class="search-result-question">${Search.highlight(r.question, keyword)}</div>
          <div class="search-result-preview">${Search.highlight(r.preview, keyword)}</div>
        </div>
      `;
    });
    html += '</div>';
    return html;
  },

  async showTopic(topicId) {
    this.setTabBar('');
    this.setBackButton(true);

    const topic = this.topics.find(t => t.id === topicId);
    if (!topic) { this.showHome(); return; }

    this.setTitle(topic.name);
    const content = document.getElementById('content');
    content.innerHTML = '<div class="loading"><div class="loading-spinner"></div>加载中...</div>';

    try {
      const resp = await fetch(`data/${topicId}.json`);
      const data = await resp.json();
      this.currentTopic = data;

      const mastered = Storage.getMasteredCount(topicId);

      let html = `
        <div class="topic-header">
          <div class="topic-header-icon">${topic.icon}</div>
          <div class="topic-header-info">
            <h2>${topic.name}</h2>
            <p>${data.questions.length} 题 · 已掌握 ${mastered}</p>
          </div>
        </div>
        <div class="topic-actions">
          <button class="topic-action-btn btn-primary" onclick="location.hash='#/flashcard/${topicId}'">
            📝 闪卡模式
          </button>
          <button class="topic-action-btn btn-outline" onclick="location.hash='#/flashcard/${topicId}?star=1'">
            ⭐ 重点背诵
          </button>
        </div>
        <div class="topic-actions" style="margin-top:-8px">
          <button class="topic-action-btn btn-outline" onclick="App.filterStar(this)" style="flex:1">
            ⭐ 只看重点
          </button>
          <button class="topic-action-btn btn-outline" onclick="App.expandAll()" style="flex:1">
            📖 全部展开
          </button>
        </div>
      `;

      let currentSection = '';
      data.questions.forEach(q => {
        if (q.section && q.section !== currentSection) {
          currentSection = q.section;
          html += `<div class="section-divider">${currentSection}</div>`;
        }
        html += this.renderQACard(q, topicId);
      });

      content.innerHTML = html;

      // Check if we need to scroll to a specific question
      const urlParams = new URLSearchParams(location.hash.split('?')[1]);
      const targetQ = urlParams.get('q');
      if (targetQ) {
        const el = document.getElementById(`qa-${targetQ}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.click();
        }
      }
    } catch (e) {
      content.innerHTML = '<div class="empty-state"><div class="empty-state-icon">😕</div><div class="empty-state-text">加载失败，请重试</div></div>';
    }
  },

  renderQACard(q, topicId) {
    const isFav = Storage.isFavorite(topicId, q.id);
    const isMastered = Storage.isMastered(topicId, q.id);

    let subHtml = '';
    if (q.subQuestions && q.subQuestions.length > 0) {
      q.subQuestions.forEach(sq => {
        subHtml += `
          <div class="sub-question">
            <div class="sub-question-title">${sq.question}</div>
            <div class="sub-question-answer">${this.formatAnswer(sq.answer)}</div>
          </div>
        `;
      });
    }

    return `
      <div class="qa-card ${isMastered ? 'mastered' : ''}" id="qa-${q.id}">
        <div class="qa-question" onclick="App.toggleQA(this)">
          <div class="qa-question-text">${q.question}</div>
          <div class="qa-toggle">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6,9 12,15 18,9"/>
            </svg>
          </div>
        </div>
        <div class="qa-answer">
          <div class="qa-answer-content">
            ${this.formatAnswer(q.answer)}
            ${subHtml}
          </div>
          <div class="qa-actions">
            <button class="qa-action-btn fav-btn ${isFav ? 'active' : ''}" onclick="App.toggleFav('${topicId}','${q.id}',this)">
              ${isFav ? '❤️' : '🤍'} 收藏
            </button>
            <button class="qa-action-btn master-btn ${isMastered ? 'active' : ''}" onclick="App.toggleMaster('${topicId}','${q.id}',this)">
              ${isMastered ? '✅' : '⬜'} 已掌握
            </button>
          </div>
        </div>
      </div>
    `;
  },

  formatAnswer(text) {
    if (!text) return '';
    return text
      .split('\n\n')
      .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
      .join('');
  },

  toggleQA(el) {
    const card = el.closest('.qa-card');
    card.classList.toggle('expanded');
  },

  expandAll() {
    document.querySelectorAll('.qa-card').forEach(c => c.classList.add('expanded'));
  },

  filterStar(btn) {
    const cards = document.querySelectorAll('.qa-card');
    const sections = document.querySelectorAll('.section-divider');
    const isFiltering = btn.classList.toggle('active');

    if (isFiltering) {
      btn.textContent = '📋 显示全部';
      cards.forEach(c => {
        const qText = c.querySelector('.qa-question-text');
        if (qText && qText.textContent.includes('🌟')) {
          c.style.display = '';
        } else {
          c.style.display = 'none';
        }
      });
      sections.forEach(s => s.style.display = 'none');
    } else {
      btn.textContent = '⭐ 只看重点';
      cards.forEach(c => c.style.display = '');
      sections.forEach(s => s.style.display = '');
    }
  },

  toggleFav(topicId, questionId, btn) {
    const added = Storage.toggleFavorite(topicId, questionId);
    btn.classList.toggle('active', added);
    btn.innerHTML = `${added ? '❤️' : '🤍'} 收藏`;
    this.showToast(added ? '已收藏' : '已取消收藏');
  },

  toggleMaster(topicId, questionId, btn) {
    const added = Storage.toggleMastered(topicId, questionId);
    btn.classList.toggle('active', added);
    btn.innerHTML = `${added ? '✅' : '⬜'} 已掌握`;
    // Update card border
    const card = btn.closest('.qa-card');
    card.classList.toggle('mastered', added);
    this.showToast(added ? '已标记掌握' : '已取消标记');
  },

  showFlashcard(topicId) {
    this.setTabBar('');
    this.setBackButton(true);

    const topic = this.topics.find(t => t.id === topicId);
    if (!topic) { this.showHome(); return; }

    const urlParams = new URLSearchParams(location.hash.split('?')[1]);
    const starOnly = urlParams.get('star') === '1';

    this.setTitle(`${topic.name} - ${starOnly ? '重点' : ''}闪卡`);
    const content = document.getElementById('content');
    content.innerHTML = '<div class="loading"><div class="loading-spinner"></div>加载中...</div>';

    fetch(`data/${topicId}.json`)
      .then(r => r.json())
      .then(data => {
        let questions = data.questions;
        if (starOnly) {
          questions = questions.filter(q => q.question.includes('🌟'));
        }
        if (questions.length === 0) {
          content.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⭐</div><div class="empty-state-text">没有重点题</div></div>';
          return;
        }
        Flashcard.init(topicId, questions);
        this.renderFlashcard();
      })
      .catch(() => {
        content.innerHTML = '<div class="empty-state"><div class="empty-state-icon">😕</div><div class="empty-state-text">加载失败</div></div>';
      });
  },

  renderFlashcard() {
    const q = Flashcard.getCurrentQuestion();
    if (!q) {
      document.getElementById('content').innerHTML = '<div class="empty-state"><div class="empty-state-icon">🎉</div><div class="empty-state-text">没有题目</div></div>';
      return;
    }

    const progress = Flashcard.getProgress();
    const stats = Flashcard.getStats();

    let subHtml = '';
    if (q.subQuestions && q.subQuestions.length > 0) {
      q.subQuestions.forEach(sq => {
        subHtml += `<div class="sub-question"><div class="sub-question-title">${sq.question}</div><div class="sub-question-answer">${this.formatAnswer(sq.answer)}</div></div>`;
      });
    }

    const html = `
      <div class="flashcard-container">
        <div class="flashcard-progress">
          第 ${progress.current} / ${progress.total} 题
          <span style="float:right">✅${stats.know} ⚠️${stats.vague} ❌${stats.unknown}</span>
          <div class="flashcard-progress-bar">
            <div class="flashcard-progress-fill" style="width:${progress.percentage}%"></div>
          </div>
        </div>
        <div class="flashcard-wrapper" onclick="App.flipCard()">
          <div class="flashcard" id="flashcard">
            <div class="flashcard-face flashcard-front">
              <div class="flashcard-question">${q.question}</div>
              <div class="flashcard-hint">👆 点击翻转查看答案</div>
            </div>
            <div class="flashcard-face flashcard-back">
              <div class="flashcard-section">${q.section || ''}</div>
              <div class="flashcard-answer">
                ${this.formatAnswer(q.answer)}
                ${subHtml}
              </div>
            </div>
          </div>
        </div>
        <div class="flashcard-rating" id="flashcard-rating" style="display:none">
          <button class="rating-btn know" onclick="event.stopPropagation();App.rateCard('know')">✅ 认识</button>
          <button class="rating-btn vague" onclick="event.stopPropagation();App.rateCard('vague')">⚠️ 模糊</button>
          <button class="rating-btn unknown" onclick="event.stopPropagation();App.rateCard('unknown')">❌ 不认识</button>
        </div>
        <div style="display:flex;gap:8px;margin-top:8px">
          <button class="topic-action-btn btn-outline" onclick="event.stopPropagation();App.flashcardPrev()" style="flex:1">◀ 上一题</button>
          <button class="topic-action-btn btn-outline" onclick="event.stopPropagation();App.flashcardNext()" style="flex:1">下一题 ▶</button>
        </div>
      </div>
    `;

    document.getElementById('content').innerHTML = html;
  },

  flipCard() {
    const flipped = Flashcard.flip();
    const card = document.getElementById('flashcard');
    card.classList.toggle('flipped', flipped);
    document.getElementById('flashcard-rating').style.display = flipped ? 'flex' : 'none';
  },

  rateCard(rating) {
    Flashcard.rate(rating);
    if (!Flashcard.next()) {
      const stats = Flashcard.getStats();
      document.getElementById('content').innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🎉</div>
          <div class="empty-state-text" style="font-size:18px;font-weight:600;margin-bottom:12px">全部完成！</div>
          <div style="color:var(--text-secondary);margin-bottom:24px">
            ✅ 认识: ${stats.know} · ⚠️ 模糊: ${stats.vague} · ❌ 不认识: ${stats.unknown}
          </div>
          <button class="topic-action-btn btn-primary" onclick="Flashcard.reset();App.renderFlashcard()" style="display:inline-flex;padding:12px 24px">🔄 重新开始</button>
          <button class="topic-action-btn btn-outline" onclick="history.back()" style="display:inline-flex;padding:12px 24px;margin-left:8px">返回</button>
        </div>
      `;
      return;
    }
    this.renderFlashcard();
  },

  flashcardNext() {
    if (!Flashcard.next()) {
      this.showToast('已经是最后一题了');
      return;
    }
    this.renderFlashcard();
  },

  flashcardPrev() {
    if (!Flashcard.prev()) {
      this.showToast('已经是第一题了');
      return;
    }
    this.renderFlashcard();
  },

  showFavorites() {
    this.setTabBar('favorites');
    this.setTitle('我的收藏');
    this.setBackButton(false);

    const content = document.getElementById('content');
    const favs = Storage.getFavorites();
    const allFavs = [];

    Object.entries(favs).forEach(([topicId, ids]) => {
      const topic = this.topics.find(t => t.id === topicId);
      if (!topic || ids.length === 0) return;
      ids.forEach(id => {
        allFavs.push({ topicId, topicName: topic.name, topicIcon: topic.icon, questionId: id });
      });
    });

    if (allFavs.length === 0) {
      content.innerHTML = `
        <div class="favorites-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <p>还没有收藏的题目</p>
          <p style="font-size:13px;margin-top:8px">阅读时点击 🤍 收藏</p>
        </div>
      `;
      return;
    }

    // Group by topic
    const grouped = {};
    allFavs.forEach(f => {
      if (!grouped[f.topicId]) grouped[f.topicId] = { name: f.topicName, icon: f.topicIcon, items: [] };
      grouped[f.topicId].items.push(f.questionId);
    });

    let html = `<div style="font-size:13px;color:var(--text-secondary);margin-bottom:12px">共 ${allFavs.length} 道收藏题</div>`;

    Object.entries(grouped).forEach(([topicId, group]) => {
      html += `<div class="favorites-group"><div class="favorites-group-title">${group.icon} ${group.name} (${group.items.length})</div>`;
      group.items.forEach(qId => {
        html += `<div class="qa-card" style="margin-bottom:8px"><div class="qa-question" onclick="location.hash='#/topic/${topicId}?q=${qId}'"><div class="qa-question-text" style="color:var(--primary)">${qId}</div><div class="qa-toggle"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9,18 15,12 9,6"/></svg></div></div></div>`;
      });
      html += '</div>';
    });

    content.innerHTML = html;
  },

  showSettings() {
    this.setTabBar('settings');
    this.setTitle('设置');
    this.setBackButton(false);

    const content = document.getElementById('content');
    const theme = Storage.getTheme();
    const fontSize = Storage.getFontSize();

    content.innerHTML = `
      <div class="settings-group">
        <div class="settings-group-title">外观</div>
        <div class="settings-item">
          <span class="settings-item-label">深色模式</span>
          <div class="toggle ${theme === 'dark' ? 'active' : ''}" onclick="App.toggleTheme(this)"></div>
        </div>
        <div class="settings-item">
          <span class="settings-item-label">字体大小</span>
          <div class="font-size-btns">
            <button class="font-size-btn ${fontSize === 'small' ? 'active' : ''}" onclick="App.setFontSize('small', this)">小</button>
            <button class="font-size-btn ${fontSize === 'medium' ? 'active' : ''}" onclick="App.setFontSize('medium', this)">中</button>
            <button class="font-size-btn ${fontSize === 'large' ? 'active' : ''}" onclick="App.setFontSize('large', this)">大</button>
          </div>
        </div>
      </div>

      <div class="settings-group">
        <div class="settings-group-title">数据</div>
        <div class="settings-item" onclick="App.exportData()" style="cursor:pointer">
          <span class="settings-item-label">导出数据</span>
          <span class="settings-item-value">📥</span>
        </div>
        <div class="settings-item" onclick="App.importData()" style="cursor:pointer">
          <span class="settings-item-label">导入数据</span>
          <span class="settings-item-value">📤</span>
        </div>
      </div>

      <div class="settings-group">
        <div class="settings-group-title">关于</div>
        <div class="settings-item">
          <span class="settings-item-label">版本</span>
          <span class="settings-item-value">1.0.0</span>
        </div>
        <div class="settings-item">
          <span class="settings-item-label">数据来源</span>
          <span class="settings-item-value">面渣逆袭</span>
        </div>
      </div>

      <div style="margin-top:16px">
        <button class="settings-action-btn danger" onclick="App.clearData()">清除所有数据</button>
      </div>

      <input type="file" id="import-file" accept=".json" style="display:none" onchange="App.handleImport(event)">
    `;
  },

  toggleTheme(el) {
    const isDark = el.classList.toggle('active');
    const theme = isDark ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    Storage.setTheme(theme);
  },

  setFontSize(size, btn) {
    document.documentElement.setAttribute('data-font', size);
    Storage.setFontSize(size);
    document.querySelectorAll('.font-size-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
  },

  exportData() {
    const data = Storage.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bagu-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast('数据已导出');
  },

  importData() {
    document.getElementById('import-file').click();
  },

  handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        Storage.importData(data);
        this.showToast('数据已导入');
        this.applySettings();
        this.handleRoute();
      } catch {
        this.showToast('导入失败：文件格式错误');
      }
    };
    reader.readAsText(file);
  },

  clearData() {
    if (confirm('确定要清除所有数据吗？此操作不可恢复。')) {
      Storage.clearAll();
      this.showToast('数据已清除');
      this.handleRoute();
    }
  },

  setTabBar(tab) {
    document.querySelectorAll('.tab-item').forEach(el => {
      el.classList.toggle('active', el.dataset.tab === tab);
    });
    document.getElementById('tabbar').style.display = '';
  },

  setTitle(title) {
    document.getElementById('page-title').textContent = title;
  },

  setBackButton(show) {
    const btn = document.getElementById('back-btn');
    btn.classList.toggle('hidden', !show);
    // Hide/show tabbar
    document.getElementById('tabbar').style.display = show ? 'none' : '';
  },

  showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2000);
  }
};

App.init();
