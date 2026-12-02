/* 静态页交互：主题切换 + 赞助浮层点击外部关闭。同源外链，配合 CSP */
document.addEventListener('DOMContentLoaded', function () {
  var SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  var MOON = '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>';
  function apply(t, persist) {
    document.documentElement.setAttribute('data-theme', t);
    // 只有用户点过按钮才记住；首屏同步（含跟随系统）不写库，否则系统值会被永久钉死
    if (persist) { try { localStorage.setItem('osc-theme', t); } catch (e) {} }
    var icon = document.getElementById('themeIcon');
    var label = document.getElementById('themeLabel');
    if (icon) icon.innerHTML = (t === 'dark') ? MOON : SUN;
    if (label) label.textContent = (t === 'dark') ? '亮色' : '暗色';
    if (btn) btn.setAttribute('aria-label', '切换明暗主题：' + (t === 'dark' ? '亮色' : '暗色'));
  }
  var btn = document.getElementById('themeBtn');
  if (btn) {
    apply(document.documentElement.getAttribute('data-theme') || 'light', false);
    btn.addEventListener('click', function () {
      apply(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }
  // 系统深浅色切换时，未手动选过主题的用户实时跟随（theme.js 已改 data-theme，这里只同步按钮文案）
  document.addEventListener('osc:theme', function (e) { if (e && e.detail) apply(e.detail, false); });
  // 下载区的 git clone 一键复制；CSP 禁内联脚本，监听统一挂在这里
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.copy-btn');
    if (!b) return;
    var text = b.getAttribute('data-copy') || '';
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        b.textContent = '已复制 ✓';
        setTimeout(function () { b.textContent = '复制'; }, 1600);
      }).catch(function () {});
    }
  });

  // 赞助浮层：点击空白处关闭
  var sp = document.querySelector('.sponsor-wrap');
  if (sp) {
    document.addEventListener('click', function (e) {
      if (sp.open && !sp.contains(e.target)) sp.open = false;
    });
  }
});
