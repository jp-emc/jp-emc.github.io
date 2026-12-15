// ============================================================
// views/teacher.js — trang giảng viên
// Dashboard · Chi tiết lớp (điểm danh/BTVN/materials/học sinh/
// bảng xếp hạng/masterplan/tổ chức buổi học) · Kho bài tập · Nạp giáo trình
// ============================================================
import { sb } from '../db.js';
import { esc, qs, qsa, toast, modal, confirmBox, fmtDate, fmtDT, fmtTime,
  fmtMinutes, dayKey, pct, spkBtn, KEYS, EX_KIND_VI, DOW, MONTHS, avatar, ROLE_VI } from '../ui.js';
import { CURRICULUM } from '../data/content.js';
import { renderLiveRooms, renderLiveConsole } from './classroom.js';

let T = { profile: null };

// ---------- data ----------
async function fetchClasses(){
  const { data } = await sb.from('classes').select('*').order('name');
  return data || [];
}
async function fetchWeeklySchedule(){
  const now = new Date();
  const start = new Date(now); start.setDate(now.getDate()-now.getDay()); start.setHours(0,0,0,0); // chủ nhật đầu tuần
  const end = new Date(start); end.setDate(start.getDate()+7);
  const { data } = await sb.from('sessions')
    .select('*, classes(name), lessons(number,title,grammar)')
    .gte('starts_at', start.toISOString()).lt('starts_at', end.toISOString())
    .neq('status','canceled').order('starts_at');
  return data || [];
}
async function classRoster(classId){
  const { data } = await sb.from('profiles').select('*')
    .eq('class_id', classId).eq('role','student').order('full_name');
  return data || [];
}
async function studyTotals(){
  const from = new Date(); from.setDate(from.getDate()-30);
  const { data } = await sb.from('study_logs').select('student_id,day,minutes').gte('day', dayKey(from));
  return data || [];
}
function aggLogs(logs){
  const m = new Map();
  for(const l of logs) m.set(l.student_id, (m.get(l.student_id)||0)+l.minutes);
  return m;
}

// ---------- router ----------
export async function renderTeacher(root, path, profile){
  T.profile = profile;
  const seg = path.split('/').filter(Boolean); // path = '/bank' → ['bank']; '/t' → ['t']
  const page = (page0 => page0==='t' ? '' : page0)(seg[0] || '');
  const arg = seg[1];
  if(page === 'live' && arg) return await renderLiveConsole(root, arg);
  switch(page){
    case '':        return await dash(root);
    case 'class':   return await classDetail(root, arg);
    case 'bank':    return await bank(root);
    default:        return await dash(root);
  }
}

// ================== DASHBOARD ==================
async function dash(root){
  const classes = await fetchClasses();
  const sched = await fetchWeeklySchedule();

  // số liệu từng lớp
  const cards = await Promise.all(classes.map(async c=>{
    const roster = await classRoster(c.id);
    const lessons = await sb.from('lessons').select('id').eq('class_id', c.id);
    const next = await sb.from('sessions').select('*, lessons(number,title)')
      .eq('class_id', c.id).gte('starts_at', new Date().toISOString())
      .neq('status','canceled').order('starts_at').limit(1).maybeSingle();
    return { c, count: roster.length, totalLessons: (lessons.data||[]).length, next: next.data };
  }));

  root.innerHTML = `
  <h1 class="jp">お帰り、先生！</h1>
  <p class="sub">Quản lý học viên N4 + N5 — chia 2 lớp.</p>

  <div class="grid g2">
    ${cards.map(({c, count, next})=>`
    <a class="card" href="#/t/class/${c.id}" style="text-decoration:none;color:inherit;display:block">
      <div class="row">
        <div class="lesson-num">${esc(c.name)}</div>
        <div style="flex:1">
          <b style="font-size:17px">Lớp ${esc(c.name)}</b>
          <div class="small muted">${esc(c.textbook)}</div>
        </div>
        <span class="badge">👥 ${count} học viên</span>
      </div>
      <hr>
      <div class="row small">
        <span>📖 Tiến độ: <b>Bài ${c.current_lesson}</b></span>
        ${next?.lessons ? `<span class="muted">⏭ Buổi tiếp: <b>Bài ${next.lessons.number}</b> · ${fmtDT(next.starts_at)}</span>` : '<span class="muted">Chưa xếp buổi tiếp</span>'}
      </div>
      <div class="prog mt"><i style="width:${pct(c.current_lesson, 50)}%"></i></div>
    </a>`).join('')}
  </div>

  <div class="row mt">
    <h2 style="margin:0">📅 Lịch dạy trong tuần</h2>
    <button class="btn btn-o btn-sm right" id="addSess">＋ Thêm buổi học</button>
  </div>
  <p class="sub">Xếp theo thời gian — bấm vào buổi để xem kiến thức buổi cũ, tiến độ BTVN và gửi nhắc nhở.</p>
  ${sched.length ? [...sched].sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at)).map(s=>`
    <div class="sched-item mb" data-sess="${s.id}">
      <span class="time">${DOW[new Date(s.starts_at).getDay()]} ${fmtTime(s.starts_at)}</span>
      <div style="flex:1">
        <b>Bài ${s.lessons?.number ?? '?'} — ${esc(s.lessons?.title || '')}（buổi ${s.session_no}）</b>
        <div class="small muted">${esc(s.classes?.name || '')} · ${fmtDate(s.starts_at)}${s.status==='done'?' · ✅ đã dạy':''}</div>
      </div>
      <span class="badge">${s.classes?.name}</span>
    </div>`).join('') : '<div class="empty">Tuần này chưa có buổi học nào.</div>'}

  <div class="row mt">
    <h2 style="margin:0">🏋️ Kho bài tập theo bài Minna</h2>
    <a class="btn btn-p btn-sm right" href="#/t/bank">Mở kho bài tập →</a>
  </div>
  <p class="sub">Nạp giáo trình mẫu (bài 1–10 + bài 25) rồi assign học viên làm trên lớp hoặc BTVN.</p>`;

  qsa('[data-sess]', root).forEach(el=>el.onclick = ()=>sessionPopup(el.dataset.sess));
  qs('#addSess', root)?.addEventListener('click', ()=>addSessionDialog());
}

