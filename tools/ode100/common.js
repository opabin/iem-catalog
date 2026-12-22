const total = ODE.models.reduce((s, m) => s + m.n, 0);
const TIERS = ['S', 'A', 'BP', 'B', 'BM', 'C', 'D', 'X'];
const tierNo = m => m.cat ? TIERS.indexOf(m.cat.rank) : TIERS.length;
const rows = ODE.models
  .map(m => ({ ...m, cat: m.id ? MODELS.find(x => x.id === m.id) : null }))
  .sort((a, b) => b.n - a.n || tierNo(a) - tierNo(b)); // 同じ回数なら、カタログのランク順（未掲載は最後）
const kicker = (name = '') => `<p class="kicker"><span>${name}全${rows.length}機種・計${total}回</span>${
  total < ODE.goal ? `<span class="draft">途中集計</span>` : ''}</p>`;
const foot = note => `<div class="foot"><span>${note}</span><b>メタル<i>脳</i></b></div><div class="inks"><i></i><i></i><i></i><i></i></div>`;
const sumBy = (list, key) => Object.entries(list.reduce((o, m) => (o[key(m)] = (o[key(m)] || 0) + m.n, o), {}))
  .sort((a, b) => b[1] - a[1]);
