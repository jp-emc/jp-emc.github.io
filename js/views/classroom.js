// ============================================================
// views/classroom.js — tổ chức buổi học (Kahoot-style)
// Teacher console: tạo/mở câu hỏi → thu bài → reveal → câu tiếp
// Student view: renderLiveStudent trong student.js (liveJoin)
// ============================================================
import { sb } from '../db.js';
import { esc, qs, qsa, toast, modal, fmtDT, pct, spkBtn, KEYS, avatar } from '../ui.js';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const genCode = () => Array.from({length:6}, ()=>CODE_CHARS[Math.floor(Math.random()*CODE_CHARS.length)]).join('');

// ============ DANH SÁCH PHÒNG (trong tab Tổ chức buổi học) ============
export async function renderLiveRooms(host, classId){
  const { data: rooms } = await sb.from('live_rooms').select('*').eq('class_id', classId).order('created_at', { ascending:false });
  const { data: roster } = await sb.from('profiles').select('*').eq('class_id', classId).eq('role','student');

  host.innerHTML = `
  <div class="row mb">
    <button class="btn btn-p" id="mk">＋ Tạo phòng luyện tập</button>
    <span class="small muted">Học viên vào bằng mã phòng. Giáo viên điều khiển: mở câu → thu bài → hiện đáp án.</span>
  </div>
  ${(rooms||[]).length ? rooms.map(r=>`
    <div class="lesson-row mb">
      <div class="lesson-num navy">🎮</div>
      <div style="flex:1">
        <b>${esc(r.title || 'Buổi luyện tập')}</b>
        <div class="small muted">Mã: <b>${r.code}</b> · ${(r.exercise_ids||[]).length} câu · tạo ${fmtDT(r.created_at)}</div>
      </div>
      <span class="badge ${r.status==='open'?'amber':r.status==='live'?'green':''}">
        ${r.status==='open'?'Chờ vào':r.status==='live'?'Đang diễn ra':'Đã kết thúc'}</span>
      <a class="btn btn-n btn-sm" href="#/t/live/${r.id}">Điều khiển →</a>
    </div>`).join('') : '<div class="empty">Chưa có phòng nào.</div>'}`;

  qs('#mk', host)?.addEventListener('click', ()=> createRoomDialog(classId, roster||[]));
}

async function createRoomDialog(classId, roster){
  const { data: exercises } = await sb.from('exercises')
    .select('id, kind, prompt, lessons!inner(class_id, number)').eq('lessons.class_id', classId).order('lessons.number').limit(200);
  const byLesson = new Map();
  (exercises||[]).forEach(e=>{
    const key = e.lessons?.number ?? '?';
    if(!byLesson.has(key)) byLesson.set(key, []);
    byLesson.get(key).push(e);
  });
  const m = modal('Tạo phòng luyện tập', `
    <label class="f">Tên buổi</label>
    <input id="rtitle" placeholder="vd: Luyện bài 3 trên lớp">
    <label class="f">Chọn bài</label>
    <select id="rlesson">${[...byLesson.keys()].map(k=>`<option value="${k}">Bài ${k}</option>`).join('')}</select>
    <label class="f">Chọn câu hỏi (bấm chọn nhiều)</label>
    <div id="rqs" style="max-height:260px;overflow:auto;border:1.5px solid var(--line);border-radius:10px;padding:8px"></div>
    <div class="row mt"><button class="btn btn-p" id="go">Tạo phòng</button></div>`, { wide:true });
  const drawQs = ()=>{
    const k = Number(qs('#rlesson', m.body).value);
    qs('#rqs', m.body).innerHTML = (byLesson.get(k)||[]).map(e=>`
      <label class="small" style="display:block;padding:5px 6px;border-radius:7px">
        <input type="checkbox" value="${e.id}" style="width:auto;margin-right:8px">
        [${e.kind}] ${esc(e.prompt.slice(0,80))}</label>`).join('') || '<span class="muted small">Bài này chưa có câu hỏi.</span>';
  };
  drawQs();
  qs('#rlesson', m.body).onchange = drawQs;
  qs('#go', m.body).onclick = async ()=>{
    const ids = qsa('#rqs input:checked', m.body).map(i=>i.value);
    if(!ids.length){ toast('Chọn ít nhất 1 câu hỏi','err'); return; }
    const code = genCode();
    const { data: room, error } = await sb.from('live_rooms').insert({
      code, class_id: classId, title: qs('#rtitle', m.body).value || `Buổi luyện tập`,
      exercise_ids: ids, status: 'open'
    }).select().single();
    if(error){ toast('Lỗi: '+error.message,'err'); return; }
    m.close();
    location.hash = `#/t/live/${room.id}`;
  };
}

