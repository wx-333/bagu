const Flashcard = {
  topicId: null,
  questions: [],
  currentIndex: 0,
  ratings: {},
  isFlipped: false,

  init(topicId, questions) {
    this.topicId = topicId;
    this.questions = [...questions];

    // Load saved state
    const state = Storage.getFlashcardState(topicId);
    this.currentIndex = Math.min(state.currentIndex, questions.length - 1);
    this.ratings = state.ratings || {};

    // Sort: unknown first, then vague, then known
    this.sortQuestions();
  },

  sortQuestions() {
    const order = { unknown: 0, vague: 1, know: 2, '': 3 };
    this.questions.sort((a, b) => {
      const ra = order[this.ratings[a.id]] ?? 3;
      const rb = order[this.ratings[b.id]] ?? 3;
      return ra - rb;
    });
  },

  getCurrentQuestion() {
    return this.questions[this.currentIndex] || null;
  },

  flip() {
    this.isFlipped = !this.isFlipped;
    return this.isFlipped;
  },

  rate(rating) {
    const q = this.getCurrentQuestion();
    if (q) {
      this.ratings[q.id] = rating;
      this.saveState();
    }
  },

  next() {
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
      this.isFlipped = false;
      this.saveState();
      return true;
    }
    return false;
  },

  prev() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.isFlipped = false;
      this.saveState();
      return true;
    }
    return false;
  },

  getProgress() {
    const rated = Object.keys(this.ratings).length;
    return {
      current: this.currentIndex + 1,
      total: this.questions.length,
      rated,
      percentage: Math.round((rated / this.questions.length) * 100)
    };
  },

  getStats() {
    const stats = { know: 0, vague: 0, unknown: 0, unrated: 0 };
    this.questions.forEach(q => {
      const r = this.ratings[q.id];
      if (r === 'know') stats.know++;
      else if (r === 'vague') stats.vague++;
      else if (r === 'unknown') stats.unknown++;
      else stats.unrated++;
    });
    return stats;
  },

  saveState() {
    Storage.saveFlashcardState(this.topicId, {
      currentIndex: this.currentIndex,
      ratings: this.ratings
    });
  },

  reset() {
    this.currentIndex = 0;
    this.ratings = {};
    this.isFlipped = false;
    this.saveState();
  }
};
