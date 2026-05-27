const Search = {
  allQuestions: [],

  async init() {
    try {
      const response = await fetch('data/topics.json');
      const topics = await response.json();
      this.allQuestions = [];

      for (const topic of topics) {
        try {
          const resp = await fetch(`data/${topic.id}.json`);
          const data = await resp.json();
          data.questions.forEach(q => {
            this.allQuestions.push({
              topicId: topic.id,
              topicName: topic.name,
              topicIcon: topic.icon,
              id: q.id,
              question: q.question,
              answer: q.answer,
              section: q.section
            });
          });
        } catch (e) {
          console.warn(`Failed to load ${topic.id}.json for search`);
        }
      }
    } catch (e) {
      console.error('Search init failed:', e);
    }
  },

  search(keyword) {
    if (!keyword || keyword.trim().length < 2) return [];
    const kw = keyword.toLowerCase().trim();

    return this.allQuestions
      .filter(item =>
        item.question.toLowerCase().includes(kw) ||
        item.answer.toLowerCase().includes(kw)
      )
      .map(item => ({
        ...item,
        matchInQuestion: item.question.toLowerCase().includes(kw),
        preview: this.getPreview(item.answer, kw)
      }))
      .sort((a, b) => {
        if (a.matchInQuestion && !b.matchInQuestion) return -1;
        if (!a.matchInQuestion && b.matchInQuestion) return 1;
        return 0;
      })
      .slice(0, 50);
  },

  getPreview(text, keyword) {
    const lower = text.toLowerCase();
    const idx = lower.indexOf(keyword);
    if (idx < 0) return text.substring(0, 100);

    const start = Math.max(0, idx - 40);
    const end = Math.min(text.length, idx + keyword.length + 60);
    let preview = text.substring(start, end);
    if (start > 0) preview = '...' + preview;
    if (end < text.length) preview += '...';
    return preview;
  },

  highlight(text, keyword) {
    if (!keyword) return text;
    const regex = new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }
};
