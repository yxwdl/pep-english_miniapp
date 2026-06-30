// 存储工具 - 封装微信本地存储 + 错题管理

const ERROR_KEY = 'eng_errors';

/**
 * 获取所有错题
 * @returns {Array} [{ en, cn, q, a, type, unit, time, count }]
 */
function getErrors() {
  try {
    return wx.getStorageSync(ERROR_KEY) || [];
  } catch (e) {
    return [];
  }
}

/**
 * 保存错题列表
 */
function saveErrors(errors) {
  try {
    wx.setStorageSync(ERROR_KEY, errors);
  } catch (e) {
    console.error('保存错题失败', e);
  }
}

/**
 * 添加错题（自动去重和计数）
 * @param {Object} item - { en, cn, q, a, type, unit }
 */
function addError(item) {
  const errors = getErrors();
  // 使用 q+a+type 组合作为唯一键
  const key = `${item.q || item.en}|||${item.a || item.cn}|||${item.type}`;
  const exist = errors.find(e => {
    const ek = `${e.q || e.en}|||${e.a || e.cn}|||${e.type}`;
    return ek === key;
  });
  if (exist) {
    exist.count = (exist.count || 1) + 1;
    exist.time = Date.now();
  } else {
    errors.push({
      ...item,
      en: item.en || item.q,
      cn: item.cn || item.a,
      q: item.q || item.en,
      a: item.a || item.cn,
      time: Date.now(),
      count: 1
    });
  }
  saveErrors(errors);
}

/**
 * 移除单条错题
 * @param {Object} item - 与 addError 相同的标识字段
 */
function removeError(item) {
  const errors = getErrors();
  const key = `${item.q || item.en}|||${item.a || item.cn}|||${item.type}`;
  const filtered = errors.filter(e => {
    const ek = `${e.q || e.en}|||${e.a || e.cn}|||${e.type}`;
    return ek !== key;
  });
  saveErrors(filtered);
}

/**
 * 按索引移除错题
 */
function removeErrorByIndex(index) {
  const errors = getErrors();
  if (index >= 0 && index < errors.length) {
    errors.splice(index, 1);
    saveErrors(errors);
  }
}

/**
 * 清空所有错题
 */
function clearErrors() {
  saveErrors([]);
}

/**
 * 按单元分组获取错题
 * @returns {Object} { 1: [...], 2: [...] }
 */
function getErrorsByUnit() {
  const errors = getErrors();
  const byUnit = {};
  errors.forEach(e => {
    const u = e.unit || 1;
    if (!byUnit[u]) byUnit[u] = [];
    byUnit[u].push(e);
  });
  return byUnit;
}

/**
 * 获取错题数量
 */
function getErrorCount() {
  return getErrors().length;
}

module.exports = {
  getErrors,
  addError,
  removeError,
  removeErrorByIndex,
  clearErrors,
  getErrorCount
};