// popup khi bấm vào buổi học
async function sessionPopup(sessionId){
  const { data: s } = await sb.from('sessions').select('*, classes(name), lessons(id,number,title,grammar)').eq('id', sessionId).maybeSingle();
  if(!s) return;
  const roster = await classRoster(s.class_id);
  // buổi trước cùng lớp
  const { data: prev } = await sb.from('sessions').select('id, lesson_id, starts_at')
    .eq('class_id', s.class_id).lt('starts_at', s.starts_at).neq('status','canceled')
    .order('starts_at', { ascending:false }).limit(1).maybeSingle();
  // kiến thức buổi cũ
  let prevGrammar = [];
  if(prev?.lesson_id){
    const { data: pl } = await sb.from('lessons').select('grammar,number').eq('id', prev.lesson_id).maybeSingle();
    prevGrammar = pl?.grammar || [];
  }
  // tiến độ BTVN của assignment gần nhất
  let btvnHtml = '<span class="muted small">Chưa có BTVN gần đây.</span>';
  const { data: lastAsg } = await sb.from('assignments').select('*')
    .eq('class_id', s.class_id).eq('kind','btvn').order('created_at', { ascending:false }).limit(1).maybeSingle();
  if(lastAsg){
    const { data: ats } = await sb.from('attempts').select('student_id').eq('assignment_id', lastAsg.id);
    const doneIds = new Set((ats||[]).map(a=>a.student_id));
    const done = roster.filter(r=>doneIds.has(r.id)).length;
    btvnHtml = `
      <b>${esc(lastAsg.title)}</b> — ${done}/${roster.length} đã làm (${pct(done, roster.length)}%)
      <div class="prog mt"><i style="width:${pct(done, roster.length)}%"></i></div>
      <div class="small muted mt">${roster.filter(r=>!doneIds.has(r.id)).map(r=>r.full_name).join(', ') || 'Cả lớp đã hoàn thành 🎉'}</div>`;
  }
  const m = modal(`Bài ${s.lessons?.number ?? '?'}（buổi ${s.session_no}） — ${esc(s.lessons?.title || '')}`, `
    <h3 style="margin-top:0">📚 Kiến thức buổi cũ</h3>
    ${prevGrammar.length ? `<ul class="small jp" style="line-height:1.9">${prevGrammar.map(g=>`<li>${esc(g)}</li>`).join('')}</ul>` : '<span class="muted small">—</span>'}
    <h3>✅ Tiến độ BTVN buổi trước</h3>
    ${btvnHtml}
    <div class="row mt">
      <button class="btn btn-n" id="remind">📧 Gửi nhắc làm BTVN</button>
      <button class="btn btn-o" id="attend">📝 Điểm danh</button>
      <button class="btn btn-o" id="slide">🔗 Slide & BTVN links</button>
      <button class="btn btn-danger right" id="done">${s.status==='done'?'↩ Đặt lại':'Đánh dấu đã dạy'}</button>
    </div>`);
  m.body.querySelector('#attend').onclick = ()=>{ m.close(); location.hash = `#/t/class/${s.class_id}`; };
  m.body.querySelector('#slide').onclick = ()=>{
    m.close();
    modal('Liên kết buổi học', `<div id="slb"></div>`, { wide:true });
    fillSessionLinks(s);
  };
  m.body.querySelector('#remind').onclick = async ()=>{
    await sb.from('notifications').insert({
      class_id: s.class_id,
      title: 'Nhắc làm BTVN',
      body: `Các bạn nhớ hoàn thành BTVN trước buổi học ngày ${fmtDate(s.starts_at)} nhé!`,
      created_by: T.profile.id
    });
    const emails = roster.map(r=>r.email).join(',');
    const subject = encodeURIComponent('[VNJP] Nhắc làm BTVN');
    const body = encodeURIComponent('Các bạn nhớ hoàn thành BTVN trước buổi học tới nhé!\n\n— Giảng viên VNJP');
    window.open(`mailto:?bcc=${emails}&subject=${subject}&body=${body}`);
    toast('Đã tạo nhắc trong app + mở email','ok');
  };
  m.body.querySelector('#done').onclick = async ()=>{
    await sb.from('sessions').update({ status: s.status==='done'?'scheduled':'done' }).eq('id', s.id);
    // cập nhật tiến độ lớp
    if(s.status!=='done' && s.lessons?.number){
      await sb.from('classes').update({ current_lesson: s.lessons.number }).eq('id', s.class_id);
    }
    m.close(); toast('Đã cập nhật','ok');
    rerender();
  };
}
async function fillSessionLinks(s){
  const host = qs('#slb');
  if(!host) return;
  const { data: mats } = await sb.from('materials').select('*').eq('lesson_id', s.lesson_id || '');
  const { data: asg } = await sb.from('assignments').select('*').eq('lesson_id', s.lesson_id || '').eq('class_id', s.class_id);
  host.innerHTML = `
    <h4 style="margin-top:0">Slides / Handout</h4>
    ${(mats||[]).length ? mats.map(mt=>`<div class="row small mb"><span class="badge">${mt.kind}</span>
      <a href="${esc(mt.url)}" target="_blank" rel="noopener">${esc(mt.title)}</a></div>`).join('') : '<span class="muted small">Chưa có.</span>'}
    <h4>BTVN / bài trên lớp</h4>
    ${(asg||[]).length ? asg.map(a=>`<div class="row small mb"><span class="badge">${a.kind}</span>${esc(a.title)} · ${fmtDT(a.due_at)}</div>`).join('') : '<span class="muted small">Chưa có.</span>'}`;
}

