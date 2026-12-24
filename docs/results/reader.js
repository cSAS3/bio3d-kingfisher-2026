// The original presentations stay offline. Each page is a reviewed, flattened exhibit.
(() => {
  'use strict';
  let panel;
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-read]');
    if (!link) return;
    const team = link.dataset.read;
    const deck = window.BIO_PAGES?.[team];
    if (!deck?.slides?.length) return;
    event.preventDefault();
    panel ??= makeReader();
    panel.open(link, team, deck, Number(link.dataset.page) || 1);
  });

  function makeReader() {
    const dialog = document.createElement('dialog');
    dialog.id = 'reader';
    dialog.lang = 'ja';
    dialog.setAttribute('aria-labelledby', 'reader-team reader-title');
    dialog.innerHTML = `
      <div class="rd-bar">
        <b id="reader-team"></b>
        <span id="reader-title"></span>
        <button id="reader-zoom" type="button" aria-controls="reader-stage" aria-pressed="false">拡大</button>
        <button id="reader-close" type="button" autofocus>閉じる <span aria-hidden="true">×</span></button>
      </div>
      <div id="reader-stage" role="region" tabindex="0" aria-label="発表資料" aria-describedby="reader-help">
        <img id="reader-page" alt="" draggable="false" hidden>
        <span id="reader-load" role="status">読み込み中…</span>
        <button type="button" id="reader-retry" hidden>もう一度読み込む</button>
      </div>
      <div class="rd-info">
        <div class="rd-label" aria-live="polite" aria-atomic="true">
          <b id="reader-count"></b>
          <span id="reader-caption"></span>
        </div>
        <div class="rd-controls">
          <button id="reader-prev" type="button" aria-label="前のページ"><span aria-hidden="true">←</span> 前へ</button>
          <div id="reader-pages" role="group" aria-label="ページを選ぶ"></div>
          <button id="reader-next" type="button" aria-label="次のページ">次へ <span aria-hidden="true">→</span></button>
        </div>
        <p id="reader-help"></p>
      </div>`;
    document.body.append(dialog);
    const get = name => dialog.querySelector('#reader-' + name);
    const stage = get('stage'), image = get('page'), zoom = get('zoom');
    const list = get('pages'), prev = get('prev'), next = get('next');
    const status = get('load'), retry = get('retry');
    let slides, index, launcher, enlarged = false, start = null;

    // Center pages of any aspect ratio and keep the chosen detail in view on zoom.
    function size() {
      if (!dialog.open || image.hidden || !image.naturalWidth) return;
      const fit = Math.min(stage.clientWidth / image.naturalWidth, stage.clientHeight / image.naturalHeight);
      const scale = fit * (enlarged ? (stage.clientWidth < 650 ? 3.4 : 2.25) : 1);
      image.style.width = Math.floor(image.naturalWidth * scale) + 'px';
      image.style.height = Math.floor(image.naturalHeight * scale) + 'px';
    }
    new ResizeObserver(size).observe(stage);
    function magnify(value, x = .5, y = .5) {
      enlarged = value;
      stage.classList.toggle('rd-large', value);
      zoom.setAttribute('aria-pressed', String(value));
      zoom.textContent = value ? '全体表示' : '拡大';
      get('help').textContent = value
        ? 'ドラッグで移動。資料を押すと全体に戻ります。'
        : '見たい部分を押すと拡大。左右のキーかスワイプでページをめくれます。';
      size();
      stage.scrollLeft = image.offsetWidth * x - stage.clientWidth / 2;
      stage.scrollTop = image.offsetHeight * y - stage.clientHeight / 2;
    }
    function show(number) {
      if (number < 0 || number >= slides.length) return;
      index = number;
      const item = slides[index], caption = item.caption || '';
      get('count').textContent = (index + 1) + ' / ' + slides.length;
      get('caption').textContent = caption;
      for (const button of list.children) {
        if (Number(button.value) === index) {
          button.setAttribute('aria-current', 'page');
          list.scrollLeft = button.offsetLeft + (button.offsetWidth - list.clientWidth) / 2;
        } else button.removeAttribute('aria-current');
      }
      prev.disabled = index === 0;
      next.disabled = index === slides.length - 1;
      if (prev.disabled && prev === document.activeElement) next.focus();
      if (next.disabled && next === document.activeElement) prev.focus();
      image.hidden = zoom.disabled = retry.hidden = true;
      status.hidden = false;
      status.textContent = '読み込み中…';
      magnify(false);
      image.alt = get('team').textContent + '　' + (index + 1) + 'ページ　' + caption;
      image.src = item.src;
    }
    image.onload = () => {
      status.hidden = true;
      image.hidden = zoom.disabled = false;
      size();
    };
    image.onerror = () => {
      status.textContent = 'このページを表示できませんでした。';
      retry.hidden = false;
    };
    retry.onclick = () => show(index);
    zoom.onclick = () => magnify(!enlarged);
    prev.onclick = () => show(index - 1);
    next.onclick = () => show(index + 1);
    get('close').onclick = () => dialog.close();
    list.onclick = event => {
      const button = event.target.closest('button');
      if (button) show(Number(button.value));
    };
    dialog.onkeydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target === stage && enlarged && event.key.startsWith('Arrow')) return;
      const page = {ArrowLeft: index - 1, PageUp: index - 1, ArrowRight: index + 1,
        PageDown: index + 1, Home: 0, End: slides.length - 1}[event.key];
      if (typeof page === 'number') {
        event.preventDefault();
        show(page);
        if (list.contains(event.target)) list.children[index].focus({preventScroll:true});
      } else if ((event.target === stage && [' ', 'Enter'].includes(event.key)) || event.key === 'z') {
        event.preventDefault();
        if (!zoom.disabled) magnify(!enlarged);
      }
    };
    stage.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0 || image.hidden) { start = null; return; }
      start = {id:event.pointerId, x:event.clientX, y:event.clientY, left:stage.scrollLeft, top:stage.scrollTop};
      stage.setPointerCapture(event.pointerId);
    };
    stage.onpointermove = event => {
      if (start?.id !== event.pointerId || !enlarged || event.pointerType !== 'mouse') return;
      stage.scrollLeft = start.left + start.x - event.clientX;
      stage.scrollTop = start.top + start.y - event.clientY;
    };
    stage.onpointercancel = stage.onlostpointercapture = () => { start = null; };
    stage.onpointerup = event => {
      if (start?.id !== event.pointerId) return;
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      start = null;
      if (!enlarged && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        show(index + (dx < 0 ? 1 : -1));
      } else if (Math.hypot(dx,dy) < 8) {
        const rect = image.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width, y = (event.clientY - rect.top) / rect.height;
        if (x >= 0 && x <= 1 && y >= 0 && y <= 1) magnify(!enlarged, x, y);
      }
    };
    dialog.onclose = () => {
      if (dialog.open) return;
      document.documentElement.classList.remove('bio-reader-open');
      image.hidden = true;
      image.removeAttribute('src');
      launcher?.focus({preventScroll:true});
    };
    return {open(link, team, deck, page) {
      launcher = link;
      slides = deck.slides;
      get('team').textContent = '第' + parseInt(team,10) + '班';
      get('title').textContent = deck.title;
      list.replaceChildren();
      slides.forEach((slide, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.value = String(i);
        b.textContent = String(i + 1);
        b.setAttribute('aria-label', (i + 1) + 'ページ');
        b.title = slide.caption || '';
        list.append(b);
      });
      dialog.querySelector('.rd-controls').hidden = slides.length < 2;
      document.documentElement.classList.add('bio-reader-open');
      dialog.showModal();
      show(Math.max(0, Math.min(slides.length - 1, Math.trunc(page) - 1)));
    }};
  }
})();
