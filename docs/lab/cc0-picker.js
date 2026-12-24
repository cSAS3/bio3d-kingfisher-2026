/* Existing same-origin photographs only. No accounts, uploads, storage or third-party embeds. */
(() => {
  'use strict';
  const catalogUrl = new URL('cc0-photos.json', document.currentScript.src);
  const perPage = 12;
  // Retain only this tab's recent choices, not the previous team's photos.
  const recent=[];
  let pending, closeOpen = null;
  const key = value => String(value ?? '').trim().normalize('NFKC').toUpperCase();
  const idKey = value => key(value).replace(/^([RP])([1-9])$/, '$10$2');
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const button = (label, action, cls) => {
    const el = node('button',label,cls);
    el.type = 'button';
    el.addEventListener('click',action);
    return el;
  };
  function catalog() {
    if (!pending) pending = (async () => {
      if (catalogUrl.origin !== location.origin) throw new Error('Photo index must be on this site.');
      const res = await fetch(catalogUrl,{credentials:'same-origin',mode:'same-origin'});
      if (!res.ok) throw new Error('Photo index unavailable.');
      const data = await res.json();
      if (data.version !== 1 || !Array.isArray(data.photos) || !data.photos.length) throw new Error('Unknown photo index.');
      const photos = data.photos.map(([id,photoId,observer,view,src,previewSrc]) => {
        const ref = /^R0[1-9]$/.test(id);
        const expectedSrc = ref ? '../assets/references/ref-'+id.slice(1)+'-'+photoId+'.jpg' : '../assets/shared-photos/'+id+'.webp';
        const expectedPreview = ref ? '../assets/reference-previews/'+id+'.webp' : '../assets/shared-photos/'+id+'-preview.webp';
        if ((!ref && !/^P(?:0[1-9]|[1-9]\d{1,3})$/.test(id)) || !/^[1-9]\d*$/.test(photoId)
          || !observer || typeof observer !== 'string' || typeof view !== 'string' || src !== expectedSrc || previewSrc !== expectedPreview) throw new Error('Unexpected photo record.');
        const sourceUrl = 'https://www.inaturalist.org/photos/'+photoId;
        const label = id + (view ? '・'+view : '・カワセミの実写');
        const credit = 'iNaturalist 観察投稿者：'+observer+' / CC0 / 写真ID '+photoId;
        return Object.freeze({id, label, src, credit, sourceUrl, previewSrc, photoId, observer});
      });
      return {photos, byId:new Map(photos.map(p=>[p.id,p]))};
    })().catch(error => { pending = undefined; throw error; });
    return pending;
  }
  async function get(id) {
    if (!/^[RP]\d{2,4}$/.test(idKey(id))) return null;
    return (await catalog()).byId.get(idKey(id)) || null;
  }
  function choose(initialId) {
    if (closeOpen) closeOpen(null);
    const init = idKey(initialId);
    const launcher = document.activeElement;
    const dialog = node('dialog',undefined,'cc0pick');
    const title = node('h2','比較に使う実写を選ぶ');
    const titleId = 'cc0pick-title';
    title.id = titleId;
    dialog.setAttribute('aria-labelledby',titleId);
    const top = node('header',undefined,'cc0pick-top');
    const body = node('div',undefined,'cc0pick-body');
    const info = node('p','写真を押すと選べます。比較図では、鳥を拡大した写真と元の構図を切り替えられます。','cc0pick-help');
    const status = node('p','写真一覧を読み込んでいます…','cc0pick-status');
    status.setAttribute('role','status');
    let finish;
    const result = new Promise(resolve => {
      let done = false;
      finish = selected => {
        if (done) return;
        done = true;
        if (closeOpen === finish) closeOpen = null;
        dialog.remove();
        if (launcher?.isConnected && typeof launcher.focus === 'function') launcher.focus();
        if(selected){
          const idx=recent.indexOf(selected.id);if(idx!==-1)recent.splice(idx,1);
          recent.unshift(selected.id);if(recent.length>20)recent.pop();
        }
        resolve(selected);
      };
    });
    closeOpen = finish;
    const cancel = button('選ばずに閉じる',()=>finish(null),'cc0pick-close');
    top.append(title,cancel); body.append(info,status); dialog.append(top,body);
    dialog.addEventListener('cancel',ev=>{ev.preventDefault();finish(null);});
    dialog.addEventListener('close',()=>finish(null));
    document.body.append(dialog);
    dialog.showModal();
    cancel.focus();
    catalog().then(({photos,byId}) => {
      if (!dialog.isConnected) return;
      const tools = node('div',undefined,'cc0pick-tools');
      const searchLabel = node('label','写真番号・観察投稿者・向きで検索');
      const search = node('input');
      search.type='search'; search.placeholder='例：R01、右向き、P15';
      searchLabel.append(search);
      const typeLabel = node('label','写真の範囲');
      const group = node('select');
      const countRefs = photos.filter(p=>p.id[0]==='R').length;
      for (const [value,name] of [['','すべて（'+photos.length+'枚）'],['R','基本写真（'+countRefs+'枚）'],['P','追加写真（'+(photos.length-countRefs)+'枚）']]) {
        const o = node('option',name); o.value=value; group.append(o);
      }
      if(recent.length){
        const recentOption=node('option','この画面で選んだ写真（'+recent.length+'枚）');
        recentOption.value='recent';group.append(recentOption);
      }
      typeLabel.append(group); tools.append(searchLabel,typeLabel); body.insertBefore(tools,status);
      const filters=node('div',undefined,'cc0pick-filters');
      const angleCount=photos.filter(p=>!p.label.endsWith('・カワセミの実写')).length;
      filters.append(node('span','向きの記録がある'+angleCount+'枚から探す'));
      for(const term of ['右向き','左向き','背面','正面']){
        filters.append(button(term,()=>{search.value=term;group.value='';page=0;render();}));
      }
      filters.append(button('すべてに戻す',()=>{search.value='';group.value='';page=0;render();}));
      body.insertBefore(filters,status);
      const grid = node('div',undefined,'cc0pick-grid');
      const nav = node('div',undefined,'cc0pick-pages');
      let page = Math.max(0,Math.floor(photos.findIndex(p=>p.id===init)/perPage));
      const prev=button('前の写真',()=>{page--;render();});
      const next=button('次の写真',()=>{page++;render();});
      const marker=node('span');
      const explore=button('別のページを試す',()=>{
        if(available<2)return;
        page=(page+1+Math.floor(Math.random()*(available-1)))%available;
        render();
      });
      let available=0;
      nav.append(prev,marker,next,explore); body.append(nav,grid);
      function render() {
        const q=key(search.value);
        const exact=byId.get(idKey(search.value));
        const pool=group.value==='recent'?recent.map(id=>byId.get(id)):group.value?photos.filter(p=>p.id[0]===group.value):photos;
        const matches=pool.filter(p=> (!q || (exact ? p===exact : key([p.label,p.photoId,p.observer].join(' ')).includes(q))));
        const pages=Math.ceil(matches.length/perPage);
        available=pages;explore.disabled=pages<2;
        for(const btn of filters.querySelectorAll('button:not(:last-child)')){
          btn.setAttribute('aria-pressed',String(btn.textContent===q&&!group.value));
        }
        page=Math.min(Math.max(0,page),Math.max(0,pages-1));
        const start=page*perPage,shown=matches.slice(start,start+perPage);
        grid.replaceChildren();
        for (const p of shown) {
          const card=node('div',undefined,'cc0pick-card');
          const pick=button('',()=>finish(p),'cc0pick-photo');
          pick.setAttribute('aria-label','写真 '+p.label+' を選ぶ');
          if (p.id===init) pick.setAttribute('aria-current','true');
          const img=node('img'); img.src=p.previewSrc; img.loading='lazy'; img.decoding='async'; img.alt='';
          pick.append(img,node('span',p.label+(p.id===init?'（選択中）':'')));
          const link=node('a','出典'); link.href=p.sourceUrl; link.target='_blank'; link.rel='noopener noreferrer';
          link.setAttribute('aria-label',p.id+' の出典を新しいタブで開く');
          const credit=node('small','CC0 · '+p.observer+'　'); credit.append(link); card.append(pick,credit); grid.append(card);
        }
        status.textContent=matches.length ? matches.length+'枚中 '+(start+1)+'〜'+(start+shown.length)+'枚を表示' : '該当する写真がありません。写真番号・検索語・範囲を変えてください。';
        marker.textContent=pages ? (page+1)+' / '+pages : '0 / 0';
        prev.disabled=page<=0; next.disabled=page+1>=pages;
        dialog.scrollTop = 0;
      }
      search.addEventListener('input',()=>{page=0;render();});
      group.addEventListener('change',()=>{page=0;render();});
      render(); search.focus();
    }).catch(()=>{
      if (dialog.isConnected) status.textContent='写真一覧を読み込めませんでした。この画面を閉じ、もう一度お試しください。比較図は変更されません。';
    });
    return result;
  }
  window.bio3dCC0 = Object.freeze({choose,get});
})();