function rerender(){ // route lại trang hiện tại
  location.reload();
}

async function addSessionDialog(){
  const classes = await fetchClasses();
  const { data: lessons } = await sb.from('lessons').select('*').order('number');
  const m = modal('Thêm buổi học', `
    <label class="f">Lớp</label>
    <select id="sc">${classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
    <label class="f">Bài</label>
    <select id="sl">${(lessons||[]).map(l=>`<option value="${l.id}">Bài ${l.number} — ${esc(l.title)}</option>`).join('')}</select>
    <label class="f">Buổi số</label>
    <select id="sn"><option value="1">1 — Ngữ pháp & Kanji</option><option value="2">2 — Nghe, đọc & kỹ năng khác</option></select>
    <label class="f">Thời gian</label>
    <input id="st" type="datetime-local">
    <div class="row mt"><button class="btn btn-p" id="ok">Tạo buổi học</button></div>`);
  qs('#ok', m.body).onclick = async ()=>{
    const starts = qs('#st', m.body).value;
    if(!starts){ toast('Chọn thời gian','err'); return; }
    const { error } = await sb.from('sessions').insert({
      class_id: qs('#sc', m.body).value,
      lesson_id: qs('#sl', m.body).value,
      session_no: Number(qs('#sn', m.body).value),
      starts_at: new Date(starts).toISOString()
    });
    if(error){ toast(error.message,'err'); return; }
    m.close(); toast('Đã tạo buổi học','ok'); rerender();
  };
}

// ================== CHI TIẾT LỚP ==================
async function classDetail(root, classId){
  if(!classId){ root.innerHTML = '<div class="empty">Thiếu lớp.</div>'; return; }
  const { data: cls } = await sb.from('classes').select('*').eq('id', classId).maybeSingle();
  if(!cls){ root.innerHTML = '<div class="empty">Không tìm thấy lớp.</div>'; return; }
  const roster = await classRoster(classId);
  const lessons = await sb.from('lessons').select('*').eq('class_id', classId).order('number');
  const sessions = await sb.from('sessions').select('*, lessons(number,title)')
    .eq('class_id', classId).order('starts_at', { ascending:false });
  const doneSess = (sessions.data||[]).filter(s=>s.status==='done');
  const next = (sessions.data||[]).filter(s=>s.status==='scheduled' && new Date(s.starts_at) > new Date()).slice(-1)[0];
  const logs = await studyTotals();

  const tabs = ['overview','attend','materials','students','rank','plan','live'];
  const tab = new URLSearchParams(location.hash.split('?')[1]||'').get('tab') || 'overview';
  const tabVi = { overview:'Tổng quan', attend:'Điểm danh & BTVN', materials:'Tài liệu', students:'Theo dõi học sinh', rank:'Bảng xếp hạng', plan:'Tổng hợp tài liệu', live:'Tổ chức buổi học' };

  root.innerHTML = `
  <div class="row">
    <div class="lesson-num">${esc(cls.name)}</div>
    <div><h1 style="margin:0">Lớp ${esc(cls.name)}</h1>
      <p class="sub" style="margin:0">${esc(cls.textbook)} · ${roster.length} học viên · tiến độ Bài ${cls.current_lesson}</p></div>
    <button class="btn btn-o right" id="editCls">✏️ Sửa tiến độ</button>
  </div>
  <div class="tabs">${tabs.map(t=>`<button data-t="${t}" class="${t===tab?'on':''}">${tabVi[t]}</button>`).join('')}</div>
  <div id="tabc"></div>`;

  qsa('[data-t]', root).forEach(b=>b.onclick = ()=>{
    location.hash = `#/t/class/${classId}?tab=${b.dataset.t}`;
  });
  qs('#editCls', root).onclick = ()=>{
    const m = modal('Sửa tiến độ lớp', `
      <label class="f">Đang học bài số</label>
      <input id="cl" type="number" min="0" max="50" value="${cls.current_lesson}">
      <div class="row mt"><button class="btn btn-p" id="ok">Lưu</button></div>`);
    qs('#ok', m.body).onclick = async ()=>{
      await sb.from('classes').update({ current_lesson: Number(qs('#cl', m.body).value) }).eq('id', classId);
      m.close(); toast('Đã lưu','ok'); rerender();
    };
  };

  const c = qs('#tabc', root);
  if(tab==='overview') await tabOverview(c, { cls, lessons: lessons.data||[], doneSess, next, sessions: sessions.data||[] });
  else if(tab==='attend') await tabAttend(c, classId, roster);
  else if(tab==='materials') await tabMaterials(c, classId, lessons.data||[]);
  else if(tab==='students') await tabStudents(c, classId, roster, logs);
  else if(tab==='rank') await tabRank(c, roster, logs);
  else if(tab==='plan') await tabPlan(c, classId, sessions.data||[]);
  else if(tab==='live') await renderLiveRooms(c, classId);
}

