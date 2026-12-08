#!/usr/bin/env node
// データの点検スクリプト。リポジトリ直下で `node tools/check_data.js` を実行する。
// 入力ミス（ID・ランク・役割・テンポ・比較・曲・写真・項目名の誤記など）を一覧で出す。問題がなければ「問題なし」と表示する。
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync(path.join(root, 'data/models.js'), 'utf8') + ';this.MODELS=MODELS;this.PHOTOS=PHOTOS;',
  ctx
);
vm.runInContext(fs.readFileSync(path.join(root, 'data/wishlist.js'), 'utf8') + ';this.WISHLIST=WISHLIST;', ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'data/artists.js'), 'utf8') + ';this.ARTISTS=ARTISTS;', ctx);
const { MODELS, PHOTOS, WISHLIST, ARTISTS } = ctx;

const errors = [];
const warns = [];
const err = (m, msg) => errors.push(`${m ? m.id || m.name : '-'}: ${msg}`);
const warn = (m, msg) => warns.push(`${m ? m.id || m.name : '-'}: ${msg}`);

const RANKS = ['S', 'A', 'BP', 'B', 'BM', 'C', 'D', 'X'];
const FULL = ['S', 'A', 'BP'];
const ROLES = ['power', 'edge', 'atmosphere'];
const KEYS = new Set(['id', 'pending', 'brand', 'name', 'rank', 'axis', 'ev', 'photoPos', 'photoZoom', 'photoDim',
  'drivers', 'catch', 'lead', 'genre', 'good', 'bad', 'fit', 'verdict', 'tone', 'tempo', 'songs', 'setup', 'related', 'log']);
const isStr = v => typeof v === 'string' && v.trim() !== '';
const byId = {};

// ---- ID・必須項目 ----
for (const m of MODELS) {
  if (!isStr(m.id)) { err(m, 'id がない'); continue; }
  if (!/^[a-z0-9-]+$/.test(m.id)) err(m, `id に使えない文字がある（${m.id}）`);
  if (byId[m.id]) err(m, 'id が重複している');
  byId[m.id] = m;
  for (const k of Object.keys(m)) if (!KEYS.has(k)) err(m, `知らない項目名「${k}」（誤記？）`);
  for (const k of ['brand', 'name', 'drivers']) if (!isStr(m[k])) err(m, `${k} が空`);
  if (!RANKS.includes(m.rank)) err(m, `rank が不正（${m.rank}）`);
}