// ============ TEACHER CONSOLE ============
export async function renderLiveConsole(root, roomId){
  const { data: room } = await sb.from('live_rooms').select('*').eq('id', roomId).maybeSingle();
  if(!room){ root.innerHTML = '<div class="empty">Không tìm thấy phòng.</div>'; return; }
  const { data: exsRaw } = await sb.from('exercises').select('*').in('id', room.exercise_ids||[]);
  const exMap = new Map((exsRaw||[]).map(e=>[e.id,e]));
  const exs = (room.exercise_ids||[]).map(id=>exMap.get(id)).filter(Boolean);
  const { data: roster } = await sb.from('profiles').select('*').eq('class_id', room.class_id).eq('role','student');
  const nameMap = new Map((roster||[]).map(r=>[r.id, r]));

  root.innerHTML = `
  <div class="row"><h1 style="margin:0">🎮 Điều khiển: ${esc(room.title)}</h1>
    <a class="btn btn-o right" href="#/t/class/${room.class_id}">← Về lớp</a></div>
  <div class="row mt mb">
    <div class="card" style="padding:10px 18px"><span class="small muted">Mã phòng cho học viên</span><div class="big-code">${room.code}</div></div>
    <div class="card" style="padding:10px 18px"><span class="small muted">Link vào</span>
      <div class="row"><code class="small">${location.origin}${location.pathname}#/s/live/${room.code}</code>
      <button class="btn-o btn-xs" id="cp">Copy</button></div></div>
    <div class="card right" style="padding:10px 18px"><span class="small muted">Trạng thái</span>
      <div id="st" class="row"></div></div>
  </div>
  <div class="live-grid">
    <div>
      <div class="card" id="qcard"></div>
      <div class="row mt">
        <button class="btn btn-n" id="prev">← Câu trước</button>
        <button class="btn btn-p" id="reveal">${'Eye'?'👁 Hiện đáp án':''}</button>
        <button class="btn btn-g" id="next">Câu tiếp →</button>
        <button class="btn btn-danger" id="end">Kết thúc</button>
      </div>
    </div>
    <div><div class="card" id="answers"></div></div>
  </div>`;

  qs('#cp', root).onclick = ()=>navigator.clipboard.writeText(`${location.origin}${location.pathname}#/s/live/${room.code}`).then(()=>toast('Đã copy link','ok'));

  async function refresh(){
    const { data: r } = await sb.from('live_rooms').select('*').eq('id', room.id).maybeSingle();
    if(!r) return;
    Object.assign(room, r);
    qs('#st', root).innerHTML = r.status==='live'
      ? '<span class="badge green"><span class="pulse"></span> LIVE — câu '+(r.current_index+1)+'/'+exs.length+'</span>'
      : r.status==='open' ? '<span class="badge amber">Chờ bắt đầu</span>' : '<span class="badge">Đã kết thúc</span>';
    drawQuestion(r);
    drawAnswers(r);
  }

  function drawQuestion(r){
    const q = qs('#qcard', root);
    const ex = exs[r.current_index];
    if(r.status==='open'){ q.innerHTML = '<div class="empty">Bấm <b>Câu tiếp →</b> để mở câu hỏi đầu tiên.</div>'; return; }
    if(!ex){ q.innerHTML = '<div class="empty">Hết câu hỏi.</div>'; return; }
    const choices = (ex.choices||[]).map((c,i)=>({ key:KEYS[i]||String(i+1), text:c }));
    q.innerHTML = `
      <div class="qmeta"><span class="badge red">Câu ${r.current_index+1}/${exs.length}</span>
        <span class="badge">${ex.kind}</span>
        ${ex.kind==='listening'?spkBtn(ex.audio_text||ex.prompt,'btn-sm btn-n'):''}</div>
      <div class="qprompt jp" data-dict>${esc(ex.prompt)}</div>
      ${ex.passage?`<div class="passage" data-dict>${esc(ex.passage)}</div>`:''}
      ${choices.map(c=>`
        <div class="choice-bar ${r.revealed && c.key===ex.answer ? 'win':''}">
          <span class="key">${c.key}</span>
          <span class="bar"><i data-k="${c.key}" style="width:0%"></i></span>
          <span class="small jp">${esc(c.text)}</span>
        </div>`).join('')}
      ${r.revealed && ex.explanation ? `<div class="expl">${esc(ex.explanation)}</div>` : ''}`;
  }

  async function drawAnswers(r){
    const host = qs('#answers', root);
    const ex = exs[r.current_index];
    const { data: answers } = await sb.from('live_answers')
      .select('*').eq('room_id', room.id).eq('exercise_id', ex?.id || '');
    const byStudent = new Map((answers||[]).map(a=>[a.student_id, a]));
    const counts = {};
    (answers||[]).forEach(a=>counts[a.answer] = (counts[a.answer]||0)+1);
    const total = (answers||[]).length;
    // bars
    qsa('.choice-bar .bar i', root).forEach(i=>{
      const k = i.dataset.k;
      i.style.width = total ? Math.round((counts[k]||0)/total*100)+'%' : '0%';
    });
    host.innerHTML = `
      <h3 style="margin-top:0">📋 Bảng điều khiển <span class="badge">${total}/${(roster||[]).length} đã trả lời</span></h3>
      ${(roster||[]).length ? roster.map(s=>{
        const a = byStudent.get(s.id);
        return `<div class="lb">
          <div class="nm">${avatar(s.full_name)} ${esc(s.full_name)}
            ${r.revealed && a ? (a.is_correct ? '<span class="ok right">✓ đúng</span>' : '<span class="no right">✗ sai</span>') : ''}</div>
          <div class="ans">${a ? `Chọn: <b>${esc(a.answer)}</b>${r.revealed?'':''}` : '<span class="muted">chưa trả lời…</span>'}</div>
        </div>`;
      }).join('') : '<div class="empty small">Lớp chưa có học viên.</div>'}`;
  }

  qs('#next', root).onclick = async ()=>{
    if(room.status==='open'){ await sb.from('live_rooms').update({ status:'live', current_index:0, revealed:false }).eq('id', room.id); }
    else if(room.current_index < exs.length-1){
      await sb.from('live_rooms').update({ current_index: room.current_index+1, revealed:false }).eq('id', room.id);
    } else toast('Đã là câu cuối — bấm Kết thúc','err');
    refresh();
  };
  qs('#prev', root).onclick = async ()=>{
    if(room.status==='live' && room.current_index>0){
      await sb.from('live_rooms').update({ current_index: room.current_index-1, revealed:false }).eq('id', room.id);
      refresh();
    }
  };
  qs('#reveal', root).onclick = async ()=>{
    if(room.status!=='live'){ toast('Chưa mở câu hỏi nào','err'); return; }
    await sb.from('live_rooms').update({ revealed: true }).eq('id', room.id);
    refresh();
  };
  qs('#end', root).onclick = async ()=>{
    await sb.from('live_rooms').update({ status:'closed' }).eq('id', room.id);
    toast('Đã kết thúc buổi luyện tập','ok');
    refresh();
  };

  refresh();
  const timer = setInterval(refresh, 2500);
  window.addEventListener('hashchange', ()=>clearInterval(timer), { once:true });
}
