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
    // 给每条错题加上全局索引，方便删除
    errors.forEach((e, i) => { e._globalIndex = i; });

    // 按单元分组
    const byUnit = {};
    errors.forEach(e => {
      const u = e.unit || 1;
      if (!byUnit[u]) byUnit[u] = [];
      byUnit[u].push(e);
    });

    // 转成数组，方便 WXML 渲染
    const groupedErrors = Object.entries(byUnit).map(([unit, list]) => ({
      unit: parseInt(unit),
      unitName: UNITS[unit] ? UNITS[unit].name : '未知',
      list
    }));

    this.setData({ errors, groupedErrors });
  },

  // 删除单条错题
  deleteOne(e) {
    const index = e.currentTarget.dataset.index;
    const self = this;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这道错题吗？',
      success(res) {
        if (res.confirm) {
          removeErrorByIndex(index);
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

    // 分类型重做
    const vocabErrs = errors.filter(e => e.type === 'vocab' || e.type === 'test' || e.type === 'exam');
    const sentErrs = errors.filter(e => e.type === 'sentence');

    if (sentErrs.length > vocabErrs.length && sentErrs.length >= 3) {
      // 跳转句型练习
      wx.navigateTo({ url: '/pages/sentence/sentence?mode=redo' });
    } else {
      // 跳转单词闯关
      wx.navigateTo({ url: '/pages/vocab/vocab?mode=redo' });
    }
  }
});