// ---- tab tổng quan ----
async function tabOverview(host, { cls, lessons, doneSess, next, sessions }){
  host.innerHTML = `
  <div class="grid g2">
    <div class="card">
      <h3 style="margin-top:0">✅ Số buổi đã học</h3>
      <div class="big">${doneSess.length} buổi</div>
      <div class="prog mt"><i style="width:${pct(doneSess.length, Math.max(lessons.length*2,1))}%"></i></div>
      <p class="small muted">Ước tính ${lessons.length} bài × 2 buổi = ${lessons.length*2} buổi.</p>
      <button class="btn btn-o btn-sm" id="mkSess">＋ Thêm buổi học</button>
    </div>
    <div class="card">
      <h3 style="margin-top:0">⏭ Buổi học tiếp theo</h3>
      ${next ? `
        <div class="big">Bài ${next.lessons?.number ?? '?'}（buổi ${next.session_no}）</div>
        <div class="jp small muted">${esc(next.lessons?.title || '')}</div>
        <div class="small mt">${fmtDT(next.starts_at)}</div>
        <details class="mt"><summary class="small" style="cursor:pointer">Tóm tắt nội dung</summary>
          <ul class="small jp" style="line-height:1.8">${(await lessonGrammar(next.lesson_id)).map(g=>`<li>${esc(g)}</li>`).join('')}</ul></details>`
      : '<div class="empty">Chưa xếp buổi tiếp theo.</div>'}
    </div>
  </div>
  <h3>Danh sách học sinh — tiến độ riêng</h3>
  <p class="small muted">Xem chi tiết từng bạn ở tab <b>Theo dõi học sinh</b>.</p>
  <div class="row">${(await classRoster(cls.id)).map(r=>`
    <a class="chip" href="#/t/class/${cls.id}?tab=students" style="text-decoration:none;color:inherit">
      ${avatar(r.full_name)} ${esc(r.full_name)}</a>`).join('')}</div>`;
  qs('#mkSess', host).onclick = ()=>addSessionDialog();
}
async function lessonGrammar(lessonId){
  if(!lessonId) return [];
  const { data } = await sb.from('lessons').select('grammar').eq('id', lessonId).maybeSingle();
  return data?.grammar || [];
}

// ---- tab điểm danh & BTVN ----
async function tabAttend(host, classId, roster){
  const { data: sessions } = await sb.from('sessions').select('*, lessons(number,title)')
    .eq('class_id', classId).order('starts_at', { ascending:false });
  if(!sessions?.length){ host.innerHTML = '<div class="empty">Chưa có buổi học nào.</div>'; return; }
  host.innerHTML = `
    <label class="f">Chọn buổi học</label>
    <select id="selp">${sessions.map(s=>`<option value="${s.id}">${fmtDate(s.starts_at)} — Bài ${s.lessons?.number ?? '?'}（buổi ${s.session_no}）</option>`).join('')}</select>
    <div id="attb" class="mt"></div>`;
  const draw = async ()=>{
    const sid = qs('#selp', host).value;
    const { data: att } = await sb.from('attendance').select('*').eq('session_id', sid);
    const attMap = new Map((att||[]).map(a=>[a.student_id, a]));
    // BTVN của buổi này (assignment theo bài)
    const sess = sessions.find(s=>s.id===sid);
    const { data: asg } = await sb.from('assignments').select('*').eq('lesson_id', sess?.lesson_id || '').eq('class_id', classId);
    const asgIds = (asg||[]).map(a=>a.id);
    const { data: ats } = asgIds.length
      ? await sb.from('attempts').select('student_id,exercise_id,assignment_id').in('assignment_id', asgIds) : { data: [] };
    const doneCount = {};
    (ats||[]).forEach(a=>doneCount[a.student_id] = (doneCount[a.student_id]||0)+1);
    const totalEx = (asg||[]).reduce((n,a)=>n+(a.exercise_ids||[]).length, 0);

    qs('#attb', host).innerHTML = `
      <table class="tbl"><thead><tr><th>Học viên</th><th>Điểm danh</th><th>BTVN</th><th>Ghi chú của giáo viên</th></tr></thead>
      <tbody>${roster.map(r=>{
        const a = attMap.get(r.id);
        const d = doneCount[r.id] || 0;
        return `<tr>
          <td><div class="row">${avatar(r.full_name)} ${esc(r.full_name)}</div></td>
          <td><select data-att="${r.id}" style="width:110px">
            <option value="present" ${a?.status==='present'?'selected':''}>Có mặt</option>
            <option value="late" ${a?.status==='late'?'selected':''}>Đi muộn</option>
            <option value="absent" ${a?.status==='absent'?'selected':''}>Vắng</option>
            <option value="" ${!a?'selected':''}>—</option></select></td>
          <td>${totalEx ? `<span class="badge ${d>=totalEx?'green':d>0?'amber':'red'}">${d}/${totalEx}</span>` : '—'}</td>
          <td><input data-note="${r.id}" placeholder="Lưu ý về học viên…" style="min-width:180px"></td>
        </tr>`;
      }).join('')}</tbody></table>
      <div class="row mt"><button class="btn btn-p" id="saveAtt">💾 Lưu điểm danh & ghi chú</button></div>
      <div class="note-box mt small">💡 Ghi chú: những điểm cần lưu ý về từng học viên trong buổi học (lưu vào sau khi nhập).</div>`;

    // ghi chú cũ
    const { data: notes } = await sb.from('teacher_notes').select('*').eq('session_id', sid);
    (notes||[]).forEach(n=>{
      if(n.student_id){
        const inp = qs(`[data-note="${n.student_id}"]`, host);
        if(inp && !inp.value) inp.value = n.note;
      }
    });

    qs('#saveAtt', host).onclick = async ()=>{
      for(const r of roster){
        const sel = qs(`[data-att="${r.id}"]`, host).value;
        if(sel){
          await sb.from('attendance').upsert({ session_id: sid, student_id: r.id, status: sel }, { onConflict:'session_id,student_id' });
        }
        const note = qs(`[data-note="${r.id}"]`, host).value.trim();
        if(note){
          await sb.from('teacher_notes').upsert({
            session_id: sid, student_id: r.id, note, created_by: T.profile.id
          });
        }
      }
      toast('Đã lưu điểm danh & ghi chú ✅','ok');
    };
  };
  qs('#selp', host).onchange = draw;
  await draw();
}

