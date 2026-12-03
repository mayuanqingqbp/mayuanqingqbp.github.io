/* 邮件订阅表单（index.html 关于区 + sponsor.html 第四节共用）
   —— POST /api/subscribe：Cloudflare Worker kaibang-api，邮箱只存 SHA-256 前 16 位与时间戳，
      不存明文；退订走邮件底部 /unsubscribe/<token> 链接。
   —— 口径：灰云下主站流量 DNS 直指 GitHub，kaibang.net/api/* 只有强打 CF edge 才可达；
      真实用户走的是橙云的 https://api.kaibang.net（批次六④修复 2026-12-03）。
      后端单一真值 KB_SUB_BACKEND：host 命中 kaibang.net 时用绝对地址，本地预览回落同源路径。
   —— 样式钩子在 assets/monetize.css 的 .sub-*；不用内联事件属性（站点口径 + CSP script-src 'self'）。 */
(function () {
  var KB_SUB_BACKEND = location.hostname === "kaibang.net" || location.hostname === "www.kaibang.net"
    ? "https://api.kaibang.net"
    : "/api";
  var form = document.getElementById('subForm');
  if (!form) return;
  var input = document.getElementById('subEmail');
  var msg = document.getElementById('subMsg');
  var btn = form.querySelector('button[type="submit"]');
  var KEY = 'osc-sub-' + 'v1';
  var RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  try {
    if (localStorage.getItem(KEY) === 'sub' && msg) {
      msg.textContent = '这台浏览器已记录过订阅；想退订用邮件底部的一键退订链接。';
    }
  } catch (e) { /* 隐私模式下 localStorage 不可用，忽略 */ }
  function setErr(t) {
    if (!msg) return;
    msg.textContent = t;
    msg.setAttribute('data-err', '1');
  }
  function setOk(t) {
    if (!msg) return;
    msg.textContent = t;
    msg.removeAttribute('data-err');
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!input || !msg) return;
    var email = (input.value || '').trim().toLowerCase();
    if (!RE.test(email) || email.length > 254) { setErr('邮箱格式不对，检查一下再提交。'); input.focus(); return; }
    if (btn) btn.disabled = true;
    msg.textContent = '提交中…';
    msg.removeAttribute('data-err');
    fetch(KB_SUB_BACKEND + '/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email })
    }).then(function (r) {
      return r.json().then(
        function (b) { return { s: r.status, b: b }; },
        function () { return { s: r.status, b: null }; }
      );
    }).then(function (x) {
      if (x.s === 200 && x.b && x.b.ok) {
        try { localStorage.setItem(KEY, 'sub'); } catch (e) { /* 同上 */ }
        setOk(x.b.msg === 'already'
          ? '这个邮箱已经订阅过了，下一期会发到。'
          : '订阅成功，之后的热榜周报送 ' + email);
        input.value = '';
      } else {
        setErr('订阅失败（' + ((x.b && x.b.err) || ('HTTP ' + x.s)) + '），稍后再试。');
      }
    }).catch(function () {
      setErr('没提交成功，网络不通。稍后再试，或先用页脚 RSS 订阅。');
    }).finally(function () { if (btn) btn.disabled = false; });
  });
})();
