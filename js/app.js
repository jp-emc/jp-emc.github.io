// ============================================================
// app.js — boot, router, shell (sidebar), heartbeat giờ học
// ============================================================
import { sb, configured, getSessionUser, getProfile, watchAuth, signOut } from './db.js';
import { esc, qs, toast, avatar, ROLE_VI, STATUS_VI, dayKey } from './ui.js';
import { renderSetup, renderAuth, renderPending } from './views/auth.js';
import { renderStudent, renderQuiz } from './views/student.js';
import { renderTeacher, importCurriculum } from './views/teacher.js';
import { renderAdmin } from './views/admin.js';
import { loadDictInto } from './dict.js';
import { ALL_VOCAB } from './data/content.js';

const app = qs('#app');
loadDictInto(ALL_VOCAB); // từ điển nội bộ cho Ctrl+drag

let ME = null; // { user, profile }

// ---------- heartbeat: đếm giờ học (1 phút/heartbeat khi tab focus) ----------
let lastAct = Date.now();
['click','keydown','scroll','touchstart'].forEach(ev=>
  document.addEventListener(ev, ()=>lastAct = Date.now(), { passive:true }));
setInterval(async ()=>{
  if(!ME?.profile || ME.profile.status !== 'active') return;
  if(document.visibilityState !== 'visible') return;
  if(Date.now() - lastAct > 5*60*1000) return; // nghỉ quá 5 phút thì không đếm
  const day = dayKey();
  const { data } = await sb.from('study_logs').select('minutes')
    .eq('student_id', ME.profile.id).eq('day', day).maybeSingle();
  const cur = data?.minutes || 0;
  await sb.from('study_logs').upsert({ student_id: ME.profile.id, day, minutes: cur + 1 });
}, 60*1000);

