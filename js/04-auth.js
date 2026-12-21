(async function() {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = window.SUPABASE_CONFIG;
  const sbAuth = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // ── แอป Android (Capacitor): Google ไม่ยอมให้ล็อกอินใน WebView → เปิด Chrome Custom Tab แล้วรับ session กลับทาง deep link ──
  const _cap = window.Capacitor;
  const IS_NATIVE = !!(_cap && _cap.isNativePlatform && _cap.isNativePlatform());
  const NATIVE_REDIRECT = 'com.liewtrade.journal://auth';
  async function _nativeAuthFromUrl(url) {
    if (!url || url.indexOf(NATIVE_REDIRECT) !== 0) return false;
    try { await _cap.Plugins.Browser.close(); } catch (e) {}
    const q = new URLSearchParams((url.split('?')[1] || '').split('#')[0]);
    const h = new URLSearchParams(url.split('#')[1] || '');
    const err = q.get('error_description') || h.get('error_description');
    if (err) { alert('เข้าสู่ระบบไม่สำเร็จ: ' + err); return true; }
    let res = null;
    if (q.get('code')) res = await sbAuth.auth.exchangeCodeForSession(q.get('code'));
    else if (h.get('access_token')) res = await sbAuth.auth.setSession({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token') });
    if (res && res.error) { alert('เข้าสู่ระบบไม่สำเร็จ: ' + res.error.message); return true; }
    window.location.reload();
    return true;
  }
  if (IS_NATIVE && _cap.Plugins && _cap.Plugins.App) {
    _cap.Plugins.App.addListener('appUrlOpen', function (ev) { _nativeAuthFromUrl(ev && ev.url); });
    try { const l = await _cap.Plugins.App.getLaunchUrl(); if (l && l.url && await _nativeAuthFromUrl(l.url)) return; } catch (e) {}
  }

  window._signInWithGoogle = async function() {
    if (IS_NATIVE) {
      const { data, error } = await sbAuth.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: NATIVE_REDIRECT, skipBrowserRedirect: true }
      });
      if (error) { alert('เข้าสู่ระบบไม่สำเร็จ: ' + error.message); return; }
      await _cap.Plugins.Browser.open({ url: data.url });
      return;
    }
    const { error } = await sbAuth.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname }
    });
    if (error) alert('เข้าสู่ระบบไม่สำเร็จ: ' + error.message);
  };

  window._signOut = async function() {
    if (!confirm('ออกจากระบบ?')) return;
    await sbAuth.auth.signOut();
    // ลบสำเนาข้อมูลเทรด + ร่างฟอร์มที่เก็บไว้ในเครื่องนี้ (กันคนอื่นที่ใช้เครื่องต่อเห็นข้อมูล)
    try { if (window.tjDropRowsCache) window.tjDropRowsCache(); Object.keys(localStorage).filter(k => k.indexOf('tj_trade_draft_') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    window.location.reload();
  };

  // เช็ค session
  const { data: { session } } = await sbAuth.auth.getSession();
  
  document.getElementById('_authLoading').style.display = 'none';

  if (!session) {
    document.getElementById('_loginScreen').style.display = 'flex';
    // ซ่อนแอพ
    document.querySelectorAll('body > *:not(#_loginScreen):not(#_authLoading):not(script):not(link)').forEach(el => {
      if (el.id !== '_loginScreen' && el.id !== '_authLoading') el.style.display = 'none';
    });
    return;
  }

  // login แล้ว → เก็บ user_id ไว้
  window._currentUserId = session.user.id;
  window._currentUserEmail = session.user.email;
  window._currentUserName = session.user.user_metadata?.full_name || session.user.email;
  window._currentUserPicture = session.user.user_metadata?.avatar_url || null;

  // ใช้ access_token แทน anon key สำหรับทุก request
  const newClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: 'Bearer ' + session.access_token } }
  });
  // override sb ใน scope หลัก
  if (window.api && window.api._setSupabaseClient) {
    window.api._setSupabaseClient(newClient);
  }

  // นำข้อมูลโปรไฟล์ไปแสดงใน Settings Modal
  setTimeout(function() {
    const profileArea = document.getElementById('userProfileArea');
    if (profileArea) {
      profileArea.innerHTML = `
        <div class="d-flex flex-column align-items-center justify-content-center">
          ${window._currentUserPicture ? `<img src="${window._currentUserPicture}" style="width:80px;height:80px;border-radius:50%;object-fit:cover; border: 3px solid #E4E1D8; margin-bottom: 15px; box-shadow: 0 4px 10px rgba(0,0,0,0.1);" referrerpolicy="no-referrer">` : `<div style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg, #1E1E24, #131317);color:white;display:flex;align-items:center;justify-content:center;font-weight:700; font-size: 2rem; margin-bottom: 15px; box-shadow: 0 4px 10px rgba(0,0,0,0.1);">${(window._currentUserName||'U').charAt(0).toUpperCase()}</div>`}
          <h5 class="fw-bold text-dark mb-1">${window._currentUserName}</h5>
          <span class="text-muted small">${window._currentUserEmail || ''}</span>
          <div class="badge bg-success mt-3 px-3 py-2 rounded-pill"><i class="fa-solid fa-circle-check me-1"></i> เชื่อมต่อบัญชีแล้ว</div>
        </div>
      `;
    }
  }, 500);
})();

