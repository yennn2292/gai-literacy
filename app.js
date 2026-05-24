/**
 * 智识·AI — 前端客户端脚本
 * 文件名: app.js
 * 放置位置: gai-literacy-site/ 目录下
 * 在每个 HTML 页面的 </body> 前引入：<script src="app.js"></script>
 *
 * 功能：
 *   1. 用户注册 / 登录 / 登出（悬浮 UI）
 *   2. 自动记录页面停留时长（当前模块）
 *   3. 小节滚动到底部时自动标记完成
 *   4. 测验通过时标记 quiz_passed
 *   5. 页面右下角显示学习进度浮层
 *   6. 伦理演练完成后自动上报得分
 */
window.GAI_API_BASE = 'http://38.95.78.151';

(function () {
  'use strict';

  // ── 配置 ─────────────────────────────────
  const API = 'http://38.95.78.151';
  // 从页面 URL 推断当前模块 ID
  const PAGE = location.pathname.split('/').pop().replace('.html', '') || 'index';
  const MODULE_MAP = {
    module1: '模块一', module2: '模块二', module3: '模块三',
    module4: '模块四', module5: '模块五', module6: '模块六',
    ethics: '伦理演练', resources: '拓展资源'
  };
  const IS_MODULE = PAGE.startsWith('module') || PAGE === 'ethics';

  // ── Token 工具 ────────────────────────────
  const store = {
    get token()    { return localStorage.getItem('gai_token'); },
    set token(v)   { v ? localStorage.setItem('gai_token', v) : localStorage.removeItem('gai_token'); },
    get username() { return localStorage.getItem('gai_user'); },
    set username(v){ v ? localStorage.setItem('gai_user', v) : localStorage.removeItem('gai_user'); },
  };

  // ── API 请求工具 ──────────────────────────
  async function api(method, path, body) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (store.token) opts.headers['Authorization'] = 'Bearer ' + store.token;
    if (body) opts.body = JSON.stringify(body);
    try {
      const res = await fetch(API + path, opts);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || res.statusText);
      return data;
    } catch (e) {
      throw e;
    }
  }

  // ═══════════════════════════════════════════
  // 1. 注入全局 CSS（悬浮 UI）
  // ═══════════════════════════════════════════
  const style = document.createElement('style');
  style.textContent = `
    /* ── 登录弹窗 ── */
    #gai-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9000;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s;pointer-events:none}
    #gai-overlay.show{opacity:1;pointer-events:all}
    #gai-modal{background:#fff;border-radius:16px;padding:36px;width:360px;max-width:90vw;box-shadow:0 24px 64px rgba(0,0,0,.18);position:relative;transform:translateY(12px);transition:transform .2s}
    #gai-overlay.show #gai-modal{transform:translateY(0)}
    #gai-modal h2{font-family:'Noto Serif SC',serif;font-size:22px;font-weight:700;margin-bottom:6px;color:#1a1a18}
    #gai-modal p.sub{font-size:13px;color:#6b6b64;margin-bottom:24px}
    #gai-modal .field{margin-bottom:14px}
    #gai-modal label{display:block;font-size:12px;font-weight:500;color:#6b6b64;margin-bottom:5px;letter-spacing:.03em}
    #gai-modal input{width:100%;padding:10px 14px;border:1.5px solid #e8e5dc;border-radius:8px;font-size:14px;font-family:inherit;outline:none;transition:.15s;background:#faf9f6;color:#1a1a18}
    #gai-modal input:focus{border-color:#0d6e5a;background:#fff}
    #gai-modal .btn-submit{width:100%;padding:12px;background:#0d6e5a;color:#fff;border:none;border-radius:10px;font-size:14px;font-weight:500;cursor:pointer;margin-top:8px;font-family:inherit;transition:.2s}
    #gai-modal .btn-submit:hover{background:#0a5a49}
    #gai-modal .btn-submit:disabled{opacity:.6;cursor:default}
    #gai-modal .toggle-mode{margin-top:16px;text-align:center;font-size:13px;color:#6b6b64}
    #gai-modal .toggle-mode a{color:#0d6e5a;cursor:pointer;text-decoration:underline}
    #gai-modal .msg{font-size:13px;padding:10px 14px;border-radius:8px;margin-top:12px;display:none}
    #gai-modal .msg.err{background:#fde8e8;color:#8b2020;display:block}
    #gai-modal .msg.ok{background:#c8ede3;color:#0d6e5a;display:block}
    #gai-close{position:absolute;top:16px;right:18px;font-size:20px;cursor:pointer;color:#9b9b92;background:none;border:none;line-height:1}
    @media(prefers-color-scheme:dark){
      #gai-modal{background:#222220;} #gai-modal h2{color:#e8e6df}
      #gai-modal input{background:#2e2e2b;border-color:#3a3a36;color:#e8e6df}
    }

    /* ── 右下角进度浮层 ── */
    #gai-fab{position:fixed;bottom:24px;right:24px;z-index:8000;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
    #gai-fab-btn{width:52px;height:52px;border-radius:50%;background:#0d6e5a;border:none;cursor:pointer;color:#fff;font-size:22px;box-shadow:0 4px 20px rgba(13,110,90,.35);transition:.2s;display:flex;align-items:center;justify-content:center}
    #gai-fab-btn:hover{background:#0a5a49;transform:scale(1.06)}
    #gai-panel{background:#fff;border:1px solid #e8e5dc;border-radius:16px;padding:20px;width:280px;box-shadow:0 8px 40px rgba(0,0,0,.12);display:none;animation:fadePanel .2s ease}
    #gai-panel.show{display:block}
    @keyframes fadePanel{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
    #gai-panel h3{font-family:'Noto Serif SC',serif;font-size:15px;font-weight:700;color:#1a1a18;margin-bottom:4px}
    #gai-panel .sub{font-size:12px;color:#9b9b92;margin-bottom:16px}
    .gai-mod-row{display:flex;align-items:center;gap:8px;margin-bottom:8px}
    .gai-mod-row .label{font-size:12px;color:#3d3d38;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .gai-prog-bar{flex:1;height:5px;background:#e8e5dc;border-radius:3px;overflow:hidden}
    .gai-prog-fill{height:100%;background:#0d6e5a;border-radius:3px;transition:.4s}
    .gai-time{font-size:11px;color:#9b9b92;white-space:nowrap}
    #gai-panel .total-row{margin-top:12px;padding-top:12px;border-top:1px solid #e8e5dc;display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#6b6b64}
    #gai-panel .logout-btn{width:100%;margin-top:12px;padding:8px;background:transparent;border:1px solid #e8e5dc;border-radius:8px;font-size:12px;color:#6b6b64;cursor:pointer;font-family:inherit;transition:.15s}
    #gai-panel .logout-btn:hover{border-color:#8b2020;color:#8b2020}
    #gai-user-badge{background:#0d6e5a;color:#fff;border-radius:20px;padding:5px 14px;font-size:12px;font-weight:500;white-space:nowrap}
    @media(prefers-color-scheme:dark){
      #gai-panel{background:#222220;border-color:#2e2e2b}
      #gai-panel h3{color:#e8e6df}
      .gai-prog-bar{background:#2e2e2b}
      .gai-mod-row .label{color:#c4c2b8}
    }
    @media(max-width:600px){
      #gai-fab{bottom:16px;right:16px}
      #gai-panel{width:calc(100vw - 32px);right:0}
    }
  `;
  document.head.appendChild(style);

  // ═══════════════════════════════════════════
  // 2. 登录 / 注册弹窗
  // ═══════════════════════════════════════════
  const overlayHTML = `
    <div id="gai-overlay">
      <div id="gai-modal">
        <button id="gai-close">×</button>
        <h2 id="gai-modal-title">登录账号</h2>
        <p class="sub" id="gai-modal-sub">登录后保留学习进度与时长记录</p>
        <div id="gai-reg-field" class="field" style="display:none">
          <label>用户名</label>
          <input type="text" id="gai-username" placeholder="你的昵称" autocomplete="username">
        </div>
        <div class="field">
          <label>邮箱</label>
          <input type="email" id="gai-email" placeholder="your@email.com" autocomplete="email">
        </div>
        <div class="field">
          <label>密码</label>
          <input type="password" id="gai-password" placeholder="••••••" autocomplete="current-password">
        </div>
        <button class="btn-submit" id="gai-submit">登录</button>
        <div class="msg" id="gai-msg"></div>
        <div class="toggle-mode">
          <span id="gai-toggle-text">还没有账号？</span>
          <a id="gai-toggle-link">立即注册</a>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', overlayHTML);

  const overlay   = document.getElementById('gai-overlay');
  const modal     = document.getElementById('gai-modal');
  const closeBtn  = document.getElementById('gai-close');
  const submitBtn = document.getElementById('gai-submit');
  const msgEl     = document.getElementById('gai-msg');
  const toggleLink = document.getElementById('gai-toggle-link');
  const regField  = document.getElementById('gai-reg-field');
  let isRegMode   = false;

  function openModal(reg = false) {
    isRegMode = reg;
    regField.style.display = reg ? 'block' : 'none';
    document.getElementById('gai-modal-title').textContent = reg ? '创建账号' : '登录账号';
    document.getElementById('gai-modal-sub').textContent = reg
      ? '注册后你的学习进度将永久保存' : '登录后保留学习进度与时长记录';
    submitBtn.textContent = reg ? '注册' : '登录';
    document.getElementById('gai-toggle-text').textContent = reg ? '已有账号？' : '还没有账号？';
    toggleLink.textContent = reg ? '直接登录' : '立即注册';
    msgEl.className = 'msg';
    msgEl.textContent = '';
    overlay.classList.add('show');
  }
  function closeModal() { overlay.classList.remove('show'); }

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  toggleLink.addEventListener('click', () => openModal(!isRegMode));

  submitBtn.addEventListener('click', async () => {
    const email    = document.getElementById('gai-email').value.trim();
    const password = document.getElementById('gai-password').value;
    const username = document.getElementById('gai-username').value.trim();
    msgEl.className = 'msg'; msgEl.textContent = '';
    submitBtn.disabled = true;
    try {
      let data;
      if (isRegMode) {
        data = await api('POST', '/api/register', { username, email, password });
      } else {
        data = await api('POST', '/api/login', { email, password });
      }
      store.token    = data.token;
      store.username = data.username;
      msgEl.className = 'msg ok';
      msgEl.textContent = data.message || '成功！';
      setTimeout(() => {
        closeModal();
        onLogin();
        document.dispatchEvent(new CustomEvent('gai:loggedin'));
      }, 800);
    } catch (e) {
      msgEl.className = 'msg err';
      msgEl.textContent = e.message || '请求失败，请稍后重试';
    } finally {
      submitBtn.disabled = false;
    }
  });

  // ═══════════════════════════════════════════
  // 3. 右下角 FAB + 进度面板
  // ═══════════════════════════════════════════
  const fabHTML = `
    <div id="gai-fab">
      <div id="gai-panel"></div>
      <button id="gai-fab-btn" title="学习进度">📊</button>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', fabHTML);

  const fabBtn   = document.getElementById('gai-fab-btn');
  const panel    = document.getElementById('gai-panel');
  let panelOpen  = false;

  fabBtn.addEventListener('click', () => {
    panelOpen = !panelOpen;
    panel.classList.toggle('show', panelOpen);
    if (panelOpen) renderPanel();
  });
  document.addEventListener('click', e => {
    if (!document.getElementById('gai-fab').contains(e.target)) {
      panelOpen = false;
      panel.classList.remove('show');
    }
  });

  // ── 渲染进度面板 ──────────────────────────
  async function renderPanel() {
    if (!store.token) {
      panel.innerHTML = `
        <h3>我的学习进度</h3>
        <p class="sub">登录后查看你的进度与时长</p>
        <button class="btn-submit" style="width:100%;padding:10px;background:#0d6e5a;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-family:inherit"
          onclick="document.dispatchEvent(new CustomEvent('gai:openlogin'))">登录 / 注册</button>`;
      return;
    }

    panel.innerHTML = '<p class="sub" style="text-align:center;margin:12px 0">加载中…</p>';
    try {
      const d = await api('GET', '/api/dashboard');
      const modules = ['module1','module2','module3','module4','module5','module6'];
      const UNIT_COUNTS = { module1:4, module2:5, module3:4, module4:5, module5:6, module6:5 };

      // 按模块聚合进度
      const progMap = {};
      for (const row of d.progress) {
        if (!progMap[row.module_id]) progMap[row.module_id] = { done: 0 };
        if (row.completed) progMap[row.module_id].done++;
      }
      // 按模块聚合时长
      const timeMap = {};
      for (const row of d.timeStats) timeMap[row.module_id] = row.total_sec || 0;

      const totalSec = d.totalTime?.total_sec || 0;
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const timeStr = h > 0 ? `${h}h ${m}m` : `${m}m`;

      let rows = modules.map(mid => {
        const label = MODULE_MAP[mid] || mid;
        const done  = progMap[mid]?.done || 0;
        const total = UNIT_COUNTS[mid] || 1;
        const pct   = Math.round(done / total * 100);
        const sec   = timeMap[mid] || 0;
        const mt    = sec > 60 ? Math.round(sec/60) + 'm' : (sec > 0 ? sec + 's' : '—');
        return `<div class="gai-mod-row">
          <span class="label">${label}</span>
          <div class="gai-prog-bar"><div class="gai-prog-fill" style="width:${pct}%"></div></div>
          <span class="gai-time">${mt}</span>
        </div>`;
      }).join('');

      const streak = d.streak || 0;
      const ethics = d.bestEthics ? `${d.bestEthics.score}/${d.bestEthics.max_score}` : '—';

      panel.innerHTML = `
        <h3>👤 ${escHtml(store.username)}</h3>
        <p class="sub">学习进度 · 各模块完成情况</p>
        ${rows}
        <div class="total-row">
          <span>总学习时长 <strong>${timeStr}</strong></span>
          <span>连续 <strong>${streak}</strong> 天</span>
        </div>
        <div class="total-row" style="margin-top:6px;padding-top:6px;border-top:1px solid #e8e5dc">
          <span>伦理演练最高分</span><span><strong>${ethics}</strong></span>
        </div>
        <button class="logout-btn" id="gai-logout-btn">退出登录</button>`;

      document.getElementById('gai-logout-btn').addEventListener('click', logout);
    } catch (e) {
      panel.innerHTML = `<p style="font-size:13px;color:#8b2020;padding:8px 0">${e.message}</p>`;
    }
  }

  function escHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function logout() {
    store.token = null; store.username = null;
    panelOpen = false; panel.classList.remove('show');
    renderNavBadge();
  }

  // ═══════════════════════════════════════════
  // 4. 导航栏用户标识 / 登录入口
  // ═══════════════════════════════════════════
  function renderNavBadge() {
    const existing = document.getElementById('gai-nav-badge');
    if (existing) existing.remove();

    const nav = document.querySelector('.nav');
    if (!nav) return;

    const badge = document.createElement('div');
    badge.id = 'gai-nav-badge';
    badge.style.cssText = 'margin-left:8px;flex-shrink:0';

    if (store.token) {
      badge.innerHTML = `<span id="gai-user-badge">👤 ${escHtml(store.username)}</span>`;
    } else {
      badge.innerHTML = `<button id="gai-login-nav"
        style="background:transparent;border:1.5px solid #e8e5dc;padding:6px 14px;border-radius:8px;
               font-size:13px;color:#6b6b64;cursor:pointer;font-family:inherit;transition:.15s"
        onmouseover="this.style.borderColor='#0d6e5a';this.style.color='#0d6e5a'"
        onmouseout="this.style.borderColor='#e8e5dc';this.style.color='#6b6b64'">
        登录 / 注册</button>`;
    }
    nav.appendChild(badge);

    const loginBtn = document.getElementById('gai-login-nav');
    if (loginBtn) loginBtn.addEventListener('click', () => openModal(false));
  }

  // ═══════════════════════════════════════════
  // 5. 学习时长自动记录
  // ═══════════════════════════════════════════
  let sessionId   = null;
  let sessionStart = null;

  async function startSession() {
    if (!store.token || !IS_MODULE || sessionId) return;
    try {
      const data = await api('POST', '/api/time/start', { module_id: PAGE });
      sessionId    = data.session_id;
      sessionStart = Date.now();
    } catch { /* 静默失败，不影响用户体验 */ }
  }

  async function endSession() {
    if (!store.token || !sessionId || !sessionStart) return;
    const dur = Math.round((Date.now() - sessionStart) / 1000);
    try {
      await api('POST', '/api/time/end', { session_id: sessionId, duration_sec: dur });
    } catch { }
    sessionId = null; sessionStart = null;
  }

  // 页面关闭/隐藏时结束会话
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) endSession();
    else if (store.token && IS_MODULE) startSession();
  });
  window.addEventListener('beforeunload', endSession);
  // 页面切换时也结束
  window.addEventListener('pagehide', endSession);

  // ═══════════════════════════════════════════
  // 6. 小节滚动完成自动标记
  // ═══════════════════════════════════════════
  function setupUnitObserver() {
    if (!store.token || !IS_MODULE) return;
    const units = document.querySelectorAll('.unit[id]');
    if (!units.length) return;

    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        // 当某小节有 80% 进入视口时标记完成
        if (entry.isIntersecting && entry.intersectionRatio >= 0.3) {
          const unitId = entry.target.id;
          markUnitComplete(unitId);
        }
      });
    }, { threshold: [0.3] });

    units.forEach(u => obs.observe(u));
  }

  const markedUnits = new Set();
  async function markUnitComplete(unitId) {
    if (markedUnits.has(unitId)) return;
    markedUnits.add(unitId);
    try {
      await api('POST', '/api/progress', {
        module_id: PAGE,
        unit_id: unitId,
        completed: true,
      });
    } catch { }
  }

  // ═══════════════════════════════════════════
  // 7. 测验通过钩子（页面需调用此函数）
  // ═══════════════════════════════════════════
  window.gaiMarkQuizPassed = async function (unitId) {
    if (!store.token) return;
    try {
      await api('POST', '/api/progress', {
        module_id: PAGE,
        unit_id: unitId,
        quiz_passed: true,
      });
    } catch { }
  };

  // ═══════════════════════════════════════════
  // 8. 伦理演练得分上报
  // ═══════════════════════════════════════════
  window.gaiSubmitEthicsScore = async function (score, maxScore) {
    if (!store.token) return;
    try {
      await api('POST', '/api/ethics/score', { score, max_score: maxScore });
    } catch { }
  };

  // ═══════════════════════════════════════════
  // 9. 初始化
  // ═══════════════════════════════════════════
  function onLogin() {
    renderNavBadge();
    if (IS_MODULE) startSession();
    setupUnitObserver();
  }

  function init() {
    renderNavBadge();
    if (store.token && IS_MODULE) {
      startSession();
      setupUnitObserver();
    }
  }

  document.addEventListener('gai:openlogin', () => openModal(false));
  init();

})();