// ---------- router ----------
const routes = [
  { re: /^#?\/?$/, view: home },
  { re: /^#\/login/, view: (r)=>renderAuth(r,'login') },
  { re: /^#\/register/, view: (r)=>renderAuth(r,'register') },
  { re: /^#\/pending/, view: (r)=>renderPending(r, ME?.profile) },
  { re: /^#\/s\/quiz\/(.+)/, view: (r,m)=>renderQuiz(r, m[1]) },
  { re: /^#\/s(\/.*)?$/, view: (r,m)=>renderStudent(r, m[1]||'/s', ME.profile) },
  { re: /^#\/t(\/.*)?$/, view: (r,m)=>renderTeacher(r, m[1]||'/t', ME.profile) },
  { re: /^#\/a(\/.*)?$/, view: (r,m)=>renderAdmin(r, m[1]||'/a', ME.profile) },
];

async function home(root){
  if(!ME?.user){ location.hash = '#/login'; return; }
  const p = ME.profile;
  if(!p){ // user đăng nhập được nhưng chưa có profile (trigger chưa chạy) → tạo lại
    await sb.from('profiles').insert({ id: ME.user.id, email: ME.user.email,
      full_name: ME.user.user_metadata?.full_name || '' });
    location.reload();
    return;
  }
  if(p.status === 'pending' || p.status === 'rejected'){ location.hash = '#/pending'; return; }
  if(p.role === 'admin') location.hash = '#/a';
  else if(p.role === 'teacher') location.hash = '#/t';
  else location.hash = '#/s';
}

async function route(){
  if(!configured){ renderSetup(app); return; }
  if(!ME){
    const u = await getSessionUser();
    if(u){
      const p = await getProfile(u.id).catch(()=>null);
      ME = { user: u, profile: p };
    }
  }
  const hash = location.hash || '#/';
  for(const r of routes){
    const m = hash.match(r.re);
    if(m){
      // chặn route theo role
      const needStaff = hash.startsWith('#/t');
      const needAdmin = hash.startsWith('#/a');
      const isStudentArea = hash.startsWith('#/s');
      if(needStaff && ME?.profile && !['teacher','admin'].includes(ME.profile.role)){ location.hash = '#/s'; return; }
      if(needAdmin && ME?.profile && ME.profile.role !== 'admin'){ location.hash = '#/s'; return; }
      if(isStudentArea && ME?.profile && ME.profile.status !== 'active'){ location.hash = '#/pending'; return; }
      if(!ME?.user && !['#/login','#/register'].includes(hash)){ renderAuth(app,'login'); return; }
      buildShell(hash);
      await r.view(viewRoot(), m);
      return;
    }
  }
  location.hash = '#/';
}

// ---------- shell ----------
const NAV = {
  student: [
    ['#/s', '🏠', 'Trang chủ'],
    ['#/s/btvn', '📝', 'BTVN'],
    ['#/s/flashcards', '🃏', 'Flashcards'],
    ['#/s/vocab', '📖', 'Sổ từ vựng'],
    ['#/s/grammar', '⚠️', 'Ngữ pháp cần nhớ'],
    ['#/s/calendar', '📅', 'Lịch học'],
    ['#/s/materials', '📚', 'Tài liệu'],
  ],
  teacher: [
    ['#/t', '🏠', 'Tổng quan'],
    ['#/t/bank', '🏋️', 'Kho bài tập'],
    ['#/a', '🛡️', 'Quản trị'],
  ],
  admin: [
    ['#/a', '🛡️', 'Duyệt & quản lý'],
    ['#/a/classes', '🏫', 'Các khoá học'],
    ['#/t', '🧑‍🏫', 'Trang giảng viên'],
  ],
};

function buildShell(hash){
  if(!ME?.profile || ME.profile.status !== 'active'){ qs('.side')?.remove(); return; }
  const p = ME.profile;
  const key = p.role === 'admin' ? 'admin' : p.role;
  let nav = NAV[key] || NAV.student;
  if(p.role === 'teacher') nav = NAV.teacher;
  if(!qs('.side')){
    app.innerHTML = `
    <div class="shell">
      <aside class="side">
        <div class="logo"><div class="mark">🏯</div>
          <div>VNJP LMS<small>jp-emc.github.io</small></div></div>
        <nav class="nav" id="nav"></nav>
        <div class="me">${avatar(p.full_name)}
          <div class="nm">${esc(p.full_name || p.email)}<div class="rl">${ROLE_VI[p.role]}</div></div>
          <button class="btn-xs btn-o" id="out" title="Đăng xuất">⎋</button></div>
      </aside>
      <div class="side-mask" id="sideMask"></div>
      <div><div class="topbar">
        <button class="burger btn-o btn-sm" id="burger">☰</button>
        <span class="crumb" id="crumb"></span>
        <span class="spacer"></span>
        <button class="btn-o btn-sm" id="bell">🔔</button>
      </div>
      <main class="main" id="view"></main></div>
    </div>`;
    const closeSide = ()=>qs('.side')?.classList.remove('open');
    qs('#sideMask').onclick = closeSide;
    qs('#out').onclick = async ()=>{ await signOut(); location.reload(); };
    qs('#burger').onclick = ()=>qs('.side').classList.toggle('open');
    qs('#bell').onclick = showNotifications;
    qs('#nav').addEventListener('click', e=>{ if(e.target.closest('a')) closeSide(); });
  }
  // nav active — chỉ 1 mục sáng: ưu tiên khớp dài nhất (mục con đè mục cha)
  const navEl = qs('#nav');
  if(navEl){
    const best = nav.reduce((acc,[href])=>{
      const hit = hash===href || hash.startsWith(href + '/');
      return hit && (!acc || href.length > acc.length) ? href : acc;
    }, null) || (nav.some(([href])=>href==='#/'+key) ? null : nav[0]?.[0]);
    navEl.innerHTML = nav.map(([href, ic, label])=>
      `<a href="${href}" class="${href===best?'on':''}">
        <span class="ic">${ic}</span>${label}</a>`).join('');
  }
  crumb(hash);
}
function crumb(hash){
  const el = qs('#crumb');
  if(el) el.textContent = hash.replace('#/','').split('/').slice(0,2).join(' / ');
}

// ---------- notifications ----------
async function showNotifications(){
  const { data } = await sb.from('notifications').select('*')
    .order('created_at', { ascending:false }).limit(20);
  const { modal } = await import('./ui.js');
  const rows = (data||[]).filter(n=>{
    if(ME.profile.role !== 'student') return true;
    return n.student_id === ME.profile.id || n.class_id === ME.profile.class_id;
  });
  const m = modal('🔔 Thông báo', `
    ${rows.length ? rows.map(n=>`
      <div class="lb"><div class="nm">${esc(n.title)}</div>
      <div class="ans">${esc(n.body)}</div>
      <div class="ans small muted">${new Date(n.created_at).toLocaleString('vi-VN')}</div></div>`).join('')
    : '<div class="empty">Chưa có thông báo.</div>'}`);
}

// ---------- patch: render vào #view thay vì #app ----------
// Khi đã đăng nhập + active, shell có <main id="view"> — các view phải render vào đó.
// Làm điều đó trong route(): truyền đúng root cho view.
function viewRoot(){
  return qs('#view') || app;
}

// ---------- boot ----------
window.addEventListener('hashchange', route);
watchAuth(async (user)=>{
  if(user && !ME){
    const p = await getProfile(user.id).catch(()=>null);
    ME = { user, profile: p };
    route();
  }
});
(async function boot(){
  await route();
  // polling cho user pending: duyệt xong tự vào
  setInterval(async ()=>{
    if(ME?.user && ME?.profile && ME.profile.status !== 'active'){
      const p = await getProfile(ME.user.id).catch(()=>null);
      if(p && p.status !== ME.profile.status){ ME.profile = p; location.reload(); }
    }
  }, 15000);
})();
