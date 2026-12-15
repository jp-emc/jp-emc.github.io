// ============================================================
// views/admin.js — quản trị: duyệt người tham dự, gán lớp, quản lý role
// ============================================================
import { sb } from '../db.js';
import { esc, qs, qsa, toast, modal, confirmBox, fmtDate, avatar, ROLE_VI, STATUS_VI } from '../ui.js';

export async function renderAdmin(root, path, profile){
  const seg = path.split('/').filter(Boolean); // path = '/classes' → ['classes']; '/a' → ['a']
  const page = (page0 => page0==='a' ? '' : page0)(seg[0] || '');
  if(page === 'classes') return await classesView(root);
  return await mainView(root, profile);
}

async function mainView(root, profile){
  const [{ data: users }, { data: classes }] = await Promise.all([
    sb.from('profiles').select('*').order('created_at', { ascending:false }),
    sb.from('classes').select('*').order('name')
  ]);
  const pending = (users||[]).filter(u=>u.status==='pending');
  const active = (users||[]).filter(u=>u.status!=='pending');

  root.innerHTML = `
  <h1>🛡️ Quản trị</h1>
  <p class="sub">Duyệt người tham dự · gán vào khoá học (N4/N5) · phân quyền (student/teacher/admin).</p>

  <div class="grid g3 mb">
    <div class="stat"><div class="k">⏳ Chờ duyệt</div><div class="v">${pending.length}</div></div>
    <div class="stat"><div class="k">👥 Đã kích hoạt</div><div class="v">${active.filter(u=>u.role==='student').length}</div><div class="d">học viên</div></div>
    <div class="stat"><div class="k">🧑‍🏫 Giảng viên</div><div class="v">${active.filter(u=>u.role==='teacher').length}</div></div>
  </div>

  <h2>⏳ Chờ duyệt (${pending.length})</h2>
  ${pending.length ? `<table class="tbl"><thead><tr><th>Người đăng ký</th><th>Email</th><th>Ngày</th><th>Duyệt & gán lớp</th></tr></thead>
    <tbody>${pending.map(u=>`<tr>
      <td><div class="row">${avatar(u.full_name)} <b>${esc(u.full_name||'(chưa tên)')}</b></div></td>
      <td class="small">${esc(u.email)}</td>
      <td class="small">${fmtDate(u.created_at)}</td>
      <td><div class="row">
        <select data-cls="${u.id}" style="width:100px">
          <option value="">— lớp —</option>
          ${classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}
        </select>
        <button class="btn-g btn-sm" data-ok="${u.id}">✓ Duyệt</button>
        <button class="btn-danger btn-sm" data-no="${u.id}">✗ Từ chối</button>
      </div></td></tr>`).join('')}</tbody></table>`
    : '<div class="empty">Không có ai chờ duyệt 🎉</div>'}

  <h2>👥 Tất cả người dùng</h2>
  <table class="tbl"><thead><tr><th>Người dùng</th><th>Email</th><th>Role</th><th>Trạng thái</th><th>Lớp</th><th></th></tr></thead>
  <tbody>${active.map(u=>`<tr>
    <td><div class="row">${avatar(u.full_name)} <b>${esc(u.full_name||'—')}</b></div></td>
    <td class="small">${esc(u.email)}</td>
    <td><select data-role="${u.id}" style="width:110px" ${u.id===profile.id?'disabled':''}>
      ${['student','teacher','admin'].map(r=>`<option value="${r}" ${u.role===r?'selected':''}>${ROLE_VI[r]}</option>`).join('')}
    </select></td>
    <td><span class="badge ${u.status==='active'?'green':u.status==='rejected'?'red':'amber'}">${STATUS_VI[u.status]}</span></td>
    <td>${classes.find(c=>c.id===u.class_id)?.name || '—'}</td>
    <td>${u.id!==profile.id?`<button class="btn-danger btn-xs" data-ban="${u.id}" title="Khoá tài khoản">🚫</button>`:'<span class="small muted">(bạn)</span>'}</td>
  </tr>`).join('')}</tbody></table>`;

  qsa('[data-ok]', root).forEach(b=>b.onclick = async ()=>{
    const uid = b.dataset.ok;
    const cls = qs(`[data-cls="${uid}"]`, root).value;
    if(!cls){ toast('Chọn lớp N4 hoặc N5 trước khi duyệt','err'); return; }
    const { error } = await sb.from('profiles').update({ status:'active', class_id: cls }).eq('id', uid);
    if(error){ toast(error.message,'err'); return; }
    await sb.from('notifications').insert({
      class_id: cls, student_id: uid, title:'Tài khoản đã được duyệt 🎉',
      body:'Bạn đã được gán vào lớp. Vào "Lịch học" và "BTVN" để bắt đầu học nhé!', created_by: profile.id
    });
    toast('Đã duyệt & gán lớp ✅','ok'); rerender();
  });
  qsa('[data-no]', root).forEach(b=>b.onclick = async ()=>{
    if(await confirmBox('Từ chối người đăng ký này?')){
      await sb.from('profiles').update({ status:'rejected' }).eq('id', b.dataset.no);
      rerender();
    }
  });
  qsa('[data-role]', root).forEach(sel=>sel.onchange = async ()=>{
    const { error } = await sb.from('profiles').update({ role: sel.value }).eq('id', sel.dataset.role);
    if(error){ toast(error.message,'err'); rerender(); return; }
    toast('Đã đổi role ✅','ok');
  });
  qsa('[data-ban]', root).forEach(b=>b.onclick = async ()=>{
    if(await confirmBox('Khoá tài khoản này (đặt rejected)?')){
      await sb.from('profiles').update({ status:'rejected' }).eq('id', b.dataset.ban);
      rerender();
    }
  });

  function rerender(){ location.reload(); }
}

async function classesView(root){
  const { data: classes } = await sb.from('classes').select('*').order('name');
  root.innerHTML = `
  <h1>🏫 Các khoá học</h1>
  <div class="row mb"><button class="btn btn-p" id="add">＋ Tạo lớp</button></div>
  ${(classes||[]).map(c=>`<div class="lesson-row mb">
    <div class="lesson-num">${esc(c.name)}</div>
    <div style="flex:1"><b>Lớp ${esc(c.name)}</b>
      <div class="small muted">${esc(c.textbook)} · đang học bài ${c.current_lesson}</div></div>
  </div>`).join('')}`;
  qs('#add', root).onclick = ()=>{
    const m = modal('Tạo lớp', `
      <label class="f">Tên lớp</label><input id="cn" placeholder="vd: N3">
      <label class="f">Giáo trình</label><input id="ct" value="Minna no Nihongo">
      <div class="row mt"><button class="btn btn-p" id="ok">Tạo</button></div>`);
    qs('#ok', m.body).onclick = async ()=>{
      const { error } = await sb.from('classes').insert({
        name: qs('#cn', m.body).value, textbook: qs('#ct', m.body).value
      });
      if(error){ toast(error.message,'err'); return; }
      m.close(); toast('Đã tạo lớp','ok'); location.reload();
    };
  };
}