for (const m of MODELS) {
  const full = FULL.includes(m.rank) && !m.pending;
  // ---- 役割 ----
  const axis = m.axis || [];
  if (!Array.isArray(axis)) err(m, 'axis が配列ではない');
  else {
    axis.forEach(a => { if (!ROLES.includes(a)) err(m, `axis に存在しない役割（${a}）`); });
    if (axis.length > 2) warn(m, 'axis が3つ以上（3つ目以降は表示されない）');
    if (new Set(axis).size !== axis.length) err(m, 'axis に同じ役割が重複している');
  }

  // ---- ランクごとの書く量 ----
  if (full) {
    for (const k of ['catch', 'lead', 'genre', 'verdict', 'setup']) if (!isStr(m[k])) err(m, `${k} が空（${m.rank} の公開機種）`);
    if (!axis.length) err(m, 'axis が空（公開機種）');
    if (!(m.good || []).length) err(m, 'good が空');
    if (!(m.bad || []).length) err(m, 'bad が空');
    if (!(m.songs || []).length) err(m, 'songs が空');
    if (!m.tempo) err(m, 'tempo がない');
    // tone（音の印象）は今は表示しないので必須にしない
  }
  if ((m.rank === 'B' || m.rank === 'BM') && !isStr(m.catch)) err(m, `${m.rank === 'BM' ? 'B-' : 'B'} なのに catch が空`);
  if (m.rank === 'C' && isStr(m.catch)) warn(m, 'C は catch を書かない決まり（一覧に出ない）');
  if (isStr(m.catch) && !['D', 'X'].includes(m.rank) && /[、。]/.test(m.catch)) warn(m, `catch に句読点がある（体言止め・句読点なしの決まり）：${m.catch}`);
  if ((m.rank === 'D' || m.rank === 'X') && !isStr(m.catch)) err(m, `${m.rank} は理由のひとこと（catch）が必要`);
  if (['BM', 'C', 'D', 'X'].includes(m.rank) && m.pending) warn(m, `${m.rank === 'BM' ? 'B-' : m.rank} に pending は付けない決まり`);
  for (const k of ['catch', 'lead', 'verdict', 'genre', 'setup']) {
    if (isStr(m[k]) && /TODO/.test(m[k]) && !m.pending) err(m, `${k} に TODO が残っている`);
  }
  [...(m.good || []), ...(m.bad || [])].forEach(t => { if (/TODO/.test(t) && !m.pending) err(m, 'good/bad に TODO が残っている'); });

  // ---- 音の印象 ----
  if (m.tone) {
    for (const k of ['low', 'mid', 'stage']) {
      const v = m.tone[k];
      if (v == null) err(m, `tone.${k} がない`);
      else if (Array.isArray(v) ? !v.length : !isStr(v)) err(m, `tone.${k} が空`);
      else if ((Array.isArray(v) ? v.join('') : v).includes('TODO') && !m.pending) err(m, `tone.${k} に TODO が残っている`);
    }
    for (const k of Object.keys(m.tone)) if (!['low', 'mid', 'stage'].includes(k)) err(m, `tone に知らない項目「${k}」`);
  }

  // ---- テンポ ----
  if (m.tempo) {
    const r = m.tempo.range;
    if (!Array.isArray(r) || r.length !== 2 || !r.every(n => Number.isInteger(n) && n >= 1 && n <= 5)) err(m, 'tempo.range は 1〜5 の整数2つ');
    else {
      const lo = Math.min(...r), hi = Math.max(...r);
      const bests = Array.isArray(m.tempo.best) ? m.tempo.best : m.tempo.best != null ? [m.tempo.best] : [];
      bests.forEach(b => { if (!(b >= lo && b <= hi)) err(m, `tempo.best（${b}）が range（${lo}〜${hi}）の外`); });
    }
  }

  // ---- 曲 ----
  const songs = m.songs || [];
  let picks = 0;
  songs.forEach(s => {
    const [t, u, pick] = Array.isArray(s) ? s : [s];
    if (!isStr(t)) err(m, '曲名が空の曲がある');
    else if (!t.includes(' - ')) warn(m, `曲名が「アーティスト - 曲名」の形ではない（${t}）`);
    if (u && !/^https:\/\/(youtu\.be\/[\w-]{11}|(www\.|m\.)?youtube\.com\/watch\?v=[\w-]{11})/.test(u)) warn(m, `曲のURLが YouTube の形ではない（${u}）`);
    if (pick) picks++;
  });
  if (picks > 1) err(m, 'イチオシの曲が2つ以上ある');
  if (full && songs.length && !picks) warn(m, 'イチオシの曲がない');

  // ---- 比較 ----
  const rel = m.related || [];
  if (rel.length > 3) err(m, `比較が ${rel.length} 件（最大3件）`);
  rel.forEach(([id, text]) => {
    const t = byId[id];
    if (!t) return err(m, `比較先の id が存在しない（${id}）`);
    if (id === m.id) err(m, '自分自身と比較している');
    if (!FULL.includes(t.rank)) err(m, `比較先 ${id} が B+ 未満（比較は B+ 以上どうし）`);
    if (!FULL.includes(m.rank)) err(m, `B+ 未満の機種に比較がある（${id}）`);
    const back = (t.related || []).find(r => r[0] === m.id);
    if (!back) err(m, `${id} 側にこの機種への比較がない（片道）`);
    else if (back[1] !== text) err(m, `${id} との比較文が両側で違う「${text}」／「${back[1]}」`);
    const sn = x => x.name.replace(/（×[^）]*）/, '').split(' ')[0];
    if (!text.includes(sn(m)) || !text.includes(sn(t))) warn(m, `比較文に両方の機種名が入っていない（${text}）`);
  });

  // ---- 写真 ----
  if (full) {
    const p = PHOTOS[m.id];
    if (!p) err(m, 'PHOTOS に写真の登録がない');
    else for (const kind of ['card', 'full']) for (const w of p[kind] || []) {
      const f = path.join(root, 'img', `${m.id}-${kind}-${w}.webp`);
      if (!fs.existsSync(f)) err(m, `写真ファイルがない（img/${path.basename(f)}）`);
    }
  }
}
for (const id of Object.keys(PHOTOS)) if (!byId[id]) err({ id }, 'PHOTOS にあるが MODELS にない');

// ---- バンド紹介 ----
const usedArtists = new Set();
MODELS.forEach(m => (m.songs || []).forEach(s => { const t = Array.isArray(s) ? s[0] : s; if (String(t).includes(' - ')) usedArtists.add(String(t).split(' - ')[0]); }));
for (const [a, t] of Object.entries(ARTISTS)) {
  if (!isStr(t)) err({ id: a }, 'バンド紹介：一言が空');
  if (!usedArtists.has(a)) warn({ id: a }, 'バンド紹介：どの曲にも出てこないバンド（表記ゆれ？）');
}

// ---- 欲しいもの ----
const seen = new Set();
for (const w of WISHLIST) {
  for (const k of ['brand', 'name', 'drivers']) if (!isStr(w[k])) err(w, `欲しいもの：${k} が空`);
  const key = `${w.brand}/${w.name}`;
  if (seen.has(key)) err(w, '欲しいもの：重複している');
  seen.add(key);
  if (MODELS.some(m => m.brand === w.brand && m.name === w.name)) warn(w, '欲しいもの：所持の台帳にも同じ機種がある');
}

// ---- 結果 ----
const counts = RANKS.map(r => `${r === 'BP' ? 'B+' : r === 'BM' ? 'B-' : r === 'X' ? '評価外' : r}:${MODELS.filter(m => m.rank === r).length}`).join(' ');
console.log(`所持 ${MODELS.length} 機種（${counts}）／欲しいもの ${WISHLIST.length} 機種`);
if (errors.length) { console.log(`\n■ エラー ${errors.length} 件`); errors.forEach(e => console.log('  - ' + e)); }
if (warns.length) { console.log(`\n■ 注意 ${warns.length} 件`); warns.forEach(e => console.log('  - ' + e)); }
if (!errors.length && !warns.length) console.log('問題なし');
process.exitCode = errors.length ? 1 : 0;
