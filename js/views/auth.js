// ============================================================
// views/auth.js — đăng nhập / đăng ký / chờ duyệt / setup
// ============================================================
import { configured, signIn, signUp, signOut } from '../db.js';
import { esc, qs, toast } from '../ui.js';

export function renderSetup(root){
  root.innerHTML = `
  <div class="auth"><div class="box">
    <div class="brand"><div class="mark">🏯</div>
      <div><h1>VNJP LMS</h1><div class="jp-line">Chưa cấu hình Supabase</div></div></div>
    <p class="sub" style="margin-top:14px">Website cần kết nối database Supabase. Làm theo 4 bước:</p>
    <ol class="small" style="padding-left:18px;line-height:1.9">
      <li>Tạo project miễn phí tại <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a></li>
      <li>SQL Editor → chạy toàn bộ file <b>sql/schema.sql</b> (trong repo này)</li>
      <li>Project Settings → API → copy <b>Project URL</b> và <b>anon public key</b></li>
      <li>Dán vào file <b>js/config.js</b> rồi deploy lại</li>
    </ol>
    <div class="setup-code">window.SUPABASE_URL = 'https://xxxx.supabase.co';
window.SUPABASE_ANON_KEY = 'eyJhbGci...';</div>
  </div></div>`;
}

export function renderAuth(root, mode='login'){
  const isReg = mode === 'register';
  root.innerHTML = `
  <div class="auth"><div class="box">
    <div class="brand">
      <div class="mark">🏯</div>
      <div><h1>VNJP LMS</h1><div class="jp-line">クラブへ ようこそ！</div></div>
    </div>
    <p class="sub" style="margin:14px 0 0">${isReg
      ? 'Tạo tài khoản — sau khi đăng ký, chờ quản trị duyệt và gán lớp.'
      : 'Đăng nhập để tiếp tục học.'}</p>
    <form id="f">
      ${isReg ? `
      <label class="f">Họ và tên</label>
      <input name="name" required placeholder="Nguyễn Văn A" autocomplete="name">` : ''}
      <label class="f">Email</label>
      <input name="email" type="email" required placeholder="ban@email.com" autocomplete="email">
      <label class="f">Mật khẩu</label>
      <input name="pw" type="password" required minlength="6" placeholder="••••••••"
        autocomplete="${isReg ? 'new-password' : 'current-password'}">
      <div id="err" class="small" style="color:var(--red);margin-top:10px;min-height:18px"></div>
      <button class="btn-p" style="width:100%;justify-content:center;margin-top:6px">
        ${isReg ? 'Đăng ký' : 'Đăng nhập'}</button>
    </form>
    <p class="small" style="text-align:center;margin-top:16px">
      ${isReg ? 'Đã có tài khoản? <a href="#/login">Đăng nhập</a>'
              : 'Chưa có tài khoản? <a href="#/register">Đăng ký ngay</a>'}
    </p>
    <div class="sun jp">日本語を 一緒に 勉強しましょう！</div>
  </div></div>`;

  qs('#f', root).addEventListener('submit', async e=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    try{
      if(isReg){
        await signUp(fd.get('email').trim(), fd.get('pw'), fd.get('name').trim());
        toast('Đăng ký thành công! Vui lòng chờ quản trị duyệt.','ok');
        location.hash = '#/pending';
        location.reload();
      } else {
        await signIn(fd.get('email').trim(), fd.get('pw'));
        location.hash = '#/';
        location.reload();
      }
    }catch(err){
      qs('#err', root).textContent = viAuthError(err);
      btn.disabled = false;
    }
  });
}

function viAuthError(err){
  const m = err?.message || '';
  if(/Invalid login/i.test(m)) return 'Email hoặc mật khẩu không đúng.';
  if(/already registered/i.test(m)) return 'Email này đã được đăng ký.';
  if(/rate limit/i.test(m)) return 'Thử lại sau ít phút (quá nhiều lần).';
  if(/confirm/i.test(m)) return 'Email chưa được xác nhận — kiểm tra hộp thư (hoặc tắt "Confirm email" trong Supabase → Auth → Providers).';
  return m;
}

export function renderPending(root, profile){
  root.innerHTML = `
  <div class="pending-wrap"><div class="card" style="max-width:440px;text-align:center">
    <div style="font-size:52px">⏳</div>
    <h1 style="font-size:20px">${profile?.status === 'rejected' ? 'Tài khoản chưa được duyệt' : 'Chờ quản trị duyệt'}</h1>
    <p class="sub">${profile?.status === 'rejected'
      ? 'Tài khoản của bạn chưa được phê duyệt. Vui lòng liên hệ quản trị câu lạc bộ.'
      : `Xin chào <b>${esc(profile?.full_name || '')}</b>,<br>tài khoản của bạn đang chờ duyệt và gán lớp.<br>Sau khi được duyệt bạn sẽ vào được trang học.`}</p>
    <div class="badge ${profile?.status==='rejected'?'red':'amber'}" style="font-size:13px;padding:6px 14px">
      ${profile?.status==='rejected' ? 'Bị từ chối' : 'Trạng thái: chờ duyệt'}</div>
    <div class="mt"><button class="btn-o" id="refresh">🔄 Kiểm tra lại</button>
    <button class="btn-danger" id="out">Đăng xuất</button></div>
  </div></div>`;
  qs('#refresh', root).onclick = ()=> location.reload();
  qs('#out', root).onclick = async ()=>{ await signOut(); location.reload(); };
}
