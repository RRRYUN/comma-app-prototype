/* COMMA 웹 프로토타입 · 12-05 Figma 노란 피드백(#FFFFAB) 21개 반영 층 — Figma는 그대로 두고 웹에서만 고침
   app.js가 window.COMMA_FB(api)를 불러 씀
   - init()  : Figma 연결 덧씌우기(안내 문구·토글·새 화면으로) + 웹에서 새로 만든 화면(고민 이야기 후속 대화 12개)
   - route() : 들어가는 화면 바꿔 보내기(진호 대화방은 마지막 대화 상태로)
   - patch() : 화면을 만든 직후(높이 맞추기 전) 고치기
   - enter() : 화면이 다 바뀐 뒤 시작(타이머·호흡·스토리 넘김), 다음 화면으로 가면 정리
   상태(ST)는 페이지를 새로 열기 전까지 기억: 북마크·고른 시간·대화 진행·공감·챌린지 참여·피드 보기 방식 */
window.COMMA_FB = function (A) {
  'use strict';
  const S = A.S, IX = A.IX;
  const MSG = {
    FEAT: '현재 전시에서는 체험할 수 없는 기능이에요.',
    REC: '현재 전시에서는 해당 회복 기록을 확인할 수 없어요.',
    RES: '현재 전시에서는 정서와 신체 자원에 대한 회복 카드 만들기만 체험할 수 있어요.',
    PLACE: '현재 전시에서는 반포 한강공원 산책로만 체험할 수 있어요.',
    ACT: '현재 전시에서는 해당 회복 활동을 열어 볼 수 없어요.',
    VIEW: '현재 전시에서는 월 단위 보기만 체험할 수 있어요.',
    ADD: '현재 전시에서는 일정 추가를 체험할 수 없어요.',
    SET: '현재 전시에서는 설정을 체험할 수 없어요.',
    DAY: '현재 전시에서는 오늘 일정만 볼 수 있어요.',
    CHAT: '현재 전시에서는 진호님과의 대화만 체험할 수 있어요.',
    SEND: '현재 전시에서는 메시지 보내기를 체험할 수 없어요.',
    LATER: '현재 전시에서는 ‘같이 하기’만 체험할 수 있어요.',
    MOMENT: '현재 전시에서는 나의 모먼트 올리기를 체험할 수 없어요.',
    POST: '현재 전시에서는 기록 올리기를 체험할 수 없어요.',
    MAKE: '현재 전시에서는 챌린지 만들기를 체험할 수 없어요.',
  };
  const ST = { landIn: null, time: { h: 1, m: 30 }, bm: {}, memFilter: '전체', feedView: 'list', likes: {}, joined: {}, jinho: 0, walkT0: 0, said: false, saidBy: null, storyIdx: 0, rec: null };
  const PATCH = {}, ENTER = {};
  let uid = 0;
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FONT = "font-family:'Pretendard',-apple-system,sans-serif";
  const BG = 'linear-gradient(180deg,rgba(215,219,226,1) 0%,rgba(247,247,251,1) 12.62%)';

  // ---------- Figma 화면 HTML(그대로 둔 원본)에서 조각 꺼내기 — 불활성 문서라 영상·그림을 미리 받지 않음 ----------
  const DOC = document.implementation.createHTMLDocument('');
  const tplCache = {};
  function tpl(sid) { if (!tplCache[sid]) { const d = DOC.createElement('div'); d.innerHTML = S[sid].html + S[sid].fixed; tplCache[sid] = d; } return tplCache[sid]; }
  const tnode = (sid, nid) => tpl(sid).querySelector(`[data-id="${CSS.escape(nid)}"]`);
  const thtml = (sid, nid, newId) => { const n = tnode(sid, nid); if (!n) return ''; const c = n.cloneNode(true); if (newId) c.dataset.id = newId; return c.outerHTML; };
  const tids = (sid, name) => [...tpl(sid).querySelectorAll(`[data-n="${CSS.escape(name)}"]`)].map(n => n.dataset.id);
  // 지금 문서에서 찾기
  const byId = (root, id) => root && root.querySelector(`[data-id="${CSS.escape(id)}"]`);
  const byN = (root, name) => root ? [...root.querySelectorAll(`[data-n="${CSS.escape(name)}"]`)].filter(n => !n.closest('[hidden]')) : [];
  const scrOf = el => (el && el.closest && el.closest('.screen')) || A.curEl();
  const frag = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  // ---------- 연결 덧씌우기 ----------
  const onClick = (id, fn) => { if (id) IX[id] = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'WEB', fn }] }]; };
  const onNav = (id, to, tr) => { if (id) IX[id] = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', navigation: 'NAVIGATE', destinationId: to, transition: tr }] }]; };
  const trOf = id => { const it = (IX[id] || [])[0]; const a = it && (it.actions || []).find(Boolean); return a && a.transition ? JSON.parse(JSON.stringify(a.transition)) : null; };
  const say = msg => () => { toast(msg); };
  const SMART = { type: 'SMART_ANIMATE', easing: { type: 'EASE_IN_AND_OUT' }, duration: 0.4 };
  const PUSH = { type: 'PUSH', direction: 'LEFT' };
  const FADE = { type: 'DISSOLVE', duration: 0.3 };

  // ---------- 안내 문구(토스트): 아래 내비·버튼 위에 잠깐, 떠오르듯 나타나고 흐려지며 사라짐 ----------
  let toastEl = null, toastT = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'fb-toast'; toastEl.setAttribute('role', 'status'); }
    A.app.appendChild(toastEl);
    toastEl.getAnimations().forEach(a => a.cancel());
    // 지금 화면 맨 아래 줄(버튼·내비처럼 바탕이 있는 넓은 요소) 바로 위 12px — 화면마다 버튼·내비 높이가 달라서 직접 잼
    const ar = A.app.getBoundingClientRect(), k = ar.height / (A.app.offsetHeight || ar.height) || 1, scr = A.curEl();
    const rows = [];
    if (scr) scr.querySelectorAll('[data-id]').forEach(n => {
      if (n.closest('[hidden]') || n.closest('.fb-confirm')) return;
      const r = n.getBoundingClientRect();
      if (!(r.width >= ar.width * 0.4 || (n.classList.contains('hit') && r.width >= 40)) || r.height < 36 || r.height > 100 || r.top < ar.top + ar.height * 0.6 || r.bottom > ar.bottom + 2) return;
      const solid = e => { const cs = getComputedStyle(e), m = cs.backgroundColor.match(/[\d.]+/g); return cs.backgroundImage !== 'none' || !!(m && (m.length < 4 || +m[3] > 0.3)); };
      if (!solid(n) && !(n.classList.contains('hit') && [...n.querySelectorAll('div')].some(c => { const q = c.getBoundingClientRect(); return q.width * q.height >= r.width * r.height * 0.6 && solid(c); }))) return;
      rows.push(r);
    });
    let top = ar.bottom;
    if (rows.length) { const low = rows.reduce((a, b) => (b.bottom > a.bottom ? b : a)); rows.forEach(r => { if (r.bottom > low.top - 24) top = Math.min(top, r.top); }); }
    toastEl.style.bottom = (top >= ar.bottom ? 56 : Math.max(24, (ar.bottom - top) / k + 12)) + 'px';
    toastEl.textContent = msg;
    toastEl.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 260, easing: A.EASE_SOFT });
    clearTimeout(toastT);
    toastT = setTimeout(() => {
      const a = toastEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' });
      a.onfinish = () => { a.cancel(); toastEl.remove(); };
    }, Math.min(3800, 1500 + msg.length * 45));
  }

  function hideToast() { if (!toastEl || !toastEl.isConnected) return; clearTimeout(toastT); toastEl.getAnimations().forEach(a => a.cancel()); toastEl.remove(); }

  // ---------- 화면별 정리(타이머 등) ----------
  let cleanup = [];
  const every = (ms, fn) => { const t = setInterval(fn, ms); cleanup.push(() => clearInterval(t)); };
  const later = (ms, fn) => { const t = setTimeout(fn, ms); cleanup.push(() => clearTimeout(t)); };

  // ---------- 가로로 넘기는 줄: 손가락은 그대로 스크롤, 마우스는 끌어서 넘김(컴퓨터로 볼 때) ----------
  function hscroll(row, snapSel) {
    row.dataset.scroll = '1';
    Object.assign(row.style, { overflowX: 'auto', overflowY: 'hidden', overscrollBehaviorX: 'contain' });
    if (snapSel) { row.style.scrollSnapType = 'x mandatory'; row.style.scrollPaddingLeft = '20px'; row.querySelectorAll(snapSel).forEach(c => { c.style.scrollSnapAlign = 'start'; }); }
    row.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const r = row.getBoundingClientRect().width / (row.clientWidth || 1) || 1, x0 = e.clientX, s0 = row.scrollLeft;
      row.style.scrollSnapType = 'none';
      const mv = ev => { row.scrollLeft = s0 - (ev.clientX - x0) / r; };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        if (!snapSel) return;
        const cs = [...row.querySelectorAll(snapSel)];
        const best = cs.reduce((b, c) => Math.abs(c.offsetLeft - 20 - row.scrollLeft) < Math.abs(b - row.scrollLeft) ? c.offsetLeft - 20 : b, 0);
        row.scrollTo({ left: best, behavior: 'smooth' });
        setTimeout(() => { row.style.scrollSnapType = 'x mandatory'; }, 450);
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
  }

  // ---------- 책갈피(북마크): 누르면 채워지고 다시 누르면 비워짐 ----------
  function paintBm(btn, on, anim) {
    const svg = btn && btn.querySelector('svg'); if (!svg) return;
    let f = svg.querySelector('path[data-fill]');
    if (!f) {
      const vb = svg.viewBox.baseVal, w = vb.width, h = vb.height;
      f = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      f.setAttribute('d', `M0 0H${w}V${h}L${(w / 2).toFixed(2)} ${(h * 0.7368).toFixed(2)}L0 ${h}Z`);
      f.setAttribute('fill', svg.querySelector('path').getAttribute('fill') || 'rgba(23,23,25,1)');
      f.dataset.fill = '1';
      svg.appendChild(f);
    }
    f.style.opacity = on ? '1' : '0';
    if (anim) f.animate([{ opacity: on ? 0 : 1 }, { opacity: on ? 1 : 0 }], { duration: 180, easing: 'ease-out' });
  }
  function bookmark(sid, id) {
    onClick(id, el => { ST.bm[id] = !ST.bm[id]; paintBm(el, ST.bm[id], true); });
    addPatch(sid, el => paintBm(byId(el, id), !!ST.bm[id]));
  }
  function addPatch(sid, f) { const p = PATCH[sid]; PATCH[sid] = p ? (el, from) => { p(el, from); f(el, from); } : f; }
  function addEnter(sid, f) { const p = ENTER[sid]; ENTER[sid] = p ? el => { p(el); f(el); } : f; }

  // ---------- 키보드·음성 입력 버튼: 처음엔 둘 다 같은(회색) 상태, 고른 쪽만 진하게 ----------
  const IN_GRAY = 'rgba(155,165,169,1)', IN_DARK = 'rgba(68,71,75,1)';
  function inputBtns(k, m, which, anim) {
    [[k, 'kbd'], [m, 'mic']].forEach(([n, key]) => {
      if (!n) return;
      if (anim) n.style.transition = 'background-color .28s ease';
      n.style.backgroundColor = which === key ? IN_DARK : IN_GRAY;
    });
  }

  // =====================================================================
  // Flow 01 · 02 랜딩 '오늘 기분'(6296:2051)
  // =====================================================================
  function initLanding() {
    const L2 = '6021:18568', L3 = '6021:18597';
    const tr = trOf('6021:18576') || SMART;
    const pick = w => async el => {
      if (A.busy()) return true;
      ST.landIn = w;
      const scr = scrOf(el);
      inputBtns(byId(scr, '6021:18576'), byId(scr, '6021:18582'), w, true);
      await A.show(L3, tr);   // 색은 다음 화면(03)에도 같이 칠해 두어 전환하며 이어짐
      return true;
    };
    onClick('6021:18576', pick('kbd'));
    onClick('6021:18582', pick('mic'));
    onClick('6021:18581', pick('mic'));   // 가운데 빛 알약 = 말하기
    PATCH[L2] = el => inputBtns(byId(el, '6021:18576'), byId(el, '6021:18582'), null);
    PATCH[L3] = el => { const row = byId(el, '6021:18604'); if (row) inputBtns(row.children[0], row.children[2], ST.landIn || 'mic'); };
  }

  // =====================================================================
  // Flow 03 · 회복 만들기(6297:2055) · 시간 고르기 시트(6297:2059)
  // =====================================================================
  const fmtT = t => (t.h && t.m ? `${t.h}시간 ${t.m}분` : t.h ? `${t.h}시간` : `${t.m}분`);
  const SUM = t => `신체·정서 2개 · ${fmtT(t)} 안에 할 수 있는 회복`;
  function paintTime(el, t) {
    t = t || ST.time;
    byN(el, '1시간 30분').forEach(n => { n.textContent = fmtT(t); });
    byN(el, '신체·정서 2개 · 1시간 30분 안에 할 수 있는 회복').forEach(n => { n.textContent = SUM(t); Object.assign(n.style, { left: '20px', width: '362px', textAlign: 'center' }); });
  }
  const HOURS = Array.from({ length: 13 }, (_, i) => i), MINS = Array.from({ length: 12 }, (_, i) => i * 5), ROW = 38;
  const CHIP_T = { '30분': [0, 30], '1시간': [1, 0], '2시간': [2, 0], '반나절': [4, 0], '하루 종일': [8, 0] };
  function initTime() {
    const MAKE = '6021:19244', SHEET = '6021:19310';
    [tids(MAKE, '관계')[0], tids(MAKE, '여가')[0]].forEach(id => onClick(id, say(MSG.RES)));
    PATCH[MAKE] = el => paintTime(el);
    const backTr = trOf('6021:19377') || SMART;
    // 시트 아래로 끌면 닫힘(어둡게 누를 때와 같은 전환)
    IX['6021:19350'] = [{ trigger: { type: 'DRAG' }, actions: [{ type: 'NODE', navigation: 'NAVIGATE', destinationId: MAKE, transition: trOf('6021:19349') || backTr }] }];
    onClick('6021:19377', async el => {
      const scr = scrOf(el), P = scr._picker;
      if (!P || !(P.d.h || P.d.m) || A.busy()) return true;
      ST.time = { h: P.d.h, m: P.d.m };
      paintTime(scr);
      await A.show(MAKE, backTr);
      return true;
    });
    tids(SHEET, '자주 쓰는 시간').forEach(rowId => {
      const row = tnode(SHEET, rowId);
      if (!row || !row.closest('[data-id="6021:19350"]')) return;
      [...row.children].forEach(c => onClick(c.dataset.id, el => {
        const P = scrOf(el)._picker, v = CHIP_T[el.dataset.n]; if (!P || !v) return;
        P.d = { h: v[0], m: v[1] }; P.ch.to(v[0], true); P.cm.to(v[1], true); P.sync(true);
      }));
    });
    PATCH[SHEET] = el => { paintTime(el); picker(el); };
  }
  function picker(el) {
    const sheet = byId(el, '6021:19350'); if (!sheet) return;
    [...sheet.children].forEach(c => { if (/^\d+$/.test(c.dataset.n || '')) c.remove(); });   // Figma의 멈춘 숫자 → 굴리는 바퀴로
    const P = el._picker = { d: { h: ST.time.h, m: ST.time.m } };
    const chips = (() => { const r = byN(sheet, '자주 쓰는 시간')[0]; return r ? [...r.children] : []; })();
    chips.forEach(c => { c.style.transition = 'background-color .2s ease'; if (c.firstElementChild) c.firstElementChild.style.transition = 'color .2s ease'; });
    const btn = byId(el, '6021:19377'), lab = btn && btn.firstElementChild;
    if (btn) btn.style.transition = 'opacity .2s ease';
    P.sync = () => {
      chips.forEach(c => {
        const v = CHIP_T[c.dataset.n], on = !!v && v[0] === P.d.h && v[1] === P.d.m;
        c.style.backgroundColor = on ? 'rgba(23,23,25,1)' : 'rgba(242,243,245,1)';
        if (c.firstElementChild) c.firstElementChild.style.color = on ? 'rgba(255,255,255,1)' : 'rgba(68,71,75,1)';
      });
      const ok = P.d.h || P.d.m;
      if (lab) lab.textContent = ok ? `${fmtT(P.d)}으로 정하기` : '시간을 골라 주세요';
      if (btn) btn.style.opacity = ok ? '' : '.35';
    };
    const col = (vals, right, key) => {
      const c = document.createElement('div');
      c.className = 'fb-wheel'; c.dataset.scroll = '1'; c.dataset.n = key === 'h' ? '시간 바퀴' : '분 바퀴';
      c.style.cssText = `position:absolute;left:${right - 64}px;top:150px;width:64px;height:190px`;
      c.innerHTML = '<div style="height:76px"></div>' + vals.map(v => `<div class="fb-wv">${v}</div>`).join('') + '<div style="height:76px"></div>';
      sheet.appendChild(c);
      const items = [...c.querySelectorAll('.fb-wv')];
      const paint = () => { const i = c.scrollTop / ROW; items.forEach((it, k) => { const d = Math.abs(k - i); it.className = 'fb-wv' + (d < 0.5 ? ' on' : d < 1.5 ? ' n1' : ''); }); };
      let t = 0, raf = 0;
      c.addEventListener('scroll', () => {
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); });
        clearTimeout(t);
        t = setTimeout(() => { const k = Math.max(0, Math.min(vals.length - 1, Math.round(c.scrollTop / ROW))); if (P.d[key] !== vals[k]) { P.d[key] = vals[k]; P.sync(); } }, 110);
      }, { passive: true });
      c.to = (v, smooth) => { const k = vals.indexOf(v); if (k < 0) return; if (smooth) c.scrollTo({ top: k * ROW, behavior: 'smooth' }); else { c.scrollTop = k * ROW; paint(); } };
      // 마우스 휠·끌기(컴퓨터로 볼 때)
      c.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse') return;
        const r = c.getBoundingClientRect().height / (c.clientHeight || 1) || 1, y0 = e.clientY, s0 = c.scrollTop;
        c.style.scrollSnapType = 'none';
        const mv = ev => { c.scrollTop = s0 - (ev.clientY - y0) / r; };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); c.style.scrollSnapType = ''; c.to(vals[Math.max(0, Math.min(vals.length - 1, Math.round(c.scrollTop / ROW)))], true); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      });
      return c;
    };
    P.ch = col(HOURS, 150, 'h'); P.cm = col(MINS, 272, 'm');
    P.ch.to(P.d.h); P.cm.to(P.d.m);
    requestAnimationFrame(() => { P.ch.to(P.d.h); P.cm.to(P.d.m); });
    P.sync();
  }

  // =====================================================================
  // Flow 03 · 위치 기반 추천 질문(6297:2065)
  // =====================================================================
  function initAsk() {
    const ASK = '6021:19604', WALK = '6021:19874', DOT = '6021:19565';
    // 고른 카드(가볍게 산책하기)를 팝업 뒤에도 그대로 — 뒤 카드 묶음을 '가볍게 산책하기' 화면 것으로
    PATCH[ASK] = (el, from) => {
      const mg = byId(el, '6021:19605'), src = thtml(WALK, '6021:19875');
      if (mg && src) mg.replaceWith(frag(src));
      if (from !== DOT) { const sub = byId(el, '6021:19629'), s2 = thtml(WALK, '6021:19899'); if (sub && s2) sub.replaceWith(frag(s2)); }
    };
    // '직접 고를게요' → 걸어서 갈 수 있는 산책로 목록(내가 고름) · '추천받기' → 위치로 고른 가장 가까운 산책로
    onNav('6021:19650', '6021:19725', trOf('6021:19650') || FADE);
  }

  // =====================================================================
  // Flow 03 · 지도(6297:2061 · 6297:2063): 나가기(뒤로·닫기+확인) · 반포 외 장소 안내 · 북마크
  // =====================================================================
  function initMap() {
    const LIST = '6021:19651', ONE = '6021:19725';
    const toOne = trOf('6021:19692') || SMART;
    // 지도 가운데 반포 한강공원 핀·이름도 산책로 상세로
    onNav('6021:19675', ONE, toOne); onNav('6021:19680', ONE, toOne);
    ['6021:19704', '6021:19714', '6021:19720', '6021:19668', '6021:19682', '6021:19742', '6021:19756'].forEach(id => onClick(id, say(MSG.PLACE)));
    ['6021:19656', '6021:19662', '6021:19664', '6021:19666', '6021:19730', '6021:19736', '6021:19738', '6021:19740'].forEach(id => onClick(id, say(MSG.FEAT)));
    bookmark(LIST, '6021:19690'); bookmark(ONE, '6021:19772');
    const back = thtml('6021:19244', '6021:19280', 'w:map:back'), close = thtml('6021:19825', '6021:19829', 'w:map:close');
    [LIST, ONE].forEach(sid => addPatch(sid, el => {
      const inn = el.querySelector('.scr-in'), title = byN(el, '화면 제목')[0];
      [back, close].forEach(h => { const n = frag(h); n.classList.add('hit'); (title ? title.after(n) : inn.appendChild(n)); });
    }));
    onClick('w:map:back', async () => { await A.backSkip(['6021:19604', '6021:19310'], FADE); return true; });
    onClick('w:map:close', el => { confirmStop(scrOf(el)); });
    onClick('w:stop:keep', el => { closeConfirm(scrOf(el)); });
    onClick('w:stop:quit', async el => { closeConfirm(scrOf(el), true); A.resetHist(); await A.show('6021:18776', { type: 'DISSOLVE', duration: 0.4 }, false); return true; });
  }
  // 회복 탐색 그만두기 확인 — '위치 기반 추천 질문' 팝업과 같은 모양
  function confirmStop(scr) {
    if (!scr || scr.querySelector('.fb-confirm')) return;
    hideToast();
    const fx = scr.querySelector('.sz > .fixed'); if (!fx) return;
    const wrap = document.createElement('div');
    wrap.className = 'fb-confirm';
    wrap.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:var(--vh);pointer-events:auto';
    const scrim = frag(thtml('6021:19604', '6021:19643', 'w:stop:scrim'));
    scrim.style.height = 'var(--vh)';
    const dlg = frag(thtml('6021:19604', '6021:19644', 'w:stop:dlg'));
    dlg.style.top = 'calc((var(--vh) - 232px) / 2)';
    const sel = (n, t) => { const x = dlg.querySelector(`[data-n="${CSS.escape(n)}"]`); if (x) x.textContent = t; };
    sel('가볍게 산책하기를 담았어요', '진행 중인 회복 탐색');
    sel('위치를 기반으로 회복 활동을 추천받을까요?', '회복 탐색을\n여기서 그만할까요?');
    sel('걸어서 갈 수 있는 곳만 찾아요. 정확한 위치는 저장하지 않아요.', '지금까지 고른 산책로는 저장되지 않아요.');
    const b1 = dlg.querySelector('[data-n="여기서 마무리"]'), b2 = dlg.querySelector('[data-n="이어서 하기"]');
    if (b1) { b1.dataset.id = 'w:stop:keep'; b1.classList.add('hit'); const t = b1.querySelector('[data-n="버튼"]'); if (t) t.textContent = '계속 둘러보기'; }
    if (b2) { b2.dataset.id = 'w:stop:quit'; b2.classList.add('hit'); const t = b2.querySelector('[data-n="버튼"]'); if (t) t.textContent = '그만하기'; }
    scrim.dataset.id = 'w:stop:keep'; scrim.classList.add('hit');
    wrap.append(scrim, dlg);
    fx.appendChild(wrap);
    scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    dlg.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 280, easing: A.EASE_SOFT });
  }
  function closeConfirm(scr, instant) {
    const w = scr && scr.querySelector('.fb-confirm'); if (!w) return;
    if (instant) { w.remove(); return; }
    w.style.pointerEvents = 'none';
    w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' }).onfinish = () => w.remove();
  }

  // =====================================================================
  // Flow 03 · 회복 흐름 2/5 걷기(6297:2067) · 3/5 숨 고르기(6297:2069) · 4/5 말하기(6297:2071) · 5/5 사진(6297:2073)
  // =====================================================================
  function initFlow() {
    // 2/5 — 남은 시간이 1초마다 줄고, 걸음·거리가 늘고, 원이 지난 시간만큼 참(Figma에 숨겨 둔 민트 호 그대로)
    PATCH['6021:19779'] = () => { ST.walkT0 = 0; };
    PATCH['6021:19825'] = el => {
      if (!ST.walkT0) ST.walkT0 = Date.now();
      const box = byId(el, '6021:19854'); if (!box) return;
      const gid = 'fbRing' + (++uid);
      box.insertAdjacentHTML('beforeend', `<svg class="fb-ring" viewBox="0 0 150 150" style="position:absolute;left:88px;top:0;width:150px;height:150px;overflow:visible;pointer-events:none"><defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="75" x2="150" y2="75"><stop offset="0" stop-color="rgb(108,245,243)"/><stop offset="1" stop-color="rgb(122,253,183)"/></linearGradient></defs><path fill="none" stroke="url(#${gid})" stroke-width="5.25" d=""/></svg>`);
      walkTick(el);
    };
    ENTER['6021:19825'] = el => every(250, () => walkTick(el));
    // 3/5 — 4초 들이쉬기(원이 커짐) · 6초 내쉬기(작아짐), 글자도 같이 바뀌고 남은 시간은 1초마다
    PATCH['6021:19417'] = el => {
      const lab = byId(el, '6021:19454'); if (lab) Object.assign(lab.style, { left: '88px', width: '150px', textAlign: 'center' });
      const sub = byId(el, '6021:19455'); if (sub) { Object.assign(sub.style, { left: '0px', width: '326px', textAlign: 'center' }); sub.textContent = '4초 들이쉬고 6초 내쉬어요 · 3:00 남음'; }
    };
    ENTER['6021:19417'] = breathe;
    // 4/5 — 처음엔 비어 있고, 키보드·음성 버튼을 누르면 한 글자씩 입력됨
    const SAID = '강바람이 시원해서 좋았어';
    PATCH['6021:19466'] = el => {
      const t = byId(el, '6021:19514'); if (t && !ST.said) t.textContent = '';
      inputBtns(byId(el, '6021:19505'), byId(el, '6021:19511'), ST.saidBy);
    };
    const sayIt = w => el => {
      const scr = scrOf(el);
      inputBtns(byId(scr, '6021:19505'), byId(scr, '6021:19511'), w, true);
      ST.saidBy = w;
      const t = byId(scr, '6021:19514');
      if (!t || scr._typing) return;
      scr._typing = true; ST.said = true;
      t.textContent = SAID;
      A.typeIn(t, 120);
      setTimeout(() => { scr._typing = false; }, 120 + SAID.length * 100 + 150);
    };
    onClick('6021:19505', sayIt('kbd')); onClick('6021:19511', sayIt('mic')); onClick('6021:19510', sayIt('mic'));
    // 5/5 — 찍기 전에는 빈 자리(사진은 '사진 찍기' → 촬영 → '이 사진 남기기' 뒤 완료 화면에서)
    PATCH['6021:19520'] = el => {
      const p = byId(el, '6021:19554'); if (!p) return;
      p.style.background = 'rgba(242,243,245,1)';
      p.innerHTML = `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="rgba(180,183,189,1)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.1l1.4-2h6l1.4 2h2.1A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.4"/></svg><div style="${FONT};font-weight:500;font-size:13px;line-height:140%;letter-spacing:-0.33px;color:rgba(154,157,164,1)">사진을 찍으면 여기에 남아요</div></div>`;
    };
  }
  function arcD(f) {
    const r = 72.375;
    if (f <= 0.0005) return '';
    if (f >= 0.9995) return `M75 2.625A${r} ${r} 0 1 1 75 147.375A${r} ${r} 0 1 1 75 2.625`;
    const a = f * Math.PI * 2, x = 75 + r * Math.sin(a), y = 75 - r * Math.cos(a);
    return `M75 2.625A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(3)} ${y.toFixed(3)}`;
  }
  function walkTick(el) {
    const T = 1200, e = Math.min(T, (Date.now() - ST.walkT0) / 1000), rem = Math.max(0, Math.ceil(T - e - 1e-6));
    const tt = byId(el, '6021:19857'); if (tt) tt.textContent = `${pad(Math.floor(rem / 60))}:${pad(rem % 60)}`;
    const st = byId(el, '6021:19859'); if (st) st.textContent = `${Math.floor(e * 1.43).toLocaleString('ko-KR')}걸음 · ${(e / 1000).toFixed(2)}km`;
    const p = el.querySelector('.fb-ring path'); if (p) p.setAttribute('d', arcD(e / T));
  }
  function breathe(el) {
    const T = 180, t0 = Date.now();
    const ez = 'cubic-bezier(.45,0,.55,1)';
    const kf = s => [{ scale: '1', offset: 0, easing: ez }, { scale: String(s), offset: 0.4, easing: ez }, { scale: '1', offset: 1 }];
    const anims = [['6021:19453', 1.3], ['6021:19452', 1.15], ['6021:19451', 1.05]].map(([id, s]) => { const n = byId(el, id); return n ? n.animate(kf(s), { duration: 10000, iterations: Infinity }) : null; }).filter(Boolean);
    cleanup.push(() => anims.forEach(a => a.cancel()));
    const lab = byId(el, '6021:19454'), sub = byId(el, '6021:19455');
    let done = false, want = '들이쉬고';
    const setLab = w => {
      if (!lab || want === w) return;
      want = w;
      lab.getAnimations().forEach(a => a.cancel());
      lab.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }).onfinish = a => {
        if (want !== w) return;
        lab.textContent = w;
        lab.getAnimations().forEach(x => x.cancel());
        lab.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
        void a;
      };
    };
    if (lab) lab.textContent = '들이쉬고';
    const tick = () => {
      const e = (Date.now() - t0) / 1000, rem = Math.max(0, Math.ceil(T - e - 1e-6));
      if (!done) setLab(e % 10 < 4 ? '들이쉬고' : '내쉬고');
      if (sub) sub.textContent = `4초 들이쉬고 6초 내쉬어요 · ${Math.floor(rem / 60)}:${pad(rem % 60)} 남음`;
      if (rem === 0 && !done) { done = true; anims.forEach(a => a.effect.updateTiming({ iterations: Math.max(1, Math.ceil(e / 10)) })); }
    };
    tick();
    every(200, tick);
  }

  // =====================================================================
  // Flow 04 · 메모리(6297:2075 · 6297:2077)
  // =====================================================================
  const ARCH_CAT = { '친구와 점심 식사하기': '관계 회복', '책 읽기': '자기계발', '근교 드라이브 하기': '여가·취미', '공원 한 바퀴 걷기': '일상 정돈', '카페에서 브런치': '여가·취미' };
  function initMemory() {
    const HOME = '6021:20011', FIL = '6021:20102';
    [HOME, FIL].forEach(sid => {
      // 추천 카드·아카이브 카드는 상세가 없어 안내
      const recRow = tids(sid, '이번 주 회복활동 추천 · 옆으로 넘기기')[0];
      const rr = recRow && tnode(sid, recRow);
      if (rr) [...rr.children].forEach(c => { if (c.dataset.n !== '오른쪽 여백') onClick(c.dataset.id, say(MSG.ACT)); });
      [...tpl(sid).querySelector('.scr-in').children].forEach(c => { if (ARCH_CAT[c.dataset.n]) onClick(c.dataset.id, say(MSG.REC)); });
      addPatch(sid, el => memPatch(el, sid === FIL));
    });
    const fr = tnode(FIL, '6021:20144');
    if (fr) [...fr.children].forEach(c => onClick(c.dataset.id, el => {
      const scr = scrOf(el);
      if (ST.memFilter === el.dataset.n) return;
      ST.memFilter = el.dataset.n;
      paintChips(scr, true);
      applyFilter(scr, true);
    }));
    addPatch(HOME, () => { ST.memFilter = '전체'; });
  }
  function memPatch(el, withFilter) {
    const inn = el.querySelector('.scr-in');
    const row = byN(el, '이번 주 회복활동 추천 · 옆으로 넘기기')[0];
    if (row) hscroll(row, ':scope > [data-n]:not([data-n="오른쪽 여백"])');
    const cards = [...inn.children].filter(c => ARCH_CAT[c.dataset.n]);
    cards.forEach(c => { c.dataset.t0 = parseFloat(c.style.top); c.dataset.l0 = parseFloat(c.style.left); });
    // 맨 아래 카드도 하단 바 위로 다 보이게: 스크롤 끝에 여백(하단 바 높이 + 여유)
    const bottom = Math.max(...cards.map(c => parseFloat(c.style.top) + parseFloat(c.style.height)));
    el._archH = bottom + 150;
    inn.style.height = el._archH + 'px';
    if (!withFilter) return;
    const fr = byId(el, '6021:20144');
    if (fr) {
      fr._r = fr.firstElementChild ? getComputedStyle(fr.firstElementChild).borderRadius : '100px';
      fr.style.width = '382px';
      fr.appendChild(Object.assign(document.createElement('div'), { style: 'flex:0 0 12px;height:1px' }));
      hscroll(fr);
    }
    paintChips(el, false);
    applyFilter(el, false);
  }
  function paintChips(el, anim) {
    const fr = byId(el, '6021:20144'); if (!fr) return;
    [...fr.children].forEach(c => {
      if (!c.dataset.n) return;
      const on = c.dataset.n === ST.memFilter, t = c.firstElementChild;
      if (anim) { c.style.transition = 'background-color .22s ease'; if (t) t.style.transition = 'color .22s ease'; }
      c.style.backgroundColor = on ? 'rgba(23,23,25,1)' : 'rgba(23,23,25,0)';
      c.style.borderRadius = fr._r || '100px';
      if (t) t.style.color = on ? 'rgba(255,255,255,1)' : 'rgba(68,71,75,1)';
    });
  }
  function applyFilter(el, anim) {
    const inn = el.querySelector('.scr-in'), f = ST.memFilter;
    const cards = [...inn.children].filter(c => ARCH_CAT[c.dataset.n]);
    const y0 = Math.min(...cards.map(c => +c.dataset.t0));
    const pos = new Map();
    if (f === '전체') cards.forEach(c => pos.set(c, [+c.dataset.l0, +c.dataset.t0]));
    else {
      let y = y0, col = 0;
      cards.filter(c => ARCH_CAT[c.dataset.n] === f).forEach(c => {
        const w = parseFloat(c.style.width), h = parseFloat(c.style.height);
        if (w > 200) { if (col) { y += 246; col = 0; } pos.set(c, [20, y]); y += h + 8; }
        else { pos.set(c, [col ? 205 : 20, y]); if (col) { y += h + 8; col = 0; } else col = 1; }
      });
    }
    let bottom = y0;
    cards.forEach(c => {
      c.getAnimations().forEach(a => a.cancel());
      const p = pos.get(c);
      if (p) {
        const fl = parseFloat(c.style.left), ft = parseFloat(c.style.top), wasHidden = c.hidden;
        c.style.left = p[0] + 'px'; c.style.top = p[1] + 'px'; c.hidden = false;
        bottom = Math.max(bottom, p[1] + parseFloat(c.style.height));
        if (!anim) return;
        if (wasHidden) c.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 320, delay: 80, easing: A.EASE_SOFT, fill: 'backwards' });
        else if (fl !== p[0] || ft !== p[1]) c.animate([{ left: fl + 'px', top: ft + 'px' }, { left: p[0] + 'px', top: p[1] + 'px' }], { duration: 340, easing: A.EASE_SOFT });
      } else if (!c.hidden) {
        if (anim) { const a = c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }); a.onfinish = () => { c.hidden = true; a.cancel(); }; }
        else c.hidden = true;
      }
    });
    let empty = inn.querySelector('.fb-empty');
    if (!pos.size) {
      if (!empty) { empty = document.createElement('div'); empty.className = 'fb-empty'; empty.textContent = '아직 이 분류의 회복 기록이 없어요'; inn.appendChild(empty); }
      empty.style.top = (y0 + 40) + 'px';
      if (anim) empty.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 100, easing: 'ease-out', fill: 'backwards' });
      bottom = y0 + 80;
    } else if (empty) empty.remove();
    inn.style.height = Math.max(f === '전체' ? el._archH : 0, bottom + 150, 999) + 'px';
  }

  // =====================================================================
  // Flow 04 · 회복자원 맵(6297:2079 · 6297:2081 · 6297:2083)
  // =====================================================================
  function initResMap() {
    const MAP = '6021:20290', FRIEND = '6021:20361', PLACE = '6021:20411';
    // 망원 한강공원 사진(왼쪽 위 '내 기록') → 장소 기록. 골목길(숫자 3)·오른쪽 아래 서점 등 상세가 없는 기록은 안내
    onNav('6021:20307', PLACE, trOf('6021:20313') || SMART);
    ['6021:20313', '6021:20325', '6021:20310', '6021:20318'].forEach(id => onClick(id, say(MSG.REC)));
    ['6021:20378', '6021:20382'].forEach(id => onClick(id, say(MSG.REC)));
    ['6021:20428', '6021:20432', '6021:20442', '6021:20464', '6021:20474', '6021:20480'].forEach(id => onClick(id, say(MSG.REC)));
    [MAP, FRIEND, PLACE].forEach(sid => {
      ['검색', '내 기록', '친구 기록', '모두의 기록'].forEach(n => tids(sid, n).forEach(id => {
        const node = tnode(sid, id);
        if (node && node.parentElement && /누구 기록|검색/.test(node.parentElement.dataset.n || node.dataset.n) && !IX[id]) onClick(id, say(MSG.FEAT));
      }));
      tids(sid, '검색').forEach(id => onClick(id, say(MSG.FEAT)));
    });
    onClick('6021:20406', say(MSG.FEAT));
    bookmark(FRIEND, '6021:20404'); bookmark(PLACE, '6021:20450');
  }

  // =====================================================================
  // Flow 05 · 스케줄(6299:18894)
  // =====================================================================
  function initSchedule() {
    ['6021:20526', '6021:20773'].forEach(sid => {
      tids(sid, 'Frame 1707485577').forEach(id => onClick(id, say(MSG.VIEW)));
      tids(sid, 'Frame 1707485575').forEach(id => onClick(id, say(MSG.VIEW)));
      tids(sid, 'mingcute:settings-5-line').forEach(id => onClick(id, say(MSG.SET)));
      tids(sid, 'Group 2147230624').forEach(id => onClick(id, say(MSG.ADD)));
      tids(sid, 'Frame 2147234383').concat(tids(sid, 'Frame 2147234384')).forEach(id => onClick(id, say(MSG.DAY)));
      // 달력 바탕(회색 #EEF0F4)이 바깥·14~18일 둥근 모서리로 보이던 것 → 흰색
      addPatch(sid, el => byN(el, 'Frame 1707485629').forEach(n => { if (/238,\s*240,\s*244/.test(n.style.background + n.style.backgroundColor)) n.style.background = 'rgba(255,255,255,1)'; }));
    });
  }

  // =====================================================================
  // Flow 06 · 커뮤니티 피드(6299:18896): 스토리 · 기록 상세 · 그리드/리스트 · 공감 · 안내
  // =====================================================================
  const FEED = '6021:20971';
  function cardData(card) {
    const kids = [...card.children];
    const ph = kids.find(k => k.dataset.n === '사진');
    const prof = kids.find(k => k.dataset.n === '프로필');
    const texts = kids.filter(k => !k.children.length && (k.textContent || '').trim() && k.dataset.n !== '사진' && k.dataset.n !== '어둠');
    const stick = kids.filter(k => k !== ph && k !== prof && !texts.includes(k) && !['어둠', '공감'].includes(k.dataset.n));
    const place = (kids.find(k => k.dataset.n === '장소 스티커') || { textContent: '' }).textContent.trim();
    const like = kids.find(k => k.dataset.n === '공감');
    const num = like ? [...like.querySelectorAll('*')].find(n => !n.children.length && /^\d+$/.test((n.textContent || '').trim())) : null;
    const pc = prof ? [...prof.children] : [];
    const [act, dur] = (texts[0] ? texts[0].textContent : '').split(' · ');
    return {
      id: card.dataset.id, img: (ph && ph.style.backgroundImage) || '', act: act || '', dur: dur || '', cap: texts[1] ? texts[1].textContent : '',
      avatar: pc[0] ? pc[0].getAttribute('style') : '', name: pc[1] ? pc[1].textContent : '', time: pc[2] ? pc[2].textContent : '',
      place, stick: stick.map(s => s.outerHTML), h: parseFloat(card.style.height) || 272, likes: num ? +num.textContent.trim() : 0,
    };
  }
  const CARDS = () => [...tnode(FEED, '6021:20972').children].map(cardData);
  const scaleBg = (style, f) => style.replace(/background:([^;]*)/, (m, v) => 'background:' + v.replace(/(-?\d+(?:\.\d+)?)px/g, (x, n) => (n * f).toFixed(2) + 'px'));
  const HEART = 'M6 11.6C6 11.6 0 7.95 0 3.35C0 1.5 1.4 0 3.25 0C4.45 0 5.45 0.6 6 1.3C6.55 0.6 7.55 0 8.75 0C10.6 0 12 1.5 12 3.35C12 7.95 6 11.6 6 11.6Z';
  function paintLike(card, anim) {
    const g = card && [...card.children].find(k => k.dataset.n === '공감'); if (!g) return;
    const num = [...g.querySelectorAll('*')].find(n => !n.children.length && /^\d+$/.test((n.textContent || '').trim()));
    if (num) { if (!num.dataset.base) num.dataset.base = num.textContent.trim(); num.textContent = +num.dataset.base + (ST.likes[card.dataset.id] ? 1 : 0); }
    const svg = g.querySelector('svg'); if (!svg) return;
    let f = svg.querySelector('path[data-fill]');
    if (!f) { f = document.createElementNS('http://www.w3.org/2000/svg', 'path'); f.setAttribute('d', HEART); f.setAttribute('fill', 'rgba(255,255,255,1)'); f.dataset.fill = '1'; svg.appendChild(f); }
    const on = !!ST.likes[card.dataset.id];
    f.style.opacity = on ? '1' : '0';
    if (anim) f.animate([{ opacity: on ? 0 : 1 }, { opacity: on ? 1 : 0 }], { duration: 180, easing: 'ease-out' });
  }
  function initFeed() {
    const cards = CARDS();
    const groups = ['Group 1707485390', 'Group 1707485391', 'Group 1707485392', 'Group 1707485393'].map(n => tids(FEED, n)[0]);
    groups.forEach((id, k) => onClick(id, async () => { if (A.busy()) return true; ST.storyIdx = k; await A.show('w:story', { type: 'DISSOLVE', duration: 0.32 }); return true; }));
    onClick(tids(FEED, 'Group 1707485389')[0], say(MSG.MOMENT));
    onClick('6021:21117', say(MSG.POST));
    onClick('6021:21110', el => setView(scrOf(el), 'grid', true));
    onClick('6021:21112', el => setView(scrOf(el), 'list', true));
    cards.forEach(c => {
      onClick(c.id, () => openRec(c));
      onClick('w:tile:' + c.id, () => openRec(c));
    });
    tids(FEED, '공감').forEach(id => onClick(id, el => { const card = el.parentElement; ST.likes[card.dataset.id] = !ST.likes[card.dataset.id]; paintLike(card, true); }));
    PATCH[FEED] = el => {
      const inn = el.querySelector('.scr-in');
      el._feedH = parseFloat(inn.style.height) || 2884;
      const st = byId(el, '6021:21079');
      if (st) { st.style.width = '384px'; st.appendChild(Object.assign(document.createElement('div'), { style: 'flex:0 0 4px;height:1px' })); hscroll(st); }
      const list = byId(el, '6021:20972');
      if (list) [...list.children].forEach(c => paintLike(c));
      // 그리드형: 두 칸 사진 타일
      const g = document.createElement('div');
      g.className = 'fb-grid'; g.dataset.n = '친구들의 회복 기록 · 그리드';
      g.innerHTML = cards.map(c => `<div data-id="w:tile:${esc(c.id)}" class="hit fb-tile" style="background-image:${esc(c.img)}"><div class="fb-tile-sh"></div><div class="fb-tile-tx"><div class="fb-tile-t">${esc(c.cap)}</div><div class="fb-tile-p"><div style="${esc(c.avatar)};position:relative;flex-shrink:0"></div><div>${esc(c.name)}</div></div></div></div>`).join('');
      g.hidden = true;
      inn.appendChild(g);
      setView(el, ST.feedView, false);
    };
  }
  function setView(scr, v, anim) {
    if (!scr) return;
    const was = ST.feedView; ST.feedView = v;
    const list = byId(scr, '6021:20972'), grid = scr.querySelector('.fb-grid'), inn = scr.querySelector('.scr-in');
    const gi = byId(scr, '6021:21110'), li = byId(scr, '6021:21112');
    // 고른 쪽: 옅은 원 바탕 + 진한 아이콘(Figma 리스트형 활성 상태 그대로), 안 고른 쪽: 회색 아이콘
    if (li && !scr._icoOn) { const p0 = li.querySelector('path'); scr._icoOn = (p0 && p0.getAttribute('fill')) || 'rgba(23,23,25,1)'; }
    [[gi, 'grid'], [li, 'list']].forEach(([n, k]) => {
      if (!n) return;
      if (anim) n.style.transition = 'background-color .2s ease';
      n.style.borderRadius = '100px'; n.style.backgroundColor = v === k ? 'rgba(234,236,241,1)' : 'rgba(234,236,241,0)';
      n.querySelectorAll('path').forEach(pa => { if (anim) pa.style.transition = 'fill .2s ease'; pa.setAttribute('fill', v === k ? scr._icoOn : 'rgba(131,137,147,1)'); });
    });
    if (!list || !grid) return;
    const on = v === 'grid' ? grid : list, off = v === 'grid' ? list : grid;
    off.hidden = true; on.hidden = false;
    const rows = Math.ceil(grid.children.length / 2);
    inn.style.height = (v === 'grid' ? 279 + rows * 236 + (rows - 1) * 8 + 150 : scr._feedH) + 'px';
    if (anim && was !== v) on.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: A.EASE_SOFT });
  }
  // --- 기록 상세(웹에서 새로 만든 화면) ---
  function openRec(c) {
    if (A.busy()) return true;
    ST.rec = c;
    const H = c.h, top = 178, by = top + H;
    const backB = thtml('6021:19244', '6021:19280', 'w:rec:back');
    const html =
      `<div data-n="화면 제목" style="position:absolute;left:0;top:74px;width:402px;height:28px;${FONT};font-weight:600;font-size:20px;line-height:28px;letter-spacing:-0.2px;color:rgba(23,23,25,1);text-align:center;white-space:pre;pointer-events:none">회복 기록</div>` + backB +
      `<div data-n="쓴 사람" style="position:absolute;left:20px;top:124px;width:362px;height:36px;display:flex;align-items:center;gap:10px"><div style="${esc(scaleBg(c.avatar, 36 / 28)).replace(/width:28px;height:28px/, 'width:36px;height:36px')};position:relative;flex-shrink:0;outline:none"></div><div style="display:flex;flex-direction:column;gap:1px"><div style="${FONT};font-weight:600;font-size:16px;line-height:140%;letter-spacing:-0.4px;color:rgba(23,23,25,1)">${esc(c.name)}님의 기록</div><div style="${FONT};font-weight:500;font-size:12px;line-height:140%;letter-spacing:-0.3px;color:rgba(154,157,164,1)">${esc(c.time)}</div></div></div>` +
      `<div data-n="사진" style="position:absolute;left:20px;top:${top}px;width:362px;height:${H}px;border-radius:32px;overflow:hidden;background:${esc(c.img)} center/cover no-repeat">${c.stick.join('')}</div>` +
      `<div data-n="활동" style="position:absolute;left:20px;top:${by + 20}px;width:362px;height:28px;${FONT};font-weight:600;font-size:20px;line-height:28px;letter-spacing:-0.2px;color:rgba(23,23,25,1);white-space:pre">${esc(c.act)}</div>` +
      `<div data-n="정보" style="position:absolute;left:20px;top:${by + 54}px;width:362px;height:18px;${FONT};font-weight:500;font-size:13px;line-height:140%;letter-spacing:-0.33px;color:rgba(154,157,164,1);white-space:pre">${esc([c.place, c.dur].filter(Boolean).join(' · '))}</div>` +
      `<div data-n="한마디" style="position:absolute;left:20px;top:${by + 84}px;width:362px;display:flex;padding:11px 14px;background:rgba(255,255,255,1);border-radius:14px;box-shadow:0px 8px 16px 0px rgba(0,0,0,0.03)"><div style="${FONT};font-weight:500;font-size:14px;line-height:20px;letter-spacing:-0.35px;color:rgba(68,71,75,1)">“${esc(c.cap)}”</div></div>`;
    const liked = !!ST.likes[c.id];
    const fixed = thtml('6021:19725', '6021:19772', 'w:rec:bm').replace(/top:\d+(\.\d+)?px/, 'top:calc(var(--vh) - 104px)') +
      `<div data-id="w:rec:like" data-n="Button" style="position:absolute;left:84px;top:calc(var(--vh) - 104px);width:298px;height:56px;display:flex;flex-direction:row;justify-content:center;align-items:center;gap:6px;padding:0 16px;background:rgba(23,23,25,1);border-radius:16px"><div data-n="버튼" style="position:relative;flex-shrink:0;${FONT};font-weight:600;font-size:16px;line-height:24px;letter-spacing:-0.16px;color:rgba(255,255,255,1);white-space:pre">${liked ? '공감했어요' : '공감 보내기'} · ${c.likes + (liked ? 1 : 0)}</div></div>`;
    addScreen('w:rec', `[웹] 기록 상세 · ${c.name} · ${c.act}`, Math.max(900, by + 84 + 44 + 140), html, fixed);
    A.show('w:rec', PUSH);
    return true;
  }
  // --- 스토리(웹에서 새로 만든 화면): 친구마다 한 장, 5초씩 넘어가고 왼쪽·오른쪽 누르면 이전·다음 ---
  const FRIENDS = ['진호', '윤혜', '민지', '수현'];
  function buildStory() {
    const cards = CARDS();
    const ring = ['Group 1707485390', 'Group 1707485391', 'Group 1707485392', 'Group 1707485393'].map(n => { const g = tnode(FEED, tids(FEED, n)[0]); const e = g && g.querySelector('[data-n="Ellipse 513"]'); return e ? e.getAttribute('style') : ''; });
    const slides = FRIENDS.map((f, k) => {
      const c = cards.find(x => x.name === f) || cards[k];
      const av = ring[k] ? scaleBg(ring[k], 32 / 60).replace(/left:[^;]*;top:[^;]*;width:[^;]*;height:[^;]*/, 'position:relative;width:32px;height:32px;flex-shrink:0') : '';
      return `<div class="fb-slide" data-k="${k}" style="opacity:${k ? 0 : 1}"><div class="fb-slide-ph" style="background-image:${esc(c.img)}"></div><div class="fb-slide-top"></div><div class="fb-slide-bot"></div>` +
        `<div class="fb-story-who"><div style="${esc(av)}"></div><div class="fb-story-n">${esc(f)}</div><div class="fb-story-t">${esc(c.time)}</div></div>` +
        `<div class="fb-story-cap"><div class="fb-story-pl"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/></svg>${esc(c.place)}</div><div class="fb-story-a">${esc(c.act)}${c.dur ? ' · ' + esc(c.dur) : ''}</div><div class="fb-story-c">${esc(c.cap)}</div></div></div>`;
    }).join('');
    const segs = `<div class="fb-segs">${FRIENDS.map(() => '<div class="fb-seg"><i></i></div>').join('')}</div>`;
    const fixed = `<div data-n="스토리" style="position:absolute;left:0;top:0;width:402px;height:var(--vh);background:#0B0C0E;overflow:hidden">${slides}${segs}</div>` +
      `<div data-id="w:story:prev" data-n="이전" style="position:absolute;left:0;top:120px;width:134px;height:calc(var(--vh) - 120px)"></div>` +
      `<div data-id="w:story:next" data-n="다음" style="position:absolute;left:134px;top:120px;width:268px;height:calc(var(--vh) - 120px)"></div>` +
      `<div data-id="w:story:close" data-n="닫기" style="position:absolute;left:350px;top:66px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:20px"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></div>`;
    addScreen('w:story', '[웹] 친구 모먼트 스토리', 874, '', fixed, '#0B0C0E');
    onClick('w:story:prev', el => storyGo(scrOf(el), ST.storyIdx - 1, true));
    onClick('w:story:next', el => storyGo(scrOf(el), ST.storyIdx + 1, true));
    onClick('w:story:close', async () => { await A.back(); return true; });
    ENTER['w:story'] = el => { storyGo(el, ST.storyIdx, false); cleanup.push(() => { if (el._sa) el._sa.cancel(); }); };
    PATCH['w:story'] = el => { [...el.querySelectorAll('.fb-slide')].forEach((s, j) => { s.style.opacity = j === ST.storyIdx ? '1' : '0'; }); [...el.querySelectorAll('.fb-seg > i')].forEach((f, j) => { f.style.width = j < ST.storyIdx ? '100%' : '0%'; }); };
  }
  function storyGo(scr, k, anim) {
    if (!scr) return;
    const slides = [...scr.querySelectorAll('.fb-slide')], fills = [...scr.querySelectorAll('.fb-seg > i')];
    if (k < 0) k = 0;
    if (k >= slides.length) { if (!A.busy()) A.back(); return; }
    const prev = ST.storyIdx; ST.storyIdx = k;
    slides.forEach((s, j) => {
      const on = j === k;
      s.getAnimations().forEach(a => a.cancel());
      if (anim && on && j !== prev) s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
      s.style.opacity = on ? '1' : '0';
    });
    if (scr._sa) scr._sa.cancel();
    fills.forEach((f, j) => { f.style.width = j < k ? '100%' : '0%'; });
    const f = fills[k]; if (!f) return;
    scr._sa = f.animate([{ width: '0%' }, { width: '100%' }], { duration: 5000, easing: 'linear', fill: 'forwards' });
    scr._sa.onfinish = () => { if (scr.isConnected && A.curEl() === scr) storyGo(scr, k + 1, true); };
  }

  // =====================================================================
  // Flow 06 · 진호와 대화(6299:18898) · 대화 목록
  // =====================================================================
  function initChat() {
    const LIST = '6021:21361', J1 = '6153:1690', J2 = '6153:1743', J3 = '6021:21139';
    ['6153:1692', '6153:1745', '6021:21141'].forEach(id => onClick(id, async () => { await A.backTo(LIST); return true; }));   // 대화 상태와 관계없이 목록으로
    ['6021:21380', '6021:21389', '6021:21396'].forEach(id => onClick(id, say(MSG.CHAT)));
    onClick('6021:21364', say(MSG.FEAT));
    onClick('6153:1712', say(MSG.LATER));
    ['6021:21174', '6021:21176'].forEach(id => onClick(id, say(MSG.SEND)));
    PATCH[J1] = () => { ST.jinho = Math.max(ST.jinho, 0); };
    ENTER[J2] = el => {
      ST.jinho = Math.max(ST.jinho, 1);
      const dots = byId(el, '6153:1796');
      if (dots) { const ds = [...dots.querySelectorAll('div')].filter(d => !d.children.length && parseFloat(d.style.width) <= 10); ds.forEach((d, i) => { const a = d.animate([{ opacity: 0.35 }, { opacity: 1 }, { opacity: 0.35 }], { duration: 1200, delay: i * 180, iterations: Infinity, easing: 'ease-in-out' }); cleanup.push(() => a.cancel()); }); }
      // 진호 답장이 도착(1.8초 뒤) → 「친구와 대화 · 진호」. 목록·뒤로 기록에는 남기지 않음
      const go = () => { if (A.curId() !== J2) return; if (A.busy()) { later(300, go); return; } ST.jinho = 2; A.show(J3, { type: 'SMART_ANIMATE', easing: { type: 'EASE_OUT' }, duration: 0.45 }, false); };
      later(1800, go);
    };
    PATCH[J3] = () => { ST.jinho = 2; };
  }

  // =====================================================================
  // Flow 06 · 고민 이야기 선택지별 후속 대화(6299:18904 · 6299:18902)
  // =====================================================================
  const IMG = h => `url('assets/img/${h}')`;
  const TALK = [
    { q: '6154:1728', rec: '6021:21209', has: '직장 동료', alt: {
      '친구': { r: '편한 친구여도 약속이 이어지면\n쉬는 시간이 줄어들 수 있어요.\n이번 주는 이렇게 만나 보면 어때요?', t: '친구와 30분만 걷기', m: '30분 · 둘이서 · 관계 · 신체', i: '51f4d265899f2014be5aead44cb22005dc471a7b.jpg' },
      '가족': { r: '가족에게는 마음을 더 쓰게 되죠.\n오늘은 가벼운 안부부터 건네 볼까요?', t: '가족에게 사진 한 장 보내기', m: '5분 · 집 · 관계 · 정서', i: 'd0fea485ad76bc6f27e63f7019f54228c4af42a5.jpg' },
      '직접 쓰기': { u: '처음 보는 사람이 많은 자리가 힘들어', r: '낯선 자리는 생각보다 힘을 많이 써요.\n모임 전에 잠깐 혼자 걸어 보면\n마음이 조금 편해질 수 있어요.', t: '모임 전 10분 혼자 걷기', m: '10분 · 혼자 · 신체 · 정서', i: '00bd160ff99cb311cfe871ea0f105e10e12b58db.jpg' } } },
    { q: '6154:1800', rec: '6154:1870', has: '할 일', alt: {
      '내일 걱정': { r: '내일 일을 미리 떠올리면\n몸은 쉬어도 마음은 바쁘죠.\n따뜻한 차로 잠깐 쉬어 볼까요?', t: '따뜻한 차 한 잔 천천히 마시기', m: '10분 · 집 · 정서', i: 'e0fae7b2b96a8f62226e15f9a4ca0ac36d2cb2e0.jpg' },
      '다른 사람': { r: '다른 사람 생각이 오래 머물 때가 있죠.\n오늘은 내 마음부터 들여다보면 좋겠어요.\n이런 건 어때요?', t: '하루 세 줄 적기', m: '10분 · 집 · 정서', i: '3f491ddba2f8fe66cda9eb878552c33b1c348968.jpg' },
      '직접 쓰기': { u: '쉬는 날에도 휴대폰을 계속 보게 돼', r: '화면을 오래 보면 쉬어도 쉰 것 같지 않죠.\n잠깐 바깥 빛을 보면 도움이 될 수 있어요.\n이런 건 어때요?', t: '창가에서 햇빛 5분 쬐기', m: '5분 · 집 · 신체', i: '1cb7a4e9c5be41a81d358bcf1343747cd82df29b.jpg' } } },
    { q: '6154:1959', rec: '6154:2029', has: '점심 뒤', alt: {
      '회의 뒤': { r: '회의가 끝나면 머리가 꽉 찬 느낌이 들죠.\n다음 일 전에 몸을 잠깐 풀어 주면\n집중이 돌아올 수 있어요.', t: '자리에서 5분 스트레칭', m: '5분 · 사무실 · 신체', i: '602e94a7c75ca7ec4ff367480097a22a06e01d14.jpg' },
      '밤 늦게': { r: '밤에는 몸도 마음도 이미 지쳐 있어요.\n오늘은 일을 조금 일찍 닫아 볼까요?', t: '퇴근 전 내일 할 일 적어 두기', m: '10분 · 사무실 · 정서', i: 'dfd3f21f254da04a9dfb053497134d09beae0130.jpg' },
      '직접 쓰기': { u: '알림이 자꾸 와서 흐름이 끊겨', r: '알림이 이어지면 집중이 자주 끊기죠.\n한 시간만 알림을 꺼 두고 해 볼까요?', t: '한 시간 알림 끄고 일하기', m: '60분 · 사무실 · 정서', i: '4c6b4ab376c67ad66d47dae96c2ebb4fad0a88be.webp' } } },
    { q: '6154:2118', rec: '6154:2188', has: '늦게 자요', alt: {
      '자주 깨요': { r: '자다 깨는 날이 이어지면\n낮에도 쉽게 지칠 수 있어요.\n자기 전에 몸을 천천히 풀어 볼까요?', t: '자기 전 10분 스트레칭', m: '10분 · 집 · 신체', i: 'b2c661f56f38bb56428733d1a924809a4fc22f8d.jpg' },
      '잘 자요': { r: '잠은 잘 자고 있군요.\n낮에 쉬는 틈이 부족했을 수도 있어요.\n이런 건 어때요?', t: '점심시간 가볍게 산책하기', m: '20분 · 회사 근처 · 신체 · 정서', i: '025e22cff47ad8309c612c10bc7ddfb6b901bc7c.jpg' },
      '직접 쓰기': { u: '주말에 쉬어도 계속 피곤해', r: '쉬어도 피곤하다면 쉬는 방식을\n조금 바꿔 보는 것도 좋아요.\n몸을 가볍게 움직여 볼까요?', t: '동네 한 바퀴 천천히 걷기', m: '30분 · 동네 · 신체', i: '30c373fac18ae26c6ecf0353ee417c16d56f4e24.jpg' } } },
  ];
  function talkScreen(T, chip, d, ti) {
    const id = `w:talk:${ti + 1}:${chip}`;
    const box = DOC.createElement('div'); box.innerHTML = S[T.rec].html;
    const inn = box.firstElementChild;
    const top = n => parseFloat(n.style.top) || 0;
    const bubbles = [...inn.children].filter(n => n.dataset.n === '내 말풍선').sort((a, b) => top(a) - top(b));
    const msgs = [...inn.children].filter(n => n.dataset.n === 'COMMA 메시지').sort((a, b) => top(a) - top(b));
    const ans = bubbles[bubbles.length - 1], reply = msgs[msgs.length - 1];
    if (ans) { Object.assign(ans.style, { left: 'auto', right: '21px', width: 'max-content' }); const t = ans.firstElementChild; if (t) t.textContent = d.u || chip; ans.dataset.fbAns = '1'; }
    if (reply) {
      reply.style.height = 'auto'; reply.dataset.fbReply = '1';
      const body = reply.querySelector('[data-n="내용"]');
      const rt = body && body.firstElementChild; if (rt) rt.textContent = d.r;
      const card = reply.querySelector('[data-n="회복 제안"]');
      if (card) {
        const im = card.querySelector('[data-n="Rectangle"]'); if (im) im.style.backgroundImage = IMG(d.i);
        const g = card.querySelector('[data-n="글"]'); if (g && g.children.length >= 2) { g.children[0].textContent = d.t; g.children[1].textContent = d.m; }
      }
    }
    S[id] = Object.assign({}, S[T.rec], { id, name: `[웹] 고민 이야기 ${ti + 1} · 추천 · ${chip}`, section: '웹 보강(12-05 피드백) · 고민 이야기 선택지별 후속 대화', html: box.innerHTML });
    if (d.u) {   // 직접 쓰기: 내 말이 한 글자씩 입력된 뒤 COMMA가 답함
      PATCH[id] = el => { const r = el.querySelector('[data-fb-reply]'); if (r) r.style.opacity = '0'; const a = el.querySelector('[data-fb-ans]'); if (a && a.firstElementChild) a.firstElementChild.style.opacity = '0'; };
      ENTER[id] = el => {
        const a = el.querySelector('[data-fb-ans]'), r = el.querySelector('[data-fb-reply]');
        const t = a && a.firstElementChild;
        if (t) { t.style.opacity = ''; A.typeIn(t, 60); }
        const ms = 60 + (d.u.length) * 100 + 380;
        later(ms, () => { if (r) { r.style.opacity = ''; r.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: A.EASE_SOFT }); } });
      };
    }
    return id;
  }
  function initTalk() {
    TALK.forEach((T, ti) => {
      const tr = trOf(tids(T.q, T.has)[0]) || SMART;
      const dest = { [T.has]: T.rec };
      Object.entries(T.alt).forEach(([chip, d]) => { dest[chip] = talkScreen(T, chip, d, ti); });
      [T.q, T.rec].forEach(sid => {
        Object.keys(dest).forEach(chip => tids(sid, chip).forEach(id => {
          const n = tnode(sid, id);
          if (!n || !n.parentElement || n.parentElement.dataset.n !== '고르기') return;   // 고르기 안의 선택지 칩만(말풍선 글자 제외)
          onClick(id, async () => { const to = dest[chip]; if (A.curId() === to || A.busy()) return true; await A.show(to, tr, A.curId() === T.q); return true; });
        }));
        tids(sid, '회복 제안').forEach(id => onClick(id, say(MSG.FEAT)));
      });
    });
  }

  // =====================================================================
  // Flow 06 · 챌린지(6299:18900): 카드 → 상세, 참여하기, 안내
  // =====================================================================
  const CHAL = '6021:21257';
  const HOW = {
    '산책하며 마주친 순간 찍기': ['하루 한 번, 10분 이상 걸어요', '걷다가 마음에 남은 장면을 한 장 찍어요', '사진을 올리면 오늘 회복 기록에 함께 남아요'],
    '목적지 없이 드라이브': ['가고 싶은 방향만 정하고 출발해요', '마음에 드는 곳이 보이면 잠깐 멈춰요', '멈춘 곳의 풍경을 한 장 남겨요'],
    '아침 햇빛 5분 쬐기': ['일어나서 한 시간 안에 창가나 밖으로 나가요', '5분 동안 천천히 햇빛을 느껴요', '다 쬐고 나면 오늘 칸에 체크해요'],
    '한 정거장 먼저 내려 걷기': ['평소보다 한 정거장 먼저 내려요', '남은 길을 천천히 걸어요', '도착하면 걸은 시간을 남겨요'],
    '자기 전 폰 내려놓기': ['잠들기 30분 전에 폰을 손 닿지 않는 곳에 둬요', '책이나 스트레칭처럼 화면 없는 일을 해요', '다음 날 아침에 체크해요'],
    '아침 스트레칭 10분': ['일어나서 물 한 잔 마셔요', '목 · 어깨 · 허리를 천천히 풀어요', '10분이 지나면 체크해요'],
    '집밥 세 번 해 먹기': ['이번 주에 집에서 세 끼를 차려 먹어요', '간단한 한 그릇이어도 괜찮아요', '차린 밥을 한 장 남겨요'],
    '노을 맞춰 걷기': ['해 지기 20분 전에 밖으로 나가요', '노을이 질 때까지 천천히 걸어요', '가장 좋았던 하늘을 한 장 남겨요'],
  };
  function chalData(card) {
    const ph = card.querySelector(':scope > [data-n="사진"]');
    const body = card.querySelector(':scope > [data-n="내용"]');
    const tx = body ? [...body.children].filter(n => !n.children.length) : [];
    const part = body && body.querySelector('[data-n="참여"]');
    return { id: card.dataset.id, img: ph ? ph.style.backgroundImage : '', label: tx[0] ? tx[0].textContent : '', title: tx[1] ? tx[1].textContent : card.dataset.n, part: part ? part.outerHTML : '' };
  }
  function paintJoin(btn, on, anim) {
    if (!btn) return;
    const t = btn.firstElementChild;
    if (anim) { btn.style.transition = 'background-color .22s ease'; if (t) t.style.transition = 'color .22s ease'; }
    btn.style.backgroundColor = on ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,1)';
    if (t) { t.textContent = on ? '참여 중' : '참여하기'; t.style.color = on ? 'rgba(255,255,255,1)' : 'rgba(23,23,25,1)'; }
  }
  function initChallenge() {
    const inn = tpl(CHAL).querySelector('.scr-in');
    const cards = [...inn.children].filter(n => HOW[n.dataset.n]);
    cards.forEach(c => onClick(c.dataset.id, () => openChal(chalData(c))));
    ['6021:21273', '6021:21305'].forEach(id => onClick(id, el => { const card = el.parentElement; const k = card.dataset.n; ST.joined[k] = !ST.joined[k]; paintJoin(el, ST.joined[k], true); }));
    onClick('6021:21339', say(MSG.MAKE));
    PATCH[CHAL] = el => ['6021:21273', '6021:21305'].forEach(id => { const b = byId(el, id); if (b) paintJoin(b, !!ST.joined[b.parentElement.dataset.n]); });
    onClick('w:chal:join', el => {
      const c = ST.chal; if (!c) return;
      ST.joined[c.title] = !ST.joined[c.title];
      paintCta(el, ST.joined[c.title], true);
    });
    PATCH['w:chal'] = el => paintCta(byId(el, 'w:chal:join'), !!(ST.chal && ST.joined[ST.chal.title]));
  }
  function paintCta(btn, on, anim) {
    if (!btn) return;
    const t = btn.firstElementChild;
    if (anim) { btn.style.transition = 'background-color .22s ease'; if (t) t.style.transition = 'color .22s ease'; }
    btn.style.backgroundColor = on ? 'rgba(238,240,244,1)' : 'rgba(23,23,25,1)';
    if (t) { t.textContent = on ? '참여 중이에요' : '챌린지 참여하기'; t.style.color = on ? 'rgba(23,23,25,1)' : 'rgba(255,255,255,1)'; }
  }
  function openChal(c) {
    if (A.busy()) return true;
    ST.chal = c;
    const steps = HOW[c.title] || [];
    const part = c.part ? (() => { const n = frag(c.part); n.removeAttribute('data-id'); n.querySelectorAll('[data-id]').forEach(x => x.removeAttribute('data-id')); Object.assign(n.style, { position: 'absolute', left: '20px', top: '422px' }); n.querySelectorAll('*').forEach(x => { if (/rgba?\(\s*255,\s*255,\s*255/.test(x.style.color)) x.style.color = 'rgba(105,108,115,1)'; }); return n.outerHTML; })() : '';
    let y = 470;
    const stepHtml = `<div data-n="이렇게 해요" style="position:absolute;left:20px;top:${y}px;width:362px;height:22px;${FONT};font-weight:600;font-size:16px;line-height:22px;letter-spacing:-0.4px;color:rgba(23,23,25,1)">이렇게 해요</div>` +
      steps.map((s, i) => `<div data-n="단계 ${i + 1}" style="position:absolute;left:20px;top:${y + 38 + i * 42}px;width:362px;height:24px;display:flex;align-items:center;gap:12px"><div style="width:24px;height:24px;flex-shrink:0;border-radius:12px;background:rgba(238,240,244,1);display:flex;align-items:center;justify-content:center;${FONT};font-weight:600;font-size:12px;color:rgba(105,108,115,1)">${i + 1}</div><div style="${FONT};font-weight:500;font-size:15px;line-height:22px;letter-spacing:-0.38px;color:rgba(68,71,75,1);white-space:pre">${esc(s)}</div></div>`).join('');
    y += 38 + steps.length * 42 + 10;
    const note = `<div data-n="알아 두기" style="position:absolute;left:20px;top:${y}px;width:362px;display:flex;padding:13px 16px;background:rgba(255,255,255,1);border-radius:16px;box-shadow:0px 8px 16px 0px rgba(0,0,0,0.03)"><div style="${FONT};font-weight:500;font-size:13px;line-height:20px;letter-spacing:-0.33px;color:rgba(105,108,115,1);white-space:pre-wrap;word-break:keep-all">인증은 사진 한 장이면 충분해요. 함께하는 친구들의 순간은 커뮤니티에서 볼 수 있어요.</div></div>`;
    const html = `<div data-n="사진" style="position:absolute;left:0;top:0;width:402px;height:340px;border-radius:0 0 32px 32px;background:${esc(c.img)} center/cover no-repeat"></div>` +
      `<div data-n="사진 위 흐림" style="position:absolute;left:0;top:0;width:402px;height:140px;background:linear-gradient(180deg,rgba(0,0,0,0.28) 0%,rgba(0,0,0,0) 100%);pointer-events:none"></div>` +
      thtml('6021:19244', '6021:19280', 'w:chal:back') +
      `<div data-n="기간" style="position:absolute;left:20px;top:364px;width:362px;height:18px;${FONT};font-weight:500;font-size:13px;line-height:140%;letter-spacing:-0.33px;color:rgba(154,157,164,1);white-space:pre">${esc(c.label)}</div>` +
      `<div data-n="챌린지 이름" style="position:absolute;left:20px;top:386px;width:362px;height:32px;${FONT};font-weight:600;font-size:24px;line-height:32px;letter-spacing:-0.48px;color:rgba(23,23,25,1);white-space:pre">${esc(c.title)}</div>` +
      part + stepHtml + note;
    const fixed = `<div data-id="w:chal:join" data-n="Button" style="position:absolute;left:20px;top:calc(var(--vh) - 104px);width:362px;height:56px;display:flex;flex-direction:row;justify-content:center;align-items:center;padding:0 16px;background:rgba(23,23,25,1);border-radius:16px"><div data-n="버튼" style="position:relative;flex-shrink:0;${FONT};font-weight:600;font-size:16px;line-height:24px;letter-spacing:-0.16px;color:rgba(255,255,255,1);white-space:pre">챌린지 참여하기</div></div>`;
    addScreen('w:chal', `[웹] 챌린지 상세 · ${c.title}`, Math.max(900, y + 72 + 140), html, fixed);
    A.show('w:chal', PUSH);
    return true;
  }

  // ---------- 웹에서 새로 만든 화면 등록 ----------
  function addScreen(id, name, h, html, fixed, bg) {
    S[id] = { id, name, section: '웹 보강(12-05 피드백)', w: 402, h, bg: bg || BG, html: `<div class="scr-in" style="position:relative;width:402px;height:${h}px;">${html}</div>`, fixed: fixed || '' };
  }
  function initDetailBacks() {
    ['w:rec:back', 'w:chal:back'].forEach(id => onClick(id, async () => { await A.back(); return true; }));
    onClick('w:rec:bm', el => { const k = 'rec:' + (ST.rec && ST.rec.id); ST.bm[k] = !ST.bm[k]; paintBm(el, ST.bm[k], true); });
    onClick('w:rec:like', el => {
      const c = ST.rec; if (!c) return;
      ST.likes[c.id] = !ST.likes[c.id];
      const on = ST.likes[c.id], t = el.firstElementChild;
      if (t) { t.animate([{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); t.textContent = `${on ? '공감했어요' : '공감 보내기'} · ${c.likes + (on ? 1 : 0)}`; }
    });
    PATCH['w:rec'] = el => paintBm(byId(el, 'w:rec:bm'), !!ST.bm['rec:' + (ST.rec && ST.rec.id)]);
  }

  // ---------- app.js 연결 ----------
  function init() {
    [initLanding, initTime, initAsk, initMap, initFlow, initMemory, initResMap, initSchedule, initFeed, buildStory, initChat, initTalk, initChallenge, initDetailBacks].forEach(f => {
      try { f(); } catch (e) { console.warn('피드백 반영 실패', f.name, e); }
    });
  }
  function route(id) {
    if (id === '6153:1690' && ST.jinho >= 1) return '6021:21139';   // 다시 들어가도 마지막 대화 그대로
    return id;
  }
  function patch(id, el, from) { const f = PATCH[id]; if (f) { try { f(el, from); } catch (e) { console.warn('patch', id, e); } } }
  function enter(id, el) {
    cleanup.forEach(f => { try { f(); } catch (e) { /* noop */ } }); cleanup = [];
    hideToast();
    const f = ENTER[id]; if (f) { try { f(el); } catch (e) { console.warn('enter', id, e); } }
  }
  return { init, route, patch, enter, toast, ST };
};
