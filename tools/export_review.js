#!/usr/bin/env node
/* ==========================================================
   レビュー用の書き出し（画面に表示される文章だけ）
   使い方：node tools/export_review.js [出力先]
   出力先を省略すると review-export.md に書き出す

   公開用の index.html と同じ表示ルールで、表示される項目だけを Markdown に並べる。
   - 音の印象（tone）・検証ログ（log）は、app.js の SHOW_TONE / SHOW_LOG が false なら出さない
   - B は簡易版（キャッチ・紹介・役割・ジャンル・ひとことで言うと）だけ
   - B- 以下は一覧に出る項目だけ
   - 下書き（pending）は公開用では開けないので、一覧の項目だけ
   ランクの定義や表示ルールを app.js で変えたら、ここも合わせる。
   ========================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// データ読み込み（const を var にして、同じ文脈に載せる）
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['data/models.js', 'data/artists.js', 'data/wishlist.js']) {
  vm.runInContext(read(f).replace(/^const /gm, 'var '), ctx, { filename: f });
}
const { MODELS, WISHLIST } = ctx;
const ARTISTS = ctx.ARTISTS || {};

// app.js から表示の設定を読む（ずれ防止）
const app = read('app.js');
const flag = name => (app.match(new RegExp(`const ${name} = (true|false);`)) || [])[1] === 'true';
const SHOW_TONE = flag('SHOW_TONE');
const SHOW_LOG = flag('SHOW_LOG');

// ---- app.js と同じ定義 ----
const RANKS = [
  { key: 'S',  label: 'S',    desc: '鳥肌が立つレベル。末永く付き合う別格の主力' },
  { key: 'A',  label: 'A',    desc: 'その役割の主力。同じ役割でも得意分野が違えば、複数いることも' },
  { key: 'BP', label: 'B+',   desc: 'ヘビロテではないが、すぐ手が届く位置' },
  { key: 'B',  label: 'B',    desc: '良好。出番は少なめ' },
  { key: 'BM', label: 'B-',   desc: '良好だが、手持ちの他の子で足りている' },
  { key: 'C',  label: 'C',    desc: '聴けるが、あえて選ぶ理由がない' },
  { key: 'D',  label: 'D',    desc: '好みから明確に外れる' },
  { key: 'X',  label: '評価外', desc: '装着感が合わず、音を評価できない' }
];
const ROLES = { power: '圧', edge: '鋭', atmosphere: '響' };
const NO_DETAIL = ['BM', 'C', 'D', 'X'];
const LIGHT_DETAIL = ['B'];
const TONE = [['low', 'リズム隊'], ['mid', '上モノ'], ['stage', '空間']];
const TEMPO_LABEL = ['', '遅い', 'やや遅い', '中くらい', 'やや速い', '速い'];

const rankIdx = m => RANKS.findIndex(r => r.key === m.rank);
const models = [...MODELS].sort((a, b) => rankIdx(a) - rankIdx(b) || (a.pending ? 1 : 0) - (b.pending ? 1 : 0)
  || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
const byId = Object.fromEntries(models.map(m => [m.id, m]));
const isOpenable = m => !m.pending && !NO_DETAIL.includes(m.rank);
const roles = m => (m.axis || []).slice(0, 2).map(a => ROLES[a]).filter(Boolean).join('・');

function tempoText(t) {
  if (!t || !Array.isArray(t.range)) return '';
  const lo = Math.max(1, Math.min(...t.range)), hi = Math.min(5, Math.max(...t.range));
  const bests = (Array.isArray(t.best) ? t.best : t.best ? [t.best] : []).filter(n => n >= 1 && n <= 5);
  const word = bests.length > 1 ? '特に合う' : 'いちばん合う';
  return `${TEMPO_LABEL[lo]}〜${TEMPO_LABEL[hi]}${bests.length ? `（${word}のは${bests.map(n => TEMPO_LABEL[n] + (n === 3 ? 'の' : '')).join('と')}曲）` : ''}`;
}

// はじめに（index.html の about）の文章
function aboutText() {
  const html = read('index.html');
  const m = html.match(/<details class="about"[\s\S]*?<\/details>/);
  if (!m) return '';
  return m[0]
    .replace(/<summary>[\s\S]*?<\/summary>/, '')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/g, '\n### $1\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/g, '\n#### $1\n')
    .replace(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g, '\n- **$1**：$2')
    .replace(/<(li)[^>]*>/g, '\n- ')
    .replace(/<\/(p|div|ul|ol|dl|summary)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .split('\n').map(s => s.trim())
    // 空行は1つにまとめ、箇条書きの間の空行は詰める
    .filter((s, i, a) => s || ((a[i - 1] || '') && !((a[i - 1] || '').startsWith('- ') && (a.slice(i + 1).find(x => x) || '').startsWith('- '))))
    .join('\n').trim();
}

const out = [];
const p = s => out.push(s);

p('# メタル脳 — 表示されている文章（レビュー用）');
p('');
p('公開用のページで**実際に表示される文章だけ**を、ランク順に並べたものです。');
p('データにあっても画面に出ない項目（音の印象・検証ログ・B の好きなところ／気になるところなど）は含めていません。');
p('`**語**` は、画面で強調（色付き）表示される部分です。');
p('');
p('## はじめに');
p('');
p(aboutText());
p('');

for (const r of RANKS) {
  const list = models.filter(m => m.rank === r.key);
  if (!list.length) continue;
  p(`## ${r.label}（${r.desc}）— ${list.length}機種`);
  p('');

  if (NO_DETAIL.includes(r.key)) {
    // 一覧だけ
    for (const m of list) {
      if (r.key === 'BM') p(`- **${m.name}**（${m.brand}／${m.drivers}）：${m.catch || '—'}`);
      else if (r.key === 'C') p(`- **${m.name}**（${m.brand}／${m.drivers}）`);
      else if (r.key === 'D') p(`- **${m.name}**（${m.brand}／${m.drivers}）— ${m.catch || ''}`);
      else p(`- **${m.name}**（${m.brand}／${m.drivers}）— ${m.catch || ''}`);
    }
    p('');
    continue;
  }

  for (const m0 of list) {
    if (!isOpenable(m0)) { p(`- **${m0.name}**（${m0.brand}／${m0.drivers}）：${m0.catch || ''}（下書き・詳細は非公開）`); continue; }
    const m = LIGHT_DETAIL.includes(m0.rank)
      ? { ...m0, tone: null, tempo: null, good: [], bad: [], fit: null, songs: [], related: [], setup: null, log: [] }
      : m0;
    p(`### ${m.name}`);
    p('');
    p(`- メーカー／構成：${m.brand}／${m.drivers}`);
    if (roles(m)) p(`- 役割：${roles(m)}`);
    p(`- キャッチ：${m.catch || ''}`);
    if (m.lead) p(`- 紹介：${m.lead}`);
    if (m.genre) p(`- この子でよく聴くジャンル：${m.genre}`);
    if (tempoText(m.tempo)) p(`- 合う曲の速さ：${tempoText(m.tempo)}`);
    p('');
    if (SHOW_TONE && m.tone) {
      p('**音の印象**');
      for (const [k, h] of TONE) {
        const v = m.tone[k];
        if (v) p(`- ${h}：${Array.isArray(v) ? v.join('／') : v}`);
      }
      p('');
    }
    if ((m.good || []).length) { p('**好きなところ**'); m.good.forEach((x, i) => p(`${i + 1}. ${x}`)); p(''); }
    if ((m.bad || []).length) { p('**気になるところ**'); m.bad.forEach((x, i) => p(`${i + 1}. ${x}`)); p(''); }
    if (m.fit) { p(`**装着感**：${m.fit}`); p(''); }
    if (m.verdict) { p('**ひとことで言うと**'); p(`> ${m.verdict}`); p(''); }
    if ((m.songs || []).length) {
      p('**これで聴いてほしい**');
      for (const s of m.songs) {
        const [t, , pick, note] = Array.isArray(s) ? s : [s];
        const [artist, ...rest] = String(t).split(' - ');
        const title = rest.length ? rest.join(' - ') : t;
        const by = rest.length ? artist : '';
        p(`- 『${title}』${by ? ` — ${by}` : ''}${pick ? '（イチオシ）' : ''}`);
        if (by && ARTISTS[by]) p(`  - バンド紹介：${ARTISTS[by]}`);
        if (note) p(`  - 聴きどころ：${note}`);
      }
      p('');
    }
    if ((m.related || []).length) {
      p('**比べるなら**');
      for (const [id, text] of m.related) p(`- ${byId[id] ? byId[id].name.replace(/（×[^）]*）/, '') : id}：${text}`);
      p('');
    }
    if (m.setup) { p(`**試聴環境**：${m.setup}`); p(''); }
    if (SHOW_LOG && (m.log || []).length) {
      p('**検証ログ**');
      for (const [h, t] of m.log) p(`- ${h}：${t}`);
      p('');
    }
  }
}

// ほしいもの
const groups = {};
WISHLIST.forEach(w => (groups[w.brand] = groups[w.brand] || []).push(w));
const brands = Object.keys(groups).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
p(`## ほしいもの — ${brands.length}メーカー／${WISHLIST.length}機種`);
p('');
p('まだ手元にない、気になっている機種のメモ。買ったら所持の台帳へ移ります。');
p('');
for (const b of brands) p(`- **${b}**：${groups[b].map(w => `${w.name}（${w.drivers}）`).join('、')}`);
p('');

const dest = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'review-export.md');
fs.writeFileSync(dest, out.join('\n').replace(/\n{3,}/g, '\n\n'));
console.log(`書き出しました：${dest}（${models.length}機種）`);
