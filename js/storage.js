const Storage = {
  KEYS: {
    FAVORITES: 'bagu_favorites',
    MASTERED: 'bagu_mastered',
    FLASHCARD_STATE: 'bagu_flashcard_state',
    THEME: 'bagu_theme',
    FONT_SIZE: 'bagu_font_size',
    TOPIC_PROGRESS: 'bagu_topic_progress'
  },

  get(key, defaultValue = null) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : defaultValue;
    } catch {
      return defaultValue;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('Storage set error:', e);
    }
  },

  // Favorites
  getFavorites() {
    return this.get(this.KEYS.FAVORITES, {});
  },

  toggleFavorite(topicId, questionId) {
    const favs = this.getFavorites();
    if (!favs[topicId]) favs[topicId] = [];
    const idx = favs[topicId].indexOf(questionId);
    if (idx >= 0) {
      favs[topicId].splice(idx, 1);
    } else {
      favs[topicId].push(questionId);
    }
    this.set(this.KEYS.FAVORITES, favs);
    return idx < 0;
  },

  isFavorite(topicId, questionId) {
    const favs = this.getFavorites();
    return favs[topicId] && favs[topicId].includes(questionId);
  },

  getFavoriteCount() {
    const favs = this.getFavorites();
    return Object.values(favs).reduce((sum, arr) => sum + arr.length, 0);
  },

  // Mastered
  getMastered() {
    return this.get(this.KEYS.MASTERED, {});
  },

  toggleMastered(topicId, questionId) {
    const mastered = this.getMastered();
    if (!mastered[topicId]) mastered[topicId] = [];
    const idx = mastered[topicId].indexOf(questionId);
    if (idx >= 0) {
      mastered[topicId].splice(idx, 1);
    } else {
      mastered[topicId].push(questionId);
    }
    this.set(this.KEYS.MASTERED, mastered);
    return idx < 0;
  },

  isMastered(topicId, questionId) {
    const mastered = this.getMastered();
    return mastered[topicId] && mastered[topicId].includes(questionId);
  },

  getMasteredCount(topicId) {
    const mastered = this.getMastered();
    return (mastered[topicId] || []).length;
  },

  getTotalMasteredCount() {
    const mastered = this.getMastered();
    return Object.values(mastered).reduce((sum, arr) => sum + arr.length, 0);
  },

  // Flashcard state
  getFlashcardState(topicId) {
    const states = this.get(this.KEYS.FLASHCARD_STATE, {});
    return states[topicId] || { currentIndex: 0, ratings: {} };
  },

  saveFlashcardState(topicId, state) {
    const states = this.get(this.KEYS.FLASHCARD_STATE, {});
    states[topicId] = state;
    this.set(this.KEYS.FLASHCARD_STATE, states);
  },

  // Theme
  getTheme() {
    return this.get(this.KEYS.THEME, 'light');
  },

  setTheme(theme) {
    this.set(this.KEYS.THEME, theme);
  },

  // Font size
  getFontSize() {
    return this.get(this.KEYS.FONT_SIZE, 'medium');
  },

  setFontSize(size) {
    this.set(this.KEYS.FONT_SIZE, size);
  },

  // Export all data
  exportData() {
    const data = {};
    Object.values(this.KEYS).forEach(key => {
      data[key] = this.get(key);
    });
    return data;
  },

  // Import data
  importData(data) {
    Object.entries(data).forEach(([key, value]) => {
      if (Object.values(this.KEYS).includes(key)) {
        this.set(key, value);
      }
    });
  },

  // Clear all
  clearAll() {
    Object.values(this.KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  }
};
