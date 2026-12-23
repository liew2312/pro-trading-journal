(function(){
  // ── global filter + view state ──
  window._globalFilter = { preset:'all', symbols:[], setups:[], side:'all' };
  window._viewMode = 'money';           // 'money' | 'r'
  window._charts = {};
  window._allSymbols = new Set();
  window._allSetups  = new Set(['SMC','Demand/Supply','Breakout','Trend Following']);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion:reduce)').matches;

  // ── helpers ──

  function countUp(el, to, fmt){
    if(!el) return;
    to = Number(to)||0;
    if(reduceMotion){ el.textContent = fmt(to); return; }
    const from = 0, dur = 550, t0 = performance.now();
    (function step(now){
      const p = Math.min(1,(now-t0)/dur), e = 1-Math.pow(1-p,3);
      el.textContent = fmt(from+(to-from)*e);
      if(p<1) requestAnimationFrame(step);
    })(performance.now());
  }

  // ── Analytics: charts ──
  const AXIS='#9C9CA4', GRID=getComputedStyle(document.body).getPropertyValue('--cal-cell-empty')||'#F2F0EA';
  function baseOpts(extra){ return Object.assign({responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}}}, extra||{}); }

  function renderRDist(d){
    const b=d.rBuckets||{}; const keys=Object.keys(b); const vals=keys.map(k=>b[k]);
    const total=vals.reduce((a,c)=>a+c,0);
    const empty=document.getElementById('rdist-empty'), cv=document.getElementById('rDistChart');
    if(empty) empty.classList.toggle('d-none', total>0); if(cv){ cv.style.display= total>0?'':'none'; if(cv.parentNode) cv.parentNode.style.display = total>0?'':'none'; }
    if(!total) return;
    const _v=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim(); const colors=keys.map(k=> k.indexOf('-')===0||k.charAt(0)==='≤'?_v('--loss'): (k==='0..1R'?_v('--ap-warn'):_v('--profit')));
    if(window._charts.rdist) window._charts.rdist.destroy();
    window._charts.rdist=new Chart(cv.getContext('2d'),{type:'bar',data:{labels:keys,datasets:[{data:vals,backgroundColor:colors,borderRadius:4,maxBarThickness:48}]},
      options:baseOpts({scales:{x:{grid:{display:false},ticks:{color:AXIS,font:{size:10}}},y:{grid:{color:GRID},ticks:{color:AXIS,precision:0}}},plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>c.parsed.y+' ไม้'}}}})});
  }

  function renderAnalytics(d){ try{ renderRDist(d); }catch(e){ console.error('analytics render',e); } }

  // ── Filter menus (symbol / setup) ──
  function populateFilterMenus(d){
    Object.keys(d.pairStats||{}).forEach(s=> s && window._allSymbols.add(s));
    Object.keys(d.setupStats||{}).forEach(s=> s && window._allSetups.add(s));
    buildCheckMenu('tj-symbol-menu', Array.from(window._allSymbols).sort(), window._globalFilter.symbols, 'symbols');
    buildCheckMenu('tj-setup-menu', Array.from(window._allSetups).sort(), window._globalFilter.setups, 'setups');
    const sb=document.getElementById('tj-symbol-btn'), stb=document.getElementById('tj-setup-btn');
    if(sb) sb.classList.toggle('on', window._globalFilter.symbols.length>0);
    if(stb) stb.classList.toggle('on', window._globalFilter.setups.length>0);
  }
  function buildCheckMenu(menuId, items, selected, key){
    const menu=document.getElementById(menuId); if(!menu) return;
    if(!items.length){ menu.innerHTML='<div class="text-muted small px-2 py-1">ยังไม่มีข้อมูล</div>'; return; }
    menu.innerHTML=items.map((it,i)=>{
      const id=menuId+'-'+i, ck=selected.indexOf(it)>=0?'checked':'';
      return '<div class="form-check"><input class="form-check-input" type="checkbox" value="'+it.replace(/"/g,'&quot;')+'" id="'+id+'" '+ck+'><label class="form-check-label" for="'+id+'">'+it+'</label></div>';
    }).join('');
    menu.querySelectorAll('input').forEach(inp=> inp.addEventListener('change',()=>{
      window._globalFilter[key]=Array.from(menu.querySelectorAll('input:checked')).map(x=>x.value);
      updateChips(); if(typeof loadAllData==='function') loadAllData();
    }));
  }

  // ── Active chips ──
  function updateChips(){
    const host=document.getElementById('tj-active-chips'); if(!host) return;
    const gf=window._globalFilter; const chips=[];
    if(gf.side!=='all') chips.push(chip(gf.side==='long'?'Long':'Short','side'));
    gf.symbols.forEach(s=> chips.push(chip(s,'symbol:'+s)));
    gf.setups.forEach(s=> chips.push(chip(s,'setup:'+s)));
    host.innerHTML = chips.length ? (chips.join('')+'<span class="tj-fchip clear" role="button" onclick="_clearAllFilters()">ล้างทั้งหมด <i class="fa-solid fa-xmark"></i></span>') : '';
  }
  function chip(label,token){ return '<span class="tj-fchip">'+label+' <button onclick="_removeFilter(\''+token+'\')">&times;</button></span>'; }
  window._removeFilter=function(token){
    const gf=window._globalFilter;
    if(token==='side'){ gf.side='all'; setActive('tj-side','[data-side="all"]'); }
    else if(token.indexOf('symbol:')===0){ gf.symbols=gf.symbols.filter(x=>x!==token.slice(7)); }
    else if(token.indexOf('setup:')===0){ gf.setups=gf.setups.filter(x=>x!==token.slice(6)); }
    populateFilterMenus(window._lastMetrics||{}); updateChips(); if(typeof loadAllData==='function') loadAllData();
  };
  window._clearAllFilters=function(){
    window._globalFilter=Object.assign(window._globalFilter,{symbols:[],setups:[],side:'all'});   // ช่วงเวลาคงเดิม
    setActive('tj-side','[data-side="all"]');
    populateFilterMenus(window._lastMetrics||{}); updateChips(); if(typeof loadAllData==='function') loadAllData();
  };
  function setActive(groupId, sel){ const g=document.getElementById(groupId); if(!g) return; g.querySelectorAll('button').forEach(b=>b.classList.remove('active')); const t=g.querySelector(sel); if(t) t.classList.add('active'); }

  // ── Wire filter bar controls ──
  function wireControls(){
    const side=document.getElementById('tj-side');
    if(side) side.querySelectorAll('.tj-side').forEach(btn=> btn.addEventListener('click',()=>{
      window._globalFilter.side=btn.dataset.side;
      side.querySelectorAll('.tj-side').forEach(b=>b.classList.remove('active')); btn.classList.add('active');
      updateChips(); if(typeof loadAllData==='function') loadAllData();
    }));
    const hb=document.getElementById('tj-hidepnl');
    if(hb) hb.addEventListener('click',()=>{
      const on=document.body.classList.toggle('tj-hidepnl'); hb.classList.toggle('on',on);
      hb.innerHTML = on ? '<i class="fa-solid fa-eye-slash"></i> <span>ซ่อน P&L</span>' : '<i class="fa-solid fa-eye"></i> <span>แสดง P&L</span>';
    });
  }

  // ── ตัวเลือกช่วงเวลาชุดเดียว (v72) ใช้ร่วมกันทุกหน้า: ภาพรวม · สถิติ · ประวัติ ──
  //   tj-range = today | week | month (เลือกเดือน/ปี) | 30d | 90d | all | day (มาจากการกดวันในปฏิทิน)
  //   filter-month / filter-year ยังเป็นตัวเก็บค่าเดือน/ปีให้โค้ดส่วนอื่นอ่านเหมือนเดิม
  const $r = id => document.getElementById(id);
  function fillYears(rows){
    const ys = $r('filter-year'); if(!ys) return;
    const cur = new Date().getFullYear(), set = new Set([cur]);
    (rows||[]).forEach(r=>{ const y = new Date(r.created_at).getFullYear(); if(y>2000 && y<=cur+1) set.add(y); });
    const want = ys.value || String(cur);
    if(want!=='all') set.add(+want);   // ปีที่กำลังดูอยู่ต้องไม่หายไปตอนข้อมูลโหลดเสร็จ
    const list = [...set].sort((a,b)=>b-a);
    const html = list.map(y=>'<option value="'+y+'">'+y+'</option>').join('') + '<option value="all">ทุกปี</option>';
    if(ys.innerHTML !== html){ ys.innerHTML = html; ys.value = [...ys.options].some(o=>o.value===want) ? want : String(cur); }
  }
  // ปีที่ยังไม่มีเทรดก็เลือกดูได้ → เติมตัวเลือกให้ก่อนตั้งค่า
  function ensureYear(y){
    const ys = $r('filter-year'); y = String(y);
    if(![...ys.options].some(o=>o.value===y)) ys.insertBefore(new Option(y, y), ys.firstChild);
  }
  function syncRange(){
    const rs = $r('tj-range'), fm = $r('filter-month'), fy = $r('filter-year'), mode = rs.value;
    const isMonth = mode==='month', whole = isMonth && fm.value==='all';
    const p = $r('tj-period'); if(p) p.dataset.mode = mode;
    $r('tj-per-label').textContent = !isMonth ? rs.options[rs.selectedIndex].text
      : (whole ? 'ทั้งปี ' : fm.options[fm.selectedIndex].text+' ')+fy.value;
    // ลูกศรเลื่อนทีละเดือน (หรือทีละปีเมื่อดูทั้งปี) · ช่วงแบบอื่นไม่มีก่อนหน้า/ถัดไป
    [['tj-per-prev','ก่อนหน้า'],['tj-per-next','ถัดไป']].forEach(([id,t])=>{ const b=$r(id); b.hidden = !isMonth; b.setAttribute('aria-label', (whole?'ปี':'เดือน')+t); });
  }
  function dayLabel(k){ const p = String(k).split('-'); return 'วันที่ '+(+p[2])+'/'+(+p[1])+'/'+p[0]; }
  window.tjSetRange = function(mode, day){
    const rs = $r('tj-range'); if(!rs) return;
    let dopt = rs.querySelector('option[value="day"]');
    if(mode==='day'){
      if(!dopt){ dopt = document.createElement('option'); dopt.value='day'; rs.insertBefore(dopt, rs.firstChild); }
      dopt.textContent = dayLabel(day); window._globalFilter.day = day;
    } else if(dopt) dopt.remove();
    rs.value = mode;
    window._globalFilter.preset = mode==='month' ? 'all' : mode;
    if(mode!=='month'){ $r('filter-month').value='all'; $r('filter-year').value='all'; }
    syncRange(); if(typeof loadAllData==='function') loadAllData();
  };
  function setMonth(y, m){   // m = 1–12 หรือ 'all' (ทั้งปี)
    ensureYear(y); $r('filter-year').value = String(y); $r('filter-month').value = String(m);
    window.tjSetRange('month');
  }
  function stepPeriod(dir){
    const y = +$r('filter-year').value, m = $r('filter-month').value;
    if(m==='all') return setMonth(y+dir, 'all');
    const d = new Date(y, +m-1+dir, 1); setMonth(d.getFullYear(), d.getMonth()+1);
  }

  // ── ป๊อปอัปเลือกเดือน (v76): แถวปี · ตาราง 12 เดือน · เดือนนี้ · ช่วงเวลาลัด ──
  let pop = null, popY = 0;
  function closePop(refocus){
    if(!pop) return;
    pop.remove(); pop = null;
    const btn = $r('tj-per-btn'); btn.setAttribute('aria-expanded','false'); if(refocus) btn.focus();
  }
  function paintPop(){
    const mode = $r('tj-range').value, fm = $r('filter-month'), isMonth = mode==='month', sameY = isMonth && +$r('filter-year').value===popY;
    const now = new Date(), nowM = popY===now.getFullYear() ? String(now.getMonth()+1) : '';
    const btn = (attr, text, on, cls) => '<button type="button" '+attr+' class="'+(cls||'')+(on?' on':'')+'" aria-pressed="'+!!on+'">'+text+'</button>';
    const months = [...fm.options].filter(o=>o.value!=='all');
    const ranges = [...$r('tj-range').options].filter(o=>o.value!=='month' && o.value!=='day');
    pop.innerHTML = '<div class="tj-per-year"><button type="button" data-y="-1" aria-label="ปีก่อนหน้า"><i class="fa-solid fa-chevron-left"></i></button><b aria-live="polite">ปี '+popY+'</b><button type="button" data-y="1" aria-label="ปีถัดไป"><i class="fa-solid fa-chevron-right"></i></button></div>'
      + '<div class="tj-per-grid">'+months.map(o=>btn('data-m="'+o.value+'"', o.text, sameY && fm.value===o.value, o.value===nowM?'now':'')).join('')+'</div>'
      + '<div class="tj-per-two">'+btn('data-now', 'เดือนนี้')+btn('data-m="all"', 'ทั้งปี '+popY, sameY && fm.value==='all')+'</div>'
      + '<div class="tj-per-quick">'+ranges.map(o=>btn('data-r="'+o.value+'"', o.text, mode===o.value)).join('')+'</div>';
  }
  function placePop(){
    if(!pop) return;
    const r = $r('tj-period').getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - w - 8))+'px';
    pop.style.top = Math.max(8, Math.min(r.bottom + 8, window.innerHeight - h - 8))+'px';
  }
  function openPop(){
    popY = +$r('filter-year').value || new Date().getFullYear();   // 'all' → ปีนี้
    pop = document.createElement('div'); pop.className = 'tj-per-pop print-hide';
    pop.setAttribute('role','dialog'); pop.setAttribute('aria-label','เลือกช่วงเวลา');
    pop.addEventListener('click', e=>{
      e.stopPropagation();   // แถวปีวาดใหม่ ปุ่มเดิมหลุดจาก DOM → อย่าให้ตัวปิดเมื่อกดข้างนอกเข้าใจผิด
      const b = e.target.closest('button'); if(!b) return;
      if(b.dataset.y){ popY += +b.dataset.y; paintPop(); pop.querySelector('[data-y="'+b.dataset.y+'"]').focus(); return; }
      closePop(true);
      if(b.dataset.r) window.tjSetRange(b.dataset.r);
      else if(b.dataset.m) setMonth(popY, b.dataset.m);
      else { const n = new Date(); setMonth(n.getFullYear(), n.getMonth()+1); }
    });
    document.body.appendChild(pop); paintPop(); placePop();
    $r('tj-per-btn').setAttribute('aria-expanded','true');
    (pop.querySelector('.on') || pop.querySelector('[data-now]')).focus({preventScroll:true});
  }

  function wireRange(){
    const rs=$r('tj-range'), fm=$r('filter-month'), fy=$r('filter-year'); if(!rs||!fm||!fy) return;
    fillYears([]);
    const now = new Date(); fm.value = String(now.getMonth()+1); fy.value = String(now.getFullYear());
    $r('tj-per-prev').addEventListener('click', ()=>stepPeriod(-1));
    $r('tj-per-next').addEventListener('click', ()=>stepPeriod(1));
    $r('tj-per-btn').addEventListener('click', ()=> pop ? closePop() : openPop());
    document.addEventListener('click', e=>{ if(pop && !$r('tj-period').contains(e.target)) closePop(); });
    document.addEventListener('keydown', e=>{ if(e.key==='Escape') closePop(true); });
    window.addEventListener('resize', placePop);
    window.addEventListener('scroll', placePop, {passive:true});
    tjOn('tj:tab', ()=>closePop());
    document.addEventListener('tj:rows', ()=>fillYears(window._tjRows));
    syncRange();
  }

  // ── Hook into updateDashboardUI ──
  function install(){
    tjOn('tj:metrics', function(data){
      try{
        renderAnalytics(data);
        populateFilterMenus(data);
        const pnlEl=document.getElementById('stat-pnl');
        if(pnlEl && !reduceMotion){
          const tp=Number(data.totalPnl)||0;
          countUp(pnlEl, tp, v=> (v>=0?'+$':'-$')+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}));
        }
      }catch(e){ console.error('ext dashboard',e); }
    });
  }

  // เมื่อสลับมาแท็บ "วิเคราะห์" ให้วาดกราฟใหม่ (canvas ที่ถูกซ่อนตอนวาดครั้งแรกจะมีขนาด 0)
  function hookSwitchTab(){
    tjOn('tj:tab', id=>{ if(id==='analytics' && window._lastMetrics) setTimeout(()=>{ try{ renderAnalytics(window._lastMetrics); }catch(e){} }, 40); });
  }

  // รันทันที (สคริปต์อยู่ท้าย body → DOM พร้อมแล้ว) เพื่อครอบ updateDashboardUI
  // ก่อน loadAllData() ของ DOMContentLoaded จะจับ reference เดิม
  wireControls();
  wireRange();
  install();
  hookSwitchTab();
})();

