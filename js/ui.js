// ============================================================
// ui.js — helpers chung
// ============================================================
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

export const qs = (sel, root=document) => root.querySelector(sel);
export const qsa = (sel, root=document) => [...root.querySelectorAll(sel)];

export function toast(msg, type=''){
  let host = qs('.toasts');
  if(!host){ host = document.createElement('div'); host.className='toasts'; document.body.appendChild(host); }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  host.appendChild(t);
  setTimeout(()=>{ t.style.opacity='0'; t.style.transition='opacity .3s'; setTimeout(()=>t.remove(), 320); }, 2600);
}

export function modal(title, bodyHTML, { wide=false }={}){
  const mask = document.createElement('div');
  mask.className = 'mask';
  mask.innerHTML = `<div class="modal ${wide?'wide':''}">
    <div class="mhd"><span>${title}</span><button data-x title="Đóng">✕</button></div>
    <div class="mbody">${bodyHTML}</div></div>`;
  document.body.appendChild(mask);
  const close = ()=>mask.remove();
  mask.addEventListener('click', e=>{ if(e.target===mask) close(); });
  qs('[data-x]', mask).addEventListener('click', close);
  return { mask, close, body: qs('.mbody', mask) };
}

export function confirmBox(msg){
  return new Promise(res=>{
    const m = modal('Xác nhận', `<p>${esc(msg)}</p>
      <div class="row" style="justify-content:flex-end">
        <button class="btn-o" data-no>Quay lại</button>
        <button class="btn-p" data-yes>Đồng ý</button></div>`);
    m.body.querySelector('[data-no]').onclick = ()=>{ m.close(); res(false); };
    m.body.querySelector('[data-yes]').onclick = ()=>{ m.close(); res(true); };
  });
}

// ---------- dates ----------
export const DOW = ['CN','T2','T3','T4','T5','T6','T7'];
export const MONTHS = ['Tháng 1','Tháng 2','Tháng 3','Tháng 4','Tháng 5','Tháng 6','Tháng 7','Tháng 8','Tháng 9','Tháng 10','Tháng 11','Tháng 12'];

export const pad2 = n => String(n).padStart(2,'0');
export function dayKey(d = new Date()){ return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }
export function fmtDate(s){
  if(!s) return '—';
  const d = new Date(s.length===10 ? s+'T00:00:00' : s);
  if(isNaN(d)) return s;
  return `${pad2(d.getDate())}/${pad2(d.getMonth()+1)}/${d.getFullYear()}`;
}
export function fmtDT(s){
  if(!s) return '—';
  const d = new Date(s);
  if(isNaN(d)) return s;
  return `${pad2(d.getDate())}/${pad2(d.getMonth()+1)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
export function fmtTime(s){
  const d = new Date(s);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
export function fmtMinutes(m){
  m = Math.max(0, Math.round(m||0));
  if(m < 60) return `${m} phút`;
  const h = Math.floor(m/60), r = m%60;
  return r ? `${h}h ${r}p` : `${h} giờ`;
}
export function pct(a, b){ return b>0 ? Math.round(a/b*100) : 0; }

const AV_COLORS = ['#c62828','#1f3a5f','#b8860b','#1e8e3e','#7b3fa0','#00838f','#d84315','#5d4037'];
export function avatar(name){
  const initials = (name||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase() || '?';
  let sum = 0; for(const ch of (name||'')) sum += ch.codePointAt(0);
  const color = AV_COLORS[sum % AV_COLORS.length];
  return `<span class="avatar" style="background:${color}">${esc(initials)}</span>`;
}
export const ROLE_VI = { student:'Học viên', teacher:'Giảng viên', admin:'Quản trị' };
export const STATUS_VI = { pending:'Chờ duyệt', active:'Đã kích hoạt', rejected:'Từ chối' };
export const EX_KIND_VI = {
  vocab:'Từ vựng', renshuu:'Renshuu', kanji:'Kanji', mondai:'Mondai (SGK)',
  fukushuu:'Fukushuu', listening:'Nghe hiểu', reading:'Đọc hiểu'
};
export const MAT_KIND_VI = {
  slide_tv:'Slide từ vựng', slide_grammar:'Slide ngữ pháp', slide_kanji:'Slide Kanji',
  handout:'Handout', audio:'Audio', book:'Ảnh sách', other:'Khác'
};

export const KEYS = ['A','B','C','D','E','F'];

export function shuffle(arr){
  const a = [...arr];
  for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return a;
}

// ---------- Japanese TTS ----------
let jaVoice = null;
function pickVoice(){
  const vs = speechSynthesis.getVoices();
  jaVoice = vs.find(v=>v.lang==='ja-JP') || vs.find(v=>v.lang.startsWith('ja')) || null;
}
if(typeof window !== 'undefined' && 'speechSynthesis' in window){
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
export function speak(text){
  if(typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if(!jaVoice) pickVoice();
  if(jaVoice) u.voice = jaVoice;
  u.lang = 'ja-JP'; u.rate = 0.85;
  speechSynthesis.speak(u);
}
export const spkBtn = (text, cls='btn-sm btn-o') =>
  `<button class="${cls} spk" data-speak="${esc(text)}" title="Phát âm">🔊</button>`;

// gắn sự kiện phát âm cho toàn trang
if(typeof document !== 'undefined'){
  document.addEventListener('click', e=>{
    const b = e.target.closest('[data-speak]');
    if(b) speak(b.dataset.speak);
  });
}

// ---------- copy ----------
export async function copyText(t){
  try{ await navigator.clipboard.writeText(t); toast('Đã copy ✅','ok'); }
  catch{ toast('Không copy được','err'); }
}
