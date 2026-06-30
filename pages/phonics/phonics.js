const app = getApp();
const { PHONICS, UNIT_PHONICS, shuffle, pickRandom } = require('../../utils/data');
const { addError } = require('../../utils/storage');

// 发音 → 单元 反向映射
const PHONIC_TO_UNIT = {};
for (const [unit, keys] of Object.entries(UNIT_PHONICS)) {
  const arr = Array.isArray(keys) ? keys : [keys];
  arr.forEach(k => { PHONIC_TO_UNIT[k] = parseInt(unit); });
}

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
  _answeredCount: 0,
  _answers: [],
  _currentWasCorrect: false,

  saveInterim() {
    const total = this._questions.length;
    if (total === 0) return;
    const answered = this._answers.filter(a => a !== null).length;
    const pct = Math.round(answered / total * 100);
    const unit = PHONIC_TO_UNIT[this._currentKey];
    if (unit) {
      app.saveProgress('phonics', unit, {
        correct: this.data.correctCount,
        answered,
        total,
        pct,
        completedAt: Date.now()
      });
    }
  },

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
    this._answeredCount = 0;
    this._answers = new Array(questions.length).fill(null);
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
    const prev = this._answers[this.data.currentIndex];

    if (prev) {
      this._currentWasCorrect = prev.wasCorrect;
      const options = q.options.map(o => {
        if (o === prev.selected && prev.wasCorrect) return { text: o, status: 'correct' };
        if (o === prev.selected && !prev.wasCorrect) return { text: o, status: 'wrong' };
        return { text: o, status: '' };
      });
      this.setData({
        qText: q.q,
        options,
        answered: true,
        showFeedback: false,
        feedbackClass: '',
        feedbackText: '',
        progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
      });
    } else {
      this._currentWasCorrect = false;
      this.setData({
        qText: q.q,
        options: q.options.map(o => ({ text: o, status: '' })),
        answered: false,
        showFeedback: false,
        feedbackClass: '',
        feedbackText: '',
        progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
      });
    }
  },

  checkAnswer(e) {
    const selected = e.currentTarget.dataset.text;
    const correct = this._correct;
    const isCorrect = selected === correct;
    const wasAnswered = this.data.answered;

    // 答错只标红错误选项，不透露正确答案
    const options = this.data.options.map(opt => {
      if (opt.text === selected && !isCorrect) return { ...opt, status: 'wrong' };
      if (opt.text === correct && isCorrect) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    let correctCount = this.data.correctCount;
    if (wasAnswered) {
      if (this._currentWasCorrect && !isCorrect) correctCount--;
      if (!this._currentWasCorrect && isCorrect) correctCount++;
    } else {
      if (isCorrect) correctCount++;
    }

    // 保存答题记录
    this._answers[this.data.currentIndex] = { selected, wasCorrect: isCorrect };
    this._currentWasCorrect = isCorrect;

    this.setData({
      options, answered: true, showFeedback: true,
      feedbackClass: isCorrect ? 'correct' : 'wrong',
      feedbackText: isCorrect ? '✅ 正确！' : '❌ 回答错误',
      correctCount
    });

    if (!wasAnswered) {
      if (isCorrect) app.addCorrect();
      else {
        app.addWrong();
        const unit = PHONIC_TO_UNIT[this._currentKey] || 0;
        addError({ q: this.data.qText, a: correct, type: 'phonics', unit });
      }
    }
    this.saveInterim();
  },

  showPhonicsAnswer() {
    if (this.data.answered) return;
    const correct = this._correct;

    const options = this.data.options.map(opt => {
      if (opt.text === correct) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    // 保存到 _answers 以便回看
    this._answers[this.data.currentIndex] = { selected: '', wasCorrect: false };
    this._currentWasCorrect = false;

    this.setData({
      options, answered: true, showFeedback: true,
      feedbackClass: 'wrong', feedbackText: `💡 正确答案：${correct}`
    });
    app.addWrong();
    const unit = PHONIC_TO_UNIT[this._currentKey] || 0;
    addError({ q: this.data.qText, a: correct, type: 'phonics', unit });
    this.saveInterim();
  },

  nextPhonicsQ() {
    this.setData({ currentIndex: this.data.currentIndex + 1 });
    this.showQuestion();
  },

  prevPhonicsQ() {
    if (this.data.currentIndex <= 0) return;
    this.setData({ currentIndex: this.data.currentIndex - 1 });
    this.showQuestion();
  },

  finishQuiz() {
    const total = this._questions.length;
    if (total === 0) {
      this.setData({ pct: 0, currentIndex: 0 });
      return;
    }
    const pct = Math.round(this.data.correctCount / total * 100);

    this.setData({
      phase: 'result',
      pct,
      totalCount: total,
      currentIndex: total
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
    this.setData({ phase: 'select', currentIndex: 0, correctCount: 0 });
  }
});
