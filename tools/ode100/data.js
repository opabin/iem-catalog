// 〇〇オデ 100回記念画像のデータ。100回目の投稿が終わったら、ここの数字だけ直して render.js を実行する
// id があるものは、ランクとキャッチを data/models.js から読む（ない機種はカタログ未掲載の扱い）
const ODE = {
  title: '〇〇オデ',
  goal: 100, // 合計がこの数に届くまで「途中集計」と表示する
  models: [
    { id:'lucifer',        brand:'ARTPICAL',    name:'Lucifer',          n:16, cable:['TRKAPLST','Ink'] },
    { id:'cano-cristales', brand:'Hisenior',    name:'Cano Cristales',   n:14, cable:['SoundsGood','Nyx'] },
    { id:'martilo',        brand:'Punch Audio', name:'Martilo',          n:10, cable:['SoundsGood','Tyrfing'] },
    { id:'gabriel',        brand:'ARTPICAL',    name:'Gabriel',          n:8,  cable:['SoundsGood','Bit'] },
    { id:'luna',           brand:'ZiiGaat',     name:'Luna',             n:7,  cable:['NICEHCK','5A Sakura'] },
    { id:'arcadia',        brand:'ZiiGaat',     name:'Arcadia',          n:6,  cable:['SoundsGood','Samael'] },
    { id:'doscinco',       brand:'ZiiGaat',     name:'Doscinco',         n:5,  cable:['SoundsGood','Livyatan'] },
    {                      brand:'Sennheiser',  name:'Momentum TW4',     n:5 },
    { id:'cincotres',      brand:'ZiiGaat',     name:'Cincotres',        n:4,  cable:['SoundsGood','Livyatan'] },
    { id:'estrella',       brand:'ZiiGaat',     name:'Estrella',         n:4,  cable:['SoundsGood','Blhwt'] },
    {                      brand:'Heavys',      name:'H1H',              n:3 },
    { id:'ember',          brand:'Kiwi Ears',   name:'Ember',            n:2,  cable:['SoundsGood','Melvillei'] },
    { id:'halcyon',        brand:'Kiwi Ears',   name:'Halcyon',          n:2,  cable:['SoundsGood','Anthracite'] },
    { id:'himalaya',       brand:'NICEHCK',     name:'Himalaya',         n:2,  cable:['SoundsGood','Ehecatl'] },
    { id:'canon',          brand:'Yanyin',      name:'Canon',            n:2,  cable:['SoundsGood','Anthracite'] },
    {                      brand:'Huawei',      name:'FreeClip 2',       n:2 },
    {                      brand:'Bose',        name:'QC Ultra',         n:2 },
    { id:'canon-pro',      brand:'Yanyin',      name:'Canon Pro',        n:1,  cable:['NICEHCK','Dual God'] },
    { id:'bravery-rb-ed',  brand:'SeeAudio',    name:'Bravery RB Ed.',   n:1,  cable:['SoundsGood','Bit'] },
    { id:'hydro',          brand:'CCA',         name:'Hydro',            n:1,  cable:['SoundsGood','Dooars'] },
    {                      brand:'Shokz',       name:'OpenDots 2',       n:1 },
  ],
  // [名前, 回数] の並び。null の間は「データ待ち」と表示する
  dap: null,   // 例 [['M5 Ultra', 0], ['BTR17', 0]]
  scene: null, // 例 [['ジム', 0], ['散歩', 0]]
};
