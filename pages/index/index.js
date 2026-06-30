const app = getApp();
const { getErrorCount } = require('../../utils/storage');

Page({
  data: {
    stats: { correct: 0, wrong: 0, time: 0 },
    errorCount: 0,
    studyMinutes: 0,
    units: [
      { id: 1, name: 'Class Rules', cn: '班级规则' },
      { id: 2, name: 'Family Rules', cn: '家庭规则' },
      { id: 3, name: 'Time for School', cn: '上学作息' },
      { id: 4, name: 'Going Shopping', cn: '购物' },
      { id: 5, name: 'Farms and Us', cn: '农场与我们' },
      { id: 6, name: 'From Farm to Table', cn: '农场到餐桌' }
    ]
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

  // 导航到单词闯关
  goVocab() {
    wx.navigateTo({ url: '/pages/vocab/vocab' });
  },

  // 导航到句型练习
  goSentence() {
    wx.navigateTo({ url: '/pages/sentence/sentence' });
  },

  // 导航到单元测试
  goTest() {
    wx.navigateTo({ url: '/pages/test/test' });
  },

  // 导航到错题本
  goErrorBook() {
    wx.switchTab({ url: '/pages/error-book/error-book' });
  },

  // 导航到模拟考试
  goExam() {
    wx.navigateTo({ url: '/pages/exam/exam' });
  },

  // 导航到语音专项
  goPhonics() {
    wx.navigateTo({ url: '/pages/phonics/phonics' });
  },

  // 快速进入某单元的单词闯关
  goUnitVocab(e) {
    const unit = e.currentTarget.dataset.unit;
    wx.navigateTo({ url: `/pages/vocab/vocab?unit=${unit}` });
  },

  // 重置所有进度
  resetAll() {
    wx.showModal({
      title: '⚠ 确认重置',
      content: '确定要重置所有学习进度吗？\n\n这将清除：\n- 正确/错误统计\n- 所有错题记录\n- 学习时长\n\n此操作不可恢复！',
      success(res) {
        if (res.confirm) {
          app.resetAll();
          wx.showToast({ title: '✅ 进度已重置！', icon: 'success' });
          // 刷新当前页面数据
          const page = getCurrentPages().pop();
          if (page && page.refreshStats) page.refreshStats();
        }
      }
    });
  }
});
