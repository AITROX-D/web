(() => {
  'use strict';
  const name = location.pathname.split('/').pop() || 'index.html';
  const page = name.endsWith('.html') ? name : name + '.html';
  const main = document.querySelector('main');
  const base = [...main.children];
  const originalSections = base.filter(el => el.tagName === 'SECTION');
  const originals = new Map();
  const baseStyle = new WeakMap();
  const managed = new WeakMap();
  const areas = new Map();
  const slideItems = new Set(['showcase-img', 'showcase-title', 'showcase-desc']);
  const key = el => el.dataset.hid + (slideItems.has(el.id) ? ':' + document.querySelector('.hero-frame').dataset.slide : '');
  const style = document.createElement('style');
  style.textContent = `
    .huaira-extra { padding: 32px 5%; background:white; color:var(--ink); }
    .huaira-extra > .huaira-row { max-width:1320px; margin:auto; display:grid; gap:18px; }
    .huaira-extra figure { margin:0; min-width:0; }
    .huaira-extra img { display:block; width:100%; height:auto; object-fit:cover; }
    .huaira-extra figcaption { margin-top:8px; font-size:1rem; line-height:1.5 }
    .huaira-extra :is(h2,p) { margin:0; color:inherit; }
    .huaira-extra h2 { font-size:clamp(28px,4vw,56px); line-height:1.1; }
    .huaira-extra p { font-size:18px; line-height:1.6; }
    [data-hid] { overflow-wrap:anywhere; }
    [data-huaira-text] :is(em,strong,b,span) { color:inherit!important; font-size:inherit!important; }
    @media(max-width:620px){.huaira-row{grid-template-columns:1fr!important}}
  `;
  document.head.append(style);
  base.forEach((el,i) => {
    el.dataset.area = 'base'+i;
    areas.set(el.dataset.area, el);
  });
  // Stable ids preserve saved text and photo edits from the first editor.
  const extraText = 'a.btn, .feature-secondary, .hero-note, .project-info>span, .access-grid a small, .prep li, .photo-label, .process-note strong, .featured-work strong, .featured-work small, .featured-work b, .feature-photo span, .gallery-card span, .contact-options strong, .record-card small, .detail-list dd, .detail-list dt, .textlink';
  [...main.querySelectorAll(extraText)].forEach((el,i) => {
    if(!el.dataset.hid && !el.closest('[data-hid]') && !el.querySelector('[data-hid]')) el.dataset.hid='label'+i;
  });
  const items = [...main.querySelectorAll('[data-hid]')];
  let data = {};
  let resolvePhoto = value => value;
  let structure = '';
  const paletteNames = ['--brand','--brand2','--accent','--ink','--muted','--paper'];
  function setStyle(el, name, value) {
    if (value == null || value === '') return;
    el.style.setProperty(name, value, 'important');
  }
  function updateItem(el, edit = {}) {
    const id = key(el);
    if (!baseStyle.has(el)) baseStyle.set(el,el.getAttribute('style'));
    if (!originals.has(id)) {
      originals.set(id, {html:el.innerHTML, src:el.getAttribute('src'), alt:el.alt, style:baseStyle.get(el)});
    }
    const orig = originals.get(id);
    const prior = managed.get(el);
    if (!prior && !Object.keys(edit).length) return;
    if (orig.style) el.setAttribute('style',orig.style);
    else el.removeAttribute('style');
    if (el.tagName === 'IMG') {
      const source = resolvePhoto(edit.src) || orig.src;
      if (source && el.getAttribute('src') !== source) el.src = source;
      el.alt = edit.alt ?? orig.alt ?? '';
      const gallery = el.closest('[data-photo]');
      if (gallery) gallery.dataset.photo = source;
      setStyle(el,'object-fit',edit.fit);
      if (edit.x != null || edit.y != null) setStyle(el,'object-position',(edit.x ?? 50)+'% '+(edit.y ?? 50)+'%');
      if (edit.ratio && !el.closest('.hero-frame')) {
        setStyle(el,'aspect-ratio',edit.ratio);
        setStyle(el,'height','auto');
        setStyle(el,'max-height','none');
      }
      if(edit.width != null && !el.closest('.hero-frame')) {
        setStyle(el,'display','block');
        setStyle(el,'width',edit.width+'%');
        setStyle(el,'margin-inline-start',edit.align === 'left' ? '0' : 'auto');
        setStyle(el,'margin-inline-end',edit.align === 'right' ? '0' : 'auto');
      }
      if(edit.radius != null) setStyle(el,'border-radius',edit.radius+'px');
      if(el.closest('.huaira-extra')) {
        const caption = el.nextElementSibling;
        caption.textContent = edit.caption || '';
        caption.hidden = !edit.caption;
      }
    } else {
      if (edit.text != null) {
        if (el.textContent !== edit.text || el.childElementCount) el.textContent = edit.text;
        setStyle(el,'white-space','pre-line');
      } else if (prior?.text != null && el.innerHTML !== orig.html) el.innerHTML = orig.html;
      el.toggleAttribute('data-huaira-text',!!(edit.color || edit.size));
      setStyle(el,'color',edit.color);
      setStyle(el,'text-align',edit.align);
      if (edit.align && el.matches('a.btn')) setStyle(el,'justify-content', edit.align==='center'?'center':edit.align==='right'?'flex-end':'flex-start');
      setStyle(el,'font-family',edit.font);
      setStyle(el,'font-weight',edit.bold == null ? null : edit.bold ? '800':'400');
      setStyle(el,'font-style',edit.italic == null ? null : edit.italic ? 'italic':'normal');
      if(edit.size) setStyle(el,'font-size',edit.size>32 ? 'clamp(28px, '+(edit.size/7.5)+'vw, '+edit.size+'px)' : edit.size+'px');
      if(edit.line) setStyle(el,'line-height',String(edit.line));
    }
    setStyle(el,'background-color',edit.bg);
    if(edit.hidden) setStyle(el,'display','none');
    managed.set(el, {...edit});
  }
  function rebuild(blocks) {
    for (const el of main.querySelectorAll('.huaira-extra')) {
      areas.delete(el.dataset.area);
      el.remove();
    }
    items.splice(0,items.length,...main.querySelectorAll('[data-hid]'));
    for (const block of blocks) {
      const section = document.createElement('section');
      section.className = 'huaira-extra';
      section.dataset.area = block.id;
      const row = document.createElement('div');
      row.className = 'huaira-row';
      for (const id of block.ids) {
        const el = document.createElement(block.type==='photos' ? 'img' : block.type==='title' ? 'h2' : 'p');
        el.dataset.hid = id;
        if (block.type==='photos') {
          const figure = document.createElement('figure');
          const cap = document.createElement('figcaption');
          cap.hidden = true;
          figure.append(el,cap);
          row.append(figure);
        } else row.append(el);
        items.push(el);
      }
      section.append(row);
      areas.set(block.id,section);
    }
  }
  function sequence(settings) {
    let ids = base.map(el => el.dataset.area);
    if (settings.order && !settings.sequence) {
      let order = settings.order;
      if (page === 'index.html' && order.length === 5) order = order.flatMap(id => id===4 ? [4,5] : [id]);
      let count = 0;
      ids = base.map(el => el.tagName==='SECTION' ? originalSections[order[count++]]?.dataset.area || el.dataset.area : el.dataset.area);
    }
    return [...new Set([...(settings.sequence || ids), ...areas.keys()])].filter(id => areas.has(id));
  }
  const initialAreaStyles = new WeakMap();
  function applyArea(el, config = {}) {
    if (!initialAreaStyles.has(el)) initialAreaStyles.set(el,el.style.cssText);
    el.style.cssText = initialAreaStyles.get(el);
    setStyle(el,'background',config.bg);
    if (config.hidden) setStyle(el,'display','none');
    if (config.padding != null) setStyle(el,'padding-block',config.padding+'px');
    const row = el.querySelector('.huaira-row');
    if (row) {
      row.style.gridTemplateColumns='repeat('+Math.min(config.columns || 3,row.children.length)+', minmax(0,1fr))';
      row.style.gap=(config.gap ?? 18)+'px';
      row.style.width=(config.width ?? 100)+'%';
    }
  }
  function apply(config = {}, resolver = resolvePhoto) {
    data = config;
    resolvePhoto = resolver;
    const settings = data[page] || {};
    const blocks = settings.blocks || [];
    const fingerprint = JSON.stringify(blocks);
    if(structure!==fingerprint) { rebuild(blocks); structure=fingerprint; }
    const ids=sequence(settings);
    ids.forEach((id,i)=>{
      const el=areas.get(id);
      if(main.children[i] !== el) main.insertBefore(el, main.children[i] || null);
      applyArea(el,settings.areas?.[id]);
    });
    for (const name of paletteNames) {
      const val=data.palette?.[name];
      if(val) document.documentElement.style.setProperty(name,val);
      else document.documentElement.style.removeProperty(name);
    }
    document.body.style.backgroundColor=data.palette?.['--paper'] || '';
    const hero = document.querySelector('.hero-layout');
    if(hero) {
      const reverse = settings.reverse && innerWidth>850;
      hero.style.direction=reverse?'rtl':'';
      for(const child of hero.children) child.style.direction=reverse?'ltr':'';
      const background=settings.areas?.[hero.parentElement.dataset.area]?.bg || data.palette?.banner;
      hero.style.setProperty('--banner',background || '#112b46');
      const visual=hero.querySelector('.hero-visual');
      visual.style.setProperty('--photo-inset', (100-(settings.heroWidth ?? 68))+'%');
    }
    for (const el of items) updateItem(el,settings[key(el)]);
  }
  window.huairaPage = {page,items,key,apply,areas,sequence,originals,updateItem};
  apply(window.disenoHuaira);
  document.addEventListener('click', e => {
    if(e.target.closest('#next-slide,#prev-slide,[data-slide-to]')) apply(data);
  });
  window.addEventListener('resize',()=>apply(data));
})();
