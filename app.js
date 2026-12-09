/* ==========================================================
   メタル脳 — オパビのイヤホン帳 / app.js
   依存なし（Vanilla JS）。データは data/models.js・data/wishlist.js
   ========================================================== */
(function () {
  'use strict';

  // ---------- 定義 ----------
  const RANKS = [
    { key: 'S',  label: 'S',    desc: '鳥肌が立つレベル。末永く付き合う別格の主力', view: 'srow' },
    { key: 'A',  label: 'A',    desc: 'その役割の主力。同じ役割でも得意分野が違えば、複数いることも', view: 'card' },
    { key: 'BP', label: 'B+',   desc: 'ヘビロテではないが、すぐ手が届く位置', view: 'card' },
    { key: 'B',  label: 'B',    desc: '良好。出番は少なめ', view: 'ledger' },
    { key: 'BM', label: 'B-',   desc: '良好だが、手持ちの他の子で足りている', view: 'ledger' },
    { key: 'C',  label: 'C',    desc: '聴けるが、あえて選ぶ理由がない', view: 'mini' },
    { key: 'D',  label: 'D',    desc: '好みから明確に外れる', view: 'mini' },
    { key: 'X',  label: '評価外', desc: '装着感が合わず、音を評価できない', view: 'mini' }
  ];
  const ROLES = {
    power:      { label: '圧', desc: '圧力・量感' },
    edge:       { label: '鋭', desc: '速さ・輪郭' },
    atmosphere: { label: '響', desc: '残響・空間' }
  };
  const ROLE_ORDER = ['power', 'edge', 'atmosphere']; // 圧 → 鋭 → 響（絞り込みの並び・トップの色見本と同じ）
  const HERO = ['power', 'edge', 'atmosphere', 'none'];
  const TONE = [['low', 'リズム隊', 'power', 'ドラム・ベース'], ['mid', '上モノ', 'none', 'ギター・ヴォーカル・シンセ'], ['stage', '空間', 'atmosphere', '定位・広さ・残響']];
  const SONG_COLORS = ['power', 'edge', 'none', 'atmosphere'];
  const MAKER_TOP = 8;

  // ---------- データ整形 ----------
  // ランク順に並べたうえで、同じランクの中に順位は付けない。公開済み → 準備中、その中は機種名のアルファベット順で自動で並べる
  const rankIdx = m => RANKS.findIndex(r => r.key === m.rank);
  MODELS.sort((a, b) => rankIdx(a) - rankIdx(b) || (a.pending ? 1 : 0) - (b.pending ? 1 : 0)
    || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  const byId = Object.fromEntries(MODELS.map(m => [m.id, m]));
  const rankOf = k => RANKS.find(r => r.key === k);
  const roleOf = m => (m.axis || []).slice(0, 2); // 役割は最大2つ（主→副）
  // B-・C・D・評価外は詳細を作らない（一覧の一言で完結）。B は簡易版の詳細、B+ 以上はフルの詳細
  const NO_DETAIL = ['BM', 'C', 'D', 'X'];
  const LIGHT_DETAIL = ['B'];
  // 音の印象（tone）は表示しない（好き・気になると内容が重なるため）。データは残しているので、true に戻せば再表示できる
  const SHOW_TONE = false;
  // 検証ログ（log）も表示しない（評価の根拠は「比べるなら」と曲の聴きどころに移したため）。データは残している
  const SHOW_LOG = false;
  // バンド紹介の辞書（data/artists.js）。読み込まれていなければ空として扱う
  const ARTIST_NOTE = typeof ARTISTS === 'object' ? ARTISTS : {};
  // プレビュー（アーティファクト）でだけ、B+ 以上の下書き（pending）も詳細を開ける。公開用の index.html では開かない
  const SHOW_DRAFTS = !!window.SHOW_DRAFTS;
  const isDraftOpen = m => SHOW_DRAFTS && m.pending && ['S', 'A', 'BP'].includes(m.rank);
  const isOpenable = m => (!m.pending || isDraftOpen(m)) && !NO_DETAIL.includes(m.rank);
  const openable = MODELS.filter(isOpenable);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  // ---------- 部品 ----------
  // コラボ表記「（× 相手）」は小さく添える（機種名の見出しを重くしないため）
  function collabHtml(name) {
    const mm = String(name).match(/^(.*?)(（×[^）]*）)$/);
    return mm ? `${esc(mm[1])}<span class="collab">${esc(mm[2])}</span>` : esc(name);
  }
  // 「名前（× 相手）」を [名前, 相手] に分ける
  function splitCollab(name) {
    const mm = String(name).match(/^(.*?)（×\s*([^）]*)）$/);
    return mm ? [mm[1], mm[2]] : [String(name), ''];
  }
  // plain: コラボ表記を外す（一覧カードでは相手名をブランド行に回すため）
  function nameHtml(m, plain) {
    const [main] = roleOf(m);
    const ini = main ? `var(--${main}-t)` : 'var(--ink)';
    const rest = plain ? esc(splitCollab(m.name)[0].slice(1)) : collabHtml(m.name.slice(1));
    return `<span class="ini" style="--ini:${ini}">${esc(m.name.charAt(0))}</span>${rest}`;
  }
  // 一覧カードのブランド行。コラボ機は「ブランド × 相手」にする（名前の横に置くと役割ラベルが次の行に落ちるため）
  const brandHtml = m => { const partner = splitCollab(m.name)[1]; return esc(m.brand) + (partner ? ` × ${esc(partner)}` : ''); };
  function roleChips(m) {
    return roleOf(m).map(a => `<b class="rchip" style="background:var(--${a}-l)">${ROLES[a].label}</b>`).join('');
  }
  function photoHtml(m, kind, opts = {}) {
    const p = PHOTOS[m.id];
    const arStyle = opts.ar ? ` style="--ar:${opts.ar}"` : '';
    if (!p) return `<div class="ph"${arStyle}><div class="noimg">${esc(m.drivers)}<br>NO PHOTO</div></div>`;
    const ws = p[kind];
    const src = `img/${m.id}-${kind}-${ws[0]}.webp`;
    const srcset = ws.map(w => `img/${m.id}-${kind}-${w}.webp ${w}w`).join(', ');
    let style = '';
    if (m.photoPos || m.photoZoom) {
      const o = m.photoPos || '50% 50%';
      const zoom = kind === 'card' && m.photoZoom ? `transform:scale(${m.photoZoom});transform-origin:${o}` : '';
      style = ` style="object-position:${o};${zoom}"`;
    }
    const load = opts.eager ? ' fetchpriority="high"' : ' loading="lazy"';
    // 暗い写真の補正は一覧（card）だけ。詳細（full）は拡大表示と明るさを揃えるため元のまま
    const lift = kind !== 'card' ? '' : p.lum < 0.15 ? ' class="lift-strong"' : p.lum < 0.3 ? ' class="lift-soft"' : '';
    return `<div class="ph"${arStyle}><img src="${src}" srcset="${srcset}" sizes="${opts.sizes || '(max-width:720px) 50vw, 360px'}" alt="${esc(m.brand + ' ' + m.name)}"${lift}${load} decoding="async"${style}></div>`;
  }
  function matHtml(m, kind, opts = {}) {
    const pend = m.pending && kind !== 'full'; // 詳細（下書きプレビュー）では準備中の見た目にしない
    const [main, sub] = roleOf(m);
    const cls = ['mat'];
    if (opts.sm) cls.push('mat--sm');
    if (opts.dots && !pend) cls.push('mat--dots');
    if (sub && !pend) cls.push('has-sub');
    const vars = [];
    if (main && !pend) vars.push(`--main-c:var(--${main})`);
    else if (!pend) vars.push('--main-c:var(--none)');
    if (sub) vars.push(`--sub-c:var(--${sub})`);
    const badge = pend ? '<span class="badge">準備中</span>' : '';
    return `<div class="${cls.join(' ')}" style="${vars.join(';')}"><div class="mat__inner">${badge}${photoHtml(m, kind, opts)}</div></div>`;
  }
  const wrapLink = (m, cls, inner) => isOpenable(m)
    ? `<a class="${cls}" href="#${m.id}" data-open="${m.id}">${inner}</a>`
    : `<div class="${cls}">${inner}</div>`;
  const dataAttrs = m => `data-id="${m.id}" data-brand="${esc(m.brand)}" data-axis="${(m.axis || []).join(' ')}"`;

  // ---------- 一覧の描画 ----------
  // 機種名の右に役割ラベル、ジャンルは独立した行にする（ラベルとジャンルの横並びで行がガタつかないように）
  const nameRow = m => `<div class="namerow"><h3 class="name">${nameHtml(m, true)}</h3>${roleOf(m).length ? `<span class="chips">${roleChips(m)}</span>` : ''}</div>`;
  const genreHtml = m => m.genre ? `<p class="genre">${esc(m.genre)}</p>` : '';
  function srowHtml(m) {
    const inner = `${matHtml(m, 'card', { dots: true, sizes: '(max-width:720px) 132px, 400px' })}
      <div>
        <div class="meta"><span>${brandHtml(m)}</span><span>${esc(m.drivers)}</span></div>
        ${nameRow(m)}
        <p class="catch">${esc(m.catch)}</p>
        ${m.lead ? `<p class="srow__lead">${esc(m.lead)}</p>` : ''}
        ${genreHtml(m)}
      </div>`;
    return `<article class="srow item${m.pending ? ' is-pending' : ''}" ${dataAttrs(m)}>${wrapLink(m, 'srow__link', inner)}</article>`;
  }
  function cardHtml(m) {
    const inner = `${matHtml(m, 'card', { dots: m.rank === 'A' })}
      <div class="meta"><span>${brandHtml(m)}</span><span>${esc(m.drivers)}</span></div>
      ${nameRow(m)}
      <p class="catch">${esc(m.catch || '（ひとこと未記入）')}</p>
      ${genreHtml(m)}`;
    return `<article class="card item${m.pending ? ' is-pending' : ''}" ${dataAttrs(m)}>${wrapLink(m, 'card__link', inner)}</article>`;
  }
  // カメラの印を、名前の最後（コラボ表記があればその中）にくっつけて、印だけが次の行に落ちないようにする
  function withCam(nameHtml, cam) {
    return /<\/span>$/.test(nameHtml) ? nameHtml.replace(/<\/span>$/, cam + '</span>') : `<span class="nowrap">${nameHtml}${cam}</span>`;
  }
  function lrowHtml(m) {
    // 開ける機種で写真があれば、名前の横にカメラの印（表の一覧でも、開くと写真があると伝える）
    const cam = isOpenable(m) && PHOTOS[m.id] ? '<svg class="lrow__cam" role="img" aria-label="写真あり" width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1.5 4.5h3l1.2-2h4.6l1.2 2h3v8h-13z"/><circle cx="8" cy="8.3" r="2.4"/></svg>' : '';
    // ジャンルは検索中だけ出す（何に当たったかが分かるように）
    const genre = m.genre ? `<span class="lrow__genre">${esc(m.genre)}</span>` : '';
    const inner = `<span class="lrow__name">${cam ? withCam(collabHtml(m.name), cam) : collabHtml(m.name)}</span><span class="lrow__brand">${esc(m.brand)}</span><span class="lrow__drv">${esc(m.drivers)}</span><span class="lrow__meta">${esc(m.brand)}・${esc(m.drivers)}</span><span class="lrow__catch${m.catch ? '' : ' is-empty'}">${esc(m.catch || '—')}</span>${genre}`;
    return `<li class="lrow item${m.pending ? ' is-pending' : ''}" ${dataAttrs(m)}>${wrapLink(m, 'lrow__link', inner)}</li>`;
  }
  // C・D・評価外はメーカーとドライバ構成を出す。C はひとことなし、D は合わない理由、評価外は評価できない理由をひとこと添える
  const MINI_META = ['C', 'D', 'X'];
  function miniHtml(m) {
    const meta = MINI_META.includes(m.rank) ? ` <span class="mini__meta">${esc(m.brand)}・${esc(m.drivers)}</span>` : '';
    const reason = m.rank !== 'C' && m.catch ? ` <span>— ${esc(m.catch)}</span>` : '';
    return `<li class="item" ${dataAttrs(m)}><b>${collabHtml(m.name)}</b>${meta}${reason}</li>`;
  }

  function renderTiers() {
    const html = RANKS.map(r => {
      const list = MODELS.filter(m => m.rank === r.key);
      if (!list.length) return '';
      let body = '';
      if (r.view === 'srow') body = `<div class="slist">${list.map(srowHtml).join('')}</div>`;
      else if (r.view === 'card') body = `<div class="cards">${list.map(cardHtml).join('')}</div>`;
      else if (r.view === 'ledger') body = `<ul class="ledger-list"><li class="ledger-head" aria-hidden="true"><span>MODEL</span><span>BRAND</span><span>DRIVERS</span><span>ひとこと</span></li>${list.map(lrowHtml).join('')}</ul>`;
      else body = `<ul class="mini">${list.map(miniHtml).join('')}</ul>`;
      return `<section class="tier tier--${r.key}" id="rank-${r.key}" data-rank="${r.key}" aria-labelledby="rh-${r.key}">
        <div class="wrap">
          <div class="tier__head"><h2 class="tier__rank" id="rh-${r.key}">${r.label}</h2><span class="tier__desc">${r.desc}<button type="button" class="tier__help" data-about="ranks" aria-label="ランクの意味を見る">?</button></span><span class="tier__count" data-count></span></div>
          ${body}
        </div></section>`;
    }).join('');
    $('#tiers').innerHTML = html;

    $('#rankTabs').innerHTML = RANKS.filter(r => MODELS.some(m => m.rank === r.key))
      .map(r => `<button type="button" class="ranktab${r.label.length > 2 ? ' ranktab--jp' : ''}" data-rank="${r.key}">${r.label}<span class="n" data-n></span></button>`).join('');
  }

  function renderHero() {
    renderHeroPanels();
  }
  // トップの4枚の板（役割の凡例）。写真は使わず、役割の色の板に大きな文字を刷る
  function renderHeroPanels() {
    $('#heroPanels').innerHTML = HERO.map(role => {
      const glyph = role === 'none' ? '未' : ROLES[role].label;
      const cap = role === 'none' ? '未分類' : ROLES[role].desc;
      return `<a class="panel" href="#about-roles" data-about="roles" aria-label="役割「${glyph}」（${cap}）の説明を見る"><div class="panel__type" style="--c:var(--${role})"><span class="panel__glyph" aria-hidden="true">${glyph}</span></div><span class="panel__cap">${cap}</span></a>`;
    }).join('');
  }

  // 「はじめに」を開いて、該当する説明（ランク／役割）までスクロールする。役割パネルとランクの「?」から呼ぶ
  function openAbout(target) {
    const d = $('#about');
    d.classList.remove('is-closing'); // 閉じる途中なら取り消して開いたままにする
    d.open = true;
    const h = document.getElementById('about-' + target);
    if (!h) return;
    const top = Math.max(0, Math.round(h.getBoundingClientRect().top + window.scrollY - 16));
    window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    h.focus({ preventScroll: true });
  }
  // 閉じるときは、中身がフェードアウトしてから閉じる（開くときは CSS のアニメーションで現れる）
  $('#about summary').addEventListener('click', e => {
    const d = $('#about');
    if (!d.open || reduceMotion()) return;
    e.preventDefault();
    if (d.classList.contains('is-closing')) return;
    d.classList.add('is-closing');
    setTimeout(() => { if (!d.classList.contains('is-closing')) return; d.classList.remove('is-closing'); d.open = false; }, 160);
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-about]');
    if (!t) return;
    e.preventDefault();
    openAbout(t.dataset.about);
  });

  // ---------- ほしい台帳 ----------
  function renderWish() {
    const groups = {};
    WISHLIST.forEach(w => (groups[w.brand] = groups[w.brand] || []).push(w));
    const brands = Object.keys(groups).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true }));
    const slug = b => 'wb-' + b.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    $('#brandNav').innerHTML = brands.map(b => `<button type="button" data-target="${slug(b)}">${esc(b)}<span class="n">${groups[b].length}</span></button>`).join('');
    $('#wishList').innerHTML = brands.map(b => `<section class="wgroup" id="${slug(b)}">
      <div class="wgroup__head"><h3>${esc(b)}</h3><span>${groups[b].length}機種</span></div>
      <ul>${groups[b].map(w => `<li><b>${collabHtml(w.name)}</b><span>${esc(w.drivers)}</span>${w.note ? `<p class="wnote">${esc(w.note)}</p>` : ''}</li>`).join('')}</ul></section>`).join('');
    $('#wishMeta').textContent = `${brands.length}メーカー ／ ${WISHLIST.length}機種`;
    // メーカー名の帯の高さを測って、見出しの止まる位置に使う（折り返しても隠れない）
    const nav = $('.brandnav');
    const syncNavH = () => { if (nav.offsetHeight) document.documentElement.style.setProperty('--brandnav-h', nav.offsetHeight + 'px'); };
    window.addEventListener('resize', syncNavH);
    document.addEventListener('wishshown', syncNavH);
    $('#brandNav').addEventListener('click', e => {
      const b = e.target.closest('button[data-target]');
      if (b) document.getElementById(b.dataset.target).scrollIntoView({ block: 'start' });
    });
  }

  // ---------- ランクタブ（現在地の追従） ----------
  let tabTicking = false;
  let jumpUntil = 0; // タブでジャンプ中は現在地の追従を止める（途中で下線が行き来しないように）
  function updateActiveTab() {
    tabTicking = false;
    if (Date.now() < jumpUntil) return;
    const nav = $('.ranktabs');
    const line = nav.getBoundingClientRect().bottom + 8;
    let current = null;
    $$('.tier').forEach(s => { if (!s.hidden && s.getBoundingClientRect().top <= line) current = s.dataset.rank; });
    if (!current) { const first = $$('.tier').find(s => !s.hidden); current = first && first.dataset.rank; }
    $$('.ranktab').forEach(t => {
      const on = t.dataset.rank === current;
      if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      if (on && t.scrollIntoView && t.offsetParent) {
        const list = t.parentElement;
        const l = t.offsetLeft - list.offsetLeft, r = l + t.offsetWidth;
        if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) list.scrollLeft = l - 16;
      }
    });
  }
  window.addEventListener('scroll', () => { if (!tabTicking) { tabTicking = true; requestAnimationFrame(updateActiveTab); } }, { passive: true });
  // ランクタブが横にはみ出しているかを見て、右端の「›」を出し入れする
  function updateTabMore() {
    const l = $('#rankTabs');
    $('#rankWrap').classList.toggle('has-more', l.scrollLeft + l.clientWidth < l.scrollWidth - 2);
  }
  function bindTabs() {
    $('#rankTabs').addEventListener('scroll', updateTabMore, { passive: true });
    window.addEventListener('resize', updateTabMore);
    $('#rankMore').addEventListener('click', () => {
      const l = $('#rankTabs');
      l.scrollBy({ left: Math.max(80, l.clientWidth * 0.6), behavior: 'smooth' });
    });
    updateTabMore();
    if (document.fonts) document.fonts.ready.then(updateTabMore);
    $('#rankTabs').addEventListener('click', e => {
      const t = e.target.closest('.ranktab');
      if (!t || t.disabled) return;
      const sec = document.getElementById('rank-' + t.dataset.rank);
      if (!sec) return;
      // scrollIntoView はアプリ内表示（iframe）などで効かないことがあるため、位置を計算して scrollTo で動かす
      const target = Math.max(0, Math.round(sec.getBoundingClientRect().top + window.scrollY - $('.ranktabs').offsetHeight));
      $$('.ranktab').forEach(x => { if (x === t) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
      jumpUntil = Date.now() + 900;
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' });
      // なめらかスクロールが途中で止まった・始まらなかった場合は、その位置へ直接移動する
      setTimeout(() => {
        const maxY = document.documentElement.scrollHeight - window.innerHeight;
        const reach = Math.min(target, maxY);
        if (Math.abs(window.scrollY - reach) > 4) window.scrollTo({ top: reach, behavior: 'instant' });
        jumpUntil = 0;
        // ページ末尾で目的のランクが上端まで来られない時は、押したタブを現在地のままにする
        if (target <= maxY + 4) updateActiveTab();
      }, 900);
    });
  }

  // ---------- 絞り込み ----------
  const filter = { roles: new Set(), makers: new Set() };
  let draft = { roles: new Set(), makers: new Set() };
  let makersExpanded = false;
  const makerCounts = (() => {
    const c = {};
    MODELS.forEach(m => { c[m.brand] = (c[m.brand] || 0) + 1; });
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en', { sensitivity: 'base' }));
  })();
  const matches = (m, f) =>
    (!f.roles.size || (m.axis || []).some(a => f.roles.has(a))) &&
    (!f.makers.size || f.makers.has(m.brand));
  const activeCount = f => f.roles.size + f.makers.size;
  // キーワード検索（機種名・メーカー・構成・ジャンル・バンド・キャッチを部分一致。全角半角・大小文字は区別しない）
  let query = '';
  const norm = v => String(v || '').normalize('NFKC').toLowerCase();
  const songText = m => (m.songs || []).map(s => Array.isArray(s) ? s[0] : s).join(' ');
  const hay = m => norm([m.name, m.brand, m.drivers, m.genre, m.catch, songText(m)].join(' '));
  const qmatch = m => !query || query.split(/\s+/).filter(Boolean).every(w => hay(m).includes(w));
  const visible = m => matches(m, filter) && qmatch(m);
  const narrowing = () => activeCount(filter) > 0 || !!query;

  // 件数は、もう一方の項目で選んでいる条件に合わせて数える（圧を選べば、メーカー側は「圧の中での件数」）。
  // 0件になった選択肢は薄くして押せなくする。並びがずれないよう、消さずに残す（選択中のものは外せるよう押せるまま）
  const roleCountIn = r => MODELS.filter(m => (m.axis || []).includes(r) && (!draft.makers.size || draft.makers.has(m.brand))).length;
  const makerCountIn = b => MODELS.filter(m => m.brand === b && (!draft.roles.size || (m.axis || []).some(a => draft.roles.has(a)))).length;
  const zeroAttr = (n, on) => n === 0 && !on ? ' disabled' : '';
  function renderSheet() {
    $('#roleOpts').innerHTML = ROLE_ORDER.map(r => { const n = roleCountIn(r), on = draft.roles.has(r); return `<button type="button" class="ropt" data-role="${r}" aria-pressed="${on}"${zeroAttr(n, on)} style="--c:var(--${r});--cl:var(--${r}-l)"><span class="sw" aria-hidden="true"></span>${ROLES[r].label}<span class="n">${n}</span></button>`; }).join('');
    const list = makersExpanded ? makerCounts : makerCounts.slice(0, MAKER_TOP);
    const rest = makerCounts.length - MAKER_TOP;
    $('#makerOpts').innerHTML = list.map(([b]) => { const n = makerCountIn(b), on = draft.makers.has(b); return `<button type="button" class="mopt" data-maker="${esc(b)}" aria-pressed="${on}"${zeroAttr(n, on)}>${esc(b)}<span class="n">${n}</span></button>`; }).join('') +
      (rest > 0 ? `<button type="button" class="mmore" data-more aria-expanded="${makersExpanded}">${makersExpanded ? '閉じる' : `ほか${rest}社`}</button>` : '');
    const n = MODELS.filter(m => matches(m, draft)).length;
    $('#filterApply').textContent = `${n}機種を表示`;
    $('#filterApply').disabled = n === 0;
    $('#roleNote').hidden = !draft.roles.size;
  }
  let sheetCloseTimer = 0;
  function openSheet() {
    const sh = $('#sheet');
    if (sh.classList.contains('is-closing')) { clearTimeout(sheetCloseTimer); sh.classList.remove('is-closing'); }
    draft = { roles: new Set(filter.roles), makers: new Set(filter.makers) };
    makersExpanded = [...draft.makers].some(b => makerCounts.findIndex(([x]) => x === b) >= MAKER_TOP);
    renderSheet();
    $('#sheet').hidden = false;
    lock(true);
    $('.sheet__panel').focus({ preventScroll: true });
  }
  function closeSheet() {
    const sh = $('#sheet');
    if (sh.hidden || sh.classList.contains('is-closing')) return;
    const done = () => {
      sh.classList.remove('is-closing');
      sh.hidden = true;
      if ($('#modal').hidden) lock(false);
      $('#filterBtn').focus({ preventScroll: true });
    };
    if (reduceMotion()) return done();
    // 下へ戻っていくアニメーションが終わってから非表示にする
    sh.classList.add('is-closing');
    sheetCloseTimer = setTimeout(done, 220);
  }
  function applyFilter() {
    const on = narrowing();
    $$('.tier').forEach(sec => {
      const items = $$('.item', sec);
      let vis = 0;
      items.forEach(el => {
        const ok = visible(byId[el.dataset.id]);
        el.hidden = !ok;
        if (ok) vis++;
      });
      sec.hidden = vis === 0;
      $('[data-count]', sec).textContent = on ? `${vis} ／ ${items.length}機種` : `${items.length}機種`;
      const tab = $(`.ranktab[data-rank="${sec.dataset.rank}"]`);
      if (tab) { tab.disabled = vis === 0; $('[data-n]', tab).textContent = on && vis ? vis : ''; }
    });
    const fOn = activeCount(filter) > 0;
    const badge = $('#filterBadge');
    badge.hidden = !fOn; badge.textContent = activeCount(filter);
    const bar = $('#filterBar');
    bar.hidden = !fOn;
    const hits = MODELS.filter(visible).length;
    $('#searchCount').textContent = query ? `${hits}件` : '';
    let empty = $('#emptyNote');
    if (!empty) { empty = document.createElement('p'); empty.id = 'emptyNote'; empty.className = 'empty-note wrap'; $('#tiers').after(empty); }
    empty.hidden = hits > 0;
    empty.textContent = '該当する機種が見つかりませんでした。言葉を変えるか、絞り込みを解除してください。';
    if (fOn) {
      const total = MODELS.filter(m => matches(m, filter)).length;
      bar.innerHTML = [...filter.roles].map(r => `<span class="chip chip--role" style="background:var(--${r}-l)">${ROLES[r].label}<button type="button" data-rm-role="${r}" aria-label="${ROLES[r].label}の絞り込みを解除"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M2 2l10 10M12 2L2 12"/></svg></button></span>`).join('') +
        [...filter.makers].map(b => `<span class="chip">${esc(b)}<button type="button" data-rm-maker="${esc(b)}" aria-label="${esc(b)}の絞り込みを解除"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M2 2l10 10M12 2L2 12"/></svg></button></span>`).join('') +
        `<span class="filterbar__count">で絞り込み中 ・ <b>${total}機種</b></span><button type="button" class="link-btn" data-clear>すべて表示</button>`;
    }
    updateActiveTab();
  }
  function openSearch() {
    $('.ranktabs__inner').classList.add('is-search');
    $('#searchRow').hidden = false;
    $('#searchBtn').setAttribute('aria-expanded', 'true');
    $('#searchInput').focus();
  }
  function closeSearch() {
    $('.ranktabs__inner').classList.remove('is-search');
    $('#searchRow').hidden = true;
    $('#searchBtn').setAttribute('aria-expanded', 'false');
    $('#searchInput').value = '';
    $('#tiers').style.minHeight = '';
    document.documentElement.classList.remove('is-searching');
    if (query) { query = ''; applyFilter(); }
    $('#searchBtn').focus();
  }
  function bindSearch() {
    $('#searchBtn').addEventListener('click', openSearch);
    $('#searchClose').addEventListener('click', closeSearch);
    $('#searchInput').addEventListener('input', e => {
      query = norm(e.target.value).trim();
      // 検索中は、スマホで省いているジャンルも出す（何に当たったかが分かるように）
      document.documentElement.classList.toggle('is-searching', !!query);
      applyFilter();
      // 結果が少なくてもページの高さが足りるようにして、スマホでキーボードが出ていても結果を上に寄せられるようにする
      $('#tiers').style.minHeight = query ? '100vh' : '';
      // 最初の結果が見える位置まで送る（上にある場合も、画面の外にある場合も）
      const first = query && [...document.querySelectorAll('#tiers .item')].find(el => el.offsetParent);
      if (first) {
        // ランクの見出しごと見せて、どのランクの機種かわかるようにする
        const head = first.closest('.tier') && first.closest('.tier').querySelector('.tier__head');
        const navH = $('.ranktabs').offsetHeight;
        window.scrollTo(0, Math.max(0, (head || first).getBoundingClientRect().top + window.scrollY - navH - 12));
      } else {
        const top = $('#viewOwned').getBoundingClientRect().top + window.scrollY;
        if (window.scrollY > top) window.scrollTo(0, top);
      }
    });
    $('#searchInput').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeSearch(); } if (e.key === 'Enter') e.target.blur(); });
  }
  function bindFilter() {
    $('#filterBtn').addEventListener('click', openSheet);
    $('#sheet').addEventListener('click', e => {
      if (e.target.closest('[data-close]')) return closeSheet();
      const r = e.target.closest('[data-role]');
      if (r) { toggle(draft.roles, r.dataset.role); return renderSheet(); }
      const mk = e.target.closest('[data-maker]');
      if (mk) { toggle(draft.makers, mk.dataset.maker); return renderSheet(); }
      if (e.target.closest('[data-more]')) { makersExpanded = !makersExpanded; return renderSheet(); }
    });
    $('#filterReset').addEventListener('click', () => { draft = { roles: new Set(), makers: new Set() }; renderSheet(); });
    $('#filterApply').addEventListener('click', () => {
      filter.roles = new Set(draft.roles); filter.makers = new Set(draft.makers);
      applyFilter(); closeSheet();
      $('#viewOwned').scrollIntoView({ block: 'start' });
    });
    $('#filterBar').addEventListener('click', e => {
      const r = e.target.closest('[data-rm-role]'), mk = e.target.closest('[data-rm-maker]');
      if (r) filter.roles.delete(r.dataset.rmRole);
      else if (mk) filter.makers.delete(mk.dataset.rmMaker);
      else if (e.target.closest('[data-clear]')) { filter.roles.clear(); filter.makers.clear(); }
      else return;
      applyFilter();
    });
  }
  const toggle = (set, v) => set.has(v) ? set.delete(v) : set.add(v);

  // ---------- 詳細モーダル ----------
  let lastFocus = null;
  let openedInPage = false;

  // 比べるなでは、コラボ表記（× ○○）を外した短い名前で見せる
  const shortName = n => String(n).replace(/（×[^）]*）/, '');
  function relatedHtml([id, text]) {
    const r = byId[id];
    if (r && isOpenable(r)) return `<button type="button" class="vs__item vs__item--link" data-goto="${r.id}" aria-label="${esc(r.name)}の詳細を見る：${esc(text)}"><span><b>${esc(shortName(r.name))}</b>${esc(text)}</span><svg class="vs__go" aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9h11M10 4.5L14.5 9 10 13.5"/></svg></button>`;
    return `<p class="vs__item"><b>${esc(r ? shortName(r.name) : id)}</b>${esc(text)}</p>`;
  }
  function verdictHtml(v) {
    // **語** を強調（色の影）として扱う
    return esc(v).replace(/\*\*(.+?)\*\*/g, '<em>$1</em>');
  }
  // 音の印象：キーワードの配列なら並べて、文字列なら文章で出す
  const toneBody = v => Array.isArray(v)
    ? `<ul class="tone__kw">${v.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
    : `<p>${esc(v || '')}</p>`;
  // 合う曲の速さ（1=遅い〜5=速い）。range=[合う範囲の端, 端]、best=いちばん合う段階（2つの山があるときは [2,4] のように配列）
  // テンポ5段階の BPM の目安（README と同じ）
  const TEMPO_BPM = ['–90', '90–130', '130–180', '180–230', '230–'];
  function tempoHtml(m) {
    const t = m.tempo;
    if (!t || !Array.isArray(t.range)) return '';
    const lo = Math.max(1, Math.min(t.range[0], t.range[1])), hi = Math.min(5, Math.max(t.range[0], t.range[1]));
    const bests = (Array.isArray(t.best) ? t.best : t.best ? [t.best] : []).filter(n => n >= 1 && n <= 5);
    const cells = [1, 2, 3, 4, 5].map(i => {
      const on = i >= lo && i <= hi, best = bests.includes(i);
      return `<span class="tempo__cell${on ? ' is-on' : ''}${best ? ' is-best' : ''}"></span>`;
    }).join('');
    const label = ['', '遅い', 'やや遅い', '中くらいの', 'やや速い', '速い'];
    const bestWord = bests.length > 1 ? '特に合う' : 'いちばん合う';
    const desc = `合う速さ：${label[lo].replace(/の$/, '')}〜${label[hi].replace(/の$/, '')}${bests.length ? `（${bestWord}のは${bests.map(n => label[n]).join('と')}曲）` : ''}`;
    return `<section class="dsec"><h3 class="label">合う曲の速さ</h3>
      <div class="tempo" role="img" aria-label="${desc}">
        <div class="tempo__bar">${cells}</div>
        <div class="tempo__bpm" aria-hidden="true">${TEMPO_BPM.map(x => `<span>${x}</span>`).join('')}</div>
        <div class="tempo__ends" aria-hidden="true"><span>遅い</span><span class="tempo__unit">BPMの目安</span><span>速い</span></div>
        <div class="tempo__legend" aria-hidden="true">${bests.length ? `<span><i class="lg-best"></i>${bestWord}</span>` : ''}<span><i class="lg-on"></i>合う</span></div>
      </div>${t.note ? `<p class="tempo__note">${esc(t.note)}</p>` : ''}</section>`;
  }
  // 前後の機種。絞り込み中は、絞り込んだ機種の中だけで回る（今の機種が範囲外なら全機種）
  function navList(m) {
    if (!narrowing()) return openable;
    const list = openable.filter(visible);
    return list.includes(m) ? list : openable;
  }
  function stepModel(m, dir) {
    // 端で止める（S の先頭から B の最後へ一周しないように）
    // B の簡易版は機種データの写しで描くので、同じ物かではなく id で位置を探す
    const list = navList(byId[m.id] || m), i = list.findIndex(x => x.id === m.id);
    return i < 0 ? null : list[i + dir] || null;
  }
  // 前後の機種へのリンク。番号やランクは出さず、行き先の役割を色（影と札）で伝える
  function pagerLink(t, dir) {
    if (!t) return '<span aria-hidden="true"></span>'; // 端では空けて、反対側の位置を保つ
    const [main] = roleOf(t);
    const label = dir === 'prev' ? '← 前' : '次 →';
    const chips = roleOf(t).length ? `<span class="p-roles">${roleChips(t)}</span>` : '';
    return `<a href="#${t.id}" data-goto="${t.id}" class="${dir}" style="--rc:var(--${main || 'ink'})"><span class="p-label">${label}${chips}</span><b>${nameHtml(t)}</b></a>`;
  }
  function detailHtml(m) {
    // B は簡易版：キャッチ・リード・役割・ジャンル・総評だけ。それ以外の項目はデータにあっても出さない
    if (LIGHT_DETAIL.includes(m.rank)) m = { ...m, tone: null, tempo: null, good: [], bad: [], fit: null, songs: [], related: [], setup: null, log: [] };
    const r = rankOf(m.rank);
    const [main] = roleOf(m);
    const prev = stepModel(m, -1), next = stepModel(m, 1);
    // おすすめ曲：色枠のカード。見出しの帯に曲名とアーティスト（イチオシはラベル）、本文に聞き所
    const songs = (m.songs || []).map((s, i) => {
      const [t, u, pick, note] = Array.isArray(s) ? s : [s];
      const [artist, ...rest] = String(t).split(' - ');
      const title = rest.length ? rest.join(' - ') : t;
      const by = rest.length ? artist : '';
      const ext = u ? '<span class="song__ext" aria-hidden="true">↗</span><span class="sr">（外部サイトで開く）</span>' : '';
      const inner = `<div class="song__head"><b class="song__title">${esc(title)}</b>${ext}<span class="song__row"><span class="song__by">${esc(by)}</span>${pick ? '<span class="song__pick">イチオシ</span>' : ''}</span>${by && ARTIST_NOTE[by] ? `<span class="song__about">${esc(ARTIST_NOTE[by])}</span>` : ''}</div>${note ? `<p class="song__note"><span class="song__label">聴きどころ</span>${esc(note)}</p>` : ''}`;
      return `<li class="song" style="--c:var(--${SONG_COLORS[i % 4]})">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${inner}</a>` : `<div>${inner}</div>`}</li>`;
    }).join('');
    return `
      <div class="dlg__bar">
        ${m.pending ? '<span class="dlg__draft">下書き（プレビューのみ）</span>' : ''}
        <div class="dlg__actions">
          <button type="button" class="dlg__share" data-share><svg aria-hidden="true" width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 2v10M5 6l4-4 4 4M3 10v6h12v-6"/></svg><span class="lbl">リンクをコピー</span></button>
          <button type="button" class="dlg__close" data-close-modal><svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 2l10 10M12 2L2 12"/></svg><span class="lbl">閉じる</span><span class="lbl-sp">一覧へ</span></button>
        </div>
      </div>

      <section class="dlg__hero${PHOTOS[m.id] ? '' : ' dlg__hero--nophoto'}">
        ${PHOTOS[m.id] ? `<div class="dlg__photo" data-zoom>${matHtml(m, 'full', { dots: true, eager: true, sizes: '(max-width:720px) 100vw, 600px' })}
          <button type="button" class="zoom-btn" data-zoom aria-label="写真を拡大して表示"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M9.5 2H14v4.5M14 2l-5 5M6.5 14H2V9.5M2 14l5-5"/></svg><span>拡大</span></button></div>` : ''}
        <div class="dlg__info">
          <div class="dlg__rankrow">
            <div class="dlg__rank${m.rank === 'S' ? ' is-S' : ''}${r.label.length > 2 ? ' is-sm' : ''}" style="--rk:var(--${main || 'none'})">${r.label}</div>
            <div class="dlg__spec">${esc(m.brand)}<br>${esc(m.drivers)}${roleOf(m).length ? `<span class="chips">${roleChips(m)}</span>` : ''}</div>
          </div>
          <h2 class="name dlg__name" id="dlgTitle">${nameHtml(m)}</h2>
          <p class="dlg__catch">${esc(m.catch)}</p>
          ${m.lead ? `<p class="dlg__lead">${esc(m.lead)}</p>` : ''}
          ${m.genre ? `<p class="genre dlg__genre"><span class="dlg__genre-label">この子でよく聴くジャンル</span>${esc(m.genre)}</p>` : ''}
        </div>
      </section>

      ${SHOW_TONE && m.tone ? `<section class="dsec"><h3 class="label">音の印象</h3><div class="tone">${TONE.map(([k, h, c, sub]) => `<div style="--c:var(--${c})"><h3><span class="tone__tag">${h}<span class="tone__sub">${sub}</span></span></h3>${toneBody(m.tone[k])}</div>`).join('')}</div></section>` : ''}

      ${tempoHtml(m)}

      ${(m.good || []).length || (m.bad || []).length || m.fit ? `<section class="dsec likes">
        ${(m.good || []).length ? `<div><h3 class="label">好きなところ</h3><ol class="nlist nlist--good">${m.good.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol></div>` : ''}
        ${(m.bad || []).length || m.fit ? `<div>${(m.bad || []).length ? `<h3 class="label">気になるところ</h3><ol class="nlist nlist--bad">${m.bad.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol>` : ''}
        ${m.fit ? `<p class="fit"><b>装着感</b>${esc(m.fit)}</p>` : ''}</div>` : ''}
      </section>` : ''}

      ${m.verdict ? `<section class="verdict"><h3 class="label">ひとことで言うと</h3><p><span>${verdictHtml(m.verdict)}</span></p></section>` : ''}

      ${songs ? `<section class="dsec songs"><h3 class="label">これで聴いてほしい</h3><p class="songs__note">カードを押すとYouTubeで開きます。動画によっては広告が入ることがあります。</p><ol class="songs__list">${songs}</ol></section>` : ''}

      ${(m.related || []).length || m.setup || (SHOW_LOG && (m.log || []).length) ? `<div class="dlg__lists">
        ${(m.related || []).length ? `<div><h3 class="label">比べるなら</h3><div class="vs" style="margin-top:12px">${m.related.map(relatedHtml).join('')}</div></div>` : ''}
        <div>
          ${m.setup ? `<h3 class="label">試聴環境<span class="label__note">ケーブル／イヤピ／再生機器</span></h3><p class="setup" style="margin-top:8px">${esc(m.setup)}</p>` : ''}
          ${SHOW_LOG && (m.log || []).length ? `<details class="log"><summary>検証ログ（リファレンス曲での比較）</summary><div class="log__body">${m.log.map(([h, t]) => `<h4>${esc(h)}</h4><p>${esc(t)}</p>`).join('')}</div></details>` : ''}
        </div>
      </div>` : ''}

      <div class="dlg__foot">
        <button type="button" class="outline-btn" style="width:100%" data-share><svg aria-hidden="true" width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 2v10M5 6l4-4 4 4M3 10v6h12v-6"/></svg>この機種をシェア</button>
        <nav class="pager" aria-label="前後の機種">
          ${pagerLink(prev, 'prev')}
          ${pagerLink(next, 'next')}
        </nav>
        <p class="swipe-hint"><span class="hint-touch">左右にスワイプしても移動できます</span><span class="hint-key">← → キーでも移動できます</span></p>
      </div>`;
  }

  // 動きを減らす設定の人には、開閉のアニメーションを付けない（閉じるのも待たない）
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let modalCloseTimer = 0;
  // ---------- アクセス解析（GoatCounter） ----------
  // 読み込みは index.html（公開URLのときだけ）。トップの表示は count.js が自動で数え、
  // 機種の詳細と「欲しいもの」は開くたびにここで数える（同じ詳細を開いたままの再描画は数えない）。
  let lastTracked = '';
  function track(path, title) {
    const gc = window.goatcounter;
    if (!gc || path === lastTracked) return; // 公開URL以外（gc なし）では何もしない
    lastTracked = path;
    // 詳細のURLで直接来たときは count.js の読み込みが間に合わないので、読み込み後に送る
    if (typeof gc.count === 'function') gc.count({ path, title, event: false });
    else (gc.queue = gc.queue || []).push({ path, title, event: false });
  }
  function showModal(m) {
    const modal = $('#modal'), panel = $('#modalPanel');
    // 閉じるアニメーションの途中で開き直したら、閉じる処理を取り消す
    if (modal.classList.contains('is-closing')) { clearTimeout(modalCloseTimer); modal.classList.remove('is-closing'); }
    const wasHidden = modal.hidden;
    if (wasHidden) panel.classList.remove('swap-in');
    if (wasHidden) lastFocus = document.activeElement;
    panel.innerHTML = detailHtml(m);
    // 開いたまま別の機種へ移ったときは、中身をフェードで入れ替える（前後の移動は、向きに合わせて横から）
    if (!wasHidden && !reduceMotion()) {
      panel.style.setProperty('--dx', `${navDir * 24}px`);
      panel.classList.remove('swap-in');
      void panel.offsetWidth;
      panel.classList.add('swap-in');
    }
    navDir = 0;
    panel.setAttribute('aria-label', `${m.name} の詳細`);
    // 強調（色の影）はその機種の主の役割の色。役割なしは未分類の色
    panel.style.setProperty('--emph', `var(--${roleOf(m)[0] || 'none'})`);
    modal.hidden = false;
    modal.scrollTop = 0;
    lock(true);
    panel.focus({ preventScroll: true });
    document.title = `${m.name} — メタル脳`;
    track(`${location.pathname}#${m.id}`, m.name);
    if (wasHidden) navHintOnce();
  }
  // 前後の移動（スワイプ／← → キー）を、初めて詳細を開いたときに一度だけ知らせる
  const isTouch = () => matchMedia('(pointer:coarse)').matches;
  function navHintOnce() {
    try { if (localStorage.getItem('navHint')) return; localStorage.setItem('navHint', '1'); } catch (_) { return; }
    setTimeout(() => toast(isTouch() ? '左右にスワイプで、前後の機種へ' : '← → キーで、前後の機種へ', 3200), 600);
  }
  function hideModal() {
    const modal = $('#modal');
    if (modal.hidden || modal.classList.contains('is-closing')) return;
    const id = location.hash.slice(1);
    document.title = 'メタル脳 — オパビのイヤホン帳';
    lastTracked = '';
    const back = (id && $(`[data-open="${CSS.escape(id)}"]`)) || lastFocus;
    const done = () => {
      modal.classList.remove('is-closing');
      modal.hidden = true;
      $('#modalPanel').innerHTML = '';
      lock(false);
      if (back && back.focus) back.focus({ preventScroll: false });
    };
    if (reduceMotion()) return done();
    // 閉じるアニメーション（背景のフェードとパネルの沈み込み）が終わってから非表示にする
    modal.classList.add('is-closing');
    modalCloseTimer = setTimeout(done, 200);
  }
  // 先に画面を閉じてから履歴を整える（埋め込み表示などで back が外側に吸われても1回で閉じる）
  const clearHash = () => history.replaceState(null, '', location.pathname + location.search);
  // 「比べるなら」で移った回数。ブラウザの「戻る」で前の機種へ帰れるよう、その分だけ履歴に積む
  let pushDepth = 0;
  let pendingClear = false;
  function closeModal() {
    hideModal();
    // 積んだ履歴と、一覧から開いた1回分をまとめて戻す
    const n = pushDepth + (openedInPage ? 1 : 0);
    pendingClear = !openedInPage; // URL から直接開いたときは、戻った先のハッシュも消す
    openedInPage = false;
    pushDepth = 0;
    if (n > 0) {
      history.go(-n);
      // 戻れなかった（ハッシュが残った）ときは直接消す
      setTimeout(() => { if (byId[location.hash.slice(1)]) { pendingClear = false; clearHash(); hideModal(); } }, 350);
    } else {
      pendingClear = false;
      clearHash();
    }
  }
  let navDir = 0; // 前後の移動の向き（次へ＝1、前へ＝-1、比較リンクなど向きのない移動＝0）
  function gotoModel(id, dir = 0) {
    navDir = dir;
    // 前後の送りは履歴に積まない。比較リンクは積んで「戻る」で帰れるようにする
    if (dir === 0) history.pushState({ d: ++pushDepth }, '', '#' + id);
    else history.replaceState(history.state, '', '#' + id);
    route();
  }
  function bindModal() {
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-open]');
      if (a && !e.metaKey && !e.ctrlKey) openedInPage = true;
    });
    $('#modal').addEventListener('click', e => {
      if (e.target === e.currentTarget) return closeModal();
      if (e.target.closest('[data-close-modal]')) return closeModal();
      const g = e.target.closest('[data-goto]');
      if (g) { e.preventDefault(); return gotoModel(g.dataset.goto, g.classList.contains('next') ? 1 : g.classList.contains('prev') ? -1 : 0); }
      if (e.target.closest('[data-share]')) return share();
      if (e.target.closest('[data-zoom]')) { const cur = byId[location.hash.slice(1)]; if (cur) openLightbox(cur); }
    });
    document.addEventListener('keydown', e => {
      // Tab のフォーカスを、いちばん手前に開いているダイアログの中で循環させる（背面の一覧へ抜けないように）
      if (e.key === 'Tab') {
        const box = !$('#copyBox').hidden ? $('#copyBox') : !$('#lightbox').hidden ? $('#lightbox')
          : !$('#sheet').hidden ? $('.sheet__panel') : !$('#modal').hidden ? $('#modalPanel') : null;
        if (box) {
          const items = [...box.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])')]
            .filter(x => x.offsetParent !== null || x === document.activeElement);
          if (!items.length) { e.preventDefault(); box.focus(); return; }
          const first = items[0], last = items[items.length - 1];
          if (!box.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
          else if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          return;
        }
      }
      // ← / → で前後の機種へ（詳細だけが開いているとき）
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !$('#modal').hidden &&
          $('#lightbox').hidden && $('#sheet').hidden && $('#copyBox').hidden &&
          !e.altKey && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ''))) {
        const cur = byId[location.hash.slice(1)];
        const to = cur && stepModel(cur, e.key === 'ArrowRight' ? 1 : -1);
        if (to) {
          e.preventDefault();
          gotoModel(to.id, e.key === 'ArrowRight' ? 1 : -1);
        }
        return;
      }
      if (e.key !== 'Escape') return;
      if (!$('#copyBox').hidden) return hideCopyBox();
      if (!$('#lightbox').hidden) return closeLightbox();
      if (!$('#sheet').hidden) return closeSheet();
      if (!$('#modal').hidden) closeModal();
    });
    // 左右スワイプで前後の機種へ
    let sx = 0, sy = 0, st = 0;
    const panel = $('#modalPanel');
    panel.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
    panel.addEventListener('touchend', e => {
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Date.now() - st > 600 || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
      const m = byId[location.hash.slice(1)]; if (!m) return;
      const to = stepModel(m, dx < 0 ? 1 : -1); if (!to) return;
      gotoModel(to.id, dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  // ---------- 写真の拡大表示 ----------
  let zoomReturn = null;
  // 履歴を積んで戻るとき、ブラウザがスクロール位置を勝手に復元して画面がずれないようにする（スクロールはこちらで管理している）
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (_) {}
  // 開くときに履歴を1段積み（URL は変えない）、ブラウザの「戻る」で拡大表示だけ閉じられるようにする
  const isLbState = () => !!(history.state && history.state.lightbox);
  let lbCloseTimer = 0;
  function openLightbox(m) {
    const p = PHOTOS[m.id]; if (!p) return;
    const lb = $('#lightbox');
    if (lb.classList.contains('is-closing')) { clearTimeout(lbCloseTimer); lb.classList.remove('is-closing'); }
    const w = p.full[p.full.length - 1];
    const img = $('#lightboxImg');
    img.src = `img/${m.id}-full-${w}.webp`;
    img.alt = `${m.brand} ${m.name}`;
    zoomReturn = document.activeElement;
    $('#lightbox').hidden = false;
    $('#lightbox').focus({ preventScroll: true });
    try { history.pushState({ lightbox: true }, '', location.href); } catch (_) {}
  }
  function hideLightbox() {
    const lb = $('#lightbox');
    if (lb.hidden || lb.classList.contains('is-closing')) return;
    const done = () => {
      lb.classList.remove('is-closing');
      lb.hidden = true;
      $('#lightboxImg').removeAttribute('src');
      const back = zoomReturn && document.contains(zoomReturn) ? zoomReturn : $('.zoom-btn');
      if (back) back.focus({ preventScroll: true });
    };
    if (reduceMotion()) return done();
    // 閉じるアニメーション（フェードと縮小）が終わってから非表示にする
    lb.classList.add('is-closing');
    lbCloseTimer = setTimeout(done, 180);
  }
  // ×・背景・Esc で閉じるときは、積んだ履歴を戻して取り消す
  function closeLightbox() {
    if ($('#lightbox').classList.contains('is-closing')) return; // 閉じている途中の連打で、履歴を2回戻さない
    hideLightbox();
    if (isLbState()) history.back();
  }
  function bindLightbox() {
    window.addEventListener('popstate', () => { if (!isLbState()) hideLightbox(); });
    $('#lightbox').addEventListener('click', e => {
      if (e.target.closest('[data-close-lightbox]') || e.target === e.currentTarget) closeLightbox();
    });
  }

  async function share() {
    const url = location.href;
    const m = byId[location.hash.slice(1)];
    const title = m ? `${m.name}｜メタル脳 — オパビのイヤホン帳` : document.title;
    const coarse = matchMedia('(pointer:coarse)').matches;
    if (coarse && navigator.share) {
      try { await navigator.share({ title, url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; /* 共有不可の環境はコピーに切り替え */ }
    }
    try { await navigator.clipboard.writeText(url); toast('リンクをコピーしました'); }
    catch (_) { showCopyBox(url); }
  }
  // コピーに失敗したら、URLを選択した状態で見せて手でコピーしてもらう
  function showCopyBox(url) {
    const box = $('#copyBox'), input = $('#copyBoxInput');
    input.value = url;
    box.hidden = false;
    input.focus();
    input.select();
    try { input.setSelectionRange(0, url.length); } catch (_) {}
  }
  function hideCopyBox() { $('#copyBox').hidden = true; }
  $('#copyBoxClose').addEventListener('click', hideCopyBox);
  $('#copyBoxInput').addEventListener('focus', e => e.target.select());

  let toastTimer;
  function toast(msg, ms = 2000) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms);
  }

  // ---------- スクロール固定 ----------
  // 背面のスクロールを止める。PC でスクロールバーが消える分だけ右に余白を足して、一覧が横にずれないようにする
  function lock(on) {
    const html = document.documentElement;
    if (on && !html.classList.contains('is-locked')) {
      const sbw = window.innerWidth - html.clientWidth;
      html.style.paddingRight = sbw > 0 ? sbw + 'px' : '';
    }
    if (!on) html.style.paddingRight = '';
    html.classList.toggle('is-locked', on);
  }

  // ---------- 台帳の切り替え・ルーティング ----------
  function showLedger(which) {
    const wish = which === 'wish';
    const show = wish ? $('#viewWish') : $('#viewOwned');
    const switched = show.hidden; // 実際に切り替わるときだけ動かす（詳細の開閉などで呼ばれたときは何もしない）
    if (wish && switched) track(`${location.pathname}#wish`, '欲しいもの');
    $('#viewOwned').hidden = wish;
    $('#viewWish').hidden = !wish;
    if (switched && !reduceMotion()) {
      show.classList.remove('view-in');
      void show.offsetWidth; // アニメーションを最初からやり直す
      show.classList.add('view-in');
      show.addEventListener('animationend', () => show.classList.remove('view-in'), { once: true });
    }
    $('#tabOwned').setAttribute('aria-selected', String(!wish));
    $('#tabWish').setAttribute('aria-selected', String(wish));
    if (wish) document.dispatchEvent(new Event('wishshown'));
  }
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'wish') { showLedger('wish'); hideModal(); return; }
    showLedger('owned');
    const m = byId[h];
    if (m && isOpenable(m)) showModal(m);
    else hideModal();
  }
  function bindLedger() {
    $('.ledger').addEventListener('click', e => {
      const b = e.target.closest('[data-ledger]'); if (!b) return;
      if (b.dataset.ledger === 'wish') location.hash = 'wish';
      else { history.pushState(null, '', location.pathname + location.search); route(); }
    });
    window.addEventListener('hashchange', () => {
      if (pendingClear) { pendingClear = false; clearHash(); hideModal(); return; }
      pushDepth = (history.state && history.state.d) || 0;
      if (!byId[location.hash.slice(1)]) openedInPage = false;
      route();
    });
  }

  // ---------- 白地／黒地の切り替え ----------
  // 初期値は端末（またはアプリ）の設定。ボタンで選んだらその端末に保存する。
  const root = document.documentElement;
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  const currentTheme = () => root.dataset.theme || (darkMQ.matches ? 'dark' : 'light');
  function syncThemeBtn() {
    const dark = currentTheme() === 'dark';
    $('#themeLabel').textContent = dark ? '白地にする' : '黒地にする';
    $('#themeBtn').setAttribute('aria-pressed', String(dark));
  }
  try { const saved = localStorage.getItem('theme'); if (saved === 'light' || saved === 'dark') root.dataset.theme = saved; } catch (_) {}
  $('#themeBtn').addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (_) {}
    syncThemeBtn();
  });
  darkMQ.addEventListener && darkMQ.addEventListener('change', syncThemeBtn);
  syncThemeBtn();

  // ---------- 起動 ----------
  $('#countOwned').textContent = MODELS.length;
  $('#countWish').textContent = WISHLIST.length;
  renderHero();
  renderTiers();
  renderWish();
  bindTabs();
  bindFilter();
  bindSearch();
  bindModal();
  bindLightbox();
  bindLedger();
  applyFilter();
  route();
})();
