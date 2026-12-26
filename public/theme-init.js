/* 在首次绘制前应用已保存的主题偏好，避免闪烁。只读取 localStorage 的 theme 键，不保存任何其他数据。 */
(function () {
  try {
    var t = localStorage.getItem('theme');
    if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
  } catch (e) {
    /* 隐私模式下 localStorage 不可用时保持默认浅色 */
  }
})();
