import {photos} from './photos.js';
import {notes} from './notes.js';
const el=id=>document.getElementById(id);
const src=k=>'./photos/'+k+photos[k][2];
const photoURL=k=>'https://www.inaturalist.org/photos/'+photos[k][1];
const credit=k=>'<a href="'+photoURL(k)+'" target="_blank" rel="noopener">撮影：'+photos[k][0]+' ↗</a> <small>CC0</small>';
const motionForTeam=['','look','level','look','level','hover','hover','rise','level','hover'];
const motionNames={"rise":"上昇飛行","level":"水平飛行","hover":"ホバリング","look":"枝上の見回し"};
const sceneButtons=document.querySelectorAll('.scenes button');
for(const option of sceneButtons){
  option.addEventListener('click',()=>{
    for(const b of sceneButtons){
      b.setAttribute('aria-pressed',String(b===option));
      el(b.getAttribute('aria-controls')).hidden=b!==option;
    }
  });
}
el('selector').innerHTML=notes.map((n,i)=>'<button data-team="'+(i+1)+'"><span>第'+(i+1)+'班</span><b>'+n.topic+'</b><small>'+n.award+'</small></button>').join('');
const pages=window.BIO_PAGES;
const recognized=[
 '',
 '瞳に映った光が不自然だという最初の印象を、別の写真を拡大して確かめ直した点が評価されました。',
 '羽の影が描かれていても、厚みまであるとは限らないと見抜き、次にAIへ何を伝えるかまで考えた点が評価されました。',
 '「この足で枝に止まれるか」と生き物の働きから形を問い直し、別の写真から自分たちでも立体を作って比べた点が評価されました。',
 '写真ごとに変わる青の中から、首から尾へ伸びる明るい筋に注目し、同じ向きで複数のモデルを比べた点が評価されました。',
 '色・形・動きに分けた観察を持ち寄り、羽ばたきまで一場面ずつ並べて「カワセミらしさ」を伝えた点が評価されました。',
 '5組の比較から翼と背中の明暗差に着目し、照明の向きで羽の見え方が変わる試作を会場で実演した点が評価されました。',
 '翼の折れ方や付け根の青い筋を図で示し、夕焼けの空を背景に鳥がどう見えるかという仮説に発展させた点が評価されました。',
 '背中の青と胸のオレンジの変化を同じ尺度で測り、写真とモデルの差を数字で示した点が評価されました。',
 '羽ばたく翼の後ろで尾羽が開閉する瞬間を捉え、モデルではその変化が小さいと指摘した点が評価されました。'
];
function readButton(i,t,label,extra=''){
 return '<button class="read-link '+extra+'" type="button" data-read="'+t+'" data-page="1" aria-label="第'+i+'班の'+label+'を開く">'+label+'<span>'+pages[t].slides.length+'枚　→</span></button>';
}
function evidence(id,p,label,lead=false){
 const slide=pages[id].slides[p-1];
 const num=String(id).endsWith('c')||id===1?'図':'p.';
 return '<figure class="original'+(lead?' large':'')+'"><button type="button" data-read="'+id+'" data-page="'+p+'" aria-label="'+label+'を開く"><img src="'+slide.src+'" alt="'+slide.caption+'"><i aria-hidden="true">＋</i></button><figcaption><b>'+num+p+'</b>'+label+'</figcaption></figure>';
}
const featured={1:[7,'写真を替えて瞳の光を比べ直した最後の一枚'],2:[5,'同じ実写を基準に、二つのモデルの翼を並べた'],4:[6,'首から尾へ伸びる線を背後から追った'],5:[6,'翼を打ち下ろし、再び持ち上げるまでの4場面'],8:[6,'青だけでなく、同じ鳥の胸のオレンジ色も測った'],9:[5,'赤枠に注目。先端の細さを比べる']};
function record(i){
 const n=notes[i-1], story=window.BIO_STORIES[i], extra=i+'c';
 for(let b of el('selector').children)b.setAttribute('aria-pressed',Number(b.dataset.team)===i);
 const render=([title,body])=>'<h4>'+title+'</h4><p>'+body+'</p>';
 const material='<div class="read-links">'+readButton(i,i,i===1?'提出比較図を読む':'発表を最初から読む','primary')+
 (pages[extra]?readButton(i,extra,'別冊の比較図'):'')+'</div>';
 const links='<div class="recTop"><b>第'+i+'班　/　'+n.award+(i===3?'（静止比較）':'')+'</b><a href="#team-'+i+'" aria-label="第'+i+'班への固定リンク">#0'+i+'</a></div>';
 let body;
 if(story){
  body='<h3>'+story.title+'</h3>'+material+'<p>'+story.lead+'</p>'+evidence(i,...story.hero,true)+
  '<div class="insight">'+render(story.sections[0])+'<div class="picks">'+story.picks.map(it=>evidence(i,...it)).join('')+'</div>'+
  render(story.sections[1])+'<p class="care">'+story.after+'</p>'+(i===3?'<button class="show-full" data-read="3c" data-page="10">重なる前の「足の指」の比較図を開く →</button>':'')+
  '<div class="focus-note"><h4>ここが光った</h4><p>'+story.praise+'</p></div></div>';
 }else{
  body='<h3>'+n.title+'</h3>'+material+'<p>'+n.find+'</p>'+evidence(i,...featured[i],true)+'<p>'+n.method+'</p>';
 }
 const accolade='<p class="accolade"><strong>受賞のポイント</strong>'+recognized[i]+'</p>';
 el('record').innerHTML=links+body.replace('</h3>','</h3>'+accolade)+
 '<div class="references"><h4>もう少し見てみる　<span>展示用の参考写真</span></h4><div class="gallery">'+n.photos.map(k=>'<figure><button data-photo="'+k+'" aria-label="実写を拡大：'+photos[k][0]+' '+photos[k][1]+'"><img src="'+src(k)+'" alt="カワセミの参考写真">'+
 '<span aria-hidden="true">＋</span></button><figcaption>'+credit(k)+'</figcaption></figure>').join('')+'</div></div>'+
 '<div class="next"><p>'+(story||n).next+'</p>'+
 '<a class="arrow" href="../index.html?motion='+motionForTeam[i]+'">開催後の3Dで見る：'+motionNames[motionForTeam[i]]+'</a></div>'+
 '<div class="pager"><button data-step="'+(i===1?9:i-1)+'">← 前の班</button><span>'+i+' / 9</span><button data-step="'+(i===9?1:i+1)+'">次の班 →</button></div>';
 const authors=el('authors-'+i);
 if(authors)el('record').querySelector('h3').after(authors.content.cloneNode(true));
}
function choose(i,scroll){
 record(i);
 if(scroll){
 const target=window.matchMedia('(max-width:780px)').matches?el('record'):el('field');
 target.scrollIntoView({block:'start'});el('record').focus({preventScroll:true});
 }
}
function jump(){
 const match=location.hash.match(/^#team-([1-9])$/);
 if(match)choose(Number(match[1]),true);
}
record(6);jump();window.addEventListener('hashchange',jump);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-team],[data-step],[data-photo],a[href^="#team-"]');
 if(!b)return;
 const i=Number(b.dataset.step||b.dataset.team);
 if(i){
 history.replaceState(null,'','#team-'+i);
 choose(i,true);
 }else if(b.dataset.photo){
 const k=b.dataset.photo,d=el('zoom');el('detail').setAttribute('aria-pressed','false');
 d.querySelector('img').src=src(k);d.querySelector('img').alt='実写：カワセミ';
 d.querySelector('p').innerHTML=credit(k);d.showModal();
 }else if(b.hash===location.hash)jump();
});
el('zoom').addEventListener('click',e=>{if(e.target===el('zoom'))el('zoom').close()});
el('detail').addEventListener('click',e=>{
 const b=el('detail'),rect=b.getBoundingClientRect();
 const x=e.detail?(e.clientX-rect.left)/rect.width:0.5;
 const y=e.detail?(e.clientY-rect.top)/rect.height:0.5;
 b.querySelector('img').style.transformOrigin=x*100+'% '+y*100+'%';
 b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
});
el('credits').innerHTML=Object.keys(photos).map(k=>'<li><a target="_blank" rel="noopener noreferrer" href="'+photoURL(k)+'">'+photos[k][0]+' · '+photos[k][1]+'</a></li>').join('');
function openSources(){
  if(location.hash==='#sources'){
    el('sources').open=true;
    el('sources').scrollIntoView({block:'start'});
  }
}
window.addEventListener('hashchange',openSources);
openSources();
