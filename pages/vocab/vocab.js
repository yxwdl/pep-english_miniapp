const app = getApp();
const { UNITS, VOCAB, NUMBERS, shuffle, pickRandom, getUnitVocab } = require('../../utils/data');
const { addError, removeError, getErrors } = require('../../utils/storage');

Page({
  data: {
    phase: 'select',       // 'select' | 'quiz' | 'result'
    units: [],
    currentUnit: 1,
    unitName: '',

    // 题目相关
    questionType: 'choice',  // 'choice' | 'spell'
    modeLabel: '',
    qLabel: '',
    qText: '',
    spellPrompt: '',
    spellDirection: '',
    spellPlaceholder: '',
    spellInput: '',
    spellFocus: false,
    options: [],

    // 进度
    currentIndex: 0,
    totalCount: 0,
    progress: 0,
    answered: false,
    showFeedback: false,
    feedbackClass: '',
    feedbackText: '',

    // 结果
    correctCount: 0,
    wrongCount: 0,
    pct: 0,
    stars: '',
    errors: []
  },

  _queue: [],
  _spellCorrect: '',
  _transitioning: false,  // 防抖锁

  onLoad(options) {
    // 准备单元列表
    const units = Object.entries(UNITS).map(([id, info]) => ({
      id: parseInt(id), name: info.name, cn: info.cn
    }));
    this.setData({ units });

    if (options) {
      // 错题重做模式（从错题本跳转）
      if (options.mode === 'redo') {
        this.startRedoQuiz();
        return;
      }
      // 从主菜单直接跳转某单元
      if (options.unit) {
        const u = parseInt(options.unit);
        this.setData({ currentUnit: u });
        this.startQuiz(u);
      }
    }
  },

  onShow() {
    app.resumeTimer();
  },

  onHide() {
    app.pauseTimer();
  },

  // 选择单元
  selectUnit(e) {
    const unit = e.currentTarget.dataset.unit;
    this.setData({ currentUnit: unit });
    this.startQuiz(unit);
  },

  // 错题重做：从错题本加载所有错题
  startRedoQuiz() {
    const errs = getErrors();
    if (errs.length === 0) {
      wx.showToast({ title: '没有错题需要重做！', icon: 'none' });
      this.setData({ phase: 'select' });
      return;
    }
    const words = shuffle(errs).map(e => ({
      en: e.en || e.q, cn: e.cn || e.a, u: e.unit || 1, fromError: true
    }));
    // 去重
    const seen = new Set();
    const unique = words.filter(w => {
      const key = w.en.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    this._queue = unique;
    this.setData({
      phase: 'quiz',
      currentUnit: 0,
      unitName: '错题重做',
      totalCount: unique.length,
      currentIndex: 0,
      correctCount: 0,
      wrongCount: 0,
      errors: [],
      progress: 0
    });
    this.showQuestion();
  },

  // 开始练习
  startQuiz(unit) {
    const unitInfo = UNITS[unit];
    let words = shuffle(getUnitVocab(unit));

    // 混入该单元的错题
    const errWords = getErrors().filter(e =>
      (e.type === 'vocab' || e.type === 'test' || e.type === 'exam') && e.unit === unit
    );
    errWords.forEach(e => {
      words.push({ en: e.en || e.q, cn: e.cn || e.a, u: unit, fromError: true });
    });

    // 去重
    const seen = new Set();
    words = words.filter(w => {
      const key = w.en.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    words = shuffle(words);

    this._queue = words;
    this.setData({
      phase: 'quiz',
      currentUnit: unit,
      unitName: unitInfo.name,
      totalCount: words.length,
      currentIndex: 0,
      correctCount: 0,
      wrongCount: 0,
      errors: [],
      progress: 0
    });
    this.showQuestion();
  },

  // 显示题目
  showQuestion() {
    if (this.data.currentIndex >= this._queue.length) {
      this.finishQuiz();
      return;
    }

    const q = this._queue[this.data.currentIndex];

    // 40% 概率出拼写题
    const isSpell = Math.random() < 0.4;
    const spellDir = Math.random() < 0.5 ? 'en' : 'cn';

    if (isSpell) {
      const direction = spellDir === 'en' ? '英' : '中';
      const prompt = spellDir === 'en' ? q.cn : q.en;
      const placeholder = spellDir === 'en' ? '请输入英文单词...' : '请输入中文意思...';
      this._spellCorrect = spellDir === 'en' ? q.en : q.cn;

      this.setData({
        questionType: 'spell',
        modeLabel: '✏️ 拼写题',
        qLabel: `📖 请写出对应的${direction}文：`,
        spellPrompt: prompt,
        spellDirection: direction,
        spellPlaceholder: placeholder,
        spellInput: '',
        spellFocus: true,
        answered: false,
        showFeedback: false,
        feedbackClass: '',
        feedbackText: '',
        progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
      });
    } else {
      const isEnToCn = Math.random() < 0.6;
      const correct = q;
      let distractors = [];
      const pool = VOCAB.filter(v => v.u === q.u && v.en !== q.en);
      if (pool.length >= 3) {
        distractors = pickRandom(pool, 3);
      } else {
        distractors = pickRandom(VOCAB.filter(v => v.en !== q.en), 3);
      }
      const optionItems = shuffle([correct, ...distractors]).map(item => ({
        text: isEnToCn ? item.cn : item.en,
        status: ''
      }));
      const correctText = isEnToCn ? q.cn : q.en;
      this._spellCorrect = correctText;

      this.setData({
        questionType: 'choice',
        modeLabel: '📝 选择题',
        qLabel: isEnToCn ? '📖 这个英文单词的中文意思是？' : '📖 这个中文对应的英文是？',
        qText: isEnToCn ? q.en : q.cn,
        options: optionItems,
        answered: false,
        showFeedback: false,
        feedbackClass: '',
        feedbackText: '',
        spellInput: '',
        progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
      });
    }
  },

  // 选择题：点击选项
  checkChoice(e) {
    if (this.data.answered) return;

    const selected = e.currentTarget.dataset.text;
    const correct = this._spellCorrect;
    const q = this._queue[this.data.currentIndex];

    const options = this.data.options.map(opt => {
      if (opt.text === selected && selected !== correct) return { ...opt, status: 'wrong' };
      if (opt.text === correct) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    const isCorrect = selected === correct;

    if (isCorrect) {
      this.setData({
        options,
        answered: true,
        showFeedback: true,
        feedbackClass: 'correct',
        feedbackText: '✅ 正确！太棒了！',
        correctCount: this.data.correctCount + 1,
        progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100)
      });
      app.addCorrect();
      removeError({ q: q.en, a: q.cn, type: 'vocab', unit: q.u });
    } else {
      const newErrors = [...this.data.errors, { q: q.en, a: correct }];
      this.setData({
        options,
        answered: true,
        showFeedback: true,
        feedbackClass: 'wrong',
        feedbackText: `❌ 错误！正确答案是：${correct}`,
        wrongCount: this.data.wrongCount + 1,
        progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100),
        errors: newErrors
      });
      app.addWrong();
      addError({ en: q.en, cn: q.cn, q: q.en, a: q.cn, type: 'vocab', unit: q.u });
    }
  },

  // 拼写题：输入变化
  onSpellInput(e) {
    this.setData({ spellInput: e.detail.value });
  },

  // 拼写题：确认
  checkSpell() {
    if (this.data.answered) return;
    const input = this.data.spellInput.trim();
    if (!input) {
      wx.showToast({ title: '请输入答案', icon: 'none' });
      return;
    }

    const correct = this._spellCorrect;
    const q = this._queue[this.data.currentIndex];
    const isCorrect = input.toLowerCase() === correct.toLowerCase();

    if (isCorrect) {
      this.setData({
        answered: true,
        showFeedback: true,
        feedbackClass: 'correct',
        feedbackText: '✅ 正确！太棒了！',
        correctCount: this.data.correctCount + 1,
        progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100)
      });
      app.addCorrect();
      removeError({ q: q.en, a: q.cn, type: 'vocab', unit: q.u });
    } else {
      const newErrors = [...this.data.errors, { q: q.en, a: correct }];
      this.setData({
        answered: true,
        showFeedback: true,
        feedbackClass: 'wrong',
        feedbackText: `❌ 错误！正确答案是：${correct}`,
        wrongCount: this.data.wrongCount + 1,
        progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100),
        errors: newErrors
      });
      app.addWrong();
      addError({ en: q.en, cn: q.cn, q: q.en, a: q.cn, type: 'vocab', unit: q.u });
    }
  },

  // 显示答案
  showAnswer() {
    if (this.data.answered) return;
    const q = this._queue[this.data.currentIndex];
    const correct = this._spellCorrect;

    if (this.data.questionType === 'choice') {
      const options = this.data.options.map(opt => {
        if (opt.text === correct) return { ...opt, status: 'correct' };
        return { ...opt, status: '' };
      });
      this.setData({ options });
    }

    const newErrors = [...this.data.errors, { q: q.en, a: correct }];
    this.setData({
      answered: true,
      showFeedback: true,
      feedbackClass: 'wrong',
      feedbackText: `💡 正确答案是：${q.cn} → ${q.en}`,
      wrongCount: this.data.wrongCount + 1,
      progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100),
      errors: newErrors
    });
    app.addWrong();
    addError({ en: q.en, cn: q.cn, q: q.en, a: q.cn, type: 'vocab', unit: q.u });
  },

  // 下一题（带防抖）
  nextQuestion() {
    if (this._transitioning) return;
    this._transitioning = true;
    this.setData({ currentIndex: this.data.currentIndex + 1 });
    this.showQuestion();
    this._transitioning = false;
  },

  // 完成练习
  finishQuiz() {
    const total = this.data.correctCount + this.data.wrongCount;
    const pct = total > 0 ? Math.round(this.data.correctCount / total * 100) : 0;
    const stars = pct >= 90 ? '⭐⭐⭐' : pct >= 70 ? '⭐⭐' : '⭐';

    this.setData({
      phase: 'result',
      pct,
      stars,
      totalCount: total
    });

    // 保存学习进度
    app.saveProgress('vocab', this.data.currentUnit, {
      correct: this.data.correctCount,
      wrong: this.data.wrongCount,
      total,
      pct,
      completedAt: Date.now()
    });

    // 记录学习历史
    app.addHistory({
      module: 'vocab',
      unit: this.data.currentUnit,
      correct: this.data.correctCount,
      total,
      pct
    });
  },

  // 重新挑战
  retry() {
    this.startQuiz(this.data.currentUnit);
  },

  // 进入下一单元
  goNextUnit() {
    const next = this.data.currentUnit + 1;
    if (next > 6) return;
    this.setData({ currentUnit: next });
    this.startQuiz(next);
  },

  // 返回主页
  goHome() {
    wx.navigateBack();
  }
});