// ---- tab materials ----
async function tabMaterials(host, classId, lessons){
  const { data: mats } = await sb.from('materials').select('*, lessons(number)')
    .eq('class_id', classId).order('created_at', { ascending:false });
  host.innerHTML = `
    <div class="row mb"><b>Tài liệu lớp (Google Drive)</b>
      <button class="btn btn-p btn-sm right" id="addMat">＋ Thêm tài liệu</button></div>
    ${(mats||[]).length ? `<table class="tbl"><thead><tr><th>Loại</th><th>Tiêu đề</th><th>Bài</th><th>Cách học</th><th></th></tr></thead>
      <tbody>${mats.map(mt=>`<tr>
        <td><span class="badge">${MATKIND(mt.kind)}</span></td>
        <td><a href="${esc(mt.url)}" target="_blank" rel="noopener">${esc(mt.title)}</a></td>
        <td>${mt.lessons ? 'Bài '+mt.lessons.number : '—'}</td>
        <td class="small muted">${esc(mt.how_to || '')}</td>
        <td><button class="btn-danger btn-xs" data-del="${mt.id}">🗑</button></td></tr>`).join('')}</tbody></table>`
      : '<div class="empty">Chưa có tài liệu — thêm link Drive vào đây.</div>'}`;
  qs('#addMat', host).onclick = ()=>{
    const m = modal('Thêm tài liệu', `
      <label class="f">Loại</label>
      <select id="mk">${['slide_tv','slide_grammar','slide_kanji','handout','audio','book','other'].map(k=>`<option value="${k}">${MATKIND(k)}</option>`).join('')}</select>
      <label class="f">Tiêu đề</label><input id="mt" placeholder="vd: Slide từ vựng bài 3">
      <label class="f">Bài</label><select id="ml"><option value="">—</option>${lessons.map(l=>`<option value="${l.id}">Bài ${l.number}</option>`).join('')}</select>
      <label class="f">Link (Google Drive)</label><input id="mu" placeholder="https://drive.google.com/...">
      <label class="f">Cách học (hướng dẫn cho học viên)</label><input id="mh" placeholder="vd: Xem trước buổi 1">
      <div class="row mt"><button class="btn btn-p" id="ok">Lưu</button></div>`);
    qs('#ok', m.body).onclick = async ()=>{
      const { error } = await sb.from('materials').insert({
        class_id: classId, lesson_id: qs('#ml', m.body).value || null,
        kind: qs('#mk', m.body).value, title: qs('#mt', m.body).value,
        url: qs('#mu', m.body).value, how_to: qs('#mh', m.body).value
      });
      if(error){ toast(error.message,'err'); return; }
      m.close(); toast('Đã thêm','ok'); rerender();
    };
  };
  qsa('[data-del]', host).forEach(b=>b.onclick = async ()=>{
    if(await confirmBox('Xóa tài liệu này?')){
      await sb.from('materials').delete().eq('id', b.dataset.del); rerender();
    }
  });
}
function MATKIND(k){ return { slide_tv:'Slide TV', slide_grammar:'Slide NP', slide_kanji:'Slide Kanji', handout:'Handout', audio:'Audio', book:'Ảnh sách', other:'Khác' }[k] || k; }

