/* Export only user-selected evidence. */
(() => {
  "use strict";
  const host = document.getElementById("evidence-tools");
  if (!host) return;
  const photos = {R01:["renshuchu","350405908"], R06:["leaf0605","462123097"], R03:["leaf0605","368458609"]};
  const views = {"07":"右向き","03":"左向き","05":"背面"};
  const el = (tag, str, parent) => {const n=document.createElement(tag); if(str) n.textContent=str; if(parent) parent.append(n); return n;};
  const action = (parent, label, run) => {const b=el("button",label,parent); b.type="button"; b.addEventListener("click",run);return b;};
  const api = () => {if(!window.studioEvidence) throw new Error("観察画面の準備ができていません。入力を変えずに、もう一度試してください。");return window.studioEvidence;};
  host.classList.add("evidence-extras");
  const root=el("details",null,host);
  el("summary","固定画像と観察メモをまとめて画像にする（任意）",root);

  el("p","最初に用意された組の画像・印・メモだけが入ります。自分で選んだ写真や回した3Dは、上の比較図から保存してください。",root);
  const notice=el("p","",root);notice.setAttribute("role","status");
  const pickLabel=el("label","図に使う比較　",root);
  const pick=el("select",null,pickLabel);
  function syncTrials(){
    const options=(window.studioEvidence?.get().rounds||[]).slice(1);
    const key=r=>r.photo+":"+r.view, signature=options.map(key).join("|");
    if(pick.dataset.choices===signature)return;
    const old=pick.value;pick.dataset.choices=signature;pick.replaceChildren();
    el("option","最初の比較だけ",pick).value="";pick.disabled=!options.length;
    for(const r of options){el("option",r.condition+"　写真 "+r.photo+"／視点 "+r.view,pick).value=key(r);}
    if(options.some(r=>key(r)===old))pick.value=old;
  }
  syncTrials();document.addEventListener("studio-changed",syncTrials);
  const exportBtn=action(root,"固定画像とメモをPNGで保存",async()=>{
    exportBtn.disabled=true;
    try {
      const s=api().get(), a=s.rounds[0];
      if(!a) throw new Error("比較の画像を開き直してから保存してください。");
      const b=s.rounds.slice(1).find(r=>r.photo+":"+r.view===pick.value);
      const rounds=b?(a.note?.trim()||a.pmark||a.mmark?[a,b]:[b]):[a];
      const img=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error("教材画像を開けません。basic フォルダーを含めて開いてください。"));i.src=src;});
      const imageRows=await Promise.all(rounds.map(async r=>[await img("basic/"+r.photo+".webp"),await img("basic/view-"+r.view+".webp")]));
      const cv=document.createElement("canvas");cv.width=1450;cv.height=226+rounds.length*604+163;
      const c=cv.getContext("2d"); if(!c)throw new Error("画像を作れません。印刷用の表示を使ってください。");
      c.fillStyle="#f6f8f3";c.fillRect(0,0,cv.width,cv.height);
      const lines=(str,x,y,width,limit,size,color="#163e3b",bold=false)=>{
        c.fillStyle=color;c.font=(bold?"bold ":"")+size+'px "Yu Gothic", Meiryo, sans-serif';c.textBaseline="top";
        const arr=[];let line="";
        for(const ch of String(str||"").replace(/\s+/g," ")){if(line&&c.measureText(line+ch).width>width){arr.push(line);line="";}line+=ch;}if(line)arr.push(line);
        arr.slice(0,limit).forEach((v,k)=>c.fillText(k===limit-1&&arr.length>limit?v.slice(0,-1)+"…":v,x,y+k*(size+7),width));
      };
      lines("BIO3D   /   観察比較図",42,26,1340,1,23,"#16766c",true);
      lines(s.prediction?.trim()||"カワセミの写真と静止3Dを比べる",42,68,1350,2,32,"#133c39",true);
      lines("注目したところ："+(s.question?.split("についての問い・予想：")[0]||"自由テーマ"),42,155,1340,1,23);
      rounds.forEach((r,i)=>{
        const y=225+i*604; c.fillStyle="#fff";c.fillRect(26,y,1398,578);
        lines(r.condition+"　写真 "+r.photo+"　／　静止3D："+views[r.view]+"（視点 "+r.view+"）",50,y+15,1345,1,26,"#154940",true);
        imageRows[i].forEach((image,j)=>{
          const x=55+j*680, by=y+63, h=390, w=h*1000/760, bx=x+(645-w)/2;
          c.fillStyle="#edf1ef";c.fillRect(bx,by,w,h);
          const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight),dw=scale*image.naturalWidth,dh=scale*image.naturalHeight;
          c.drawImage(image,bx+(w-dw)/2,by+(h-dh)/2,dw,dh);
          const p=j?r.mmark:r.pmark;
          if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){const xx=bx+w*p.x,yy=by+h*p.y;c.beginPath();c.arc(xx,yy,13,0,Math.PI*2);c.strokeStyle="#fff";c.lineWidth=6;c.stroke();c.strokeStyle="#af3100";c.lineWidth=3;c.stroke();}
        });
        const [who,id]=photos[r.photo];lines(who+" · CC0 · inaturalist.org/photos/"+id,52,y+463,670,1,19);
        lines("CASE-A-2025 · 新谷正嶺（Seine A. Shintani） · CC BY 4.0",733,y+463,647,1,19);
        lines(r.note?"観察："+r.note:"",52,y+500,1320,2,24);
      });
      const y=225+rounds.length*604;
      lines("いま言えること："+(s.conclusion||"まだ検証中"),42,y+4,1350,2,25,"#173e36",true);
      lines("比較配置と丸印は編集。実写とモデルは同一個体とは限りません。表示を超える長文は作業JSON・印刷で確認。",42,y+88,1360,1,20);
      lines("モデル「Reference-to-One カワセミ3Dデジタル標本」 ｜ https://creativecommons.org/licenses/by/4.0/",42,y+120,1360,1,18);
      const blob=await new Promise((resolve,reject)=>{try{cv.toBlob(b=>b?resolve(b):reject(new Error("画像に保存できませんでした。")),"image/png");}catch{reject(new Error("直接開いたファイルではPNG出力を制限するブラウザーがあります。先に作業JSONを保存し、起動用ファイルで開き直して復元するか、印刷で持ち帰ってください。"));}});
      const u=URL.createObjectURL(blob), link=el("a");link.href=u;link.download="Bio3D_観察比較図.png";link.click();setTimeout(()=>URL.revokeObjectURL(u),4000);notice.textContent="比較図を書き出しました。これは発表に貼る画像です。再編集には作業JSONも保存してください。";
    }catch(e){notice.textContent=e.message||"PNGを書き出せませんでした。";}finally{exportBtn.disabled=false;}
  });

})();
