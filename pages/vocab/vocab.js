const app = getApp();
const { UNITS, VOCAB, shuffle, pickRandom, getUnitVocab } = require('../../utils/data');
const { addError, removeError, getErrors } = require('../../utils/storage');

Page({
  data: {
    phase: 'select',
    units: [],
    currentUnit: 1,
    unitName: '',

    questionType: 'choice',
    modeLabel: '',
    qLabel: '',
    qText: '',
    spellPrompt: '',
    spellDirection: '',
    spellPlaceholder: '',
    spellInput: '',
    spellFocus: false,
    options: [],

    currentIndex: 0,
    totalCount: 0,
    progress: 0,
    answered: false,
    showFeedback: false,
    feedbackClass: '',
    feedbackText: '',

    correctCount: 0,
    wrongCount: 0,
    pct: 0,
    stars: '',
    errors: []
  },

  _queue: [],
  _spellCorrect: '',
  _transitioning: false,
  _answers: [],
  _currentWasCorrect: false,

  // 即时保存进度（每题答完就存，不等到结束）
  saveInterim() {
    const answered = this.data.currentIndex + 1; // 已完成题数
    const total = this.data.totalCount;
    const pct = total > 0 ? Math.round(answered / total * 100) : 0;
    app.saveProgress('vocab', this.data.currentUnit, {
      correct: this.data.correctCount,
      wrong: this.data.wrongCount,
      answered,
      total,
      pct,
      completedAt: Date.now()
    });
  },

  onLoad(options) {
    const units = Object.entries(UNITS).map(([id, info]) => ({
      id: parseInt(id), name: info.name, cn: info.cn
    }));
    this.setData({ units });

    if (options) {
      if (options.mode === 'redo') {
        this.startRedoQuiz();
        return;
      }
      if (options.unit) {
        const u = parseInt(options.unit);
        this.setData({ currentUnit: u });
        this.startQuiz(u);
      }
    }
  },

  onShow() {
    app.resumeTimer();
    // 处理 TabBar 跳转带来的桥接参数
    const nav = app.globalData.pendingNav;
    if (nav && nav.page === 'vocab') {
      app.globalData.pendingNav = null;
      if (nav.mode === 'redo') {
        this.startRedoQuiz();
      } else if (nav.unit) {
        this.setData({ currentUnit: nav.unit });
        this.startQuiz(nav.unit);
      }
    }
  },
  onHide() { app.pauseTimer(); },

  selectUnit(e) {
    const unit = e.currentTarget.dataset.unit;
    this.setData({ currentUnit: unit });
    this.startQuiz(unit);
  },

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
    const seen = new Set();
    const unique = words.filter(w => {
      const key = w.en.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    this._queue = unique;
    this._answers = new Array(unique.length).fill(null);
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

  startQuiz(unit) {
    const unitInfo = UNITS[unit];
    let words = shuffle(getUnitVocab(unit));

    const errWords = getErrors().filter(e =>
      (e.type === 'vocab' || e.type === 'test' || e.type === 'exam') && e.unit === unit
    );
    errWords.forEach(e => {
      words.push({ en: e.en || e.q, cn: e.cn || e.a, u: unit, fromError: true });
    });

    const seen = new Set();
    words = words.filter(w => {
      const key = w.en.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    words = shuffle(words);

    this._queue = words;
    this._answers = new Array(words.length).fill(null);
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

  showQuestion() {
    if (this.data.currentIndex >= this._queue.length) {
      this.finishQuiz();
      return;
    }

    const q = this._queue[this.data.currentIndex];
    const prev = this._answers[this.data.currentIndex];

    // 回看已答题：恢复原题（不重新随机题型），打乱选项，清空反馈
    if (prev) {
      this._spellCorrect = prev.spellCorrect;
      this._currentWasCorrect = prev.wasCorrect;
      if (prev.qType === 'choice') {
        // 打乱选项顺序，防止记位置
        const allTexts = prev.allOptions || [];
        const shuffled = shuffle([...allTexts]).map(text => {
          if (text === prev.selected && prev.wasCorrect) return { text, status: 'correct' };
          if (text === prev.selected && !prev.wasCorrect) return { text, status: 'wrong' };
          return { text, status: '' };
        });
        this.setData({
          questionType: 'choice', modeLabel: '📝 选择题',
          qLabel: prev.qLabel, qText: prev.qText,
          options: shuffled,
          answered: true, showFeedback: false,
          feedbackClass: '', feedbackText: '',
          progress: Math.round(this.data.currentIndex / this.data.totalCount * 100),
          spellInput: ''
        });
      } else {
        this.setData({
          questionType: 'spell', modeLabel: '✏️ 拼写题',
          qLabel: prev.qLabel,
          spellPrompt: prev.spellPrompt, spellPlaceholder: prev.spellPlaceholder,
          spellInput: prev.spellInput || '',
          answered: true, showFeedback: false,
          feedbackClass: '', feedbackText: '',
          progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
        });
      }
      return;
    }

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
        qLabel: `请写出对应的${direction}文：`,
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
      let distractors = [];
      const pool = VOCAB.filter(v => v.u === q.u && v.en !== q.en);
      if (pool.length >= 3) {
        distractors = pickRandom(pool, 3);
      } else {
        distractors = pickRandom(VOCAB.filter(v => v.en !== q.en), 3);
      }
      const optionItems = shuffle([q, ...distractors]).map(item => ({
        text: isEnToCn ? item.cn : item.en,
        status: ''
      }));
      this._spellCorrect = isEnToCn ? q.cn : q.en;

      this.setData({
        questionType: 'choice',
        modeLabel: '📝 选择题',
        qLabel: isEnToCn ? '这个英文单词的中文意思是？' : '这个中文对应的英文是？',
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

  checkChoice(e) {
    const selected = e.currentTarget.dataset.text;
    const correct = this._spellCorrect;
    const q = this._queue[this.data.currentIndex];
    const isCorrect = selected === correct;
    const wasAnswered = this.data.answered;

    // 答错只标红错误选项，不透露正确答案
    const options = this.data.options.map(opt => {
      if (opt.text === selected && !isCorrect) return { ...opt, status: 'wrong' };
      if (opt.text === correct && isCorrect) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    // 修改答案时调整分数
    const oldWasCorrect = this._currentWasCorrect;
    let correctCount = this.data.correctCount;
    let wrongCount = this.data.wrongCount;
    if (wasAnswered) {
      if (oldWasCorrect && !isCorrect) { correctCount--; wrongCount++; }
      if (!oldWasCorrect && isCorrect) { correctCount++; wrongCount--; }
    } else {
      if (isCorrect) correctCount++; else wrongCount++;
    }

    // 保存答题记录
    this._answers[this.data.currentIndex] = {
      qType: 'choice', selected, wasCorrect: isCorrect,
      qLabel: this.data.qLabel, qText: this.data.qText,
      spellCorrect: correct,
      allOptions: this.data.options.map(o => o.text)
    };
    this._currentWasCorrect = isCorrect;

    // 错题本同步
    if (!wasAnswered) {
      if (isCorrect) { app.addCorrect(); removeError({ q: q.en, a: q.cn, type: 'vocab', unit: q.u }); }
      else { app.addWrong(); addError({ en: q.en, cn: q.cn, q: q.en, a: q.cn, type: 'vocab', unit: q.u }); }
    } else {
      if (!oldWasCorrect && isCorrect) { app.addCorrect(); app.addWrong(-1); removeError({ q: q.en, a: q.cn, type: 'vocab', unit: q.u }); }
      if (oldWasCorrect && !isCorrect) { app.addWrong(); app.addCorrect(-1); addError({ en: q.en, cn: q.cn, q: q.en, a: q.cn, type: 'vocab', unit: q.u }); }
    }

    this.setData({
      options, answered: true, showFeedback: true,
      feedbackClass: isCorrect ? 'correct' : 'wrong',
      feedbackText: isCorrect ? '✅ 正确！太棒了！' : '❌ 回答错误',
      correctCount, wrongCount,
      progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100)
    });

    this.saveInterim();
  },

  onSpellInput(e) { this.setData({ spellInput: e.detail.value }); },

  checkSpell() {
    const input = this.data.spellInput.trim();
    if (!input) { wx.showToast({ title: '请输入答案', icon: 'none' }); return; }
    const correct = this._spellCorrect;
    const q = this._queue[this.data.currentIndex];
    const isCorrect = input.toLowerCase() === correct.toLowerCase();
    const wasAnswered = this.data.answered;

    const oldWasCorrect = this._currentWasCorrect;
    let correctCount = this.data.correctCount;
    let wrongCount = this.data.wrongCount;
    if (wasAnswered) {
      if (oldWasCorrect && !isCorrect) { correctCount--; wrongCount++; }
      if (!oldWasCorrect && isCorrect) { correctCount++; wrongCount--; }
    } else {
      if (isCorrect) correctCount++; else wrongCount++;
    }

    // 保存答题记录
    this._answers[this.data.currentIndex] = {
      qType: 'spell', selected: input, wasCorrect: isCorrect,
      qLabel: this.data.qLabel, spellPrompt: this.data.spellPrompt,
      spellPlaceholder: this.data.spellPlaceholder, spellInput: input,
      spellCorrect: correct
    };
    this._currentWasCorrect = isCorrect;

    // 错题本同步
    if (!wasAnswered) {
      if (isCorrect) { app.addCorrect(); removeError({ q: q.en, a: q.cn, type: 'vocab', unit: q.u }); }
      else { app.addWrong(); addError({ en: q.en, cn: q.cn, q: q.en, a: q.cn, type: 'vocab', unit: q.u }); }
    } else {
      if (!oldWasCorrect && isCorrect) { app.addCorrect(); app.addWrong(-1); removeError({ q: q.en, a: q.cn, type: 'vocab', unit: q.u }); }
      if (oldWasCorrect && !isCorrect) { app.addWrong(); app.addCorrect(-1); addError({ en: q.en, cn: q.cn, q: q.en, a: q.cn, type: 'vocab', unit: q.u }); }
    }

    this.setData({
      answered: true, showFeedback: true,
      feedbackClass: isCorrect ? 'correct' : 'wrong',
      feedbackText: isCorrect ? '✅ 正确！太棒了！' : '❌ 回答错误',
      correctCount, wrongCount,
      progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100)
    });

    this.saveInterim();
  },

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
    this._answers[this.data.currentIndex] = {
      qType: this.data.questionType, selected: '', wasCorrect: false,
      qLabel: this.data.qLabel, qText: this.data.qText,
      spellPrompt: this.data.spellPrompt, spellPlaceholder: this.data.spellPlaceholder, spellInput: '',
      spellCorrect: correct,
      allOptions: this.data.options ? this.data.options.map(o => o.text) : []
    };
    this._currentWasCorrect = false;
    this.setData({
      answered: true, showFeedback: true,
      feedbackClass: 'wrong', feedbackText: `💡 正确答案是：${q.cn} → ${q.en}`,
      wrongCount: this.data.wrongCount + 1,
      progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100),
      errors: newErrors
    });
    app.addWrong();
    addError({ en: q.en, cn: q.cn, q: q.en, a: q.cn, type: 'vocab', unit: q.u });
    this.saveInterim();
  },

  nextQuestion() {
    if (this._transitioning) return;
    this._transitioning = true;
    this.setData({ currentIndex: this.data.currentIndex + 1 });
    this.showQuestion();
    this._transitioning = false;
  },

  prevQuestion() {
    if (this.data.currentIndex <= 0 || this._transitioning) return;
    this._transitioning = true;
    this.setData({ currentIndex: this.data.currentIndex - 1 });
    this.showQuestion();
    this._transitioning = false;
  },

  finishQuiz() {
    const total = this.data.correctCount + this.data.wrongCount;
    const pct = total > 0 ? Math.round(this.data.correctCount / total * 100) : 0;
    const stars = pct >= 90 ? '⭐⭐⭐' : pct >= 70 ? '⭐⭐' : '⭐';
    this.setData({ phase: 'result', pct, stars, totalCount: total });

    app.saveProgress('vocab', this.data.currentUnit, {
      correct: this.data.correctCount, wrong: this.data.wrongCount, total, pct, completedAt: Date.now()
    });
    app.addHistory({
      module: 'vocab', unit: this.data.currentUnit, correct: this.data.correctCount, total, pct
    });
  },

  retry() { this.startQuiz(this.data.currentUnit); },
  goNextUnit() {
    const next = this.data.currentUnit + 1;
    if (next > 6) return;
    this.setData({ currentUnit: next });
    this.startQuiz(next);
  },
  backToSelect() {
    this.setData({ phase: 'select' });
  },
  goHome() { wx.switchTab({ url: '/pages/index/index' }); }
});