// ---- tab theo dõi học sinh ----
async function tabStudents(host, classId, roster, logs){
  const { data: asgAll } = await sb.from('assignments').select('*').eq('class_id', classId).eq('kind','btvn');
  const asgIds = (asgAll||[]).map(a=>a.id);
  const { data: ats } = asgIds.length ? await sb.from('attempts').select('*').in('assignment_id', asgIds) : { data: [] };
  const totalBtvnQ = (asgAll||[]).reduce((n,a)=>n+(a.exercise_ids||[]).length, 0) || 0;
  const logsMap = new Map();
  for(const l of logs){
    if(!logsMap.has(l.student_id)) logsMap.set(l.student_id, []);
    logsMap.get(l.student_id).push(l);
  }
  host.innerHTML = `
    <p class="sub">Tiến độ làm BTVN · phần trăm làm đúng · số giờ học ngày/tuần/tháng. Bấm vào học viên để xem chi tiết.</p>
    ${totalBtvnQ ? `<table class="tbl"><thead><tr>
      <th>Học viên</th><th>BTVN</th><th>% đúng</th><th>Hôm nay</th><th>Tuần</th><th>Tháng</th><th>Streak</th></tr></thead><tbody>
      ${roster.map(r=>{
        const mine = (ats||[]).filter(a=>a.student_id===r.id);
        const doneQ = mine.length;
        const correct = mine.filter(a=>a.is_correct).length;
        const L = logsMap.get(r.id) || [];
        const today = sumL(L, dayKey());
        const week = sumL(L, dayKeyShift(-6));
        const month = sumL(L, dayKeyShift(-29));
        const streak = calcStreakL(L);
        return `<tr>
          <td><a href="#" data-stu="${r.id}" style="text-decoration:none"><div class="row">${avatar(r.full_name)} <b>${esc(r.full_name)}</b></div></a></td>
          <td>${doneQ}/${totalBtvnQ}</td>
          <td><span class="badge ${pct(correct,doneQ)>=70?'green':pct(correct,doneQ)>=40?'amber':'red'}">${pct(correct,doneQ)}%</span></td>
          <td>${fmtMinutes(today)}</td><td>${fmtMinutes(week)}</td><td>${fmtMinutes(month)}</td>
          <td>${streak>0?`🔥${streak}`:'—'}</td></tr>`;
      }).join('')}</tbody></table>` : '<div class="empty">Chưa có BTVN nào để theo dõi.</div>'}`;

  qsa('[data-stu]', host).forEach(el=>el.onclick = async e=>{
    e.preventDefault();
    const stu = roster.find(r=>r.id===el.dataset.stu);
    const mine = (ats||[]).filter(a=>a.student_id===stu.id);
    modal(`${esc(stu.full_name)} — chi tiết`, `
      <div class="grid g3">
        <div class="stat"><div class="k">BTVN</div><div class="v">${mine.length}<small>/${totalBtvnQ} câu</small></div></div>
        <div class="stat"><div class="k">% đúng</div><div class="v">${pct(mine.filter(a=>a.is_correct).length, mine.length)}%</div></div>
        <div class="stat"><div class="k">Streak</div><div class="v">${calcStreakL(logsMap.get(stu.id)||[])} 🔥</div></div>
      </div>
      <h3>Bài đã làm gần đây</h3>
      ${(mine.slice(-10).reverse().map(a=>`
        <div class="row small mb"><span class="badge ${a.is_correct?'green':'red'}">${a.is_correct?'đúng':'sai'}</span>
        ${fmtDT(a.submitted_at)}</div>`).join('')) || '<span class="muted small">Chưa làm bài nào.</span>'}`);
  });
}
function sumL(L, fromDay){ return L.filter(l=>l.day>=fromDay).reduce((a,l)=>a+l.minutes,0); }
function dayKeyShift(n){ const d = new Date(); d.setDate(d.getDate()+n); return dayKey(d); }
function calcStreakL(L){
  const days = new Set(L.filter(l=>l.minutes>0).map(l=>l.day));
  let s = 0; const d = new Date();
  if(!days.has(dayKey(d))) d.setDate(d.getDate()-1);
  while(days.has(dayKey(d))){ s++; d.setDate(d.getDate()-1); }
  return s;
}

// ---- tab bảng xếp hạng ----
async function tabRank(host, roster, logs){
  const nameMap = new Map(roster.map(r=>[r.id, r]));
  const todayK = dayKey();
  const weekK = dayKeyShift(-6);
  const monthK = dayKeyShift(-29);
  const board = (filter, title)=>{
    const agg = new Map();
    for(const l of logs){ if(filter(l.day)) agg.set(l.student_id, (agg.get(l.student_id)||0)+l.minutes); }
    const rows = [...agg.entries()].sort((a,b)=>b[1]-a[1]).slice(0, 10);
    return `<div class="card"><h3 style="margin-top:0">${title}</h3>
      ${rows.length ? rows.map(([id,m],i)=>{
        const r = nameMap.get(id);
        if(!r) return '';
        return `<div class="row mb" style="gap:10px">
          <b style="width:26px;color:${i===0?'var(--gold)':i===1?'#8a8a8a':i===2?'#a0522d':'var(--ink2)'}">${i<3?['🥇','🥈','🥉'][i]:i+1}</b>
          ${avatar(r.full_name)} <span style="flex:1">${esc(r.full_name)}</span>
          <b>${fmtMinutes(m)}</b></div>`;
      }).join('') : '<div class="empty small">Chưa có dữ liệu.</div>'}</div>`;
  };
  host.innerHTML = `
    <div class="grid g3">
      ${board(d=>d===todayK,'☀️ Hôm nay')}
      ${board(d=>d>=weekK,'📅 Tuần này')}
      ${board(d=>d>=monthK,'🗓️ Tháng này')}
    </div>
    <h3>🔥 Streak dài nhất</h3>
    <div class="card">${roster.map(r=>({ r, s: calcStreakL(logs.filter(l=>l.student_id===r.id)) }))
      .sort((a,b)=>b.s-a.s).slice(0,5).map(({r,s},i)=>s>0?`
        <div class="row mb"><b style="width:26px">${i+1}.</b>${avatar(r.full_name)}
          <span style="flex:1">${esc(r.full_name)}</span><span class="badge gold">🔥 ${s} ngày</span></div>`:'').join('')
      || '<div class="empty small">Chưa có ai có streak.</div>'}</div>`;
}

// ---- tab tổng hợp tài liệu (masterplan) ----
async function tabPlan(host, classId, sessions){
  const rows = await Promise.all([...sessions].reverse().map(async s=>{
    const mats = s.lesson_id ? await sb.from('materials').select('*').eq('lesson_id', s.lesson_id) : { data: [] };
    const asg = s.lesson_id ? await sb.from('assignments').select('*').eq('lesson_id', s.lesson_id).eq('class_id', classId) : { data: [] };
    return { s, mats: mats.data||[], asg: asg.data||[] };
  }));
  host.innerHTML = `
    <p class="sub">Tổng hợp từng buổi: ngày · nội dung · slide · handout · kỹ năng · homework · deadline.</p>
    ${rows.length ? `<table class="tbl"><thead><tr>
      <th>Ngày</th><th>Nội dung</th><th>Slide</th><th>Handout</th><th>Kỹ năng</th><th>Homework</th><th>Deadline</th></tr></thead><tbody>
      ${rows.map(({s,mats,asg})=>`<tr>
        <td>${fmtDate(s.starts_at)}</td>
        <td><b>Bài ${s.lessons?.number ?? '?'}</b>（buổi ${s.session_no}）</td>
        <td>${mats.filter(m=>m.kind.startsWith('slide')).map(m=>`<a href="${esc(m.url)}" target="_blank" rel="noopener">${MATKIND(m.kind)}</a>`).join('<br>') || '—'}</td>
        <td>${mats.filter(m=>m.kind==='handout').map(m=>`<a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.title)}</a>`).join('<br>') || '—'}</td>
        <td class="small">${s.session_no===1?'Ngữ pháp · Kanji':'Nghe · Đọc · kỹ năng'}</td>
        <td>${asg.map(a=>esc(a.title)).join('<br>') || '—'}</td>
        <td>${asg.map(a=>fmtDT(a.due_at)).join('<br>') || '—'}</td></tr>`).join('')}
      </tbody></table>` : '<div class="empty">Chưa có buổi học nào.</div>'}`;
}

