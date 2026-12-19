/* 26-portfolios.js — หลายพอร์ต + พอร์ตเดโม (v71)
   ข้อมูล/การกรองอยู่ใน 02-api.js (window.tjPort) · ไฟล์นี้ทำหน้าจอ:
   - ปุ่มสลับพอร์ต (แถบข้าง + หัวหน้าภาพรวมบนมือถือ)
   - แถบแจ้ง "โหมดเดโม" / "มุมมองรวม" บนหน้าภาพรวมและหน้าบันทึกเทรด
   - หน้าต่าง "จัดการพอร์ต" (สร้าง · แก้ชื่อ/สี · รีเซ็ตเดโม · ลบ) + เมนูในตั้งค่า */
(function(){
  const P = window.tjPort; if(!P) return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt$ = n => '$'+(Number(n)||0).toLocaleString('en-US',{maximumFractionDigits:2});
  const COLORS = ['#2F7A4F','#2B5797','#6B4BA8','#C0612B','#A87B12','#B83A6B','#0E7490','#52525B'];
  const DEMO_COLOR = '#D97706';
  const colorOf = p => p ? (p.color || (p.type==='demo' ? DEMO_COLOR : (p.id===P.MAIN ? 'var(--brand)' : COLORS[0]))) : 'var(--brand)';
  function toast(msg){ const o=document.querySelector('.tj-toast'); if(o) o.remove(); const t=document.createElement('div'); t.className='tj-toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(), 2600); }

  // ══════════ ปุ่มสลับพอร์ต ══════════
  function chipHTML(){
    const a = P.active();
    if(a===P.ALL_REAL) return '<span class="tj-port-dot tj-port-dot-all"></span><span class="tj-port-name">รวมพอร์ตจริง</span>';
    const p = P.get(a);
    return '<span class="tj-port-dot" style="background:'+colorOf(p)+'"></span><span class="tj-port-name">'+esc(p?p.name:'พอร์ตหลัก')+'</span>'+(p&&p.type==='demo'?'<span class="tj-port-demo">DEMO</span>':'');
  }
  function mountSwitchers(){
    const side = document.querySelector('.tj-sidebar .tj-side-add');
    if(side && !$('tj-port-side')){
      const b = document.createElement('button'); b.type='button'; b.id='tj-port-side'; b.className='tj-port-switch';
      b.setAttribute('aria-label','เลือกพอร์ต'); b.addEventListener('click', e=>{ e.stopPropagation(); openMenu(b); });
      side.parentNode.insertBefore(b, side);
    }
    // มือถือ: แถบข้างถูกซ่อน → วางปุ่มเล็กไว้หน้าตัวเลือกเดือนบนหน้าภาพรวม
    const top = document.querySelector('.pj-period-slot[data-for="dashboard"]');
    if(top && !$('tj-port-top')){
      const b = document.createElement('button'); b.type='button'; b.id='tj-port-top'; b.className='tj-port-switch tj-port-switch-sm';
      b.setAttribute('aria-label','เลือกพอร์ต'); b.addEventListener('click', e=>{ e.stopPropagation(); openMenu(b); });
      top.insertBefore(b, top.firstChild);
    }
  }
  function paint(){
    mountSwitchers();
    const html = chipHTML()+'<i class="fa-solid fa-chevron-down tj-port-caret"></i>';
    ['tj-port-side','tj-port-top'].forEach(id=>{ const el=$(id); if(el) el.innerHTML = html; });
    const demo = P.isDemoView(), all = P.active()===P.ALL_REAL;
    document.body.classList.toggle('tj-demo-mode', demo);
    document.body.classList.toggle('tj-allreal-mode', all);
    // ซ่อนปุ่มสลับถ้ามีพอร์ตเดียว (ผู้ใช้เดิม) — ยังเข้าจัดการพอร์ตได้จากตั้งค่า
    const multi = P.list().length > 1;
    ['tj-port-side','tj-port-top'].forEach(id=>{ const el=$(id); if(el) el.style.display = multi ? '' : 'none'; });
    paintBanners(demo, all);
  }
  function paintBanners(demo, all){
    ['dashboard','add-trade'].forEach(sec=>{
      const host = $(sec); if(!host) return;
      let b = host.querySelector(':scope > .tj-port-banner');
      if(!demo && !all){ if(b) b.remove(); return; }
      if(!b){ b = document.createElement('div'); b.className='tj-port-banner print-hide'; host.insertBefore(b, host.firstChild); }
      const p = P.get(P.active());
      b.classList.toggle('is-demo', demo);
      b.innerHTML = demo
        ? '<i class="fa-solid fa-flask"></i><div><b>โหมดฝึก · '+esc(p?p.name:'')+'</b><span>เทรดที่บันทึกตอนนี้อยู่ในพอร์ตเดโม ไม่ปนกับพอร์ตจริง</span></div><button type="button" class="tj-port-banner-btn">สลับพอร์ต</button>'
        : '<i class="fa-solid fa-layer-group"></i><div><b>มุมมองรวมพอร์ตจริงทั้งหมด</b><span>ไม่รวมพอร์ตเดโม · บันทึกใหม่จะเข้า "'+esc(P.label(P.MAIN))+'"</span></div><button type="button" class="tj-port-banner-btn">สลับพอร์ต</button>';
      b.querySelector('.tj-port-banner-btn').addEventListener('click', e=>{ e.stopPropagation(); openMenu(e.currentTarget); });
    });
  }

  // ══════════ เมนูเลือกพอร์ต ══════════
  let menu = null;
  function closeMenu(){ if(menu){ menu.remove(); menu=null; } }
  function openMenu(anchor){
    if(menu){ closeMenu(); return; }
    const a = P.active(), list = P.list();
    const real = list.filter(p=>p.type!=='demo'), demo = list.filter(p=>p.type==='demo');
    const item = p => '<button type="button" data-id="'+esc(p.id)+'" class="'+(a===p.id?'on':'')+'"><span class="tj-port-dot" style="background:'+colorOf(p)+'"></span><span class="tj-port-name">'+esc(p.name)+'</span>'+(p.type==='demo'?'<span class="tj-port-demo">DEMO</span>':'')+(a===p.id?'<i class="fa-solid fa-check"></i>':'')+'</button>';
    let h = '<div class="tj-port-menu-lbl">พอร์ตจริง</div>'+real.map(item).join('');
    if(real.length > 1) h += '<button type="button" data-id="'+P.ALL_REAL+'" class="'+(a===P.ALL_REAL?'on':'')+'"><span class="tj-port-dot tj-port-dot-all"></span><span class="tj-port-name">รวมพอร์ตจริงทั้งหมด</span>'+(a===P.ALL_REAL?'<i class="fa-solid fa-check"></i>':'')+'</button>';
    if(demo.length) h += '<div class="tj-port-menu-lbl">พอร์ตเดโม (ฝึก)</div>'+demo.map(item).join('');
    h += '<div class="tj-port-menu-sep"></div><button type="button" data-act="manage"><i class="fa-solid fa-sliders"></i><span class="tj-port-name">จัดการพอร์ต / สร้างพอร์ตเดโม</span></button>';
    menu = document.createElement('div'); menu.className='tj-port-menu'; menu.innerHTML = h;
    document.body.appendChild(menu);
    const r = anchor.getBoundingClientRect(), w = Math.max(240, r.width);
    menu.style.minWidth = w+'px';
    menu.style.top = (r.bottom + 6)+'px';
    menu.style.left = Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8))+'px';
    menu.addEventListener('click', e=>{
      const b = e.target.closest('button'); if(!b) return;
      closeMenu();
      if(b.dataset.act==='manage') return openManager();
      if(b.dataset.id && b.dataset.id!==P.active()){ P.setActive(b.dataset.id); toast('สลับไปที่ '+P.label(b.dataset.id)); }
    });
  }
  document.addEventListener('click', e=>{ if(menu && !menu.contains(e.target)) closeMenu(); });
  window.addEventListener('resize', closeMenu);
  document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeMenu(); });

  // ══════════ หน้าต่างจัดการพอร์ต ══════════
  function ensureModal(){
    let el = $('tjPortModal'); if(el) return el;
    el = document.createElement('div'); el.className='modal fade print-hide'; el.id='tjPortModal'; el.tabIndex=-1;
    el.innerHTML = '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable"><div class="modal-content border-0 shadow-lg" style="border-radius:20px;">'
      +'<div class="modal-header border-bottom p-4"><h5 class="modal-title fw-bold fs-5"><i class="fa-solid fa-layer-group me-2"></i>จัดการพอร์ต</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>'
      +'<div class="modal-body p-4" id="tjPortBody"></div></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', onManagerClick);
    el.addEventListener('submit', onManagerSubmit);
    return el;
  }
  let editing = null;   // id ของพอร์ตที่กำลังแก้
  async function renderManager(){
    const body = $('tjPortBody'); if(!body) return;
    const list = P.list(), a = P.active();
    let h = '';
    if(P.hasCol()===false){
      h += '<div class="tj-port-sql"><b><i class="fa-solid fa-database me-1"></i>ต้องเพิ่มคอลัมน์ในฐานข้อมูลก่อน 1 ครั้ง</b>'
        +'<span>เปิด Supabase → SQL Editor แล้วรันคำสั่งนี้ (ข้อมูลเดิมจะอยู่ในพอร์ตหลัก):</span>'
        +'<code id="tjPortSqlTxt">'+esc(P.SQL)+'</code><button type="button" class="btn btn-sm btn-outline-secondary" data-act="copysql"><i class="fa-regular fa-copy me-1"></i>คัดลอกคำสั่ง</button></div>';
    }
    h += '<div class="tj-port-list">';
    list.forEach(p=>{
      if(editing===p.id){
        h += '<form class="tj-port-row tj-port-edit" data-form="edit" data-id="'+esc(p.id)+'">'
          +'<input class="form-control form-control-sm" name="name" maxlength="40" required value="'+esc(p.name)+'">'
          +colorPicker(p.color || (p.type==='demo'?DEMO_COLOR:''))
          +'<div class="d-flex gap-2"><button class="btn btn-sm btn-dark" type="submit">บันทึก</button><button class="btn btn-sm btn-light" type="button" data-act="cancel">ยกเลิก</button></div></form>';
        return;
      }
      h += '<div class="tj-port-row'+(a===p.id?' on':'')+'">'
        +'<span class="tj-port-dot" style="background:'+colorOf(p)+'"></span>'
        +'<div class="tj-port-info"><b>'+esc(p.name)+'</b><span>'+(p.type==='demo'?'พอร์ตเดโม (ฝึก)'+(p.start?' · ทุน '+fmt$(p.start):''):(p.id===P.MAIN?'พอร์ตจริง · พอร์ตหลัก':'พอร์ตจริง'))+'</span></div>'
        +'<div class="tj-port-acts">'
        +(a===p.id?'<span class="tj-port-using">ใช้อยู่</span>':'<button type="button" data-act="use" data-id="'+esc(p.id)+'" title="ใช้พอร์ตนี้">ใช้</button>')
        +'<button type="button" data-act="edit" data-id="'+esc(p.id)+'" title="แก้ชื่อ / สี"><i class="fa-solid fa-pen"></i></button>'
        +(p.type==='demo'?'<button type="button" data-act="reset" data-id="'+esc(p.id)+'" title="รีเซ็ตพอร์ตเดโม"><i class="fa-solid fa-rotate-left"></i></button>':'')
        +(p.id!==P.MAIN?'<button type="button" class="danger" data-act="del" data-id="'+esc(p.id)+'" title="ลบพอร์ต"><i class="fa-solid fa-trash-can"></i></button>':'')
        +'</div></div>';
    });
    h += '</div>';
    h += '<form class="tj-port-new" data-form="new">'
      +'<div class="tj-port-new-ttl">สร้างพอร์ตใหม่</div>'
      +'<div class="tj-seg tj-port-type" role="group"><button type="button" data-type="demo" class="active"><i class="fa-solid fa-flask me-1"></i>เดโม (ฝึก)</button><button type="button" data-type="real"><i class="fa-solid fa-wallet me-1"></i>พอร์ตจริง</button></div>'
      +'<input type="hidden" name="type" value="demo">'
      +'<label class="form-label small mb-1 mt-2">ชื่อพอร์ต</label><input class="form-control" name="name" maxlength="40" required placeholder="เช่น Demo ฝึก SMC" value="พอร์ตเดโม">'
      +'<label class="form-label small mb-1 mt-2">เงินทุนเริ่มต้น ($)</label><input class="form-control" name="start" type="number" min="0" step="any" value="10000">'
      +'<div class="small text-muted mt-1" data-hint>ระบบจะบันทึกเป็นยอดฝากเงินแรกของพอร์ตให้ (ใส่ 0 ถ้าไม่ต้องการ)</div>'
      +'<button class="btn w-100 mt-3 fw-bold tj-port-create" type="submit"><i class="fa-solid fa-plus me-1"></i>สร้างและสลับไปพอร์ตนี้</button>'
      +'</form>';
    body.innerHTML = h;
  }
  function colorPicker(cur){
    return '<div class="tj-port-colors">'+[''].concat(COLORS, [DEMO_COLOR]).map(c=>'<label title="'+(c||'สีหลักของแอป')+'"><input type="radio" name="color" value="'+c+'"'+(c===cur?' checked':'')+'><span style="background:'+(c||'var(--brand)')+'"></span></label>').join('')+'</div>';
  }
  async function onManagerClick(e){
    const b = e.target.closest('button'); if(!b) return;
    if(b.dataset.type){
      const f = b.closest('form'); f.querySelectorAll('.tj-port-type button').forEach(x=>x.classList.toggle('active', x===b));
      f.elements.type.value = b.dataset.type;
      if(b.dataset.type==='real'){ if(f.elements.name.value==='พอร์ตเดโม') f.elements.name.value=''; f.elements.name.placeholder='เช่น บัญชี Exness'; f.elements.start.value='0'; }
      else { if(!f.elements.name.value) f.elements.name.value='พอร์ตเดโม'; f.elements.start.value='10000'; }
      return;
    }
    const act = b.dataset.act, id = b.dataset.id; if(!act) return;
    if(act==='copysql'){ try{ await navigator.clipboard.writeText(P.SQL); toast('คัดลอกคำสั่ง SQL แล้ว'); }catch(_){ toast('คัดลอกไม่ได้ — กดค้างที่คำสั่งเพื่อคัดลอกเอง'); } return; }
    if(act==='use'){ P.setActive(id); renderManager(); toast('สลับไปที่ '+P.label(id)); return; }
    if(act==='edit'){ editing = id; renderManager(); return; }
    if(act==='cancel'){ editing = null; renderManager(); return; }
    const p = P.get(id); if(!p) return;
    if(act==='reset'){
      const s = prompt('รีเซ็ต "'+p.name+'" — ลบออเดอร์และรายการฝากถอนทั้งหมดในพอร์ตนี้ แล้วเริ่มใหม่\n\nเงินทุนเริ่มต้นใหม่ ($):', String(p.start||10000));
      if(s===null) return;
      const start = Math.max(0, parseFloat(s)||0);
      await busy(b, async()=>{ await P.reset(id, start); await P.update(id, { start }); toast('รีเซ็ตพอร์ตเดโมแล้ว'); });
      renderManager(); return;
    }
    if(act==='del'){
      let n = 0; try{ n = await P.countRows(id); }catch(_){}
      if(!confirm('ลบพอร์ต "'+p.name+'"?'+(n?'\n\n⚠️ รายการในพอร์ตนี้ '+n+' รายการจะถูกลบถาวร ย้อนกลับไม่ได้':''))) return;
      await busy(b, async()=>{ await P.remove(id); toast('ลบพอร์ตแล้ว'); });
      renderManager(); return;
    }
  }
  async function onManagerSubmit(e){
    e.preventDefault();
    const f = e.target, btn = f.querySelector('[type=submit]');
    const name = String(f.elements.name.value||'').trim(); if(!name) return;
    if(f.dataset.form==='edit'){
      const c = f.querySelector('input[name=color]:checked');
      await busy(btn, ()=>P.update(f.dataset.id, { name, color: c ? c.value : '' }));
      editing = null; renderManager(); return;
    }
    const type = f.elements.type.value==='real' ? 'real' : 'demo';
    const start = Math.max(0, parseFloat(f.elements.start.value)||0);
    if(P.hasCol()===false){ alert('ต้องรันคำสั่ง SQL ด้านบนใน Supabase ก่อน จึงจะสร้างพอร์ตเพิ่มได้'); return; }
    await busy(btn, async()=>{
      const used = P.list().map(p=>p.color);
      const color = type==='demo' ? DEMO_COLOR : (COLORS.find(c=>!used.includes(c)) || COLORS[0]);
      const id = await P.add({ name, type, start, color });
      try{ if(start>0) await P.deposit(id, start, type==='demo' ? 'เงินทุนเริ่มต้น (เดโม)' : 'เงินทุนเริ่มต้น'); }
      catch(err){ alert('สร้างพอร์ตแล้ว แต่บันทึกเงินทุนเริ่มต้นไม่สำเร็จ: '+(err.message||err)); }
      P.setActive(id);
      toast('สร้าง "'+name+'" แล้ว');
    });
    renderManager();
  }
  async function busy(btn, fn){
    const old = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    try{ await fn(); }catch(err){ alert('ไม่สำเร็จ: '+(err.message||err)); }
    finally{ if(btn.isConnected){ btn.disabled = false; btn.innerHTML = old; } }
  }
  function openManager(){
    if(window.tjHideSettings) try{ window.tjHideSettings(); }catch(_){}
    editing = null;
    const el = ensureModal(); renderManager();
    bootstrap.Modal.getOrCreateInstance(el).show();
  }
  window.tjOpenPortfolios = openManager;

  // เมนูในหน้าตั้งค่า (หัวข้อ "บัญชี" ก่อน "ระบบเทรด")
  function mountSettingsRow(){
    const body = document.querySelector('#settingsModal .modal-body'); if(!body || $('tj-port-settings')) return;
    const heads = Array.from(body.querySelectorAll('div.text-start.text-muted.fw-bold'));
    const anchor = heads.find(d=>/ระบบเทรด/.test(d.textContent)); if(!anchor) return;
    const wrap = document.createElement('div'); wrap.id = 'tj-port-settings';
    wrap.innerHTML = '<div class="text-start text-muted fw-bold mb-2" style="font-size:.7rem;letter-spacing:.06em;text-transform:uppercase;">พอร์ต</div>'
      +'<div class="d-flex align-items-center gap-3 px-2 py-3" style="cursor:pointer;border-radius:14px;" data-open-ports>'
      +'<div style="width:38px;height:38px;border-radius:11px;background:var(--panel);display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i class="fa-solid fa-layer-group" style="color:var(--ink);"></i></div>'
      +'<div style="text-align:left;flex:1;"><div style="font-size:.9rem;font-weight:700;color:var(--section-title);">จัดการพอร์ต</div><div style="font-size:.75rem;color:var(--metric-label-color);">หลายบัญชี · พอร์ตเดโมไว้ฝึก · ตอนนี้ใช้: <span id="tj-port-cur"></span></div></div>'
      +'<i class="fa-solid fa-chevron-right" style="color:var(--metric-label-color);font-size:.85rem;"></i></div><hr class="text-muted opacity-25">';
    anchor.parentNode.insertBefore(wrap, anchor);
    wrap.querySelector('[data-open-ports]').addEventListener('click', openManager);
  }
  function paintSettings(){ const el = $('tj-port-cur'); if(el) el.textContent = P.label(P.active()); }

  function refresh(){ paint(); paintSettings(); if($('tjPortModal') && $('tjPortModal').classList.contains('show') && !editing) renderManager(); }
  document.addEventListener('tj:port', refresh);
  document.addEventListener('tj:ports', refresh);
  document.addEventListener('tj:portcol', refresh);
  document.addEventListener('tj:rows', ()=>{ if(P.hasCol()===false) refresh(); });

  function init(){ mountSettingsRow(); refresh(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
  // ซิงก์รายชื่อพอร์ตจากบัญชี หลังล็อกอินเสร็จ
  (function waitUser(n){ if(window._currentUserId) P.sync(); else if(n < 100) setTimeout(()=>waitUser(n+1), 150); })(0);
})();
