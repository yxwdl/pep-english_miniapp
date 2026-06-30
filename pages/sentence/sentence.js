const app = getApp();
const { UNITS, SENTENCES, shuffle, pickRandom } = require('../../utils/data');
const { addError, removeError, getErrors } = require('../../utils/storage');

Page({
  data: {
    phase: 'select',
    units: [],
    currentUnit: 1,

    questionType: '',       // 'fill' | 'match' | 'order'
    modeLabel: '',
    qHint: '',
    qText: '',
    fillText: '',
    matchLabel: '',
    options: [],

    // 连词成句
    wordPool: [],
    placedWords: [],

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
    errors: []
  },

  _queue: [],
  _correct: '',
  _transitioning: false,
  _answers: [],
  _currentWasCorrect: false,

  saveInterim() {
    const answered = this.data.currentIndex + 1;
    const total = this.data.totalCount;
    const pct = total > 0 ? Math.round(answered / total * 100) : 0;
    app.saveProgress('sentence', this.data.currentUnit, {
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
      // 错题重做模式
      if (options.mode === 'redo') {
        this.startRedoQuiz();
        return;
      }
    }
  },

  onShow() { app.resumeTimer(); },
  onHide() { app.pauseTimer(); },

  selectUnit(e) {
    const unit = e.currentTarget.dataset.unit;
    this.setData({ currentUnit: unit });
    this.startQuiz(unit);
  },

  // 错题重做
  startRedoQuiz() {
    const errs = getErrors().filter(e => e.type === 'sentence');
    if (errs.length === 0) {
      wx.showToast({ title: '没有句型错题！', icon: 'none' });
      this.setData({ phase: 'select' });
      return;
    }
    const sents = shuffle(errs).map(e => ({
      en: e.q || e.en, cn: e.a || e.cn, u: e.unit || 1, fromError: true
    }));
    // 去重
    const seen = new Set();
    const unique = sents.filter(s => {
      const key = s.en.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    this._queue = unique;
    this._answers = new Array(unique.length).fill(null);
    this.setData({
      phase: 'quiz',
      currentUnit: 0,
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
    let sents = shuffle(SENTENCES.filter(s => s.u === unit));

    const errSents = getErrors().filter(e => e.type === 'sentence' && e.unit === unit);
    errSents.forEach(e => {
      sents.push({ en: e.q || e.en, cn: e.a || e.cn, u: unit, fromError: true });
    });

    const seen = new Set();
    sents = sents.filter(s => {
      const key = s.en.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    sents = shuffle(sents);

    this._queue = sents;
    this._answers = new Array(sents.length).fill(null);
    this.setData({
      phase: 'quiz',
      currentUnit: unit,
      totalCount: sents.length,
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
    // 回看已答题：恢复缓存的题目
    if (q._cached) {
      this.restoreCachedQuestion(q);
      return;
    }

    const mode = Math.floor(Math.random() * 4);
    if (mode === 0) this.buildFillQuestion(q);
    else if (mode === 1 || mode === 2) this.buildMatchQuestion(q, mode);
    else this.buildOrderQuestion(q);
  },

  // 缓存当前题目状态（答题时调用）
  cacheQuestion(q) {
    q._cached = {
      questionType: this.data.questionType,
      modeLabel: this.data.modeLabel,
      qHint: this.data.qHint,
      qText: this.data.qText,
      fillText: this.data.fillText,
      matchLabel: this.data.matchLabel,
      options: this.data.options,
      allOptions: this.data.options ? this.data.options.map(o => ({ text: o.text })) : [],
      wordPool: this.data.wordPool,
      placedWords: this.data.placedWords,
      userPlaced: this.data.placedWords ? [...this.data.placedWords] : [],
      correct: this._correct
    };
  },

  restoreCachedQuestion(q) {
    const c = q._cached;
    this._correct = c.correct;
    const prev = this._answers[this.data.currentIndex];
    this._currentWasCorrect = prev ? prev.wasCorrect : false;

    if (c.questionType === 'fill' || c.questionType === 'match') {
      // 选择题：打乱选项顺序
      const allTexts = c.allOptions.map(o => o.text);
      const shuffled = shuffle([...allTexts]).map(text => {
        if (prev && text === prev.selected && prev.wasCorrect) return { text, status: 'correct' };
        if (prev && text === prev.selected && !prev.wasCorrect) return { text, status: 'wrong' };
        return { text, status: '' };
      });
      this.setData({
        questionType: c.questionType, modeLabel: c.modeLabel,
        qHint: c.qHint, qText: c.qText, fillText: c.fillText,
        matchLabel: c.matchLabel, options: shuffled,
        answered: !!prev, showFeedback: false,
        feedbackClass: '', feedbackText: '',
        progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
      });
    } else if (c.questionType === 'order') {
      // 连词成句：显示用户原始输入而非正确答案
      if (prev && c.userPlaced && c.userPlaced.length > 0) {
        this.setData({
          questionType: 'order', modeLabel: c.modeLabel, qHint: c.qHint,
          placedWords: c.userPlaced,
          wordPool: [],
          answered: true, showFeedback: false,
          feedbackClass: '', feedbackText: '',
          progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
        });
      } else {
        this.setData({
          questionType: 'order', modeLabel: c.modeLabel, qHint: c.qHint,
          placedWords: [], wordPool: c.wordPool || [],
          answered: false, showFeedback: false,
          feedbackClass: '', feedbackText: '',
          progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
        });
      }
    }
  },

  // 选词填空题
  buildFillQuestion(q) {
    const words = q.en.split(' ');
    const candidates = words.filter(w => w.length > 2);
    const blankIdx = candidates.length > 0
      ? words.indexOf(candidates[Math.floor(Math.random() * candidates.length)])
      : Math.floor(Math.random() * words.length);
    const correct = words[blankIdx];
    const blanked = [...words];
    blanked[blankIdx] = '______';

    const allWords = SENTENCES.flatMap(s => s.en.split(' ')).filter(w => w.length > 2 && w.toLowerCase() !== correct.toLowerCase());
    const distractors = pickRandom([...new Set(allWords)], 3);
    const optionItems = shuffle([correct, ...distractors]).map(w => ({ text: w, status: '' }));
    this._correct = correct;

    this.setData({
      questionType: 'fill',
      modeLabel: '✏️ 选词填空',
      fillText: blanked.join(' '),
      qHint: q.cn,
      options: optionItems,
      answered: false,
      showFeedback: false,
      feedbackClass: '',
      feedbackText: '',
      progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
    });
  },

  // 英汉匹配题
  buildMatchQuestion(q, mode) {
    const isCnToEn = mode === 1;
    let distractors = pickRandom(SENTENCES.filter(s => s.u === q.u && s.en !== q.en), 3);
    if (distractors.length < 3) {
      distractors = pickRandom(SENTENCES.filter(s => s.en !== q.en), 3);
    }
    const allSents = shuffle([q, ...distractors]);
    const optionItems = allSents.map(s => ({
      text: isCnToEn ? s.en : s.cn,
      status: ''
    }));
    this._correct = isCnToEn ? q.en : q.cn;

    this.setData({
      questionType: 'match',
      modeLabel: isCnToEn ? '🇨🇳→🇬🇧 选英文' : '🇬🇧→🇨🇳 选中文',
      matchLabel: isCnToEn ? '📖 选择与中文对应的英文句子：' : '📖 选择与英文对应的中文翻译：',
      qText: isCnToEn ? q.cn : q.en,
      options: optionItems,
      answered: false,
      showFeedback: false,
      feedbackClass: '',
      feedbackText: '',
      progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
    });
  },

  // 连词成句题
  buildOrderQuestion(q) {
    const words = q.en.split(' ');
    const shuffled = shuffle([...words]);
    const wordPool = shuffled.map(w => ({ word: w, used: false }));
    this._correct = q.en;

    this.setData({
      questionType: 'order',
      modeLabel: '🔤 连词成句',
      qHint: q.cn,
      wordPool,
      placedWords: [],
      answered: false,
      showFeedback: false,
      feedbackClass: '',
      feedbackText: '',
      progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
    });
  },

  // 选词填空：点击选项
  checkFill(e) {
    if (this.data.answered) return;
    const selected = e.currentTarget.dataset.text;
    const correct = this._correct;
    const q = this._queue[this.data.currentIndex];
    const isCorrect = selected === correct;

    // 答错只标红错误选项，不透露正确答案
    const options = this.data.options.map(opt => {
      if (opt.text === selected && !isCorrect) return { ...opt, status: 'wrong' };
      if (opt.text === correct && isCorrect) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    this.evaluate(isCorrect, correct, q, options);
  },

  // 匹配题：点击选项
  checkMatch(e) {
    if (this.data.answered) return;
    const selected = e.currentTarget.dataset.text;
    const correct = this._correct;
    const q = this._queue[this.data.currentIndex];
    const isCorrect = selected === correct;

    // 答错只标红错误选项，不透露正确答案
    const options = this.data.options.map(opt => {
      if (opt.text === selected && !isCorrect) return { ...opt, status: 'wrong' };
      if (opt.text === correct && isCorrect) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    this.evaluate(isCorrect, correct, q, options);
  },

  // 连词成句：选择单词
  pickWord(e) {
    if (this.data.answered) return;
    const idx = e.currentTarget.dataset.index;
    const pool = [...this.data.wordPool];
    if (pool[idx].used) return;
    pool[idx].used = true;
    // 存储 poolIndex 以便精确移除
    const placed = [...this.data.placedWords, { word: pool[idx].word, poolIdx: idx }];
    this.setData({ wordPool: pool, placedWords: placed });
  },

  // 连词成句：移除已放置的单词（使用 poolIndex 精确定位）
  removeWord(e) {
    if (this.data.answered) return;
    const idx = e.currentTarget.dataset.index;
    const placed = [...this.data.placedWords];
    const removedItem = placed.splice(idx, 1)[0];

    // 通过保存的 poolIndex 精确定位，避免重复单词匹配错误
    const pool = [...this.data.wordPool];
    if (removedItem && removedItem.poolIdx >= 0 && removedItem.poolIdx < pool.length) {
      pool[removedItem.poolIdx].used = false;
    }

    // 展平 placedWords 为纯单词数组供 WXML 显示
    this.setData({ wordPool: pool, placedWords: placed });
  },

  // 连词成句：清空已选单词
  clearPlaced() {
    if (this.data.answered) return;
    const pool = this.data.wordPool.map(w => ({ ...w, used: false }));
    this.setData({ wordPool: pool, placedWords: [] });
  },

  // 连词成句：提交判断
  submitOrder() {
    if (this.data.answered) return;
    // placedWords 现在是对象数组，提取 word
    const placed = this.data.placedWords.map(p => p.word).join(' ');
    const correct = this._correct;
    const q = this._queue[this.data.currentIndex];

    this.evaluate(placed.toLowerCase() === correct.toLowerCase(), correct, q, null);
  },

  // 通用评判
  evaluate(isCorrect, correct, q, options) {
    const wasAnswered = this.data.answered;
    let correctCount = this.data.correctCount;
    let wrongCount = this.data.wrongCount;
    if (wasAnswered) {
      if (this._currentWasCorrect && !isCorrect) { correctCount--; wrongCount++; }
      if (!this._currentWasCorrect && isCorrect) { correctCount++; wrongCount--; }
    } else {
      if (isCorrect) correctCount++; else wrongCount++;
    }

    // 缓存题目（用于回看）
    this.cacheQuestion(q);

    // 保存答题
    const selected = options
      ? options.find(o => o.status === 'correct' || o.status === 'wrong')
      : null;
    this._answers[this.data.currentIndex] = {
      selected: selected ? selected.text : '',
      wasCorrect: isCorrect
    };
    this._currentWasCorrect = isCorrect;

    const update = {
      answered: true,
      showFeedback: true,
      feedbackClass: isCorrect ? 'correct' : 'wrong',
      feedbackText: isCorrect ? '✅ 正确！' : '❌ 回答错误',
      correctCount,
      wrongCount,
      progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100)
    };
    if (options) update.options = options;
    this.setData(update);

    // 错题本同步
    if (!wasAnswered) {
      if (isCorrect) { app.addCorrect(); removeError({ q: q.en, a: q.cn, type: 'sentence', unit: q.u }); }
      else { app.addWrong(); addError({ q: q.en, a: q.cn, type: 'sentence', unit: q.u }); }
    } else {
      if (!this._currentWasCorrect && isCorrect) { app.addCorrect(); app.addWrong(-1); removeError({ q: q.en, a: q.cn, type: 'sentence', unit: q.u }); }
      if (this._currentWasCorrect && !isCorrect) { app.addWrong(); app.addCorrect(-1); addError({ q: q.en, a: q.cn, type: 'sentence', unit: q.u }); }
      this._currentWasCorrect = isCorrect;
      this._answers[this.data.currentIndex].wasCorrect = isCorrect;
    }
    this.saveInterim();
  },

  // 显示答案
  showSentAnswer() {
    if (this.data.answered) return;
    const q = this._queue[this.data.currentIndex];
    const correct = this._correct;

    // 选择题：高亮正确答案
    if (this.data.questionType === 'fill' || this.data.questionType === 'match') {
      const options = this.data.options.map(opt => {
        if (opt.text === correct) return { ...opt, status: 'correct' };
        return { ...opt, status: '' };
      });
      this.setData({ options });
    }

    // 连词成句：展示正确排列
    if (this.data.questionType === 'order') {
      const correctWords = q.en.split(' ');
      const correctPlaced = correctWords.map((w, i) => ({ word: w, poolIdx: -1 }));
      this.setData({ placedWords: correctPlaced, wordPool: [] });
    }

    const newErrors = [...this.data.errors, { q: q.cn, a: correct }];
    this.setData({
      answered: true,
      showFeedback: true,
      feedbackClass: 'wrong',
      feedbackText: `💡 正确答案：${q.en}\n${q.cn}`,
      wrongCount: this.data.wrongCount + 1,
      progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100),
      errors: newErrors
    });
    // 保存到 _answers 以便回看
    this._answers[this.data.currentIndex] = { selected: '', wasCorrect: false };
    this._currentWasCorrect = false;

    app.addWrong();
    addError({ q: q.en, a: q.cn, type: 'sentence', unit: q.u });
    this.saveInterim();
  },

  // 下一题（带防抖）
  nextSentence() {
    if (this._transitioning) return;
    this._transitioning = true;
    this.setData({
      currentIndex: this.data.currentIndex + 1,
      placedWords: [],
      wordPool: []
    });
    this.showQuestion();
    this._transitioning = false;
  },

  prevSentence() {
    if (this.data.currentIndex <= 0 || this._transitioning) return;
    this._transitioning = true;
    this.setData({ currentIndex: this.data.currentIndex - 1 });
    this.showQuestion();
    this._transitioning = false;
  },

  finishQuiz() {
    const total = this.data.correctCount + this.data.wrongCount;
    const pct = total > 0 ? Math.round(this.data.correctCount / total * 100) : 0;

    this.setData({ phase: 'result', pct, totalCount: total });

    app.saveProgress('sentence', this.data.currentUnit, {
      correct: this.data.correctCount,
      wrong: this.data.wrongCount,
      total,
      pct,
      completedAt: Date.now()
    });

    app.addHistory({
      module: 'sentence',
      unit: this.data.currentUnit,
      correct: this.data.correctCount,
      total,
      pct
    });
  },

  retry() { this.startQuiz(this.data.currentUnit); },
  backToSelect() { this.setData({ phase: 'select' }); },
  goHome() { wx.navigateBack(); }
});