// ================== KHO BÀI TẬP ==================
async function bank(root){
  const classes = await fetchClasses();
  const cls = classes[0]; // N5 mặc định; chọn qua dropdown
  root.innerHTML = `
  <h1>🏋️ Kho bài tập theo bài Minna</h1>
  <p class="sub">Tự động tạo theo giáo trình — assign học sinh làm trên lớp (classroom) hoặc BTVN.</p>
  <div class="row mb">
    <select id="bcls" style="width:auto">${classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
    <button class="btn btn-p" id="import">⚡ Nạp giáo trình mẫu (bài 1–10 + bài 25)</button>
    <button class="btn btn-o" id="addLes">＋ Thêm bài học</button>
  </div>
  <div id="bk"></div>`;
  const draw = async ()=>{
    const classId = qs('#bcls', root).value;
    const { data: lessons } = await sb.from('lessons').select('*').eq('class_id', classId).order('number');
    const host = qs('#bk', root);
    host.innerHTML = (lessons||[]).length ? '' : '<div class="empty">Chưa có bài học. Bấm "Nạp giáo trình mẫu" để tạo nhanh bài 1–10 + bài 25.</div>';
    for(const l of (lessons||[])){
      const { data: exs } = await sb.from('exercises').select('*').eq('lesson_id', l.id).order('order_index');
      const counts = {};
      (exs||[]).forEach(e=>counts[e.kind] = (counts[e.kind]||0)+1);
      const card = document.createElement('div');
      card.className = 'lesson-row mb';
      card.innerHTML = `
        <div class="lesson-num">${l.number}</div>
        <div style="flex:1">
          <b class="jp">${esc(l.title)}</b>
          <div class="small muted">${(l.grammar||[]).length} ngữ pháp · ${(l.kanji||[]).length} kanji ·
            ${Object.entries(counts).map(([k,n])=>`${EX_KIND_VI[k]||k}: ${n}`).join(' · ') || 'chưa có câu hỏi'}</div>
        </div>
        <button class="btn btn-o btn-sm" data-q="${l.id}">Xem câu hỏi</button>
        <button class="btn btn-n btn-sm" data-assign="${l.id}">Assign bài</button>`;
      host.appendChild(card);
    }
    qsa('[data-q]', host).forEach(b=>b.onclick = ()=>viewLessonQuestions(b.dataset.q));
    qsa('[data-assign]', host).forEach(b=>b.onclick = ()=>assignDialog(b.dataset.assign, classId));
  };
  qs('#bcls', root).onchange = draw;
  qs('#import', root).onclick = ()=>importCurriculum();
  qs('#addLes', root).onclick = ()=>{
    const m = modal('Thêm bài học', `
      <label class="f">Số bài</label><input id="ln" type="number" min="1" max="50" value="11">
      <label class="f">Tiêu đề</label><input id="lt" placeholder="vd: 何人心さん — Tên gọi">
      <label class="f">Tóm tắt</label><input id="ls" placeholder="Tóm tắt nội dung">
      <div class="row mt"><button class="btn btn-p" id="ok">Thêm</button></div>`);
    qs('#ok', m.body).onclick = async ()=>{
      const { error } = await sb.from('lessons').insert({
        class_id: qs('#bcls', root).value,
        number: Number(qs('#ln', m.body).value),
        title: qs('#lt', m.body).value, summary: qs('#ls', m.body).value,
        grammar: [], kanji: []
      });
      if(error){ toast(error.message,'err'); return; }
      m.close(); toast('Đã thêm bài','ok'); draw();
    };
  };
  await draw();
}

async function viewLessonQuestions(lessonId){
  const { data: exs } = await sb.from('exercises').select('*').eq('lesson_id', lessonId).order('order_index');
  const m = modal('Câu hỏi trong bài', `
    ${(exs||[]).map((e,i)=>`<div class="lb">
      <div class="nm"><span class="badge">${EX_KIND_VI[e.kind]||e.kind}</span> ${spkBtn(e.audio_text||e.prompt,'btn-xs')}</div>
      <div class="jp mt" style="font-weight:600">${esc(e.prompt)}</div>
      ${(e.choices||[]).length ? `<div class="ans small">${e.choices.map((c,j)=>`${KEYS[j]}. ${esc(c)}${c && KEYS[j]===e.answer?' ✓':''}`).join(' · ')}</div>` : ''}
      ${e.pairs ? `<div class="ans small jp">${(e.pairs||[]).map(p=>`${esc(p.r)} ⇄ ${esc(p.k)}`).join(' · ')}</div>` : ''}
    </div>`).join('') || '<div class="empty">Bài này chưa có câu hỏi.</div>'}`, { wide:true });
}

