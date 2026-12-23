/* ลิงก์แชร์กราฟจาก Openmarket (share.openmarket.xyz/<id>) → ภาพกราฟ
   ลิงก์แชร์เป็นหน้าเว็บ ไม่ใช่ไฟล์ภาพ ภาพจริงอยู่ที่ snapshots.openmarket.xyz/<โฟลเดอร์>/<id>.png
   ชื่อโฟลเดอร์อ่านจาก og:image ในหน้าแชร์ (หน้านั้นเปิด CORS ให้อ่านจากเบราว์เซอร์ได้) */
(function(){
  const SHARE = /^https?:\/\/share\.openmarket\.xyz\/([a-f0-9]{24})(?:[/?#]|$)/i;
  const SNAP  = /https:\/\/snapshots\.openmarket\.xyz\/([a-f0-9]{24})\/([a-f0-9]{24})\.png/i;
  const FIELDS = { chartHtfUrl:'fileHtf', chartBeforeUrl:'fileBefore', chartAfterUrl:'fileAfter' };
  const done = {}, busy = {};

  const shareId = url => { const m = SHARE.exec(String(url||'').trim()); return m ? m[1].toLowerCase() : ''; };
  async function readText(url){
    const c = new AbortController(), t = setTimeout(()=>c.abort(), 8000);
    try{ const r = await fetch(url, { signal:c.signal, credentials:'omit' }); return r.ok ? await r.text() : ''; }
    catch(e){ return ''; }
    finally{ clearTimeout(t); }
  }
  async function find(id){
    const m = SNAP.exec(await readText('https://share.openmarket.xyz/'+id));
    return m && m[2].toLowerCase() === id ? m[0] : '';
  }
  // ลิงก์แชร์ → URL ภาพ ('' ถ้าหาไม่ได้) · ลิงก์แบบอื่นคืนค่าเดิม
  function resolve(url){
    const id = shareId(url); if(!id) return Promise.resolve(url);
    if(done[id]) return Promise.resolve(done[id]);
    if(!busy[id]) busy[id] = find(id).then(u=>{ delete busy[id]; if(u) done[id] = u; return u; });
    return busy[id];
  }
  window.tjOpenmarket = { isShare: url=>!!shareId(url), resolve };

  // ── ช่องลิงก์ในฟอร์มบันทึกเทรด: วางลิงก์แชร์ → เปลี่ยนเป็นลิงก์ภาพแล้วแสดงตัวอย่าง ──
  async function onInput(inp, slot){
    const val = inp.value.trim();
    if(!shareId(val)) return;
    const note = html => { const p = document.getElementById('prev-'+slot); if(p) p.innerHTML = '<div class="tj-om-note small text-muted">'+html+'</div>'; };
    note('<i class="fa-solid fa-spinner fa-spin me-1"></i> กำลังดึงกราฟจาก Openmarket…');
    const src = await resolve(val);
    if(inp.value.trim() !== val) return;
    if(src){ inp.value = src; inp.dispatchEvent(new Event('input', { bubbles:true })); }
    else note('<i class="fa-solid fa-triangle-exclamation text-warning me-1"></i> ดึงภาพจากลิงก์นี้ไม่ได้ · ในหน้าแชร์ของ Openmarket กด <b>Copy</b> แล้วกลับมากด Ctrl+V ที่นี่แทนได้');
  }
  Object.keys(FIELDS).forEach(n=>{
    const inp = document.querySelector('#tradeForm [name="'+n+'"]');
    if(inp) inp.addEventListener('input', ()=>onInput(inp, FIELDS[n]));
  });
})();
