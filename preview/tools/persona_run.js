#!/usr/bin/env node
/* ==========================================================
   ペルソナ巡回（仮想訪問者に公開ページを操作させて、画面と文章を記録する）
   使い方：node tools/persona_run.js [出力先フォルダ]
   出力先を省略すると preview/persona-out/ に書き出す（Git には含めない）

   6人のペルソナ × スマホ（375px）・パソコン（1280px）の12通りを回す。
   - 操作ごとにスクリーンショット（<ペルソナ>-<sp|pc>-<番号>.png）を保存
   - そのとき画面に見えていた文章を <ペルソナ>-<sp|pc>.md に記録
   - 最後に、各回の手数とエラーの有無を一覧で出す
   判定（わかりやすいか・迷うか）は、記録を見て人か AI が行う。
   Playwright（require('playwright')）と Chromium が必要。

   ペルソナ
   p1-beginner  メタル好きのイヤホン初心者：はじめに・用語メモを読み、S の先頭を開く
   p2-audiophile オーディオ好き、メタルは門外漢：Cincotres を読み、比較→戻る→閉じる
   p3-buyer     特定の機種を調べに来た購入検討者：Hydro を検索して詳細を読む
   p4-skimmer   SNS から来た流し見勢：最初の画面からスクロールするだけ
   p5-metalhead ただのメタラー：Arcadia のおすすめ曲、ほしいもの
   p6-hardcore  ガッツリメタラーでオーディオオタク：圧で絞り込み、Cano を読み、次へ
   画面の作り（id・クラス名）を変えたら、操作の指定も合わせる。
   ========================================================== */
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const {chromium}=require('playwright');const fs=require('fs');
const ROOT=path.join(__dirname,'..');
const D=path.resolve(process.argv[2]||path.join(ROOT,'persona-out'))+path.sep;fs.mkdirSync(D,{recursive:true});
const URL=pathToFileURL(path.join(ROOT,'index.html')).href;
const vis=p=>p.evaluate(()=>{const root=document.querySelector('#modal:not([hidden])')||document.body;const out=[];const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.textContent.trim();if(!t)continue;const el=n.parentElement;if(el.closest('details:not([open]) > :not(summary)'))continue;const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight&&r.width>0&&!el.closest('[hidden]'))out.push(t)}return out.join(' / ')});
// スマホはタッチ端末として開く（スワイプの案内など、タッチ向けの表示を確かめるため）
const VP={sp:{viewport:{width:375,height:740},isMobile:true,hasTouch:true},pc:{viewport:{width:1280,height:800}}};
const wheel=async(p,n,dy)=>{const v=p.viewportSize();await p.mouse.move(v.width/2,v.height/2);await p.mouse.wheel(0,dy||v.height-80);await p.waitForTimeout(300)};
const P={
 'p1-beginner':async(p,s)=>{await s('着地');await p.click('#about summary');await p.waitForTimeout(300);await s('はじめにを開く');for(let k=0;k<5;k++){await wheel(p);await s('はじめにを読む')}
   await p.click('#about summary');await p.locator('#rank-S').scrollIntoViewIfNeeded();await p.click('#rank-S a[data-open]');await p.waitForTimeout(600);await s('S先頭の詳細');await wheel(p);await s('詳細を読む')},
 'p2-audiophile':async(p,s)=>{await p.goto(URL+'#cincotres');await p.waitForTimeout(800);await s('Cincotres詳細');for(let k=0;k<4;k++){await wheel(p);await s('読み進める')}
   await p.locator('#modalPanel .vs__item--link').first().click();await p.waitForTimeout(700);await s('比べるなら→移動');await p.goBack();await p.waitForTimeout(700);await s('戻る');await p.locator('[data-close-modal]').first().click();await p.waitForTimeout(700);await s('閉じる')},
 'p3-buyer':async(p,s)=>{await p.click('#searchBtn');await p.fill('#searchInput','Hydro');await p.waitForTimeout(400);await s('Hydroで検索');await p.click('a[data-open="hydro"]');await p.waitForTimeout(700);await s('Hydro詳細');for(let k=0;k<4;k++){await wheel(p);await s('読み進める')}},
 'p4-skimmer':async(p,s)=>{await s('着地（SNSから）');for(let k=0;k<5;k++){await wheel(p);await s('スクロール')}},
 'p5-metalhead':async(p,s)=>{await p.goto(URL+'#arcadia');await p.waitForTimeout(800);await p.evaluate(()=>{const h=[...document.querySelectorAll('#modalPanel h3')].find(x=>/聴いてほしい/.test(x.textContent));h&&h.scrollIntoView()});await p.waitForTimeout(300);await s('Arcadiaのおすすめ曲');await wheel(p);await s('おすすめ曲の続き');
   await p.keyboard.press('Escape');await p.waitForTimeout(400);await p.click('#tabWish');await p.waitForTimeout(400);await s('ほしいものタブ');await wheel(p);await s('ほしいもの続き')},
 'p6-hardcore':async(p,s)=>{await p.click('#filterBtn');await p.waitForTimeout(300);await s('絞り込みシート');await p.click('[data-role="power"]');await p.click('#filterApply');await p.waitForTimeout(400);await s('圧で絞り込み');await wheel(p);await s('圧の一覧');
   await p.goto(URL+'#cano-cristales');await p.waitForTimeout(700);for(let k=0;k<6;k++){await wheel(p);await s('Cano詳細')}
   await p.locator('#modalPanel .pager a.next').click();await p.waitForTimeout(600);await s('次へ→Lucifer')},
};
(async()=>{const b=await chromium.launch();const sum=[];
for(const [name,fn] of Object.entries(P))for(const [dev,vp] of Object.entries(VP)){const p=await b.newPage(vp);const errs=[];p.on('pageerror',e=>errs.push(e.message));const log=[];let i=0;
 await p.goto(URL);await p.waitForTimeout(600);
 const s=async l=>{i++;const f=`${name}-${dev}-${i}.png`;await p.screenshot({path:D+f});log.push(`## ${i}. ${l}\n[${f}]\n${await vis(p)}\n`)};
 try{await fn(p,s)}catch(e){errs.push('STEP FAIL: '+e.message.split('\n')[0])}
 fs.writeFileSync(D+`${name}-${dev}.md`,log.join('\n'));sum.push(`${name} ${dev}: ${i} steps, errors ${JSON.stringify(errs)}`);await p.close()}
console.log(sum.join('\n'));console.log(`書き出しました：${D}`);await b.close()})();