async function assignDialog(lessonId, classId){
  const { data: lesson } = await sb.from('lessons').select('*').eq('id', lessonId).maybeSingle();
  const { data: exs } = await sb.from('exercises').select('*').eq('lesson_id', lessonId).order('order_index');
  const m = modal(`Assign bài ${lesson?.number}`, `
    <label class="f">Tiêu đề</label>
    <input id="at" value="BTVN bài ${lesson?.number}">
    <label class="f">Loại</label>
    <select id="ak"><option value="btvn">BTVN</option><option value="classroom">Làm trên lớp</option></select>
    <label class="f">Hạn</label><input id="ad" type="datetime-local">
    <label class="f">Chọn câu hỏi</label>
    <div style="max-height:280px;overflow:auto;border:1.5px solid var(--line);border-radius:10px;padding:8px">
      ${(exs||[]).map(e=>`<label class="small" style="display:block;padding:5px 6px">
        <input type="checkbox" value="${e.id}" style="width:auto;margin-right:8px">
        [${EX_KIND_VI[e.kind]||e.kind}] ${esc(e.prompt.slice(0,70))}</label>`).join('')}
    </div>
    <div class="row mt"><button class="btn btn-p" id="ok">Giao bài</button></div>`, { wide:true });
  qs('#ok', m.body).onclick = async ()=>{
    const ids = qsa('input:checked', m.body).map(i=>i.value);
    if(!ids.length){ toast('Chọn ít nhất 1 câu','err'); return; }
    const due = qs('#ad', m.body).value;
    const { error } = await sb.from('assignments').insert({
      class_id: classId, lesson_id: lessonId,
      title: qs('#at', m.body).value, kind: qs('#ak', m.body).value,
      exercise_ids: ids, due_at: due ? new Date(due).toISOString() : null,
      created_by: T.profile.id
    });
    if(error){ toast(error.message,'err'); return; }
    m.close(); toast('Đã giao bài ✅','ok');
  };
}

// ================== NẠP GIÁO TRÌNH MẪU ==================
export async function importCurriculum(){
  const classes = await fetchClasses();
  if(!classes.length){ toast('Chưa có lớp nào','err'); return; }
  const m = modal('Nạp giáo trình mẫu', `
    <p class="small">Chọn lớp cần nạp. Bài đã có sẽ được <b>bỏ qua</b> (không trùng lặp).</p>
    <div class="row">${classes.map(c=>`
      <button class="btn ${c.name==='N5'?'btn-p':'btn-n'}" data-c="${c.id}" data-n="${esc(c.name)}">Nạp cho ${esc(c.name)}</button>`).join('')}</div>
    <p class="small muted mt">N5: bài 1–10 · N4: bài 25 (mẫu たら). Mỗi bài tạo kèm 1 BTVN mẫu.</p>`);
  qsa('[data-c]', m.body).forEach(b=>b.onclick = async ()=>{
    b.disabled = true;
    const classId = b.dataset.c;
    const isN4 = b.dataset.n === 'N4';
    const list = isN4 ? CURRICULUM.filter(l=>l.number===25) : CURRICULUM.filter(l=>l.number<=10);
    let created = 0;
    for(const les of list){
      // kiểm tra bài đã tồn tại?
      const { data: ex } = await sb.from('lessons').select('id')
        .eq('class_id', classId).eq('number', les.number).maybeSingle();
      if(ex) continue;
      const { data: lrow, error } = await sb.from('lessons').insert({
        class_id: classId, number: les.number, title: les.title, summary: les.summary,
        grammar: les.grammar, kanji: les.kanji.map(k=>`${k.k}（${k.r}）— ${k.m}`)
      }).select().single();
      if(error){ toast(error.message,'err'); continue; }
      // chèn exercises
      const rows = [];
      les.vocab.forEach((v,i)=>rows.push({
        lesson_id: lrow.id, kind: 'vocab', session_no: 1, order_index: i,
        prompt: v.w, furigana: v.r, meaning: v.m, image_url: v.img || '', example: v.ex || '',
        audio_text: v.w, choices: [], answer: ''
      }));
      les.kanji.forEach((k,i)=>rows.push({
        lesson_id: lrow.id, kind: 'kanji', session_no: 1, order_index: 100+i,
        prompt: `Ghép: ${k.m}`, pairs: les.kanji.map(x=>({ r:x.r.split('・')[0], k:x.k })),
        choices: [], answer: '', audio_text: ''
      }));
      les.exercises.forEach((e,i)=>rows.push({
        lesson_id: lrow.id, kind: e.kind, session_no: e.session_no || 1, order_index: 200+i,
        prompt: e.prompt, choices: e.choices || [], answer: e.answer || '',
        script: e.script || '', passage: e.passage || '', explanation: e.explanation || '',
        audio_text: e.audio_text || e.prompt, pairs: e.pairs || null
      }));
      const { data: inserted } = await sb.from('exercises').insert(rows).select('id');
      // BTVN mẫu
      const btvnIds = (inserted||[]).filter((_,i)=>['renshuu','mondai','fukushuu','listening','reading'].includes(rows[i].kind)).map(x=>x.id);
      if(btvnIds.length){
        const due = new Date(); due.setDate(due.getDate()+3);
        await sb.from('assignments').insert({
          class_id: classId, lesson_id: lrow.id, title: `BTVN bài ${les.number}`,
          kind: 'btvn', exercise_ids: btvnIds, due_at: due.toISOString(), created_by: T.profile.id
        });
      }
      created++;
    }
    toast(created ? `Đã nạp ${created} bài ✅` : 'Tất cả bài đã có sẵn rồi','ok');
    m.close();
  });
}
