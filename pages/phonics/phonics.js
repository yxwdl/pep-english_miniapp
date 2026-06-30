const app = getApp();
const { PHONICS, shuffle, pickRandom } = require('../../utils/data');

Page({
  data: {
    phase: 'select',
    phonicsList: [],

    // 练习状态
    quizTitle: '',
    currentIndex: 0,
    totalCount: 0,
    qText: '',
    options: [],
    answered: false,
    showFeedback: false,
    feedbackClass: '',
    feedbackText: '',

    correctCount: 0,
    pct: 0
  },

  _questions: [],
  _correct: '',
  _currentKey: null,

  onLoad() {
    const phonicsList = Object.entries(PHONICS).map(([key, val]) => ({
      key, sound: val.sound
    }));
    this.setData({ phonicsList });
  },

  onShow() { app.resumeTimer(); },
  onHide() { app.pauseTimer(); },

  // 单个发音练习
  startSingle(e) {
    const key = e.currentTarget.dataset.key;
    this._currentKey = key;
    const v = PHONICS[key];
    const questions = [];

    // 辨认题：哪个词有这个发音
    v.words.forEach(w => {
      const wrongs = [];
      for (let k in PHONICS) {
        if (k !== key) wrongs.push(...PHONICS[k].words);
      }
      questions.push({
        q: `哪个单词含有"${key}"的发音？`,
        correct: w,
        options: shuffle([w, ...pickRandom(wrongs, 3)])
      });
    });

    // 异类题：找出不同发音的
    const otherKeys = Object.keys(PHONICS).filter(k => k !== key);
    for (let i = 0; i < 3; i++) {
      const oddKey = otherKeys[i % otherKeys.length];
      const oddWord = pickRandom(PHONICS[oddKey].words, 1)[0];
      const sameWords = pickRandom(v.words, 3);
      questions.push({
        q: '选出不同发音的单词：',
        correct: oddWord,
        options: shuffle([oddWord, ...sameWords])
      });
    }

    this.startQuiz(questions, `🔊 ${key} (${v.sound})`);
  },

  // 全部混合
  startAll() {
    this._currentKey = null;
    const questions = [];
    for (let key in PHONICS) {
      const v = PHONICS[key];
      pickRandom(v.words, 2).forEach(w => {
        const wrongs = [];
        for (let k in PHONICS) {
          if (k !== key) wrongs.push(...PHONICS[k].words);
        }
        questions.push({
          q: `哪个单词含有"${key}"的发音？`,
          correct: w,
          options: shuffle([w, ...pickRandom(wrongs, 3)])
        });
      });
    }
    this.startQuiz(shuffle(questions).slice(0, 14), '🔀 全部混合练习');
  },

  startQuiz(questions, title) {
    this._questions = questions;
    this.setData({
      phase: 'quiz',
      quizTitle: title,
      currentIndex: 0,
      totalCount: questions.length,
      correctCount: 0,
      pct: 0
    });
    this.showQuestion();
  },

  showQuestion() {
    if (this.data.currentIndex >= this._questions.length) {
      this.finishQuiz();
      return;
    }

    const q = this._questions[this.data.currentIndex];
    this._correct = q.correct;

    this.setData({
      qText: q.q,
      options: q.options.map(o => ({ text: o, status: '' })),
      answered: false,
      showFeedback: false,
      feedbackClass: '',
      feedbackText: ''
    });
  },

  checkAnswer(e) {
    if (this.data.answered) return;
    const selected = e.currentTarget.dataset.text;
    const correct = this._correct;

    const options = this.data.options.map(opt => {
      if (opt.text === selected && selected !== correct) return { ...opt, status: 'wrong' };
      if (opt.text === correct) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    if (selected === correct) {
      this.setData({
        options, answered: true, showFeedback: true,
        feedbackClass: 'correct', feedbackText: '✅ 正确！',
        correctCount: this.data.correctCount + 1
      });
      app.addCorrect();
    } else {
      this.setData({
        options, answered: true, showFeedback: true,
        feedbackClass: 'wrong', feedbackText: `❌ 正确答案：${correct}`,
      });
      app.addWrong();
    }
  },

  showPhonicsAnswer() {
    if (this.data.answered) return;
    const correct = this._correct;

    const options = this.data.options.map(opt => {
      if (opt.text === correct) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    this.setData({
      options, answered: true, showFeedback: true,
      feedbackClass: 'wrong', feedbackText: `💡 正确答案：${correct}`
    });
    app.addWrong();
  },

  nextPhonicsQ() {
    this.setData({ currentIndex: this.data.currentIndex + 1 });
    this.showQuestion();
  },

  finishQuiz() {
    const total = this._questions.length;
    const pct = Math.round(this.data.correctCount / total * 100);

    this.setData({
      pct,
      currentIndex: total // 触发完成显示
    });

    app.addHistory({
      module: 'phonics',
      unit: 0,
      correct: this.data.correctCount,
      total,
      pct
    });
  },

  retry() {
    if (this._currentKey) {
      this.startSingle({ currentTarget: { dataset: { key: this._currentKey } } });
    } else {
      this.startAll();
    }
  },

  backToSelect() {
    this.setData({ phase: 'select' });
  }
});
