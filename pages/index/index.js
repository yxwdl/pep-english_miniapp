const app = getApp();
const { getErrorCount } = require('../../utils/storage');

Page({
  data: {
    stats: { correct: 0, wrong: 0, time: 0 },
    errorCount: 0,
    studyMinutes: 0
  },

  onShow() {
    this.refreshStats();
    app.resumeTimer();
  },

  onHide() {
    app.pauseTimer();
  },

  refreshStats() {
    const stats = app.globalData.stats;
    this.setData({
      stats,
      errorCount: getErrorCount(),
      studyMinutes: Math.floor(stats.time)
    });
  },

  goVocab() {
    wx.switchTab({ url: '/pages/vocab/vocab' });
  },

  goSentence() {
    wx.navigateTo({ url: '/pages/sentence/sentence' });
  },

  goTest() {
    wx.switchTab({ url: '/pages/test/test' });
  },

  goErrorBook() {
    wx.switchTab({ url: '/pages/error-book/error-book' });
  },

  goExam() {
    wx.navigateTo({ url: '/pages/exam/exam' });
  },

  goPhonics() {
    wx.navigateTo({ url: '/pages/phonics/phonics' });
  },

  resetAll() {
    const self = this;
    wx.showModal({
      title: '⚠ 确认重置',
      content: '确定要重置所有学习进度吗？\n\n这将清除：\n- 正确/错误统计\n- 所有错题记录\n- 学习时长\n\n此操作不可恢复！',
      success(res) {
        if (res.confirm) {
          app.resetAll();
          wx.showToast({ title: '✅ 进度已重置！', icon: 'success' });
          self.refreshStats();
        }
      }
    });
  }
});
