// 英语学习助手 - 微信小程序
// PEP 四年级下册

App({
  globalData: {
    // 单元信息
    units: {
      1: { name: 'Class Rules', cn: '班级规则' },
      2: { name: 'Family Rules', cn: '家庭规则' },
      3: { name: 'Time for School', cn: '上学作息' },
      4: { name: 'Going Shopping', cn: '购物' },
      5: { name: 'Farms and Us', cn: '农场与我们' },
      6: { name: 'From Farm to Table', cn: '农场到餐桌' }
    },

    // 全局统计
    stats: {
      correct: 0,
      wrong: 0,
      time: 0  // 累计学习分钟
    },

    // 学习历史记录 { date: '2026-06-29', unit: 1, module: 'vocab', correct: 8, total: 10 }
    history: [],

    // 各单元进度 { 1: { vocab: { currentIndex: 5, correct: 3, wrong: 2 }, sentence: {...} } }
    progress: {}
  },

  onLaunch() {
    // 从本地存储恢复数据
    this.loadData();
    // 启动学习计时器（每分钟更新）
    this.startStudyTimer();
  },

  loadData() {
    try {
      const stats = wx.getStorageSync('eng_stats');
      if (stats) this.globalData.stats = stats;

      const history = wx.getStorageSync('eng_history');
      if (history) this.globalData.history = history;

      const progress = wx.getStorageSync('eng_progress');
      if (progress) this.globalData.progress = progress;
    } catch (e) {
      console.error('数据加载失败', e);
    }
  },

  saveData() {
    try {
      wx.setStorageSync('eng_stats', this.globalData.stats);
      wx.setStorageSync('eng_history', this.globalData.history);
      wx.setStorageSync('eng_progress', this.globalData.progress);
    } catch (e) {
      console.error('数据保存失败', e);
    }
  },

  // 添加正确记录
  addCorrect(n = 1) {
    this.globalData.stats.correct += n;
    this.saveData();
  },

  // 添加错误记录
  addWrong(n = 1) {
    this.globalData.stats.wrong += n;
    this.saveData();
  },

  // 添加学习时长（分钟）
  addStudyTime(minutes) {
    this.globalData.stats.time += minutes;
    this.saveData();
  },

  // 添加学习历史
  addHistory(record) {
    this.globalData.history.push({
      ...record,
      date: this.getToday()
    });
    // 只保留最近90天
    if (this.globalData.history.length > 500) {
      this.globalData.history = this.globalData.history.slice(-300);
    }
    this.saveData();
  },

  // 保存单元进度
  saveProgress(module, unit, data) {
    if (!this.globalData.progress[unit]) {
      this.globalData.progress[unit] = {};
    }
    this.globalData.progress[unit][module] = data;
    this.saveData();
  },

  // 获取单元进度
  getProgress(module, unit) {
    const up = this.globalData.progress[unit];
    return up ? up[module] || null : null;
  },

  // 清除单元进度
  clearProgress(module, unit) {
    if (this.globalData.progress[unit]) {
      delete this.globalData.progress[unit][module];
      this.saveData();
    }
  },

  // 重置所有数据
  resetAll() {
    // 先停止计时器，防止重置后被自动恢复
    if (this._studyTimer) {
      clearInterval(this._studyTimer);
      this._studyTimer = null;
    }
    this.globalData.stats = { correct: 0, wrong: 0, time: 0 };
    this.globalData.history = [];
    this.globalData.progress = {};
    wx.removeStorageSync('eng_stats');
    wx.removeStorageSync('eng_history');
    wx.removeStorageSync('eng_progress');
    wx.removeStorageSync('eng_errors');
  },

  getToday() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  startStudyTimer() {
    // 先清除已有计时器，防止重复创建
    if (this._studyTimer) {
      clearInterval(this._studyTimer);
    }
    // 每60秒自动累加学习时长
    this._studyTimer = setInterval(() => {
      this.addStudyTime(1);
    }, 60000);
  },

  // 页面隐藏时调用
  pauseTimer() {
    if (this._studyTimer) {
      clearInterval(this._studyTimer);
      this._studyTimer = null;
    }
  },

  // 页面显示时调用
  resumeTimer() {
    if (!this._studyTimer) {
      this.startStudyTimer();
    }
  }
});
