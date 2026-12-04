/* COMMA 전시용 웹 프로토타입 재생기 (PITBOT app.js 12-02 3차를 복사해 COMMA에 맞춤)
   - 화면: window.SCREENS (convert.py가 Figma에서 만든 HTML), 디자인 폭 window.DW(421) → 기기 폭
   - 연결: window.IX (Figma 연결 그대로), 변수: window.VARS
   - 상호작용 부품(로고 그려지기·입력 빛·자원 타일 빛): 변형끼리 CHANGE_TO로 이어진 것을 같은 이름 요소가 움직이는 애니메이션으로
   - 느낌: 부드럽고 잔잔하게. 튕김·커졌다 줄어드는 동작 없음. 누르면 살짝 작아졌다 천천히 돌아오고, 입력칸은 반응 없음.
   - 스플래시: Figma '스플래시' 화면 그대로(1.5초 뒤 디졸브) + 로고·배경 빛이 잔잔하게 떠오르는 등장 */
(function () {
  'use strict';
  // 화면 자료(screens.js)가 네트워크 문제로 못 들어왔으면 잠깐 뒤 한 번 다시 불러옴(빈 화면으로 멈추지 않게)
  if (!window.SCREENS || !window.ORDER) {
    const n = +(sessionStorage.getItem('comma-reload') || 0);
    if (n < 3) { sessionStorage.setItem('comma-reload', n + 1); setTimeout(() => location.reload(), 700); }
    return;
  }
  sessionStorage.removeItem('comma-reload');
  const S = window.SCREENS, IX = window.IX || {}, ORDER = window.ORDER || [];
  // Figma에 도착지가 비어 있는 연결 중 흐름이 정해진 것: Figma는 그대로 두고 여기서만 이음
  const EXTRA = [
    // 06 '회복 활동 살펴보기'(btn_Delete) → 07 홈 · 오늘 (조금 지침) — 온라인전시 ① 적응형 홈 영상(승인본 v11) 흐름 그대로
    { id: '6021:18761', to: '6021:18776', tr: { type: 'OUT_IN', ms: 280 } },
    // 02 '오늘 기분' 가운데 빛 알약(Figma 연결 없음) → 03 대답과 공감 — 키보드·마이크 버튼과 같은 전환(12-04 사용자: 다음으로 안 넘어감)
    { id: '6021:18581', to: '6021:18597', tr: { type: 'SMART_ANIMATE', easing: { type: 'EASE_IN_AND_OUT' }, duration: 0.5 } },
  ];
  EXTRA.forEach(x => { if (S[x.to]) IX[x.id] = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', navigation: 'NAVIGATE', destinationId: x.to, transition: x.tr }] }]; });
  const DW = window.DW || 402;
  const app = document.getElementById('app');
  const qs = new URLSearchParams(location.search);
  const DEV = !!qs.get('dev');
  const NOANIM = !!qs.get('noanim');
  const STILL = !!qs.get('still');   // 개발용: 시간 지나면 이동·부품 변형을 멈춤(Figma 정지 렌더와 비교)
  const IDLE_MS = 60000;   // 1분 안 만지면 스플래시 → 07 홈으로
  const IDLE_ON = false;   // 12-05 사용자 "홈화면으로 돌아가는 기능 꺼줘"로 다시 끔(12-03 끔 → 12-04 켬 → 12-05 끔). 켜려면 true
  const EASE_IOS = 'cubic-bezier(.32,.72,0,1)';      // 화면 넘김(아이폰 기본 감속)
  const EASE_SOFT = 'cubic-bezier(.25,.1,.25,1)';    // 잔잔한 등장·펼침
  const EASE_INOUT = 'cubic-bezier(.45,0,.25,1)';
  const FIRST = ORDER.find(id => /스플래시/.test(S[id].name)) || ORDER[0];
  // 12-04 사용자: "스플래시 화면 이후 여기서 시작" → 스플래시 다음은 바로 07 홈 · 오늘 (조금 지침)(랜딩 01~06 건너뜀).
  // Figma(스플래시 1.5초 → 01 랜딩, 디졸브 0.4초)는 그대로 두고 여기서 도착지만 바꿈
  const AFTER_SPLASH = '6021:18776';
  if (S[AFTER_SPLASH]) (IX[FIRST] || []).forEach(it => { if (it.trigger && it.trigger.type === 'AFTER_TIMEOUT') (it.actions || []).forEach(a => { if (a && a.navigation === 'NAVIGATE') a.destinationId = AFTER_SPLASH; }); });
  const nameOf = id => (S[id] && S[id].name) || '';

  let SAFE = null;   // env(safe-area-inset-*) 잰 값(adaptHeight)
  // ---------- 화면 크기: 디자인 폭 421 → 기기 폭, 높이는 화면 끝까지 ----------
  let Z = 1;
  const FW = +qs.get('w') || 0, FH = +qs.get('h') || 0;   // 개발용: 기기 크기 강제
  const STANDALONE = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || qs.get('sa'));
  const root = document.documentElement;
  if (STANDALONE) root.classList.add('sa');
  // 넓은 화면(노트북·태블릿, Claude 페이지를 컴퓨터로 볼 때): 폰 크기(421×915)로 가운데에 놓음. 폰에서는 그대로 꽉 채움
  const DH = DW * 874 / 402;
  let FR = false;
  // 폭이 넓은 화면(태블릿·컴퓨터)만 폰 크기로 가운데. 폰은 높이가 짧아도(사파리 막대·Claude 앱 안) 꽉 채움 — 위아래 레터박스 금지
  const isFramed = () => !FW && window.innerWidth > 560;
  function vw() { return FW || (FR ? DW * Z : window.innerWidth); }
  function vh() {
    if (FH) return FH;
    if (FR) return DH * Z;
    // 홈 화면 앱: 실제로 그려지는 영역(position:fixed인 body의 크기). 기기 높이(screen.height)는 쓰지 않음 —
    // iOS 26.1~27은 홈 화면 앱 맨 위에 시스템 띠를 그리고 웹 화면을 그만큼 내려서(WebKit 301994, 16 Pro 62px)
    // 기기 높이로 잡으면 아래 버튼이 띠 높이만큼 화면 밖으로 밀림(12-04 사용자 실기기)
    if (STANDALONE) { const r = document.body.getBoundingClientRect(); return r.height || window.innerHeight; }
    const v = window.visualViewport ? window.visualViewport.height : 0;
    return Math.max(window.innerHeight, document.documentElement.clientHeight, v);
  }
  let fitKey = '';
  function fit() {
    SAFE = null;   // 회전·사파리 막대 변화 때 안전 여백 다시 잼
    FR = isFramed();
    const key = [FR, window.innerWidth, window.innerHeight, Math.round(vh()), safeInsets().top, safeInsets().bottom].join('/');
    if (key === fitKey) return;   // 크기가 그대로면 다시 맞추지 않음(화면 넘김 중에 다시 재지 않게)
    fitKey = key;
    document.documentElement.classList.toggle('framed', FR);
    document.documentElement.style.setProperty('--dw', DW + 'px');
    if (FR) {
      const W = window.innerWidth, H = window.innerHeight;
      Z = Math.max(.3, Math.min(1, (H - 40) / DH, (W - 32) / DW));
      app.style.zoom = Z;
      app.style.left = ((W - DW * Z) / 2 / Z) + 'px';
      app.style.top = ((H - DH * Z) / 2 / Z) + 'px';
      document.documentElement.style.setProperty('--vh', DH + 'px');
      fitSz();
      return;
    }
    Z = vw() / DW;
    app.style.zoom = Z;
    app.style.left = app.style.top = '';
    document.documentElement.style.setProperty('--vh', (vh() / Z) + 'px');
    fitSz();
  }
  // 화면마다 디자인 폭이 다름(랜딩 421, 홈부터 402) → 폭이 다른 화면은 안쪽 틀(.sz)을 DW/폭 배율로 키워 같은 기기 폭에 맞춤
  const vhD = () => FR ? DH : vh() / Z;   // DW 기준 화면 높이
  function setSz(sz) {
    const k = +sz.dataset.k || 1, f = +sz.dataset.f || 1, w = parseFloat(sz.style.width) || 402;
    sz.style.zoom = k * f;
    sz.style.left = f !== 1 ? ((DW - w * k * f) / 2 / (k * f)) + 'px' : '';
    sz.style.setProperty('--vh', (vhD() / (k * f)) + 'px');
  }
  function fitSz() { document.querySelectorAll('.sz').forEach(setSz); document.querySelectorAll('.screen').forEach(el => typeof adaptHeight === 'function' && adaptHeight(el)); }
  // ---------- iOS 홈 화면 앱: 화면 아래 빈 띠 없애기(WebKit 301108, PITBOT 12-04와 같은 방식) ----------
  // 상태 바 뒤까지 그리는 홈 화면 앱인데(안전 영역 위 > 0) 그려지는 높이가 기기 높이보다 짧으면 이 버그.
  // 1단계 style.css: 문서를 화면 높이만큼 길게 → 2단계: 기기 높이 px로 직접 + 문서 스크롤 허용 → 3단계: 스크롤 살짝 건드려 다시 재게
  // → 2.6초까지 안 되면 원래대로(짧은 높이에 맞춰 버튼이 가려지지 않게). 위 안전 영역이 0(시스템 띠, 301994)이면 해당 없음:
  // 띠는 iOS가 그려서 웹에서 못 없앰 → 띠 아래 높이에 맞추고 디자인 속 시계 자리(54)를 잘라 냄(adaptHeight)
  let TALL = 'off';                     // off(해당 없음) · try(짧음, 고치는 중) · ok(화면 전체) · fail(안 됨 → 원래대로)
  const devH = () => (window.innerWidth < window.innerHeight ? screen.height : screen.width);
  function tallState() {
    if (!STANDALONE || FW || FR || TALL === 'fail') return TALL;
    SAFE = null;
    const h = vh(), s = safeInsets().top <= 0 ? 'off' : h >= devH() - 2 ? 'ok' : 'try';
    TALL = s;
    return TALL;
  }
  let nudging = false;
  function tallStep(stage) {
    fit();
    if (tallState() !== 'try') return;
    if (stage === 2) { root.style.minHeight = devH() + 'px'; root.classList.add('sa-open'); }
    if (stage === 3) { nudging = true; window.scrollTo(0, 1); requestAnimationFrame(() => { window.scrollTo(0, 0); nudging = false; }); }
    if (stage === 4) {
      TALL = 'fail';
      root.style.minHeight = ''; root.classList.remove('sa-open'); root.classList.add('sa-off');
      window.scrollTo(0, 0); fitKey = ''; fit();
    }
  }
  fit(); tallState();
  if (STANDALONE) {
    [[500, 2], [1300, 3], [2600, 4], [4000, 0]].forEach(([t, st]) => setTimeout(() => tallStep(st), t));
    // 문서가 1px이라도 남으면 스크롤되지 않게 늘 맨 위로
    window.addEventListener('scroll', () => { if (!nudging && (window.scrollX || window.scrollY)) window.scrollTo(0, 0); }, { passive: true });
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => setTimeout(fit, 300));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(document.body);
  const zr = () => (app.getBoundingClientRect().width / DW) || Z || 1;   // 실제로 보이는 배율
  const skOf = el => { const sc = el && el.closest && el.closest('.screen'); return (sc && +sc.dataset.sk) || 1; };
  // 그 요소가 든 화면의 '사각형 단위 → 디자인 단위' 배율. 엔진마다 zoom 안 요소의 getBoundingClientRect 단위가 다름
  // (크롬·표준 = 화면 px, 예전 WebKit = zoom을 뺀 그 요소 단위) → 화면 틀의 실제 사각형 폭 ÷ 디자인 폭으로 재서 둘 다 맞게
  const zk = el => {
    const sc = el && el.closest && el.closest('.screen'); if (!sc) return zr();
    const sz = sc.querySelector(':scope > .sz');
    if (!sz) return zr();
    const w = sz.getBoundingClientRect().width, lw = parseFloat(sz.style.width) || 402;
    return (w / lw) || zr() * skOf(el);
  };
  const bodyOf = scr => scr.querySelector(':scope > .sz') || scr;

  // 화면 밖(아래 홈 바 자리·사파리 도구 막대 뒤)도 지금 화면 색으로 칠해서 검은 띠가 안 보이게
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  function colorsOf(bg) { return (bg || '').match(/rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}/g) || []; }
  function setBg(bg) {
    const c = colorsOf(bg), top = c[0] || '#F7F7FB', bottom = c[c.length - 1] || top;
    document.documentElement.style.background = bottom;
    document.body.style.background = bottom;
    if (themeMeta) themeMeta.setAttribute('content', top);
  }

  // ---------- Figma 곡선 → CSS ----------
  // 스프링(Gentle·Slow 등)은 Figma 값(질량·강성·감쇠)으로 움직임을 계산해 linear()로. 지원 안 하면 부드러운 감속으로 대신.
  const LINEAR_OK = !!(window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)'));
  const SPRINGS = { GENTLE: [1, 100, 15], QUICK: [1, 300, 20], BOUNCY: [1, 600, 15], SLOW: [1, 80, 20] };
  function springCurve(m, k, c, dur) {
    const w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m)), N = 40, pts = [];
    const x = t => {
      if (z < 1) { const wd = w0 * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + z * w0 / wd * Math.sin(wd * t)); }
      if (z === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
      const s = Math.sqrt(z * z - 1), r1 = -w0 * (z - s), r2 = -w0 * (z + s);
      return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
    };
    for (let i = 0; i <= N; i++) pts.push(i === N ? 1 : +x(dur * i / N).toFixed(4));
    return `linear(${pts.join(',')})`;
  }
  function figEase(e, durS) {
    if (!e) return 'cubic-bezier(0,0,.58,1)';
    const cb = e.easingFunctionCubicBezier;
    switch (e.type) {
      case 'LINEAR': return 'linear';
      case 'EASE_IN': return 'cubic-bezier(.42,0,1,1)';
      case 'EASE_OUT': return 'cubic-bezier(0,0,.58,1)';
      case 'EASE_IN_AND_OUT': return 'cubic-bezier(.42,0,.58,1)';
      case 'EASE_IN_BACK': return 'cubic-bezier(.3,-.05,.7,-.5)';
      case 'EASE_OUT_BACK': return 'cubic-bezier(.45,1.45,.8,1)';
      case 'EASE_IN_AND_OUT_BACK': return 'cubic-bezier(.7,-.4,.4,1.4)';
      case 'CUSTOM_CUBIC_BEZIER': return cb ? `cubic-bezier(${cb.x1},${cb.y1},${cb.x2},${cb.y2})` : EASE_SOFT;
    }
    const sp = e.type === 'CUSTOM_SPRING' && e.easingFunctionSpring ? [e.easingFunctionSpring.mass, e.easingFunctionSpring.stiffness, e.easingFunctionSpring.damping] : SPRINGS[e.type];
    if (sp) return LINEAR_OK ? springCurve(sp[0], sp[1], sp[2], durS || .5) : EASE_SOFT;
    return EASE_SOFT;
  }
  const msOf = (tr, def) => Math.round(((tr && tr.duration) || def) * 1000);

  // ---------- 변수 ----------
  const vars = {};
  function resetVars() { for (const [id, v] of Object.entries(window.VARS || {})) vars[id] = v.default; }
  resetVars();
  function evalData(d) {
    if (d == null) return undefined;
    if (d.type === 'VARIABLE_ALIAS') { const id = d.value && d.value.id; return vars[id]; }
    if (d.type === 'EXPRESSION') {
      const e = d.value, a = (e.expressionArguments || []).map(evalData);
      switch (e.expressionFunction) {
        case 'EQUALS': return String(a[0]) === String(a[1]);
        case 'NOT_EQUAL': return String(a[0]) !== String(a[1]);
        case 'AND': return a.every(Boolean);
        case 'OR': return a.some(Boolean);
        case 'NOT': return !a[0];
        case 'NEGATE': return -a[0];
        case 'ADDITION': return (typeof a[0] === 'string' || typeof a[1] === 'string') ? String(a[0]) + String(a[1]) : a[0] + a[1];
        case 'SUBTRACTION': return a[0] - a[1];
        case 'MULTIPLICATION': return a[0] * a[1];
        case 'DIVISION': return a[0] / a[1];
        case 'GREATER_THAN': return a[0] > a[1];
        case 'GREATER_THAN_OR_EQUAL': return a[0] >= a[1];
        case 'LESS_THAN': return a[0] < a[1];
        case 'LESS_THAN_OR_EQUAL': return a[0] <= a[1];
      }
      return undefined;
    }
    return d.value;
  }

  // ---------- 상태가 바뀔 때: 크기 변화 없이 잔잔하게 ----------
  function setVis(el, show, animate) {
    if (el.hidden === !show) return;
    if (!animate) { el.hidden = !show; return; }
    if (el.style.position === 'absolute') {
      if (show) { el.hidden = false; el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }); }
      else { const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out' }); a.onfinish = () => { el.hidden = true; }; }
      return;
    }
    const h0 = el.getBoundingClientRect().height;
    if (show) {
      el.hidden = false;
      const h = el.getBoundingClientRect().height / zk(el);
      el.style.overflow = 'hidden';
      el.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 320, easing: EASE_SOFT }).onfinish = () => { el.style.overflow = ''; };
    } else {
      const h = h0 / zk(el);
      el.style.overflow = 'hidden';
      el.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: EASE_SOFT }).onfinish = () => { el.hidden = true; el.style.overflow = ''; };
    }
  }
  function localBox(el) {
    const op = el.offsetParent; if (!op || !app.contains(op)) return null;
    const k = zk(el), r = el.getBoundingClientRect(), pr = op.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { x: (r.left - pr.left) / k + op.scrollLeft - op.clientLeft, y: (r.top - pr.top) / k + op.scrollTop - op.clientTop, w: r.width / k, h: r.height / k };
  }
  function applyBindings(root, animate) {
    if (!root) return;
    const live = animate && !NOANIM;
    const ghosts = [];
    if (live) root.querySelectorAll('[data-var]').forEach(el => {
      const show = String(vars[el.dataset.var]) === el.dataset.val;
      if (show || el.hidden) return;
      el.getAnimations().forEach(a => a.cancel());
      const b = localBox(el);
      if (b) ghosts.push({ el, b });
    });
    root.querySelectorAll('[data-vis]').forEach(el => setVis(el, !!vars[el.dataset.vis], live));
    root.querySelectorAll('[data-var]').forEach(el => { el.hidden = String(vars[el.dataset.var]) !== el.dataset.val; });
    ghosts.forEach(({ el, b }) => {
      const c = el.cloneNode(true);
      c.hidden = false; c.classList.remove('hit');
      [c, ...c.querySelectorAll('[data-id],[data-var],[data-vis]')].forEach(n => { n.removeAttribute('data-id'); n.removeAttribute('data-var'); n.removeAttribute('data-vis'); });
      Object.assign(c.style, { position: 'absolute', left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', margin: '0', flex: 'none', pointerEvents: 'none', transform: 'none', zIndex: 1 });
      el.parentNode.insertBefore(c, el.nextSibling);
      c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).onfinish = () => c.remove();
    });
  }

  // ---------- 마스크(로고: 원 네 개 모양 안으로 빛 영상이 비침) ----------
  // 모양 조각(data-ml)의 지금 위치·투명도를 읽어 CSS 마스크 층으로. 변형이 바뀌는 동안은 매 장 다시 계산.
  function updateMask(w) {
    const src = w.previousElementSibling;
    if (!src || !src.dataset.masksrc) return;
    const kk = w.getBoundingClientRect().width / (parseFloat(w.style.width) || 1) || 1;
    const wr = w.getBoundingClientRect();
    const imgs = [], pos = [], sz = [];
    const leaves = [...(src.dataset.ml ? [src] : []), ...src.querySelectorAll('[data-ml]')];
    for (const el of leaves) {
      const d = el._ml || (el._ml = JSON.parse(el.dataset.ml));
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      let op = 1;
      for (let p = el; p && p !== src.parentElement; p = p.parentElement) op *= parseFloat(getComputedStyle(p).opacity);
      const a = d.a * op; if (a <= 0.002) continue;
      const s = (r.width / kk) / d.w, ox = (r.left - wr.left) / kk, oy = (r.top - wr.top) / kk;
      const c = `rgba(0,0,0,${a.toFixed(3)})`;
      for (const L of d.l) {
        const [kind] = L, off = kind === 's' ? 2 : 1, [x, y, lw, lh] = L.slice(off, off + 4);
        imgs.push(kind === 'e' ? `radial-gradient(closest-side,${c} calc(100% - .7px),rgba(0,0,0,0) 100%)` : kind === 'r' ? `linear-gradient(${c},${c})` : L[1]);
        pos.push(`${(ox + x * s).toFixed(2)}px ${(oy + y * s).toFixed(2)}px`);
        sz.push(`${(lw * s).toFixed(2)}px ${(lh * s).toFixed(2)}px`);
      }
    }
    if (!imgs.length) { imgs.push('linear-gradient(rgba(0,0,0,0),rgba(0,0,0,0))'); pos.push('0 0'); sz.push('1px 1px'); }
    const st = w.style, im = imgs.join(','), ps = pos.join(','), zz = sz.join(',');
    if (w._mk === im + ps + zz) return;
    w._mk = im + ps + zz;
    st.webkitMaskImage = st.maskImage = im;
    st.webkitMaskPosition = st.maskPosition = ps;
    st.webkitMaskSize = st.maskSize = zz;
    st.webkitMaskRepeat = st.maskRepeat = 'no-repeat';
  }
  function updateMasks(root) { root.querySelectorAll('.fmask').forEach(w => { if (w.getClientRects().length) updateMask(w); }); }
  const maskLive = new Map();   // 마스크를 매 장 갱신할 곳 → 끝 시각
  let maskRaf = 0;
  function liveMasks(root, ms) {
    if (!root.querySelector('.fmask')) return;
    maskLive.set(root, Math.max(maskLive.get(root) || 0, performance.now() + ms + 60));
    if (maskRaf) return;
    const tick = () => {
      const now = performance.now();
      for (const [r, end] of maskLive) { if (!r.isConnected || now > end) { maskLive.delete(r); if (r.isConnected) updateMasks(r); } else updateMasks(r); }
      maskRaf = maskLive.size ? requestAnimationFrame(tick) : 0;
    };
    maskRaf = requestAnimationFrame(tick);
  }

  // ---------- 영상 칠 ----------
  function playVideo(v) {
    if (!v.getAttribute('src')) return;
    if (v.dataset.once && (v.ended || v.currentTime > 0.05)) { if (!v.ended && v.paused) v.play().catch(() => {}); return; }
    v.muted = true;
    try {
      const p = v.play();
      if (p && p.catch) p.catch(() => { if (v.dataset.last) v.poster = v.dataset.last; });   // 저전력 모드 등: 한 번만 도는 아이콘은 완성 그림으로
    } catch (e) { /* noop */ }
  }
  function armVideo(v) {   // 숨은 변형 속 자리표(data-src)를 실제 영상으로
    if (v.getAttribute('src') || !v.dataset.src) return;
    if (v.dataset.poster) v.poster = v.dataset.poster;
    v.src = v.dataset.src;
    playVideo(v);
  }
  // 같은 영상이 이어지는 자리(로고 빛 등)는 영상을 옮겨 끼워 끊기지 않게
  function carryVideos(fromRoot, toRoot, move) {
    const pool = [...fromRoot.querySelectorAll('video.fv')].filter(v => v.getAttribute('src'));
    toRoot.querySelectorAll('video.fv').forEach(v => {
      if (v.closest('[hidden]')) return;
      const i = pool.findIndex(o => o.dataset.key === v.dataset.key);
      if (i < 0) { if (!v.closest('[hidden]')) armVideo(v); return; }
      const o = pool.splice(i, 1)[0];
      if (move) { o.style.cssText = v.style.cssText; v.replaceWith(o); playVideo(o); }
      else {
        const sync = () => { try { if (!v.dataset.once || !o.ended) v.currentTime = o.currentTime; else v.currentTime = v.duration || 99; } catch (e) { /* noop */ } };
        if (v.readyState >= 1) sync(); else v.addEventListener('loadedmetadata', sync, { once: true });
      }
    });
  }

  // ---------- 화면 높이가 디자인과 다를 때(사파리 주소·도구 막대, 15 Pro 등) ----------
  // 원칙: 위아래 레터박스 없음, 버튼이 밀려 잘리거나 가리지 않음, 요소 순서·겹침 그대로, 지도 핀은 지도 위 제자리.
  //  0) 사파리(홈 화면 앱 아님): 디자인의 시계 자리(위 54)·홈 바 자리(아래 34)는 사파리가 따로 그리므로 되찾음
  //     — 실제 비켜야 할 만큼은 env(safe-area-inset-*)로 재서(iOS 버전마다 다름) 그만큼만 남김
  //  1) 요소 사이 빈 줄을 비율대로 줄임(최소 12) — 지도처럼 그림 배경 위 핀이 있는 화면은 안 줄임
  //  2) 아래 끝에 붙은 판(시트·입력 바)과 그 위 요소는 화면 아래에 붙음
  //  3) 그래도 모자라면 시트 속 큰 사진을 조금 낮춤(가운데 잘라 보이기) → 4) 가운데 큰 그림(카드 덱·카메라·사진 묶음)만 조금 줄임
  //  5) 그래도 모자라면(아주 짧은 화면) 화면 전체를 살짝 줄임
  //  모달(어둡게 막 위 시트·대화창): 뒤 화면은 같은 규칙, 시트는 아래에 붙고 대화창은 가운데.
  // 홈 화면 앱 16 Pro처럼 높이가 맞으면 아무것도 바꾸지 않음.
  function safeInsets() {
    if (SAFE) return SAFE;
    const p = document.createElement('div');
    p.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
    document.body.appendChild(p);
    const cs = getComputedStyle(p);
    SAFE = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
    p.remove();
    return SAFE;
  }
  function localVh(el) { const b = bodyOf(el); return b !== el ? parseFloat(b.style.getPropertyValue('--vh')) : vhD(); }
  const isPic = n => /url\(/.test(n.style.background + n.style.backgroundImage) || !!n.querySelector('video, img, [style*="url("]');
  function adaptHeight(el, fScale = 1) {
    const s = S[el.dataset.sid]; if (!s) return;
    const body = bodyOf(el), sc = body.querySelector(':scope > .scroller'), fx = body.querySelector(':scope > .fixed');
    const inn = sc && sc.querySelector(':scope > .scr-in'); if (!inn) return;
    // 이전 조정 되돌리기
    (el._undo || []).reverse().forEach(([n, k, v]) => { n.style[k] = v; });
    el._undo = [];
    const saved = new Map();   // 이번 조정에서 바꾼 속성의 원래 값(다시 잴 때 되돌림)
    const set = (n, k, v) => { let m = saved.get(n); if (!m) saved.set(n, m = {}); if (!(k in m)) { m[k] = 1; el._undo.push([n, k, n.style[k]]); } n.style[k] = v; };
    if (+body.dataset.f !== fScale) { body.dataset.f = fScale; setSz(body); }
    const designScroll = s.h > s.w * 874 / 402 + 4;
    sc.classList.toggle('noscroll', !designScroll);
    const u = s.w / 402, H0 = designScroll ? s.w * 874 / 402 : s.h;
    let Hv = localVh(el), D = H0 - Hv;
    // 0) 위·아래 되찾을 자리
    const browser = !STANDALONE && !FR;
    const ins = safeInsets(), pxU = (Z || 1) * (+body.dataset.k || 1);
    // 홈 화면 앱인데 위 안전 영역이 0 = iOS가 위에 시스템 띠를 그리고 웹 화면을 그 아래에서 시작(WebKit 301994) → 디자인 속 시계 자리는 빈칸이라 되찾음
    const strip = STANDALONE && !FR && ins.top < 1;
    const Ts = browser || strip ? 54 * u - ins.top / pxU : 0;      // +면 위로 당길 수 있음, −면 사파리 막대가 덮으니 내려야 함
    const Bs = browser ? 34 * u - ins.bottom / pxU : (!FR && ins.bottom / pxU > 34 * u + 8 ? 34 * u - ins.bottom / pxU : 0);   // 홈 화면 앱: 홈 바보다 크게 덮일 때만 올림
    const c1 = Ts > 0 ? Math.min(Ts, Math.max(0, D)) : Ts;
    const bAdj = Bs > 0 ? Math.min(Bs, Math.max(0, D - Math.max(0, c1))) : Bs;
    // 고정 층의 아래 붙은 요소(하단 탭·하단 버튼): 되찾은 아래 자리만큼 내림(사파리 막대가 덮으면 그만큼 올림)
    // 고정 층의 아래 붙은 요소(하단 버튼·탭 바): 내용 아래 빈 곳(홈 바 자리 포함)을 재서, 되찾은 만큼만 내림 — 내용은 화면 아래에서 14 이상 떨어짐
    if (fx && Math.abs(bAdj) > 0.5) {
      const kz = zk(fx) || 1;
      [...fx.children].forEach(n => {
        const m = /calc\(var\(--vh\)\s*-\s*([\d.]+)px\)/.exec(n.style.top);   // 변환기의 아래 붙임(top: calc(var(--vh) − Npx))
        const hgt = parseFloat(n.style.height) || 0;
        const gap = n.style.bottom !== '' ? parseFloat(n.style.bottom) : m ? +m[1] - hgt : null;
        if (gap == null) return;
        const r = n.getBoundingClientRect(); let cb = -Infinity;
        n.querySelectorAll('*').forEach(c => { const q = c.getBoundingClientRect(); if (q.width > 0.5 && q.height > 0.5) cb = Math.max(cb, q.bottom); });
        const inner = isFinite(cb) ? Math.max(0, (r.bottom - cb) / kz) : 0;     // 요소 안 내용 아래 빈 곳
        const eff = gap + inner, newEff = bAdj > 0 ? Math.max(14, eff - bAdj) : eff - bAdj;
        const g2 = gap - (eff - newEff);
        if (Math.abs(g2 - gap) < 0.5) return;
        if (n.style.bottom !== '') set(n, 'bottom', g2 + 'px'); else set(n, 'top', `calc(var(--vh) - ${hgt + g2}px)`);
      });
    }
    if (designScroll) {   // 스크롤 화면: 위 시계 자리만 당김
      if (Math.abs(c1) > 0.5) set(inn, 'marginTop', (-c1) + 'px');
      return;
    }
    if (!(D > 0.5) && !(c1 < -0.5) && !(bAdj < -0.5)) return;
    const kids = [...inn.children].filter(n => n.style.position === 'absolute' && n.style.top !== '');
    if (/display:\s*flex/.test(inn.getAttribute('style') || '') || !kids.length) { sc.classList.remove('noscroll'); return; }
    // 실제 그려진 자리로 잼(회전·변형된 요소는 style.top과 보이는 자리가 다름) — 엔진마다 사각형 단위가 달라 내용 틀 높이로 환산
    const ir = inn.getBoundingClientRect(), kk = ir.height / (parseFloat(inn.style.height) || H0) || 1;
    const items = kids.map((n, k) => { const r = n.getBoundingClientRect(); return { n, t: (r.top - ir.top) / kk, b: (r.bottom - ir.top) / kk, k, top0: parseFloat(n.style.top) || 0 }; });
    const full = i => i.t <= 1 && i.b >= H0 - 2;
    // 지도: 그림 배경(영상 아님) 위에 작은 사진 핀이 3개 넘게 → 핀은 지도 위 제자리여야 하므로 빈 줄을 줄이지 않음
    const pictureBg = items.some(i => full(i) && /url\(/.test(i.n.style.background + i.n.style.backgroundImage) && !i.n.querySelector('video') &&
      items.filter(j => !full(j) && j.k > i.k && j.b - j.t <= 90 && j.t > H0 * .15 && j.b < H0 * .8 && isPic(j.n)).length >= 3);
    const lastFull = Math.max(-1, ...items.filter(full).map(i => i.k));
    const modal = lastFull > 0 && items.some(j => !full(j) && j.k < lastFull);
    const seen = i => { if (i.b - i.t < 1) return false; const cs = getComputedStyle(i.n); return +cs.opacity > 0.01 && cs.visibility !== 'hidden'; };   // 높이 0·투명 요소는 자리를 차지하지 않음
    const shift = new Map();
    const move = (i, d) => shift.set(i, d);
    const dockShiftBase = Math.max(c1, D - bAdj);
    const MIN = 12;
    let scaleAll = 0;
    // 한 층(일반 화면 또는 모달의 뒤 화면) 풀기
    function solve(list, withDocks) {
      // 아래에 붙는 것: 아래 끝 판(시트·입력 바), 디자인에서도 화면 아래(올라올 시트), 아래쪽의 낮은 막대(하단 버튼·입력 바·탭 바)
      const isBar = i => i.t >= H0 * .82 && i.b - i.t <= 120 && seen(i);
      const sheets = withDocks ? list.filter(i => !full(i) && ((i.b >= H0 - 2 && i.t > H0 * .2) || i.t >= H0 - 1)) : [];
      const inSheet = i => sheets.some(d => d !== i && i.k > d.k && i.t >= d.t - 1 && i.b <= d.b + 1);   // 시트 위에 얹힌 버튼은 시트와 함께
      const docks = withDocks ? [...sheets, ...list.filter(i => !full(i) && !sheets.includes(i) && isBar(i) && !inSheet(i))] : [];
      const ridersOf = d => list.filter(i => i !== d && i.k > d.k && i.t >= d.t - 1 && i.b <= d.b + 1 && !docks.includes(i));
      const onDock = i => docks.some(d => d === i || ridersOf(d).includes(i));
      // 판마다 아래로 얼마나 내려가도 되는지: 판 속 내용(얹힌 버튼 포함) 아래 빈 곳 − 16. 사파리에선 홈 바가 화면을 안 덮으므로 그만큼 화면 밖으로
      const dockShiftOf = new Map();
      docks.forEach(d => {
        if (d.t >= H0 - 1) { dockShiftOf.set(d, dockShiftBase); return; }
        const kidsB = [...d.n.children].filter(x => x.style.position === 'absolute').map(x => (parseFloat(x.style.top) || 0) + (parseFloat(x.style.height) || 0));
        const riders = ridersOf(d).map(i => i.b - d.t);
        const contentB = d.t + Math.max(isBar(d) ? d.b - d.t : 0, ...kidsB, ...riders);
        const slack = H0 - contentB;
        // 아래 끝에 붙은 시트는 속 내용 아래 빈 곳(−16)만큼 화면 밖으로 가도 됨. 떠 있는 막대·카드는 자기 아래 여백(−16)만큼만(카드 둥근 아래가 잘리면 안 됨)
        const below = browser ? Math.max(0, slack - 16) : 0;
        dockShiftOf.set(d, Math.max(c1, D - below));
      });
      list.forEach(i => { if (full(i)) { move(i, Math.max(0, c1)); if (c1 > 0.5) set(i.n, 'height', ((parseFloat(i.n.style.height) || (i.b - i.t)) + c1) + 'px'); } });
      const ghosts = list.filter(i => !full(i) && !onDock(i) && !seen(i));
      const content = list.filter(i => !full(i) && !onDock(i) && seen(i)).sort((a, b) => a.t - b.t);
      const blocks = [];
      content.forEach(i => { const b = blocks[blocks.length - 1]; if (b && i.t < b.end - 0.5) { b.items.push(i); b.end = Math.max(b.end, i.b); } else blocks.push({ start: i.t, end: i.b, items: [i] }); });
      const realDocks = docks.filter(d => d.t < H0 - 1);
      let dockTop = realDocks.length ? Math.min(...realDocks.map(d => d.t - dockShiftOf.get(d))) : null;
      // 3) 시트 속 큰 사진 낮추기 준비
      const photos = realDocks.map(d => { const c = [...d.n.children].filter(x => x.style.position === 'absolute' && isPic(x) && (parseFloat(x.style.height) || 0) >= 100).sort((a, b) => parseFloat(b.style.height) - parseFloat(a.style.height))[0]; return c ? { d, c } : null; }).filter(Boolean);
      const lastEnd = blocks.length ? blocks[blocks.length - 1].end : 0;
      const limit = () => dockTop != null ? dockTop - MIN : Hv - 16;
      let E = Math.max(0, lastEnd - Math.max(0, c1) - limit());
      // 1) 빈 줄 줄이기
      const gaps = [];
      for (let g = 1; g < blocks.length; g++) gaps.push(blocks[g].start - blocks[g - 1].end);
      // 빈 줄은 먼저 12까지, 그래도 모자라면 6까지
      let gmin = MIN, cap = pictureBg ? 0 : gaps.reduce((a, g) => a + Math.max(0, g - gmin), 0);
      if (!pictureBg && E > cap) { gmin = 6; cap = gaps.reduce((a, g) => a + Math.max(0, g - gmin), 0); }
      const use = Math.min(E, cap), q = cap > 0 ? use / cap : 0;
      const cut = gaps.map(g => Math.max(0, g - gmin) * q);
      let X = E - use;
      // 3) 시트 사진
      let photoCut = 0;
      const photoCutOf = new Map();
      photos.forEach(({ d, c }) => {
        if (X <= 0.5) return;
        const h = parseFloat(c.style.height), x = Math.min(X, h * 0.4), ct = parseFloat(c.style.top) || 0;
        photoCutOf.set(d, x);   // 판은 x만큼 덜 올라가고(위 끝이 내려감) 키는 x만큼 줄어듦 → 사진 아래 내용·얹힌 버튼은 제자리
        set(d.n, 'height', (parseFloat(d.n.style.height) - x) + 'px');
        set(c, 'height', (h - x) + 'px');
        [...d.n.children].forEach(ch => { if (ch !== c && ch.style.position === 'absolute' && (parseFloat(ch.style.top) || 0) >= ct + h - 1) set(ch, 'top', (parseFloat(ch.style.top) - x) + 'px'); });
        photoCut = Math.max(photoCut, x);
      });
      X -= photoCut;
      // 3-2) 지도: 지도 그림과 핀을 함께 세로로만 살짝 눌러 담음(핀 크기·지도 위 자리 그대로, 좌우 여백 없음)
      let mapSq = null;
      if (X > 0.5 && pictureBg && withDocks) {
        const bg = list.find(i => full(i) && /url\(/.test(i.n.style.background + i.n.style.backgroundImage));
        const pins = content.filter(i => i.b - i.t <= 90 && isPic(i.n));
        if (bg && pins.length) {
          const y0 = Math.min(...pins.map(i => i.t));
          const layer = content.filter(i => i.t >= y0 - 1);
          const pinsEnd = Math.max(...layer.map(i => i.b));
          const limitNow = limit() + photoCut;
          let f = (limitNow - (y0 - c1)) / (pinsEnd - y0);
          const sheetCovers = realDocks.some(d => d.b >= H0 - 2);
          if (!sheetCovers) f = Math.max(f, (Hv - (y0 - c1)) / (bg.b - y0));   // 지도 아래 끝이 화면 아래보다 위로 오면 안 됨
          f = Math.min(1, Math.max(0.72, f));
          if (f < 0.999) { mapSq = { bg, y0, f, layer }; X -= (pinsEnd - y0) * (1 - f); }
        }
      }
      // 4) 가운데 큰 그림 줄이기(그림이 든 가장 큰 덩어리, 가운데 기준)
      let hero = null, heroCut = 0;
      if (X > 0.5 && !pictureBg) {
        const cands = blocks.filter(b => b.end - b.start >= 150 && b.items.some(i => isPic(i.n))).sort((a, b) => (b.end - b.start) - (a.end - a.start));
        if (cands.length) { hero = cands[0]; const h = hero.end - hero.start; heroCut = Math.min(X, h * 0.35); hero.f = (h - heroCut) / h; }
      }
      X -= heroCut;
      if (X > 8) scaleAll = Math.max(scaleAll, X);
      // 자리 정하기
      let acc = c1;
      blocks.forEach((b, bi) => { if (bi > 0) acc += cut[bi - 1]; b.shift = acc; b.items.forEach(i => move(i, acc)); if (b === hero) acc += heroCut; });
      ghosts.forEach(i => { const above = blocks.filter(b => b.start <= i.t + 0.5); move(i, above.length ? above[above.length - 1].shift : c1); });
      if (mapSq) {
        const { bg, y0, f, layer } = mapSq;
        layer.forEach(i => move(i, c1 + (i.t - y0) * (1 - f)));
        ghosts.filter(i => i.t >= y0 - 1).forEach(i => move(i, c1 + (i.t - y0) * (1 - f)));
        bg.sq = { f, oy: y0 - bg.t };
      }
      docks.forEach(d => { const sh = dockShiftOf.get(d); move(d, sh - (photoCutOf.get(d) || 0)); ridersOf(d).forEach(i => move(i, sh)); });
      if (hero) hero.items.forEach(i => { i.hero = { f: hero.f, py: hero.start - hero.shift }; });
      if (DEV) el._blocks = blocks.map(b => [Math.round(b.start), Math.round(b.end), Math.round(b.shift), b.items.map(i => i.n.dataset.n.slice(0, 12)).join('+')]);
    }
    if (modal) {
      solve(items.filter(i => i.k < lastFull), false);
      const top = items.filter(i => i.k >= lastFull);
      top.forEach(i => { if (full(i)) { move(i, Math.max(0, c1)); if (c1 > 0.5) set(i.n, 'height', ((parseFloat(i.n.style.height) || (i.b - i.t)) + c1) + 'px'); } });
      const docks = top.filter(i => !full(i) && (i.b >= H0 - 2 || i.t >= H0 - 1));
      top.forEach(i => { if (full(i)) return; const onDock = docks.some(d => d === i || (i.k > d.k && i.t >= d.t - 1 && i.b <= d.b + 1)); move(i, onDock ? dockShiftBase : D / 2); });
    } else solve(items, true);
    // 같은 부품의 숨은 단계(변형)도 지금 보이는 단계와 똑같이 움직임 — 안 그러면 다음 단계로 바뀔 때 엉뚱한 자리로 감(12-04: 입력 빛이 흰 상자 뒤로 숨음)
    items.forEach(i => {
      const vs = i.n.dataset.vset; if (!vs || !i.n.hidden) return;
      const vis = items.find(j => j !== i && j.n.dataset.vset === vs && !j.n.hidden && j.n.parentElement === i.n.parentElement);
      if (vis) shift.set(i, shift.get(vis) || 0);
    });
    shift.forEach((d, i) => { if (Math.abs(d) > 0.01) set(i.n, 'top', (i.top0 - d) + 'px'); });
    items.forEach(i => { if (!i.sq) return; set(i.n, 'transformOrigin', `0 ${i.sq.oy}px`); set(i.n, 'transform', `scaleY(${i.sq.f})`); });   // 지도 그림 세로로 살짝
    // 4) 큰 그림: 덩어리 위 가운데를 기준으로 같은 비율로(기존 회전 등은 그대로 뒤에 붙임)
    items.forEach(i => {
      if (!i.hero) return;
      const f = i.hero.f, L = parseFloat(i.n.style.left) || 0, T = parseFloat(i.n.style.top) || 0, M = i.n.style.transform || '';
      const px = s.w / 2, py = i.hero.py;
      set(i.n, 'transformOrigin', '0 0');
      set(i.n, 'transform', `translate(${(1 - f) * (px - L)}px, ${(1 - f) * (py - T)}px) scale(${f}) ${M === 'none' ? '' : M}`);
    });
    // 5) 아주 짧은 화면: 화면 전체를 살짝 줄인 뒤 그 높이로 처음부터 다시 배치
    if (scaleAll > 0 && fScale === 1) { adaptHeight(el, Hv / (Hv + scaleAll)); return; }
    if (DEV) el._adaptDbg = { D, Ts, Bs, c1, bAdj, dockShiftBase, pictureBg, modal, scaleAll, f: fScale };
  }

  // ---------- 화면 만들기 ----------
  function build(id) {
    const s = S[id];
    const el = document.createElement('div');
    el.className = 'screen';
    el.dataset.sid = id;
    el.style.background = s.bg;
    const inner = '<div class="scroller">' + s.html + '</div><div class="fixed">' + s.fixed + '</div>';
    const sk = Math.abs(s.w - DW) > 2 ? DW / s.w : 1;
    // 모든 화면을 안쪽 틀(.sz)에 담음: 폭이 다른 화면(홈부터 402)은 DW/폭 배율, 짧은 화면에서 살짝 줄일 때도 이 틀만 줄임(화면 바탕은 꽉 찬 채)
    if (sk !== 1) el.dataset.sk = sk;
    el.innerHTML = `<div class="sz" data-k="${sk}" style="zoom:${sk};width:${sk !== 1 ? s.w : DW}px">` + inner + '</div>';
    setSz(el.firstChild);
    if (s.h <= s.w * 874 / 402 + 4) el.querySelector('.scroller').classList.add('noscroll');
    el.querySelectorAll('[data-id]').forEach(n => { const ix = IX[n.dataset.id]; if (ix && ix.some(i => i.trigger && /^(ON_CLICK|ON_PRESS|ON_DRAG|DRAG)$/.test(i.trigger.type))) n.classList.add('hit'); });
    return el;
  }

  // ---------- 상호작용 부품(변형 바뀜) ----------
  let vtimers = [];
  const visibleV = root => [...root.querySelectorAll('[data-vset]')].filter(v => !v.hidden && !v.parentElement.closest('[hidden]'));
  function armVariant(v, remainMs) {   // 보이게 된 변형의 '시간 지나면' 연결 걸기
    if (STILL) return;
    v._vshown = v._vshown || performance.now();
    (IX[v.dataset.id] || []).forEach(it => {
      if (!it.trigger || it.trigger.type !== 'AFTER_TIMEOUT') return;
      const ms = remainMs != null ? remainMs : (it.trigger.timeout || 0) * 1000;
      vtimers.push(setTimeout(() => { if (v.isConnected && !v.hidden) run(it.actions, v); }, Math.max(0, ms)));
    });
  }
  function armVariants(root) { visibleV(root).forEach(v => armVariant(v)); }
  function relPath(el, root) {
    const p = []; let n = el;
    while (n && n !== root) { if (n.dataset && n.dataset.n !== undefined) p.push(n.dataset.n); n = n.parentElement; }
    return p.reverse().join('/');
  }
  const STYLE_KEYS = ['left', 'top', 'width', 'height', 'transform', 'borderRadius'];
  // 선형 그라데이션은 CSS 애니메이션이 이어 주지 않음(중간에 뚝 바뀜) → 같은 진행도로 각도·색·위치를 장면마다 보간(Figma 스마트 애니메이트처럼)
  function parseGrad(s) {
    const m = /linear-gradient\(\s*(-?[\d.]+)deg/.exec(s || ''); if (!m) return null;
    const st = [...s.matchAll(/rgba?\(([^)]*)\)\s+(-?[\d.]+)%/g)].map(x => { const c = x[1].split(/[\s,\/]+/).filter(Boolean).map(Number); if (c.length < 4) c[3] = 1; return [c[0], c[1], c[2], c[3], +x[2]]; });
    return st.length ? { a: +m[1], st } : null;
  }
  function gradTween(n, fromBg, drv) {
    const A = parseGrad(fromBg), fin = n.style.backgroundImage, B = parseGrad(fin);
    if (!A || !B || A.st.length !== B.st.length) return;
    const L = (x, y, p) => x + (y - x) * p;
    const tick = () => {
      if (!n.isConnected || drv.playState === 'finished' || drv.playState === 'idle') { n.style.backgroundImage = fin; return; }
      const p = drv.effect.getComputedTiming().progress;
      if (p != null) n.style.backgroundImage = `linear-gradient(${L(A.a, B.a, p).toFixed(2)}deg, ${A.st.map((s, i) => { const t = B.st[i]; return `rgba(${[0, 1, 2].map(j => Math.round(L(s[j], t[j], p))).join(',')},${L(s[3], t[3], p).toFixed(3)}) ${L(s[4], t[4], p).toFixed(2)}%`; }).join(', ')})`;
      requestAnimationFrame(tick);
    };
    tick();
  }
  // 같은 이름 요소를 이전 변형 자리·모양에서 새 변형 자리·모양으로(절대 위치 요소는 위치·크기·회전을 그대로 보간 → 안쪽 글자가 찌그러지지 않음)
  function vSwap(oldV, newV, tr, elapsed) {
    const dur = msOf(tr, .3), ease = figEase(tr && tr.easing, dur / 1000);
    const k = zk(newV);
    const oldMap = new Map();
    oldV.querySelectorAll('[data-n]').forEach(n => { if (!n.getClientRects().length && n.style.visibility !== 'hidden') return; const key = relPath(n, oldV); if (!oldMap.has(key)) oldMap.set(key, n); });
    const snap = new Map();
    oldMap.forEach((n, key) => snap.set(key, { st: Object.fromEntries(STYLE_KEYS.map(p => [p, n.style[p]])), abs: n.style.position === 'absolute', op: getComputedStyle(n).opacity, r: n.getBoundingClientRect(), pr: n.parentElement && n.parentElement.getBoundingClientRect(), bg: n.style.backgroundImage }));
    const vOp = +getComputedStyle(oldV).opacity;
    oldV.hidden = true; newV.hidden = false;
    carryVideos(oldV, newV, true);
    newV._vshown = performance.now() - (elapsed || 0) + dur;
    newV.querySelectorAll('video.fv').forEach(v => { if (!v.closest('[hidden]')) armVideo(v); });
    const anims = [];
    if (!NOANIM && (!tr || tr.type === 'SMART_ANIMATE' || tr.type === 'SCROLL_ANIMATE') && dur > 20) {
      const skip = new Set();
      // 부품 전체 진하기(입력 빛 마지막 단계 = 0)도 이어서 — 안 하면 빛이 한 번에 꺼졌다가 갑자기 다시 켜짐
      const nOp = +getComputedStyle(newV).opacity;
      if (Math.abs(vOp - nOp) > .005) anims.push(newV.animate([{ opacity: vOp }, { opacity: nOp }], { duration: dur, easing: ease }));
      newV.querySelectorAll('[data-n]').forEach(n => {
        for (let p = n.parentElement; p && p !== newV; p = p.parentElement) if (skip.has(p)) return;
        const o = snap.get(relPath(n, newV));
        const no = getComputedStyle(n).opacity;
        if (!o) { anims.push(n.animate([{ opacity: 0 }, { opacity: no }], { duration: dur, easing: ease })); return; }
        let drv = null;
        if (o.abs && n.style.position === 'absolute') {
          const from = {}, to = {};
          STYLE_KEYS.forEach(p => { if (o.st[p] !== n.style[p] && (o.st[p] || n.style[p])) { from[p] = o.st[p] || (p === 'transform' ? 'none' : '0px'); to[p] = n.style[p] || (p === 'transform' ? 'none' : '0px'); } });
          if (Math.abs(o.op - no) > .005) { from.opacity = o.op; to.opacity = no; }
          if (Object.keys(from).length) anims.push(drv = n.animate([from, to], { duration: dur, easing: ease }));
        } else {
          const b = n.getBoundingClientRect(), a = o.r;
          const dx = (a.left - b.left) / k, dy = (a.top - b.top) / k, sx = b.width ? a.width / b.width : 1, sy = b.height ? a.height / b.height : 1;
          const sized = Math.abs(sx - 1) >= .005 || Math.abs(sy - 1) >= .005;
          if (Math.abs(dx) >= .3 || Math.abs(dy) >= .3 || sized || Math.abs(o.op - no) >= .005) {
            skip.add(n);
            const par = n.parentElement;
            if (sized && o.pr && par && par !== newV.parentElement && par.children.length === 1 && getComputedStyle(par).position !== 'static') {
              // 칸에 혼자 든 요소(입력 빛 덩어리 등)는 늘이지 않고 실제 자리·크기를 이어서 — 흐림·둥근 모서리가 찌그러지지 않게(① 적응형 홈 영상과 같은 방식)
              const pr = par.getBoundingClientRect();
              const box = (r, q) => ({ left: (r.left - q.left) / k + 'px', top: (r.top - q.top) / k + 'px', width: r.width / k + 'px', height: r.height / k + 'px' });
              const A = box(a, o.pr), B = box(b, pr), keep = n.style.cssText;
              Object.assign(n.style, { position: 'absolute', margin: '0' }, B);
              // 투명도는 실제로 바뀔 때만 — 흐림(filter) 요소에 투명도·배율 애니메이션이 걸리면 사파리가 따로 합성하며 흐림을 빼고 그림
              const opk = Math.abs(o.op - no) > .005 ? [{ opacity: o.op }, { opacity: no }] : [{}, {}];
              drv = n.animate([Object.assign(opk[0], A), Object.assign(opk[1], B)], { duration: dur, easing: ease });
              const back = () => { if (n.style.position === 'absolute') n.style.cssText = keep; };
              drv.finished.then(back, back);
            } else {
              drv = n.animate([{ translate: `${dx}px ${dy}px`, scale: `${sx} ${sy}`, transformOrigin: '0 0', opacity: o.op }, { translate: '0 0', scale: '1 1', transformOrigin: '0 0', opacity: no }], { duration: dur, easing: ease });
            }
            anims.push(drv);
          }
        }
        if (o.bg !== n.style.backgroundImage && parseGrad(o.bg)) {
          if (!drv) anims.push(drv = n.animate([{}, {}], { duration: dur, easing: ease }));
          gradTween(n, o.bg, drv);
        }
      });
      if (elapsed) anims.forEach(a => { a.currentTime = Math.min(elapsed, dur); });
    }
    const left = Math.max(0, dur - (elapsed || 0));
    newV._vt = { from: oldV.dataset.vid, to: newV.dataset.vid, t0: performance.now() - (elapsed || 0), dur, tr };
    const scr = newV.closest('.screen') || app;
    liveMasks(scr, left);
    updateMasks(newV);
    vtimers.push(setTimeout(() => { newV._vt = null; if (newV.isConnected && !newV.hidden) { armVariant(newV); visibleV(newV).forEach(v => armVariant(v)); } }, left));
    return anims;
  }
  function changeTo(el, destId, tr) {
    let v = el.closest('[data-vset]');
    while (v) {
      const sib = v.parentElement.querySelector(`:scope > [data-vset="${CSS.escape(v.dataset.vset)}"][data-vid="${destId}"]`);
      if (sib) { if (sib !== v) vSwap(v, sib, tr); return true; }
      v = v.parentElement.closest('[data-vset]');
    }
    return false;
  }
  // 화면이 넘어가도 같은 자리의 부품은 지금 상태에서 이어서(로고가 화면마다 처음부터 다시 그려지지 않게)
  function carryVariants(oldEl, newEl) {
    const olds = visibleV(oldEl);
    visibleV(newEl).forEach(nv => {
      const key = relPath(nv, newEl);
      const ov = olds.find(o => relPath(o, oldEl) === key && o.dataset.vset.split(';').pop() === nv.dataset.vset.split(';').pop());
      if (!ov) return;
      const grp = [...nv.parentElement.querySelectorAll(`:scope > [data-vset="${CSS.escape(nv.dataset.vset)}"]`)];
      const pick = id => grp.find(g => g.dataset.vid === id);
      if (ov._vt && pick(ov._vt.from) && pick(ov._vt.to)) {
        const from = pick(ov._vt.from), to = pick(ov._vt.to);
        grp.forEach(g => { g.hidden = g !== from; });
        updateMasks(from);
        vSwap(from, to, ov._vt.tr, performance.now() - ov._vt.t0);
        nv._carried = true; to._carried = true;
      } else if (pick(ov.dataset.vid)) {
        const t = pick(ov.dataset.vid);
        grp.forEach(g => { g.hidden = g !== t; });
        t._vshown = ov._vshown;
        t._carried = true;
        const it = (IX[t.dataset.id] || []).find(i => i.trigger && i.trigger.type === 'AFTER_TIMEOUT');
        if (it) t._remain = Math.max(0, (it.trigger.timeout || 0) * 1000 - (performance.now() - (ov._vshown || performance.now())));
      }
    });
  }

  // ---------- 화면 넘김 ----------
  let cur = null, curId = null, busy = false, fromId = null;
  const hist = [];
  // 12-05 Figma 노란 피드백 반영 층(fb.js): Figma는 그대로 두고 웹에서만 연결·화면을 덧씌움
  const FB = window.COMMA_FB ? window.COMMA_FB({
    S, IX, app, DW, EASE_SOFT, EASE_INOUT, typeIn,
    show: (i, t, p) => show(i, t, p), back: () => back(), backTo: (i, t) => backTo(i, t), backSkip: (k, t) => backSkip(k, t),
    curEl: () => cur, curId: () => curId, busy: () => busy, resetHist: () => { hist.length = 0; },
  }) : null;
  if (FB) FB.init();
  const VEC = { LEFT: [-1, 0], RIGHT: [1, 0], TOP: [0, -1], BOTTOM: [0, 1] };
  const REV = { LEFT: 'RIGHT', RIGHT: 'LEFT', TOP: 'BOTTOM', BOTTOM: 'TOP' };
  function reverseTr(tr) {
    if (!tr) return null;
    const t = Object.assign({}, tr);
    if (t.direction) t.direction = REV[t.direction];
    if (t.type === 'MOVE_IN') t.type = 'MOVE_OUT'; else if (t.type === 'MOVE_OUT') t.type = 'MOVE_IN';
    else if (t.type === 'SLIDE_IN') t.type = 'SLIDE_OUT'; else if (t.type === 'SLIDE_OUT') t.type = 'SLIDE_IN';
    t._back = true;
    return t;
  }
  const anim = (el, kf, dur, e, extra) => el.animate(kf, Object.assign({ duration: dur, easing: e, fill: 'both' }, extra || {})).finished;
  const parts = (scr) => [...bodyOf(scr).querySelectorAll(':scope > .scroller > .scr-in > *, :scope > .fixed > *')];
  const has = (scr, k) => !!scr.querySelector(`[data-keep="${k}"]`);
  const shown = n => n.getClientRects().length > 0 || n.style.visibility === 'hidden';
  const isText = n => !n.querySelector('div') && /\S/.test(n.textContent || '');

  // 스마트 애니메이트: 같은 이름 요소는 자리·크기·투명도·색을 이어서, 새 요소는 살짝 떠오르며, 사라지는 요소는 먼저 흐려짐.
  // 글이 바뀌는 곳은 겹치지 않게(나간 글이 먼저 사라지고 새 글이 들어옴 — 온라인전시 ① 영상 피드백)
  async function smart(oldEl, newEl, dur, ease) {
    const k = zk(newEl), sa = DW * (vh() / Z);
    const oldMap = new Map();
    oldEl.querySelectorAll('[data-n]').forEach(n => { if (!shown(n) || n.closest('[hidden]')) return; const key = relPath(n, oldEl); if (!oldMap.has(key)) oldMap.set(key, n); });
    const snap = new Map();
    oldMap.forEach((n, key) => { const cs = getComputedStyle(n); snap.set(key, { n, st: Object.fromEntries(STYLE_KEYS.map(p => [p, n.style[p]])), abs: n.style.position === 'absolute', op: +cs.opacity, bc: cs.backgroundColor, bg: [cs.backgroundImage, cs.backgroundSize, cs.backgroundPosition, cs.backgroundRepeat], r: n.getBoundingClientRect() }); });
    const used = new Set(), jobs = [], state = new Map(), movers = [], pending = [];
    // 짝지은 요소의 바탕 그림이 다르면(구운 유리 카드·사진) 이전 그림을 위에 얹어 천천히 지움 — 갑자기 바뀌지 않게
    const bgFade = (n, o) => {
      const cs = getComputedStyle(n);
      if (!/url\(/.test(o.bg[0]) || o.bg[0] === cs.backgroundImage) return;
      const c = document.createElement('div');
      c.style.cssText = `position:absolute;inset:0;border-radius:inherit;pointer-events:none;background-image:${o.bg[0]};background-size:${o.bg[1]};background-position:${o.bg[2]};background-repeat:${o.bg[3]}`;
      n.insertBefore(c, n.firstChild);
      jobs.push(anim(c, [{ opacity: 1 }, { opacity: 0 }], dur, ease).then(() => c.remove()));
    };
    const oldBg = oldEl.style.background, newBg = newEl.style.background;
    newEl.style.background = 'transparent';
    if (oldBg !== newBg) {
      const u = document.createElement('div');
      u.className = 'smbg'; u.style.cssText = `position:absolute;inset:0;background:${newBg};pointer-events:none`;
      newEl.insertBefore(u, newEl.firstChild);
      jobs.push(anim(u, [{ opacity: 0 }, { opacity: 1 }], dur, ease));
    }
    const fadeIn = (n, no, big) => {
      if (isText(n)) return anim(n, [{ opacity: 0, translate: '0 8px' }, { opacity: no, translate: '0 0' }], Math.round(dur * .7), EASE_SOFT, { delay: Math.round(dur * .35) });
      if (big) return anim(n, [{ opacity: 0 }, { opacity: no }], dur, ease);
      return anim(n, [{ opacity: 0, translate: '0 14px' }, { opacity: no, translate: '0 0' }], Math.round(dur * 1.1), EASE_SOFT, { delay: Math.round(dur * .15) });
    };
    for (const n of newEl.querySelectorAll('[data-n]')) {
      if (!shown(n) || n.closest('[hidden]') || n.closest('[data-motion]')) continue;
      let anc = null;
      for (let p = n.parentElement; p && p !== newEl; p = p.parentElement) { const s = state.get(p); if (s === 'fade' || s === 'move') { anc = s; break; } }
      if (anc === 'fade') continue;
      const key = relPath(n, newEl), o = used.has(key) ? null : snap.get(key);
      const no = +getComputedStyle(n).opacity;
      if (!o) {
        if (anc === 'move') continue;
        state.set(n, 'fade');
        if (no > 0.001) pending.push([n, no]);   // 움직이는 시트 위에 놓인 새 요소면 시트와 함께, 아니면 나타남(아래에서 정함)
        continue;
      }
      used.add(key); o.n._matched = true;
      bgFade(n, o);
      const textSwap = isText(n) && Math.abs(o.op - no) > .5;   // 글이 나타나거나 사라짐 → 겹치지 않게 시간을 나눔
      const opKF = (a, b) => textSwap ? (b < a ? [{ opacity: a, offset: 0 }, { opacity: b, offset: .4 }, { opacity: b, offset: 1 }] : [{ opacity: a, offset: 0 }, { opacity: a, offset: .4 }, { opacity: b, offset: 1 }]) : null;
      if (anc === 'move') {   // 부모가 움직이는 중: 투명도만
        if (Math.abs(o.op - no) > .01) jobs.push(anim(n, opKF(o.op, no) || [{ opacity: o.op }, { opacity: no }], dur, ease));
        continue;
      }
      if (o.abs && n.style.position === 'absolute') {
        const from = {}, to = {};
        STYLE_KEYS.forEach(p => { if (o.st[p] !== n.style[p] && (o.st[p] || n.style[p])) { from[p] = o.st[p] || (p === 'transform' ? 'none' : '0px'); to[p] = n.style[p] || (p === 'transform' ? 'none' : '0px'); } });
        const nbc = getComputedStyle(n).backgroundColor;
        if (o.bc !== nbc && !/rgba\(0, 0, 0, 0\)/.test(o.bc + nbc)) { from.backgroundColor = o.bc; to.backgroundColor = nbc; }
        const kf = Object.keys(from).length ? [from, to] : null;
        if (kf) { const b = n.getBoundingClientRect(); state.set(n, 'style'); jobs.push(anim(n, kf, dur, ease)); movers.push({ n, a: o.r, b }); }
        if (Math.abs(o.op - no) > .01) jobs.push(anim(n, opKF(o.op, no) || [{ opacity: o.op }, { opacity: no }], dur, ease, { composite: 'replace' }));
        continue;
      }
      const b = n.getBoundingClientRect(), a = o.r;
      const dx = (a.left - b.left) / k, dy = (a.top - b.top) / k, sx = b.width ? a.width / b.width : 1, sy = b.height ? a.height / b.height : 1;
      if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01 && Math.abs(o.op - no) < .01) continue;
      state.set(n, 'move');
      jobs.push(anim(n, [{ translate: `${dx}px ${dy}px`, scale: `${sx} ${sy}`, transformOrigin: '0 0', opacity: o.op }, { translate: '0 0', scale: '1 1', transformOrigin: '0 0', opacity: no }], dur, ease));
      movers.push({ n, a: o.r, b });   // b = 움직이기 전에 잰 도착 자리
    }
    // 바텀시트: 시트 위에 놓인 새 요소(시트 버튼 등)는 시트와 같이 올라옴(제자리에서 반투명하게 겹쳐 나타나지 않게)
    for (const [n, no] of pending) {
      const r = n.getBoundingClientRect();
      const m = movers.find(({ n: m, a, b }) => {
        if (m.contains(n) || n.contains(m)) return false;
        const dy = a.top - b.top;
        return Math.abs(dy) > 40 && b.width * b.height > r.width * r.height &&
          r.left >= b.left - 2 && r.right <= b.right + 2 && r.top >= b.top - 2 && r.bottom <= b.bottom + 2;
      });
      if (m) {
        const b = m.b;
        jobs.push(anim(n, [{ translate: `${(m.a.left - b.left) / k}px ${(m.a.top - b.top) / k}px` }, { translate: '0 0' }], dur, ease));
        continue;
      }
      jobs.push(fadeIn(n, no, (r.width * r.height) / (k * k) > sa * .6));
    }
    // 이어지는 영상(로고 빛)은 옮겨 끼움 — 이전 자리는 아래에서 숨김
    carryVideos(oldEl, newEl, true);
    // 이전 화면: 짝이 있는 요소는 숨기고(새 요소가 그 자리에서 움직임), 짝 없는 요소는 먼저 흐려짐
    for (const o of oldEl.querySelectorAll('[data-n]')) {
      if (o._matched) { o.style.visibility = 'hidden'; continue; }
      let p = o.parentElement, top = true;
      for (; p && p !== oldEl; p = p.parentElement) if (p.dataset && p.dataset.n !== undefined && !p._matched) { top = false; break; }
      if (!top || !shown(o)) continue;
      o.style.visibility = 'visible';
      jobs.push(anim(o, [{ opacity: getComputedStyle(o).opacity }, { opacity: 0 }], Math.round(dur * .45), 'ease-out'));
    }
    oldEl.style.background = oldBg;
    await Promise.all(jobs);
    const u = newEl.querySelector(':scope > .smbg'); if (u) u.remove();
    newEl.style.background = '';
  }

  // 진행 바: 새로 채워지는 칸만 왼쪽부터 천천히 차오름
  function progressAnim(oldEl, newEl) {
    const op = oldEl.querySelector('[data-prog]'), np = newEl.querySelector('[data-prog]');
    if (!op || !np) return;
    const segs = p => { const track = p.querySelector(':scope > div'); return track ? [...track.children] : []; };
    const os = segs(op), ns = segs(np);
    ns.forEach((seg, i) => {
      const o = os[i]; if (!o) return;
      const ob = getComputedStyle(o).backgroundImage, nb = getComputedStyle(seg).backgroundImage;
      if (ob === nb) return;
      const keep = seg.style.background;
      seg.style.background = `${nb} left center/0% 100% no-repeat, ${ob}`;
      const a = seg.animate([{ backgroundSize: '0% 100%, 100% 100%' }, { backgroundSize: '100% 100%, 100% 100%' }], { duration: 520, easing: EASE_INOUT, delay: 80, fill: 'backwards' });
      a.onfinish = () => { seg.style.background = keep; };
    });
    const nums = np.querySelector(':scope > div:last-child');
    if (nums) nums.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
  }

  // 머리(진행 바)·하단 버튼은 제자리, 가운데 내용만 잔잔하게 바뀜
  async function keepTransition(oldEl, newEl, back) {
    const keepHdr = has(oldEl, 'hdr') && has(newEl, 'hdr');
    const keepCta = has(oldEl, 'cta') && has(newEl, 'cta');
    const isKeep = el => (keepHdr && el.dataset.keep === 'hdr') || (keepCta && el.dataset.keep === 'cta');
    oldEl.style.zIndex = 1; newEl.style.zIndex = 2;
    newEl.style.background = 'transparent';
    const op = parts(oldEl), np = parts(newEl);
    op.filter(isKeep).forEach(el => { el.style.visibility = 'hidden'; });
    const d = back ? -1 : 1;
    const jobs = [];
    np.filter(el => !isKeep(el)).forEach(el => jobs.push(anim(el, [{ opacity: 0, translate: `${16 * d}px 0` }, { opacity: 1, translate: '0 0' }], 380, EASE_SOFT, { delay: 90 })));
    op.filter(el => !isKeep(el)).forEach(el => jobs.push(anim(el, [{ opacity: 1 }, { opacity: 0 }], 180, 'ease-out')));
    if (keepHdr) progressAnim(oldEl, newEl);
    await Promise.all(jobs);
    newEl.style.background = '';
    newEl.style.zIndex = ''; oldEl.style.zIndex = '';
  }

  async function transition(oldEl, newEl, tr) {
    if (NOANIM) return;
    const type = tr ? tr.type : 'INSTANT';
    const back = !!(tr && tr._back);
    const W = DW, H = vh() / Z;
    if ((type === 'PUSH' || type === 'SLIDE_IN' || type === 'SLIDE_OUT') && has(oldEl, 'hdr') && has(newEl, 'hdr'))
      return keepTransition(oldEl, newEl, back || (tr.direction === 'RIGHT'));
    const d = tr && tr.direction ? VEC[tr.direction] : [-1, 0];
    const into = k => `${-d[0] * W * k}px ${-d[1] * H * k}px`;
    const away = k => `${d[0] * W * k}px ${d[1] * H * k}px`;
    switch (type) {
      case 'OUT_IN': {   // 이전 화면이 먼저 사라지고 새 화면 내용이 뒤이어 들어옴(겹치지 않게) — 새 화면 등장은 MOTION이 맡음
        app.insertBefore(newEl, oldEl);
        await anim(oldEl, [{ opacity: 1 }, { opacity: 0 }], tr.ms || 280, EASE_INOUT); break;
      }
      case 'DISSOLVE': {
        const ms = tr.ms || msOf(tr, .3);
        await anim(newEl, [{ opacity: 0 }, { opacity: 1 }], ms, tr.ease || figEase(tr.easing, ms / 1000)); break;
      }
      case 'PUSH': {
        if (d[1] === 0) {
          await Promise.all([
            anim(newEl, [{ translate: into(1) }, { translate: '0 0' }], 460, EASE_IOS),
            anim(oldEl, [{ translate: '0 0', filter: 'brightness(1)' }, { translate: away(.25), filter: 'brightness(.95)' }], 460, EASE_IOS)]);
        } else {
          await Promise.all([anim(newEl, [{ translate: into(1) }, { translate: '0 0' }], 480, EASE_IOS), anim(oldEl, [{ translate: '0 0' }, { translate: away(1) }], 480, EASE_IOS)]);
        }
        break;
      }
      case 'MOVE_IN':
        await Promise.all([anim(newEl, [{ translate: into(1) }, { translate: '0 0' }], 480, EASE_IOS), anim(oldEl, [{ filter: 'brightness(1)' }, { filter: 'brightness(.95)' }], 480, EASE_IOS)]); break;
      case 'MOVE_OUT':
        app.insertBefore(newEl, oldEl);
        await Promise.all([anim(oldEl, [{ translate: '0 0' }, { translate: away(1) }], 420, EASE_IOS), anim(newEl, [{ filter: 'brightness(.95)' }, { filter: 'brightness(1)' }], 420, EASE_IOS)]); break;
      case 'SLIDE_IN':
        await Promise.all([anim(newEl, [{ translate: into(1) }, { translate: '0 0' }], 460, EASE_IOS), anim(oldEl, [{ translate: '0 0' }, { translate: away(.25) }], 460, EASE_IOS)]); break;
      case 'SLIDE_OUT':
        app.insertBefore(newEl, oldEl);
        await Promise.all([anim(oldEl, [{ translate: '0 0' }, { translate: away(1) }], 420, EASE_IOS), anim(newEl, [{ translate: into(.25) }, { translate: '0 0' }], 420, EASE_IOS)]); break;
      case 'SMART_ANIMATE':
      case 'SCROLL_ANIMATE': {
        const ms = msOf(tr, .4);
        await smart(oldEl, newEl, ms, figEase(tr.easing, ms / 1000)); break;
      }
      default: break;
    }
  }

  // ---------- 화면마다 더한 모션(Figma에 없는 등장 연출, 잔잔하게) ----------
  // 이름은 Figma 레이어 이름. 화면 이름이 바뀌면 여기도 같이 바꿀 것.
  const q = (root, path) => {   // 'A>B' = A 안의 B(이름)
    let els = [root];
    for (const nm of path.split('>')) els = els.flatMap(e => [...e.querySelectorAll(`[data-n="${CSS.escape(nm)}"]`)]);
    return els.filter(e => !e.closest('[hidden]'));
  };
  const rise = (el, delay, dist = 12, dur = 520) => el.animate([{ opacity: 0, translate: `0 ${dist}px` }, { opacity: 1, translate: '0 0' }], { duration: dur, delay, easing: EASE_SOFT, fill: 'backwards' });
  function typeIn(el, delay) {   // 말한 게 입력되듯 한 글자씩(0.1초 간격, 띄어쓰기 0.08초, 글자마다 0.09초에 또렷)
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const texts = []; while (walker.nextNode()) texts.push(walker.currentNode);
    let t = delay;
    texts.forEach(tn => {
      const frag = document.createDocumentFragment();
      for (const ch of tn.textContent) {
        const sp = document.createElement('span'); sp.textContent = ch;
        frag.appendChild(sp);
        sp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90, delay: t, easing: 'ease-out', fill: 'backwards' });
        t += ch === ' ' ? 80 : 100;
      }
      tn.replaceWith(frag);
    });
  }
  // 홈 첫 등장(랜딩 결과에서 넘어올 때만): ① 영상처럼 문장 → 심볼 → 자원 카드 → 카드 줄 → 하단 탭 차례로
  // 홈 심볼: Figma 기본 변형(조각 셋)이 0.8초 뒤 한 조각으로 줄었다 다시 그려지는 대신 처음부터 완성된 로고(마지막 변형)로
  // — 온라인전시 ① 영상 피드백 '원래 로고 형태 그대로', 로고는 랜딩에서 이미 그려짐
  function settleLogo(el) {
    const groups = new Map();
    el.querySelectorAll('[data-vset][data-n="logo_animated"]').forEach(v => { const k = v.dataset.vset; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(v); });
    groups.forEach(vs => {
      const last = vs[vs.length - 1], cur = vs.find(v => !v.hidden);
      if (!cur || cur === last) return;
      cur.hidden = true; last.hidden = false;
      carryVideos(cur, last, true);
      last.querySelectorAll('video.fv').forEach(v => { if (!v.closest('[hidden]')) armVideo(v); });
    });
    updateMasks(el);
  }
  const homeIn = (el) => {
    settleLogo(el);
    if (!/^0[1-6] /.test(nameOf(fromId)) && fromId !== FIRST) return;   // 랜딩 결과·스플래시에서 올 때
    const B = 220;   // 앞 화면이 사라진 뒤(랜딩 OUT_IN 280ms · 스플래시 디졸브 400ms)부터
    const step = [
      [['오늘의 한 문장'], 120, 10],
      [[(e => e.dataset.n !== '오늘의 한 문장' && isText(e))], 170, 10],
      [['COMMA 메인 심볼 (랜딩)', '내 프로필'], 300, 8],
      [['오늘의 회복 자원'], 430, 14],
      [['회복 탐색 머리', '회복 제안 (옆으로 넘겨요)'], 540, 16],
      [['모듈 줄'], 640, 16],
    ];
    const top = [...bodyOf(el).querySelectorAll(':scope > .scroller > .scr-in > *')];
    step.forEach(([sel, delay, dist]) => top.filter(e => sel.some(x => typeof x === 'function' ? x(e) : e.dataset.n === x)).forEach(e => { e.dataset.motion = 'home'; rise(e, B + delay, dist, 560); }));
    bodyOf(el).querySelectorAll(':scope > .fixed > *').forEach(e => { if (e.style.bottom !== '' || e.dataset.n === '하단 탭') rise(e, B + 720, 18, 560); });
  };
  const MOTION = {
    '07 홈 · 오늘 (조금 지침)': homeIn,
    '08 홈 · 여유가 있는 날 (안정)': homeIn,
    '09 홈 · 에너지가 낮은 날 (회복 우선)': homeIn,
    '10 홈 · 사람이 부족한 날 (쉬어갈 필요)': homeIn,
    // 스플래시: 아래 빛이 천천히 떠오르고 → 로고 → 글자 순서로 잔잔하게
    '스플래시': (el) => {
      q(el, 'Ellipse 7571').forEach(e => e.animate([{ opacity: 0, translate: '0 90px' }, { opacity: 1, translate: '0 0' }], { duration: 1100, easing: EASE_SOFT, fill: 'backwards' }));
      q(el, 'LOGO_확정>Frame 2147235339').forEach(e => e.animate([{ opacity: 0, scale: '.94' }, { opacity: 1, scale: '1' }], { duration: 700, delay: 200, easing: EASE_SOFT, fill: 'backwards' }));
      q(el, 'LOGO_확정>Group 2147230313').forEach(e => rise(e, 480, 8, 520));
      return 'own';
    },
    // 대답: 말한 게 입력되듯 한 글자씩
    '03 랜딩 · 대답과 공감': (el) => { q(el, '상당히 좋아.').forEach(e => { e.dataset.motion = 'type'; typeIn(e, 260); }); },
    // 네 가지 자원 타일: 하나씩 차례로 떠오름(정서 → 신체 → 관계 → 여가)
    '05 랜딩 · 네 가지 회복 자원': (el) => { ['정서 자원', '신체 자원', '관계 자원', '여가 자원'].forEach((nm, i) => q(el, nm).slice(0, 1).forEach(e => { e.dataset.motion = 'stagger'; rise(e, 180 + i * 90, 16, 560); })); },
    // 결과 카드: 아이콘 → 자원 이름 → 문장 → 업데이트 → 버튼 순서로
    '06 랜딩 · 오늘의 결과': (el) => {
      const card = q(el, '신체 자원').find(e => e.getBoundingClientRect().width > 300 * zr());
      if (!card) return;
      card.dataset.motion = 'card';
      rise(card, 120, 18, 600);
      const inner = [...card.querySelectorAll('[data-n]')].filter(n => isText(n) || /btn|Button|자원_/.test(n.dataset.n));
      inner.forEach((n, i) => rise(n, 320 + i * 70, 8, 460));
    },
  };
  function applyMotion(id, el) { const f = MOTION[nameOf(id)]; return (f && !NOANIM) ? f(el) : null; }

  let timers = [];
  function clearTimers() { timers.forEach(clearTimeout); timers = []; vtimers.forEach(clearTimeout); vtimers = []; }
  async function show(id, tr, push = true) {
    if (FB) id = FB.route(id) || id;
    if (!S[id]) { console.warn('화면 없음', id); return; }
    if (busy) return;
    busy = true;
    clearTimers();
    const el = build(id);
    applyBindings(el, false);
    app.appendChild(el);
    if (FB) FB.patch(id, el, curId);   // 12-05 피드백: 웹에서만 고치는 부분(fb.js)
    adaptHeight(el);
    const old = cur;
    // 새 화면을 두 장면 동안 숨긴 채 미리 그려 둠 → 전환 첫 장면이 빠지며 한 번에 크게 움직이는(튀는) 것 방지
    if (old && !NOANIM) { el.style.visibility = 'hidden'; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); el.style.visibility = ''; }
    if (!old) setBg(S[id].bg);   // 위·아래(바탕·테마) 색은 화면이 다 바뀐 뒤에 — 전환 중에 미리 바뀌면 위·아래 끝 색만 먼저 튐
    if (old && old !== el) carryVariants(old, el);
    updateMasks(el);
    el.querySelectorAll('video.fv').forEach(v => { if (!v.closest('[hidden]')) playVideo(v); });
    fromId = old ? old.dataset.sid : null;
    applyMotion(id, el);
    if (old && old !== el) {
      if (!(tr && (tr.type === 'SMART_ANIMATE' || tr.type === 'SCROLL_ANIMATE'))) carryVideos(old, el, false);
      app.classList.add('tx');   // 넘기는 동안 유리 흐림 끔(style.css) — 사라지는 화면의 어두운 막을 흐림이 비춰 내비 버튼이 잠깐 어두워지던 것(12-05 피드백)
      try { await transition(old, el, tr); } catch (err) { console.warn(err); }
      app.classList.remove('tx');
      old.remove();
      setBg(S[id].bg);
    }
    el.getAnimations({ subtree: true }).forEach(a => { try { if (a.effect && a.effect.getTiming().fill === 'both') a.cancel(); } catch (e) { /* noop */ } });
    // 바로 전 화면으로 다시 가는 이동(시트 닫기 등)은 기록에 쌓지 않고 되돌림 → 뒤로 가기에 닫은 시트가 다시 나오지 않게
    if (push && curId) { if (hist.length && hist[hist.length - 1].id === id) hist.pop(); else hist.push({ id: curId, tr }); }
    cur = el; curId = id; busy = false;
    if (FB) FB.enter(id, el);
    if (DEV) { const p = new URLSearchParams(location.search); p.set('s', id); p.delete('clicks'); history.replaceState(null, '', location.pathname + '?' + p.toString()); }
    if (!STILL) (IX[id] || []).forEach(it => { if (it.trigger && it.trigger.type === 'AFTER_TIMEOUT') timers.push(setTimeout(() => run(it.actions, el), (it.trigger.timeout || 0) * 1000)); });
    visibleV(el).forEach(v => { if (v._vt) return; if (v._carried) { armVariant(v, v._remain); } else armVariant(v); });
  }
  function back() {
    const h = hist.pop();
    if (!h) return;
    return show(h.id, reverseTr(h.tr) || { type: 'PUSH', direction: 'RIGHT', _back: true }, false);
  }
  // 기록에서 특정 화면까지 한 번에 돌아감(없으면 그 화면으로 뒤로 넘김)
  function backTo(id, trO) {
    let i = hist.length - 1;
    while (i >= 0 && hist[i].id !== id) i--;
    if (i < 0) return show(id, trO || { type: 'PUSH', direction: 'RIGHT', _back: true }, false);
    const h = hist[i]; hist.length = i;
    return show(id, trO || reverseTr(h.tr) || { type: 'PUSH', direction: 'RIGHT', _back: true }, false);
  }
  // 뒤로 가되 팝업·시트 화면은 건너뜀
  function backSkip(skip, trO) {
    let h = hist.pop();
    while (h && skip.includes(h.id)) h = hist.pop();
    if (!h) return;
    return show(h.id, trO || reverseTr(h.tr) || { type: 'PUSH', direction: 'RIGHT', _back: true }, false);
  }

  // ---------- 동작 실행 ----------
  async function run(actions, el) {
    for (const a of actions || []) {
      if (!a) continue;
      if (a.type === 'WEB') { const r = await a.fn(el); if (r) return true; continue; }   // fb.js가 덧씌운 웹 전용 동작
      if (a.type === 'SET_VARIABLE') { vars[a.variableId] = evalData(a.variableValue); continue; }
      if (a.type === 'CONDITIONAL') {
        for (const b of a.conditionalBlocks || []) {
          if (!b.condition || evalData(b.condition)) { const stop = await run(b.actions, el); if (stop) return true; break; }
        }
        continue;
      }
      if (a.type === 'BACK' || a.type === 'CLOSE') { applyBindings(cur, true); await back(); return true; }
      if (a.type === 'NODE') {
        if (a.navigation === 'CHANGE_TO') { if (el && a.destinationId) changeTo(el, a.destinationId, a.transition); continue; }
        if (a.navigation === 'NAVIGATE' || a.navigation === 'SWAP') {
          if (a.destinationId && S[a.destinationId]) { applyBindings(cur, true); await show(a.destinationId, a.transition); return true; }
          continue;
        }
        if (a.navigation === 'SCROLL_TO' && a.destinationId) {
          const t = cur && cur.querySelector(`[data-id="${CSS.escape(a.destinationId)}"]`);
          if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
          continue;
        }
        if (a.navigation === 'OVERLAY' && a.destinationId && S[a.destinationId]) { await show(a.destinationId, a.transition || { type: 'DISSOLVE', duration: .2 }); return true; }
        continue;
      }
    }
    applyBindings(cur, true);
    return false;
  }

  // ---------- 누르기: 마이크로하게 (PITBOT 3차 그대로) ----------
  const INPUT_RE = /(Field|Textarea|Input|입력)/i;
  function findIx(target, kinds) {
    let n = target && target.closest ? target.closest('[data-id]') : null;
    while (n && app.contains(n)) {
      const ix = IX[n.dataset.id];
      if (ix) { const it = ix.find(i => i.trigger && kinds.includes(i.trigger.type)); if (it) return { el: n, it }; }
      n = n.parentElement ? n.parentElement.closest('[data-id]') : null;
    }
    return null;
  }
  function hasSurface(el) {
    const cs = getComputedStyle(el);
    const clear = c => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
    return !clear(cs.backgroundColor) || (cs.backgroundImage && cs.backgroundImage !== 'none') ||
      parseFloat(cs.borderTopWidth) > 0 || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) ||
      (cs.boxShadow && cs.boxShadow !== 'none');
  }
  function pressPlan(el) {
    let n = el;
    while (n && n !== app) { if (INPUT_RE.test((n.dataset && n.dataset.n) || '')) return null; n = n.parentElement; }
    const sa = vw() * vh();
    const r = el.getBoundingClientRect(), area = r.width * r.height;
    if (area > sa * .5) return null;
    let t = hasSurface(el) ? el : null;
    if (!t) {
      let ba = 0;
      for (const c of el.querySelectorAll('div')) {
        if (c.hidden) continue;
        const q2 = c.getBoundingClientRect(), a = q2.width * q2.height;
        if (a > ba && a >= area * .45 && hasSurface(c)) { t = c; ba = a; }
      }
    }
    if (!t) return { t: el, kf: [{ opacity: 1 }, { opacity: .55 }], dur: 120 };
    const q2 = t.getBoundingClientRect();
    const big = q2.width * q2.height > sa * .1 || q2.height > 120 * zr();
    const wide = q2.width > vw() * .6;
    return { t, kf: [{ scale: '1' }, { scale: big ? '.985' : wide ? '.98' : '.97' }], dur: 140 };
  }
  function pressIn(el) {
    if (NOANIM) return;
    if (el._press) { el._press.cancel(); el._press = null; }
    const p = pressPlan(el); if (!p) return;
    el._press = p.t.animate(p.kf, { duration: p.dur, easing: EASE_SOFT, fill: 'forwards' });
  }
  function pressOut(el) {
    const a = el._press; if (!a) return;
    el._press = null;
    a.playbackRate = -0.55;
    a.play();
    a.onfinish = () => a.cancel();
  }
  let down = null;
  app.addEventListener('pointerdown', (ev) => {
    idle();
    const click = findIx(ev.target, ['ON_CLICK', 'ON_PRESS']);
    const drag = (ev.target.closest && ev.target.closest('[data-scroll]')) ? null : findIx(ev.target, ['ON_DRAG', 'DRAG']);   // REST는 끌기를 'DRAG'로 줌. 가로로 넘기는 줄·시간 바퀴 위에서는 스크롤
    down = { x: ev.clientX, y: ev.clientY, click, drag, fired: false };
    if (click) pressIn(click.el);
  }, { passive: true });
  app.addEventListener('pointermove', (ev) => {
    if (!down) return;
    const dx = ev.clientX - down.x, dy = ev.clientY - down.y;
    if (down.click && Math.hypot(dx, dy) > 10) { pressOut(down.click.el); down.click = null; }
    if (down.drag && !down.fired && Math.hypot(dx, dy) > 30) { down.fired = true; if (down.click) { pressOut(down.click.el); down.click = null; } run(down.drag.it.actions, down.drag.el); }   // Figma 끌기는 방향 무관(가로로 넘기는 줄·시간 바퀴 위에서는 위 pointerdown에서 끌기 제외)
  }, { passive: true });
  // 사파리(WebKit)는 화면 배율이 1이 아닐 때(15 Pro 393폭) 스크롤 영역 안을 누르면 손가락이 닿자마자 pointercancel을 보냄 →
  // 그 뒤 손가락이 10px 안에서 0.8초 안에 떨어지면 누름으로 봄(실제로 스크롤한 경우는 손가락이 움직여서 제외)
  let canc = null;
  const tapAfterCancel = (x, y) => {
    const c = canc; canc = null;
    if (!c || busy || performance.now() - c.t > 800 || Math.hypot(x - c.x, y - c.y) > 10) return;
    run(c.click.it.actions, c.click.el);
  };
  app.addEventListener('pointerdown', () => { canc = null; }, { passive: true, capture: true });
  app.addEventListener('pointerup', (ev) => {
    if (!down) { if (canc) tapAfterCancel(ev.clientX, ev.clientY); return; }
    const d = down; down = null; canc = null;
    if (d.click) { pressOut(d.click.el); if (!busy) run(d.click.it.actions, d.click.el); }
  });
  app.addEventListener('pointercancel', () => {
    if (down && down.click) { pressOut(down.click.el); if (!down.fired) canc = { click: down.click, x: down.x, y: down.y, t: performance.now() }; }
    down = null;
  });
  document.addEventListener('touchmove', e => { const t = e.touches && e.touches[0]; if (canc && t && Math.hypot(t.clientX - canc.x, t.clientY - canc.y) > 10) canc = null; }, { passive: true });
  document.addEventListener('touchend', e => { const t = e.changedTouches && e.changedTouches[0]; if (canc && t) tapAfterCancel(t.clientX, t.clientY); }, { passive: true });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if ((down && down.drag) || !e.target.closest || !e.target.closest('.scroller:not(.noscroll), [data-scroll]')) e.preventDefault(); }, { passive: false });   // 끌기 대상 위에선 스크롤 대신 끌기

  // ---------- 1분 안 만지면 처음(스플래시)으로 ----------
  // 스플래시에서 저절로 넘어가는 화면(스플래시 → 07 홈)에 있으면 이미 처음이라 그대로 둠(같은 화면이 1분마다 다시 시작되지 않게)
  const START = new Set();
  for (let id = FIRST; id && !START.has(id) && S[id];) {
    START.add(id);
    const it = (IX[id] || []).find(i => i.trigger && i.trigger.type === 'AFTER_TIMEOUT' && i.actions && i.actions[0] && i.actions[0].navigation === 'NAVIGATE');
    id = it && it.actions[0].destinationId;
  }
  let idleT = null;
  function idle() {
    clearTimeout(idleT);
    if ((DEV && !qs.get('idle')) || !IDLE_ON) return;
    const ms = +qs.get('idle') || IDLE_MS;   // 개발용: ?idle=<ms>
    idleT = setTimeout(async () => {
      if (busy) { idleT = setTimeout(idle, 1000); return; }
      // 처음 화면(스플래시·07 홈)이라도 스크롤했거나 카드 줄을 넘겼으면 처음부터 다시
      const moved = cur && [...cur.querySelectorAll('.scroller, [data-scroll]')].some(e => e.scrollTop > 2 || e.scrollLeft > 2);
      if (!START.has(curId) || moved) { resetVars(); await show(FIRST, { type: 'DISSOLVE', ms: 500, ease: EASE_INOUT }, false); hist.length = 0; }
      idle();
    }, ms);
  }
  idle();
  document.addEventListener('touchstart', idle, { passive: true, capture: true });   // 스크롤만 해도 보는 중

  // ---------- 이미지·영상 미리 불러오기 ----------
  function preload() {
    const urls = new Set();
    Object.values(S).forEach(s => { (s.html + s.fixed).replace(/url\('([^']+)'\)/g, (m, u) => urls.add(u)); (s.html + s.fixed).replace(/(?:poster|data-poster)="([^"]+)"/g, (m, u) => urls.add(u)); });
    const keep = window.__pre = [];
    urls.forEach(u => { const im = new Image(); im.decoding = 'async'; im.src = u; keep.push(im); });
    const vids = new Set();
    Object.values(S).forEach(s => (s.html + s.fixed).replace(/(?:data-src|src)="(assets\/media\/[^"]+\.mp4)"/g, (m, u) => vids.add(u)));
    vids.forEach(u => { const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = u; keep.push(v); });
  }

  // ---------- 인터넷 없이도: 서비스 워커(https 주소에서만 켜짐) ----------
  if ('serviceWorker' in navigator && window.isSecureContext && !DEV && window.top === window.self) navigator.serviceWorker.register('sw.js').catch(() => {});

  // ---------- 개발용 ----------
  if (qs.get('hot')) document.body.classList.add('showhot');
  // (12-04 사용자 요청으로 진단 창 ?diag=1 은 없앰 — 실기기 값은 받아 둠: 15 Pro 사파리 inner 393×695, safe 0/0)
  if (qs.get('list')) {
    const box = document.createElement('div'); box.id = 'devlist';
    box.innerHTML = ORDER.map(id => `<a href="?dev=1&s=${encodeURIComponent(id)}">${S[id].name}</a>`).join('');
    document.body.appendChild(box);
  }
  window.__proto = { show, vars, run, S, IX, fb: FB, figEase, updateMasks, get cur() { return curId; }, get busy() { return busy; }, get hist() { return hist.map(h => h.id || h); } };
  if (qs.get('clicks')) {
    const list = qs.get('clicks').split(',');
    let i = 0;
    const step = () => {
      if (i >= list.length) return;
      const id = list[i++];
      const el = cur && cur.querySelector(`[data-id="${CSS.escape(id)}"]:not([hidden])`);
      const ix = IX[id] && IX[id].find(x => x.trigger && x.trigger.type === 'ON_CLICK');
      if (el && ix) run(ix.actions, el); else console.warn('못 누름', id);
      setTimeout(step, 1400);
    };
    setTimeout(step, 600);
  }

  const start = () => {
    const s = qs.get('s');
    show(s && S[s] ? s : FIRST, null, false);
    setTimeout(preload, 300);
  };
  if (document.fonts) document.fonts.ready.then(start); else start();
})();
