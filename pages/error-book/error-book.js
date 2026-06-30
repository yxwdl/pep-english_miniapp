const app = getApp();
const { UNITS } = require('../../utils/data');
const { getErrors, removeErrorByIndex, clearErrors } = require('../../utils/storage');

Page({
  data: {
    errors: [],
    groupedErrors: []
  },

  onShow() {
    app.resumeTimer();
    this.loadErrors();
  },

  onHide() {
    app.pauseTimer();
  },

  loadErrors() {
    const errors = getErrors();

    // 按单元分组
    const byUnit = {};
    errors.forEach(e => {
      const u = e.unit || 1;
      if (!byUnit[u]) byUnit[u] = [];
      byUnit[u].push(e);
    });

    const groupedErrors = Object.entries(byUnit).map(([unit, list]) => ({
      unit: parseInt(unit),
      unitName: UNITS[unit] ? UNITS[unit].name : '未知',
      list
    }));

    this.setData({ errors, groupedErrors });
  },

  // 删除单条错题（用 q+a+type 唯一标识定位）
  deleteOne(e) {
    const { q, a, type } = e.currentTarget.dataset;
    const self = this;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这道错题吗？',
      success(res) {
        if (res.confirm) {
          const errors = getErrors();
          const key = `${q}|||${a}|||${type}`;
          const idx = errors.findIndex(er => {
            return `${er.q || ''}|||${er.a || ''}|||${er.type || ''}` === key;
          });
          if (idx >= 0) removeErrorByIndex(idx);
          self.loadErrors();
        }
      }
    });
  },

  // 清空错题本
  clearAll() {
    const self = this;
    wx.showModal({
      title: '⚠ 确认清空',
      content: '确定要清空所有错题吗？此操作不可恢复！',
      success(res) {
        if (res.confirm) {
          clearErrors();
          self.loadErrors();
          wx.showToast({ title: '已清空', icon: 'success' });
        }
      }
    });
  },

  // 重做全部错题
  redoAll() {
    const errors = getErrors();
    if (errors.length === 0) {
      wx.showToast({ title: '没有错题需要重做！', icon: 'none' });
      return;
    }

    // 分类型统计
    const vocabErrs = errors.filter(e => e.type === 'vocab' || e.type === 'test' || e.type === 'exam');
    const sentErrs = errors.filter(e => e.type === 'sentence');
    const phonicErrs = errors.filter(e => e.type === 'phonics');

    // 选数量最多的类型跳转
    const maxType = [
      { type: 'vocab', count: vocabErrs.length },
      { type: 'sentence', count: sentErrs.length },
      { type: 'phonics', count: phonicErrs.length }
    ].sort((a, b) => b.count - a.count)[0];

    if (maxType.count === 0) {
      wx.showToast({ title: '没有错题需要重做！', icon: 'none' });
      return;
    }

    if (maxType.type === 'sentence') {
      wx.navigateTo({ url: '/pages/sentence/sentence?mode=redo' });
    } else if (maxType.type === 'phonics') {
      wx.navigateTo({ url: '/pages/phonics/phonics' });
    } else {
      app.globalData.pendingNav = { page: 'vocab', mode: 'redo' };
      wx.switchTab({ url: '/pages/vocab/vocab' });
    }
  }
});
