const app = getApp();
const { UNITS, VOCAB, SENTENCES, PHONICS, UNIT_PHONICS, shuffle, pickRandom } = require('../../utils/data');
const { addError } = require('../../utils/storage');

const TEST_TIME = 600; // 10分钟 = 600秒

Page({
  data: {
    phase: 'select',
    units: [],
    currentUnit: 1,
    unitName: '',

    qTypeLabel: '',
    qText: '',
    options: [],

    currentIndex: 0,
    totalCount: 0,
    progress: 0,
    answered: false,
    showFeedback: false,
    feedbackClass: '',
    feedbackText: '',

    timeLeft: TEST_TIME,
    timeDisplay: '10:00',
    timeWarning: false,

    correctCount: 0,
    pct: 0,
    grade: '',
    errors: []
  },

  _questions: [],
  _correct: '',
  _timer: null,
  _submitted: false,

  onLoad() {
    const units = Object.entries(UNITS).map(([id, info]) => ({
      id: parseInt(id), name: info.name, cn: info.cn
    }));
    this.setData({ units });
  },

  onShow() {
    app.resumeTimer();
    // 恢复页面倒计时
    if (this.data.phase === 'quiz' && !this._timer) {
      this.startTimer();
    }
  },

  onHide() {
    app.pauseTimer();
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  },

  onUnload() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  },

  selectUnit(e) {
    const unit = e.currentTarget.dataset.unit;
    this.setData({ currentUnit: unit, unitName: UNITS[unit].name });
    this.startTest(unit);
  },

  startTest(unit) {
    this._submitted = false;
    const questions = [];

    const vWords = pickRandom(VOCAB.filter(v => v.u === unit), 6);
    vWords.forEach(v => {
      const wrongs = pickRandom(VOCAB.filter(x => x.u === unit && x.en !== v.en), 3);
      const opts = wrongs.length < 3
        ? shuffle([v.en, ...pickRandom(VOCAB.filter(x => x.en !== v.en), 3).map(w => w.en)])
        : shuffle([v.en, ...wrongs.map(w => w.en)]);
      questions.push({
        type: 'vocab', q: v.cn, correct: v.en,
        options: opts.map(o => ({ text: o, status: '' }))
      });
    });

    const sents = pickRandom(SENTENCES.filter(s => s.u === unit), 4);
    sents.forEach(s => {
      const wrongs = pickRandom(SENTENCES.filter(x => x.u === unit && x.en !== s.en), 2);
      const opts = wrongs.length < 2
        ? shuffle([s.en, ...pickRandom(SENTENCES.filter(x => x.en !== s.en), 2).map(w => w.en)])
        : shuffle([s.en, ...wrongs.map(w => w.en)]);
      questions.push({
        type: 'sentence', q: s.cn, correct: s.en,
        options: opts.map(o => ({ text: o, status: '' }))
      });
    });

    let pKey = UNIT_PHONICS[unit];
    if (Array.isArray(pKey)) pKey = pKey[Math.floor(Math.random() * pKey.length)];
    const pw = PHONICS[pKey].words;
    const pwCorrect = pw[Math.floor(Math.random() * pw.length)];
    const pwWrongs = [];
    for (let k in PHONICS) {
      if (k !== pKey) pwWrongs.push(...PHONICS[k].words);
    }
    const pwOpts = shuffle([pwCorrect, ...pickRandom(pwWrongs, 3)]);
    questions.push({
      type: 'phonics', q: `哪个单词含有"${pKey}"的发音？`, correct: pwCorrect,
      options: pwOpts.map(o => ({ text: o, status: '' }))
    });

    this._questions = shuffle(questions);
    const total = this._questions.length;

    this.setData({
      phase: 'quiz', totalCount: total, currentIndex: 0,
      correctCount: 0, errors: [], progress: 0,
      timeLeft: TEST_TIME, timeDisplay: '10:00', timeWarning: false
    });

    this.startTimer();
    this.showQuestion();
  },

  startTimer() {
    if (this._timer) clearInterval(this._timer);
    this._timer = setInterval(() => {
      const left = this.data.timeLeft - 1;
      const m = Math.floor(left / 60);
      const s = left % 60;
      this.setData({
        timeLeft: left,
        timeDisplay: `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
        timeWarning: left <= 60
      });
      if (left <= 0) this.submitTest();
    }, 1000);
  },

  stopTimer() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  },

  showQuestion() {
    if (this.data.currentIndex >= this._questions.length) {
      this.submitTest();
      return;
    }

    const q = this._questions[this.data.currentIndex];
    const typeLabels = { vocab: '单词', sentence: '句型', phonics: '语音' };
    this._correct = q.correct;

    this.setData({
      qTypeLabel: `${typeLabels[q.type] || ''}`,
      qText: q.q,
      options: q.options.map(o => ({ text: o.text, status: '' })),
      answered: false, showFeedback: false,
      feedbackClass: '', feedbackText: '',
      progress: Math.round(this.data.currentIndex / this.data.totalCount * 100)
    });
  },

  checkAnswer(e) {
    if (this.data.answered) return;
    const selected = e.currentTarget.dataset.text;
    const correct = this._correct;
    const q = this._questions[this.data.currentIndex];

    const options = this.data.options.map(opt => {
      if (opt.text === selected && selected !== correct) return { ...opt, status: 'wrong' };
      if (opt.text === correct) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    if (selected === correct) {
      this.setData({
        options, answered: true, showFeedback: true,
        feedbackClass: 'correct', feedbackText: '正确！',
        correctCount: this.data.correctCount + 1,
        progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100)
      });
      app.addCorrect();
    } else {
      const newErrors = [...this.data.errors, { q: q.q, a: correct }];
      this.setData({
        options, answered: true, showFeedback: true,
        feedbackClass: 'wrong', feedbackText: `正确答案：${correct}`,
        progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100),
        errors: newErrors
      });
      app.addWrong();
      addError({ q: q.q, a: correct, type: 'test', unit: this.data.currentUnit });
    }
  },

  showTestAnswer() {
    if (this.data.answered) return;
    const q = this._questions[this.data.currentIndex];
    const correct = this._correct;

    const options = this.data.options.map(opt => {
      if (opt.text === correct) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    const newErrors = [...this.data.errors, { q: q.q, a: correct }];
    this.setData({
      options, answered: true, showFeedback: true,
      feedbackClass: 'wrong', feedbackText: `正确答案：${correct}`,
      progress: Math.round((this.data.currentIndex + 1) / this.data.totalCount * 100),
      errors: newErrors
    });
    app.addWrong();
    addError({ q: q.q, a: correct, type: 'test', unit: this.data.currentUnit });
  },

  nextTestQ() {
    this.setData({ currentIndex: this.data.currentIndex + 1 });
    this.showQuestion();
  },

  submitTest() {
    if (this._submitted) return;
    this._submitted = true;
    this.stopTimer();

    const total = this.data.totalCount;
    const correct = this.data.correctCount;
    const pct = total > 0 ? Math.round(correct / total * 100) : 0;
    const grade = pct >= 90 ? 'A' : pct >= 70 ? 'B' : pct >= 50 ? 'C' : 'D';
    const elapsed = TEST_TIME - this.data.timeLeft;
    const m = Math.floor(elapsed / 60);
    const s = elapsed % 60;

    this.setData({
      phase: 'result', pct, grade, totalCount: total,
      timeDisplay: `${m}分${s}秒`
    });

    app.addHistory({
      module: 'test', unit: this.data.currentUnit, correct, total, pct
    });

    app.saveProgress('test', this.data.currentUnit, {
      correct, total, pct, grade, timeUsed: elapsed, completedAt: Date.now()
    });
  },

  retry() { this.startTest(this.data.currentUnit); },
  backToSelect() { this.setData({ phase: 'select' }); }
});
