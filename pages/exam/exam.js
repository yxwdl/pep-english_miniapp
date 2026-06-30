const app = getApp();
const { VOCAB, SENTENCES, PHONICS, shuffle, pickRandom } = require('../../utils/data');
const { addError } = require('../../utils/storage');

const EXAM_TIME = 600; // 10分钟
const TOTAL_QUESTIONS = 20;

Page({
  data: {
    phase: 'ready',

    qTypeLabel: '',
    qText: '',
    options: [],

    currentIndex: 0,
    totalCount: TOTAL_QUESTIONS,
    progress: 0,
    answered: false,
    showFeedback: false,
    feedbackClass: '',
    feedbackText: '',

    timeLeft: EXAM_TIME,
    timeDisplay: '10:00',
    timeWarning: false,

    correctCount: 0,
    pct: 0,
    grade: '',
    gradeLetter: '',  // 纯字母，用于 WXML 模板比较
    timeUsed: ''
  },

  _questions: [],
  _correct: '',
  _timer: null,
  _submitted: false,

  onShow() {
    app.resumeTimer();
    // 恢复考试倒计时
    if (this.data.phase === 'quiz' && !this._timer) {
      this.startTimer();
    }
  },

  onHide() {
    app.pauseTimer();
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  },

  onUnload() {
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  },

  startExam() {
    this._submitted = false;
    const questions = [];

    const allVocab = shuffle([...VOCAB]);
    for (let i = 0; i < 10; i++) {
      const v = allVocab[i];
      const wrongs = pickRandom(VOCAB.filter(x => x.en !== v.en), 3);
      questions.push({
        type: 'vocab', q: v.cn, correct: v.en,
        options: shuffle([v.en, ...wrongs.map(w => w.en)])
      });
    }

    const allSent = shuffle([...SENTENCES]);
    for (let i = 0; i < 6; i++) {
      const s = allSent[i];
      const wrongs = pickRandom(SENTENCES.filter(x => x.en !== s.en), 2);
      questions.push({
        type: 'sentence', q: s.cn, correct: s.en,
        options: shuffle([s.en, ...wrongs.map(w => w.en)])
      });
    }

    const pKeys = shuffle(Object.keys(PHONICS));
    for (let i = 0; i < 4; i++) {
      const pk = pKeys[i];
      const pw = PHONICS[pk].words;
      const correct = pw[Math.floor(Math.random() * pw.length)];
      const wrongs = [];
      for (let k in PHONICS) {
        if (k !== pk) wrongs.push(...PHONICS[k].words);
      }
      questions.push({
        type: 'phonics',
        q: `哪个单词含有"${pk}"的发音？`,
        correct,
        options: shuffle([correct, ...pickRandom(wrongs, 3)])
      });
    }

    this._questions = shuffle(questions);

    this.setData({
      phase: 'quiz', currentIndex: 0, correctCount: 0, progress: 0,
      timeLeft: EXAM_TIME, timeDisplay: '10:00', timeWarning: false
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
      if (left <= 0) this.submitExam();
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
      this.submitExam();
      return;
    }

    const q = this._questions[this.data.currentIndex];
    const typeLabels = { vocab: '单词', sentence: '句型', phonics: '语音' };
    this._correct = q.correct;

    this.setData({
      qTypeLabel: `第 ${this.data.currentIndex + 1}/${TOTAL_QUESTIONS} 题 · ${typeLabels[q.type] || ''}`,
      qText: q.q,
      options: q.options.map(o => ({ text: o, status: '' })),
      answered: false, showFeedback: false,
      feedbackClass: '', feedbackText: '',
      progress: Math.round(this.data.currentIndex / TOTAL_QUESTIONS * 100)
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
        progress: Math.round((this.data.currentIndex + 1) / TOTAL_QUESTIONS * 100)
      });
    } else {
      this.setData({
        options, answered: true, showFeedback: true,
        feedbackClass: 'wrong', feedbackText: `正确答案：${correct}`,
        progress: Math.round((this.data.currentIndex + 1) / TOTAL_QUESTIONS * 100)
      });
      addError({ q: q.q, a: correct, type: 'exam', unit: 0 });
    }
  },

  nextQuestion() {
    this.setData({ currentIndex: this.data.currentIndex + 1 });
    this.showQuestion();
  },

  submitExam() {
    if (this._submitted) return;
    this._submitted = true;
    this.stopTimer();

    const total = TOTAL_QUESTIONS;
    const correct = this.data.correctCount;
    const pct = Math.round(correct / total * 100);
    const gradeLetter = pct >= 90 ? 'A' : pct >= 70 ? 'B' : pct >= 50 ? 'C' : 'D';
    const gradeEmoji = pct >= 90 ? 'A 🏆' : pct >= 70 ? 'B 👍' : pct >= 50 ? 'C 📖' : 'D 🔄';
    const elapsed = EXAM_TIME - this.data.timeLeft;
    const m = Math.floor(elapsed / 60);
    const s = elapsed % 60;

    this.setData({
      phase: 'result',
      pct,
      grade: gradeEmoji,
      gradeLetter,
      timeUsed: `${m}分${s}秒`
    });

    const totalWrong = total - correct;
    app.addCorrect(correct);
    app.addWrong(totalWrong);
    app.addStudyTime(Math.ceil(elapsed / 60));

    app.addHistory({
      module: 'exam', unit: 0, correct, total, pct, timeUsed: elapsed
    });
  },

  retry() { this.setData({ phase: 'ready' }); },
  goHome() { wx.navigateBack(); },
  goErrorBook() { wx.switchTab({ url: '/pages/error-book/error-book' }); }
});
