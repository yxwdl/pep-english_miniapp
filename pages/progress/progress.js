const app = getApp();
const { UNITS } = require('../../utils/data');

Page({
  data: {
    units: []
  },

  onShow() {
    app.resumeTimer();
    this.loadProgress();
  },

  onHide() {
    app.pauseTimer();
  },

  loadProgress() {
    const progress = app.globalData.progress || {};
    const units = [];
    for (let i = 1; i <= 6; i++) {
      const up = progress[i] || {};
      units.push({
        id: i,
        name: UNITS[i] ? UNITS[i].name : '',
        vocabPct: up.vocab ? up.vocab.pct : 0,
        sentPct: up.sentence ? up.sentence.pct : 0,
        testPct: up.test ? up.test.pct : 0,
        phonicPct: up.phonics ? up.phonics.pct : 0
      });
    }
    this.setData({ units });
  }
});
