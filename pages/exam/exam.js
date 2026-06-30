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
  _answers: [],       // 记录每题作答：{ selected, wasCorrect }
  _currentWasCorrect: false,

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
    this._answers = new Array(TOTAL_QUESTIONS).fill(null);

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

    // 恢复之前作答：仅保留已答标记，清空反馈避免透露正确答案
    const prev = this._answers[this.data.currentIndex];
    if (prev) {
      const options = q.options.map(o => {
        if (o === prev.selected && prev.wasCorrect) return { text: o, status: 'correct' };
        if (o === prev.selected && !prev.wasCorrect) return { text: o, status: 'wrong' };
        return { text: o, status: '' };
      });
      this._currentWasCorrect = prev.wasCorrect;
      this.setData({
        qTypeLabel: `第 ${this.data.currentIndex + 1}/${TOTAL_QUESTIONS} 题 · ${typeLabels[q.type] || ''}`,
        qText: q.q,
        options,
        answered: true,
        showFeedback: false,
        feedbackClass: '',
        feedbackText: '',
        progress: Math.round(this.data.currentIndex / TOTAL_QUESTIONS * 100)
      });
    } else {
      this._currentWasCorrect = false;
      this.setData({
        qTypeLabel: `第 ${this.data.currentIndex + 1}/${TOTAL_QUESTIONS} 题 · ${typeLabels[q.type] || ''}`,
        qText: q.q,
        options: q.options.map(o => ({ text: o, status: '' })),
        answered: false, showFeedback: false,
        feedbackClass: '', feedbackText: '',
        progress: Math.round(this.data.currentIndex / TOTAL_QUESTIONS * 100)
      });
    }
  },

  checkAnswer(e) {
    const selected = e.currentTarget.dataset.text;
    const correct = this._correct;
    const q = this._questions[this.data.currentIndex];
    const isCorrect = selected === correct;
    const wasAnswered = this.data.answered;

    // 答错时只标红错误选项，不透露正确答案
    const options = this.data.options.map(opt => {
      if (opt.text === selected && !isCorrect) return { ...opt, status: 'wrong' };
      if (opt.text === correct && isCorrect) return { ...opt, status: 'correct' };
      return { ...opt, status: '' };
    });

    // 如果是修改之前答过的题，先回退旧分数
    let correctCount = this.data.correctCount;
    if (wasAnswered) {
      if (this._currentWasCorrect && !isCorrect) correctCount--;
      if (!this._currentWasCorrect && isCorrect) correctCount++;
    } else {
      if (isCorrect) correctCount++;
    }

    // 保存本次作答
    this._answers[this.data.currentIndex] = { selected, wasCorrect: isCorrect };
    this._currentWasCorrect = isCorrect;

    this.setData({
      options, answered: true, showFeedback: true,
      feedbackClass: isCorrect ? 'correct' : 'wrong',
      feedbackText: isCorrect ? '✅ 正确！' : '❌ 回答错误',
      correctCount,
      progress: Math.round((this.data.currentIndex + 1) / TOTAL_QUESTIONS * 100)
    });

    // 错题本同步
    if (!wasAnswered) {
      if (!isCorrect) { addError({ q: q.q, a: correct, type: 'exam', unit: 0 }); }
    } else {
      const oldWasCorrect = this._answers[this.data.currentIndex]
        ? this._answers[this.data.currentIndex].wasCorrect : false;
      if (!oldWasCorrect && isCorrect) { removeError({ q: q.q, a: correct, type: 'exam', unit: 0 }); }
      if (oldWasCorrect && !isCorrect) { addError({ q: q.q, a: correct, type: 'exam', unit: 0 }); }
    }
    this.saveInterim();
  },

  backToReady() {
    wx.showModal({
      title: '退出考试',
      content: '确定要退出吗？当前进度将保存，但不会记录成绩。',
      success: (res) => {
        if (res.confirm) {
          this.stopTimer();
          this.setData({ phase: 'ready' });
        }
      }
    });
  },

  saveInterim() {
    const answered = this._answers.filter(a => a !== null).length;
    const pct = answered > 0 ? Math.round(this.data.correctCount / TOTAL_QUESTIONS * 100) : 0;
    app.saveProgress('exam', 0, {
      correct: this.data.correctCount,
      answered,
      total: TOTAL_QUESTIONS,
      pct,
      completedAt: Date.now()
    });
  },

  nextQuestion() {
    this.setData({ currentIndex: this.data.currentIndex + 1 });
    this.showQuestion();
  },

  prevQuestion() {
    if (this.data.currentIndex <= 0) return;
    this.setData({ currentIndex: this.data.currentIndex - 1 });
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
