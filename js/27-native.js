// ══════════ แอป Android (Capacitor): แจ้งเตือนในเครื่อง + ส่งไฟล์สำรอง ══════════
// ทำงานเฉพาะตอนเปิดผ่านแอป APK เท่านั้น (บนเว็บ/PWA ไฟล์นี้ไม่ทำอะไร)
// แจ้งเตือน 3 อย่าง ตั้งเวลาล่วงหน้าไว้ในเครื่อง → เด้งได้แม้ปิดแอปอยู่
//   1) ข่าวแรงก่อนออก (ใช้การตั้งค่าในหน้า News: เปิด/ปิด, กี่นาทีก่อน, โหมดทอง, สกุลเงิน)
//   2) เตือนจดบันทึก/สรุปวันตอนเย็น (จ.–ศ.)
//   3) ไม้ที่ยังเปิดค้างนานเกินกำหนด
// + ล็อกแอปด้วยลายนิ้วมือ/รหัสหน้าจอ และวิดเจ็ตข่าวแรงบนหน้าจอหลัก (ต้องใช้ APK 1.1 ขึ้นไป · ปลั๊กอิน TjNative)
(function(){
  const C = window.Capacitor;
  if(!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const P = C.Plugins || {};
  const LN = P.LocalNotifications;
  if(!LN) return;
  document.documentElement.classList.add('tj-native');

  const $ = id => document.getElementById(id);
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store = { get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
  const pad = n => String(n).padStart(2,'0');
  const CFG_KEY = 'tj_native_notif';
  const cfg = Object.assign({ daily:true, dailyTime:'21:00', stale:true, staleHours:4 }, store.get(CFG_KEY, {}));
  const saveCfg = () => store.set(CFG_KEY, cfg);

  // ช่วง id ของแต่ละแบบ (ต้องเป็นเลขจำนวนเต็ม)
  const ID = { daily: 100, news: 1000, stale: 3000 };
  const CH = { alert: 'tj-alerts', daily: 'tj-daily' };
  let perm = 'prompt', exact = 'granted';

  async function setupChannels(){
    try{
      await LN.createChannel({ id: CH.alert, name: 'ข่าวแรง & ไม้ค้าง', description: 'เตือนก่อนข่าวแรงออก และไม้ที่เปิดค้างนาน', importance: 5, visibility: 1, vibration: true });
      await LN.createChannel({ id: CH.daily, name: 'เตือนจดบันทึกประจำวัน', description: 'เตือนบันทึกเทรดและสรุปวันตอนเย็น', importance: 3, visibility: 1 });
    }catch(_){}
  }
  async function refreshPerm(){
    try{ perm = (await LN.checkPermissions()).display; }catch(_){ perm = 'prompt'; }
    try{ if(LN.checkExactNotificationSetting) exact = (await LN.checkExactNotificationSetting()).exact_alarm; }catch(_){}
    return perm;
  }
  async function ensurePerm(){
    await refreshPerm();
    if(perm === 'prompt' || perm === 'prompt-with-rationale'){
      try{ perm = (await LN.requestPermissions()).display; }catch(_){}
    }
    renderStatus();
    return perm === 'granted';
  }

  // ── ยกเลิก + ตั้งใหม่ ทีละกลุ่ม ──
  async function replaceGroup(kind, list){
    const key = 'tj_native_ids_'+kind;
    const old = store.get(key, []);
    if(old.length){ try{ await LN.cancel({ notifications: old.map(id=>({id})) }); }catch(_){} }
    store.set(key, []);
    if(!list.length || perm !== 'granted') return;
    try{
      await LN.schedule({ notifications: list });
      store.set(key, list.map(n=>n.id));
    }catch(e){ console.warn('[NATIVE] schedule '+kind+' failed', e); }
  }
  function note(id, title, body, at, channelId, extra){
    return { id, title, body, largeBody: body, schedule: { at, allowWhileIdle: true }, channelId, smallIcon: 'ic_stat_notify', extra: extra||{} };
  }

  // 1) ข่าวแรง
  function newsList(){
    const N = window.tjNews; if(!N || !N.state || !N.state.alertOn || !N.upcomingHigh) return [];
    const now = Date.now(), lead = (+N.state.alertMin||15)*60000;
    return N.upcomingHigh().filter(e=>e.t.getTime()-lead > now+5000).slice(0, 40).map((e,i)=>{
      const t = N.alertText ? N.alertText(e, Math.round(lead/60000)) : { title: 'ข่าวแรง: '+e.ccy, body: e.title };
      return note(ID.news+i, t.title, t.body, new Date(e.t.getTime()-lead), CH.alert, { tab:'news' });
    });
  }
  // 2) เตือนจดบันทึก จ.–ศ. 7 วันข้างหน้า
  function dailyList(){
    if(!cfg.daily) return [];
    const m = /^(\d{1,2}):(\d{2})$/.exec(cfg.dailyTime||'') || [0,21,0];
    const out = []; const now = new Date();
    for(let k=0; k<10 && out.length<7; k++){
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()+k, +m[1], +m[2], 0, 0);
      const wd = d.getDay(); if(wd===0 || wd===6) continue;
      if(d.getTime() <= now.getTime()+5000) continue;
      out.push(note(ID.daily+out.length, '📝 บันทึกเทรดวันนี้แล้วหรือยัง?', 'ใช้เวลา 2 นาที บันทึกไม้ที่เทรด อารมณ์ และบทเรียนของวันนี้ ก่อนลืม', d, CH.daily, { tab:'add-trade' }));
    }
    return out;
  }
  // 3) ไม้ค้าง
  function staleList(){
    if(!cfg.stale) return [];
    const rows = window._tjOpenRows || []; const now = Date.now(), lim = (+cfg.staleHours||4)*3600000;
    return rows.map(r=>({ r, at: new Date(r.created_at).getTime() + lim })).filter(x=>x.at > now+5000).slice(0, 50).map((x,i)=>{
      const r = x.r, side = r.type==='Buy' ? 'BUY' : 'SELL';
      return note(ID.stale+i, '⏳ ไม้ '+String(r.symbol||'').toUpperCase()+' '+side+' เปิดค้างมา '+cfg.staleHours+' ชม.', 'ยังถือตามแผนอยู่ไหม? ถ้าปิดแล้วอย่าลืมกด "ปิดออเดอร์" แล้วบันทึกผล', new Date(x.at), CH.alert, { tab:'open' });
    });
  }

  // ── วิดเจ็ตข่าว: ส่งข่าวแรงที่จะถึง (ตามตัวกรองหน้าข่าว) ให้แอปเก็บไว้ ──
  const TJ = P.TjNative;
  async function syncWidget(){
    const N = window.tjNews; if(!TJ || !N || !N.upcomingHigh) return;
    try{
      const events = N.upcomingHigh().slice(0, 30).map(e=>{
        const t = N.alertText ? N.alertText(e, 0).title : '';
        return { t: e.t.getTime(), ccy: e.ccy, title: e.title, hot: t.indexOf('🔥')===0, forecast: e.forecast||'', previous: e.previous||'' };
      });
      const ccy = N.selCcy ? N.selCcy() : ['USD'];
      if(!N.state.loaded) return;
      await TJ.widgetSync({ events, ccy, gold: !!N.state.gold });
    }catch(e){ console.warn('[NATIVE] widget sync', e); }
  }

  let timer = null, running = false, again = false;
  function reschedule(){ clearTimeout(timer); timer = setTimeout(run, 1500); }
  async function run(){
    if(running){ again = true; return; }
    running = true;
    try{
      await refreshPerm();
      if(perm === 'granted'){
        await replaceGroup('news', newsList());
        await replaceGroup('daily', dailyList());
        await replaceGroup('stale', staleList());
      }
      await syncWidget();
    }finally{ running = false; renderStatus(); if(again){ again = false; reschedule(); } }
  }

  // ── แตะแจ้งเตือน → ไปหน้าที่เกี่ยวข้อง ──
  LN.addListener('localNotificationActionPerformed', a=>{
    const tab = a && a.notification && a.notification.extra && a.notification.extra.tab;
    const go = ()=>{
      try{
        if(tab==='open'){ switchTab('history'); switchHistoryTab('open'); }
        else if(tab) switchTab(tab);
      }catch(_){}
    };
    if(window._currentUserId) go(); else setTimeout(go, 2500);
  });

  // ── แตะวิดเจ็ต → เปิดหน้าข่าว (deep link com.liewtrade.journal://news) ──
  function openFromUrl(url){
    if(!url || url.indexOf('com.liewtrade.journal://news') !== 0) return;
    const go = ()=>{ try{ switchTab('news'); }catch(_){} };
    if(window._currentUserId) go(); else setTimeout(go, 2500);
  }
  if(P.App){
    P.App.addListener('appUrlOpen', ev=>openFromUrl(ev && ev.url));
    P.App.getLaunchUrl().then(l=>openFromUrl(l && l.url)).catch(()=>{});
  }

  // ── ส่วนตั้งค่าในหน้า "ตั้งค่า" ──
  function statusText(){
    if(perm === 'granted') return exact === 'granted' ? '✓ เปิดการแจ้งเตือนแล้ว' : '✓ เปิดแล้ว · แต่ระบบอาจเลื่อนเวลาเตือนเล็กน้อย (กด "ให้เตือนตรงเวลา")';
    if(perm === 'denied') return 'ถูกปิดการแจ้งเตือน — เปิดได้ที่ ตั้งค่าเครื่อง › แอป › LiewTrade Journal › การแจ้งเตือน';
    return 'ยังไม่ได้อนุญาตการแจ้งเตือน';
  }
  function renderStatus(){
    const el = $('tj-nat-status'); if(el) el.textContent = statusText();
    const ex = $('tj-nat-exact'); if(ex) ex.style.display = (perm==='granted' && exact!=='granted' && LN.changeExactNotificationSetting) ? '' : 'none';
    const ns = $('tj-news-alert-status');
    const N = window.tjNews;
    if(ns && N && N.state && N.state.alertOn) ns.textContent = perm==='granted' ? '✓ แอปจะเด้งเตือนแม้ปิดแอปอยู่' : statusText();
  }
  function buildSettings(){
    if($('tj-native-settings')) return;
    const anchor = $('appVersionLabel'); const row = anchor && anchor.closest('.tj-click-row');
    if(!row || !row.parentNode) return;
    const box = document.createElement('div');
    box.id = 'tj-native-settings'; box.className = 'px-2 pb-2 text-start';
    box.innerHTML = `
      <hr class="text-muted opacity-25">
      <div class="tj-sec-t mb-1"><i class="fa-solid fa-bell me-1"></i> การแจ้งเตือนของแอป</div>
      <div class="tj-lbl mb-2" id="tj-nat-status"></div>
      <div class="d-flex align-items-center justify-content-between gap-2 py-2">
        <div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" id="tj-nat-daily"><label class="form-check-label fw-semibold" for="tj-nat-daily">เตือนจดบันทึกตอนเย็น (จ.–ศ.)</label></div>
        <input type="time" class="form-control form-control-sm" id="tj-nat-daily-time" style="width:auto">
      </div>
      <div class="d-flex align-items-center justify-content-between gap-2 py-2">
        <div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" id="tj-nat-stale"><label class="form-check-label fw-semibold" for="tj-nat-stale">เตือนไม้ที่เปิดค้างนาน</label></div>
        <select class="form-select form-select-sm" id="tj-nat-stale-h" style="width:auto">
          <option value="1">1 ชม.</option><option value="2">2 ชม.</option><option value="4">4 ชม.</option><option value="8">8 ชม.</option><option value="24">1 วัน</option>
        </select>
      </div>
      <div id="tj-nat-lockbox" style="display:none">
        <hr class="text-muted opacity-25">
        <div class="tj-sec-t mb-1"><i class="fa-solid fa-fingerprint me-1"></i> ล็อกแอป</div>
        <div class="d-flex align-items-center justify-content-between gap-2 py-2">
          <div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" id="tj-nat-lock"><label class="form-check-label fw-semibold" for="tj-nat-lock">สแกนนิ้ว/ใส่รหัสก่อนเข้าแอป</label></div>
          <select class="form-select form-select-sm" id="tj-nat-lock-t" style="width:auto" aria-label="ล็อกเมื่อออกจากแอปนานเกิน">
            <option value="0">ทันที</option><option value="60000">1 นาที</option><option value="300000">5 นาที</option><option value="1800000">30 นาที</option>
          </select>
        </div>
        <div class="tj-lbl" id="tj-nat-lock-note">ใช้ลายนิ้วมือ ใบหน้า หรือรหัสหน้าจอของมือถือ · ตัวเลือกด้านขวา = ล็อกอีกครั้งเมื่อออกจากแอปนานเกินเท่านี้</div>
        <hr class="text-muted opacity-25">
      </div>
      <div class="py-2 tj-lbl">เตือนข่าวแรง: เปิด/ปิด และตั้งกี่นาทีก่อนข่าวได้ที่หน้า <a href="#" id="tj-nat-gonews">ข่าว</a></div>
      <div class="d-flex flex-wrap gap-2 pt-1">
        <button type="button" class="btn btn-sm btn-outline-secondary" id="tj-nat-test"><i class="fa-solid fa-bell"></i> ทดสอบแจ้งเตือน</button>
        <button type="button" class="btn btn-sm btn-outline-secondary" id="tj-nat-exact" style="display:none"><i class="fa-regular fa-clock"></i> ให้เตือนตรงเวลา</button>
      </div>`;
    row.parentNode.insertBefore(box, row.nextSibling);
    $('tj-nat-daily').checked = !!cfg.daily;
    $('tj-nat-daily-time').value = cfg.dailyTime;
    $('tj-nat-stale').checked = !!cfg.stale;
    $('tj-nat-stale-h').value = String(cfg.staleHours);
    const changed = async ()=>{
      cfg.daily = $('tj-nat-daily').checked; cfg.dailyTime = $('tj-nat-daily-time').value || '21:00';
      cfg.stale = $('tj-nat-stale').checked; cfg.staleHours = +$('tj-nat-stale-h').value || 4;
      saveCfg();
      if(cfg.daily || cfg.stale) await ensurePerm();
      reschedule();
    };
    ['tj-nat-daily','tj-nat-daily-time','tj-nat-stale','tj-nat-stale-h'].forEach(id=>$(id).addEventListener('change', changed));
    $('tj-nat-gonews').addEventListener('click', ev=>{ ev.preventDefault(); try{ if(window.tjHideSettings) tjHideSettings(); switchTab('news'); }catch(_){} });
    $('tj-nat-test').addEventListener('click', async ()=>{
      if(!(await ensurePerm())) return;
      try{ await LN.schedule({ notifications: [ note(99, '✅ แจ้งเตือนใช้งานได้', 'LiewTrade Journal จะเตือนคุณแบบนี้', new Date(Date.now()+3000), CH.alert, {}) ] }); }catch(e){ alert('ทดสอบไม่สำเร็จ: '+(e.message||e)); }
    });
    if(TJ){
      const lock = $('tj-nat-lock'), lt = $('tj-nat-lock-t'), note = $('tj-nat-lock-note');
      const paint = st=>{ lock.checked = !!st.enabled; lt.value = String(st.timeoutMs); lt.disabled = !st.enabled; if(!st.available && !st.enabled){ lock.disabled = true; note.textContent = 'ตั้งรหัสหน้าจอหรือลายนิ้วมือในมือถือก่อน แล้วกลับมาเปิดตรงนี้'; } };
      TJ.lockStatus().then(st=>{ $('tj-nat-lockbox').style.display=''; paint(st); }).catch(()=>{});
      lock.addEventListener('change', async ()=>{
        const want = lock.checked;
        try{ paint(want ? await TJ.lockEnable() : await TJ.lockDisable()); }
        catch(e){ lock.checked = !want; if(e && e.code==='NOT_AVAILABLE') alert(e.message); }
      });
      lt.addEventListener('change', async ()=>{ try{ paint(await TJ.lockTimeout({ ms: +lt.value })); }catch(_){} });
    }
    $('tj-nat-exact').addEventListener('click', async ()=>{ try{ await LN.changeExactNotificationSetting(); }catch(_){} });
    renderStatus();
  }

  // ── ไฟล์สำรอง (CSV): WebView ดาวน์โหลดไฟล์เองไม่ได้ → บันทึกแล้วเปิดเมนูแชร์ (เซฟลงไฟล์/ส่ง LINE/Drive) ──
  const FS = P.Filesystem, SH = P.Share;
  if(FS && SH){
    const origClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function(){
      const href = this.href || '';
      if(this.download && /^(blob:|data:)/.test(href)){
        const name = String(this.download).replace(/[\\/:*?"<>|]+/g,'_') || 'file';
        (async ()=>{
          try{
            const text = await (await fetch(href)).text();
            const r = await FS.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
            await SH.share({ title: name, files: [r.uri], dialogTitle: 'บันทึก/ส่งไฟล์สำรอง' });
          }catch(e){ if(!/cancel/i.test(String(e && e.message))) alert('บันทึกไฟล์ไม่สำเร็จ: '+(e.message||e)); }
        })();
        return;
      }
      return origClick.call(this);
    };
  }

  // ── ต่อสาย ──
  document.addEventListener('tj:news', reschedule);
  document.addEventListener('tj:open', reschedule);
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) reschedule(); });
  const sm = $('settingsModal'); if(sm) sm.addEventListener('show.bs.modal', ()=>{ buildSettings(); refreshPerm().then(renderStatus); });
  window.tjNative = { reschedule, ensurePerm, perm: ()=>perm, statusText };

  (async ()=>{
    await setupChannels();
    await refreshPerm();
    // ครั้งแรกที่เปิดแอป: ขออนุญาตแจ้งเตือน (ค่าเริ่มต้นเปิดเตือนจดบันทึก + ไม้ค้าง)
    if(!store.get('tj_native_asked', false)){ store.set('tj_native_asked', true); await ensurePerm(); }
    buildSettings();
    reschedule();
  })();
})();
