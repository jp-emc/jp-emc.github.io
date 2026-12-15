// ============================================================
// views/student.js — trang học viên
// Dashboard · BTVN · Flashcards · Kanji · Sổ từ vựng ·
// Ngữ pháp cần nhớ · Lịch · Materials · Live room (join)
// ============================================================
import { sb } from '../db.js';
import { esc, qs, qsa, toast, modal, confirmBox, fmtDate, fmtDT, fmtMinutes,
  dayKey, pct, shuffle, spkBtn, KEYS, EX_KIND_VI, DOW, MONTHS, avatar } from '../ui.js';
import { matchesTyping } from '../dict.js';

let S = null; // { profile }

// ================== DATA HELPERS ==================
export async function fetchMyLogs(studentId, sinceDays=90){
  const from = new Date(); from.setDate(from.getDate()-sinceDays);
  const { data } = await sb.from('study_logs')
    .select('day,minutes').eq('student_id', studentId).gte('day', dayKey(from));
  return data || [];
}
export function sumMinutes(logs, fromDay, toDay){
  return (logs||[]).filter(l => (!fromDay || l.day >= fromDay) && (!toDay || l.day <= toDay))
    .reduce((a,l)=>a+l.minutes, 0);
}
export function calcStreak(logs){
  const days = new Set((logs||[]).filter(l=>l.minutes>0).map(l=>l.day));
  let streak = 0;
  const d = new Date();
  if(!days.has(dayKey(d))) d.setDate(d.getDate()-1); // cho phép hôm nay chưa học
  while(days.has(dayKey(d))){ streak++; d.setDate(d.getDate()-1); }
  return streak;
}
async function logStudy(studentId, minutes){
  if(!minutes) return;
  const day = dayKey();
  const { data } = await sb.from('study_logs').select('minutes').eq('student_id', studentId).eq('day', day).maybeSingle();
  const cur = data?.minutes || 0;
  await sb.from('study_logs').upsert({ student_id: studentId, day, minutes: cur + minutes });
}
export async function loadAssignments(classId){
  const { data } = await sb.from('assignments').select('*').eq('class_id', classId).order('due_at', { ascending:false });
  return data || [];
}
async function loadMyAttempts(studentId, assignmentId){
  const { data } = await sb.from('attempts').select('*')
    .eq('student_id', studentId).eq('assignment_id', assignmentId);
  return data || [];
}
async function loadExercises(ids){
  if(!ids?.length) return [];
  const { data } = await sb.from('exercises').select('*').in('id', ids);
  const map = new Map((data||[]).map(e=>[e.id,e]));
  return ids.map(id=>map.get(id)).filter(Boolean);
}

// ================== ROUTER ==================
export async function renderStudent(root, path, profile){
  S = { profile };
  const seg = path.split('/').filter(Boolean); // path = '/btvn/123' → ['btvn','123']; '/s' → ['s']
  const page = (page0 => page0==='s' ? '' : page0)(seg[0] || '');
  const arg = seg[1];
  switch(page){
    case '':            return await dash(root);
    case 'btvn':        return arg ? await player(root, arg) : await btvnList(root);
    case 'flashcards':  return await flashcards(root, arg);
    case 'kanji':       return await kanjiGame(root, arg);
    case 'vocab':       return await vocabBook(root);
    case 'grammar':     return await grammarView(root);
    case 'calendar':    return await calendarView(root);
    case 'materials':   return await materialsView(root);
    case 'live':        return await liveJoin(root, arg);
    default:            return await dash(root);
  }
}

// ================== DASHBOARD ==================
async function dash(root){
  const p = S.profile;
  const logs = await fetchMyLogs(p.id);
  const today = sumMinutes(logs, dayKey()), yest = sumMinutes(logs, dayKey(shiftDay(-1)));
  const week = sumMinutes(logs, dayKey(shiftDay(-6))), month = sumMinutes(logs, dayKey(shiftDay(-29)));
  const streak = calcStreak(logs);
  const diff = today - yest;

  const [{ data: myClass }, lessonsAll] = await Promise.all([
    p.class_id ? sb.from('classes').select('*').eq('id', p.class_id).maybeSingle() : Promise.resolve({data:null}),
    p.class_id ? sb.from('lessons').select('number,title').eq('class_id', p.class_id).order('number') : Promise.resolve({data:[]})
  ]);
  const lessons = lessonsAll || [];
  const totalLessons = Math.max(lessons.length, 1);
  const prog = Math.min(100, Math.round((myClass?.current_lesson || 0) / 50 * 100));

  const asg = p.class_id ? await loadAssignments(p.class_id) : [];
  const btvn = asg.filter(a=>a.kind==='btvn');
  const btvnWithProg = await Promise.all(btvn.slice(0, 5).map(async a=>{
    const ats = await loadMyAttempts(p.id, a.id);
    const total = (a.exercise_ids||[]).length;
    return { ...a, done: ats.length, total };
  }));

  const [{ data: recentWords }, { data: gMist }] = await Promise.all([
    sb.from('saved_words').select('*').eq('student_id', p.id).order('created_at', { ascending:false }).limit(6),
    sb.from('grammar_mistakes').select('*').eq('student_id', p.id).eq('resolved', false).order('created_at', { ascending:false }).limit(5)
  ]);

  root.innerHTML = `
  <h1 class="jp">お帰り、${esc(p.full_name)}さん！</h1>
  <p class="sub">Chào mừng trở lại — cùng tiếp tục học tiếng Nhật nào 🇯🇵</p>

  <div class="grid g4">
    <div class="stat hero"><div class="k">🔥 Streak</div>
      <div class="v">${streak} <small>ngày liên tiếp</small></div>
      <div class="d">${streak>0?'Đừng để đứt chuỗi nhé!':'Hôm nay là ngày bắt đầu!'}</div></div>
    <div class="stat"><div class="k">⏱️ Hôm nay</div><div class="v">${fmtMinutes(today)}</div>
      <div class="d">${diff>=0?`<span class="up">+${fmtMinutes(diff)}</span>`:`<span class="down">−${fmtMinutes(-diff)}</span>`} so với hôm qua</div></div>
    <div class="stat"><div class="k">📅 Tuần này</div><div class="v">${fmtMinutes(week)}</div><div class="d">7 ngày qua</div></div>
    <div class="stat"><div class="k">🗓️ Tháng này</div><div class="v">${fmtMinutes(month)}</div><div class="d">30 ngày qua</div></div>
  </div>

  <div class="grid g2 mt">
    <div class="card">
      <div class="row"><h3 style="margin:0">📈 Tiến độ học</h3>
        <span class="badge right">${esc(myClass?.name || 'Chưa có lớp')} → N5</span></div>
      <div class="row mt"><b class="big">Bài ${myClass?.current_lesson || 0}</b><span class="muted small">/ giáo trình Minna 50 bài</span></div>
      <div class="prog mt"><i style="width:${prog}%"></i></div>
      <p class="small muted mt">${esc(myClass?.textbook || 'Minna no Nihongo')} — mỗi bài học 2 buổi: buổi 1 ngữ pháp–kanji, buổi 2 nghe–đọc và kỹ năng khác.</p>
      <div class="row mt">
        <a class="btn btn-o" href="#/s/flashcards">🃏 Flashcards</a>
        <a class="btn btn-o" href="#/s/btvn">📝 BTVN (${btvnWithProg.filter(b=>b.done < b.total).length} chưa xong)</a>
      </div>
    </div>
    <div class="card">
      <h3 style="margin-top:0">📌 Deadline BTVN</h3>
      ${btvnWithProg.length ? btvnWithProg.map(b=>`
        <div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:7px 0">
          <div><a href="#/s/btvn/${b.id}" style="font-weight:600">${esc(b.title)}</a>
            <div class="small muted">Hạn: ${fmtDT(b.due_at)}</div></div>
          <span class="badge ${b.done>=b.total?'green':(b.done>0?'amber':'red')}">${b.done}/${b.total}</span>
        </div>`).join('') : `<div class="empty">Chưa có BTVN nào — giảng viên sẽ giao sau buổi học.</div>`}
      <a class="small right mt" href="#/s/btvn">Xem tất cả →</a>
    </div>
  </div>

  <div class="grid g2 mt">
    <div class="card">
      <h3 style="margin-top:0">📖 Từ vựng vừa lưu</h3>
      ${(recentWords||[]).length ? recentWords.map(w=>`
        <span class="chip jp" title="${esc(w.meaning)}">${esc(w.word)} <b>${esc(w.reading||'')}</b></span>`).join('')
        : `<div class="empty small">Giữ <span class="kbd">Ctrl</span> + kéo chọn từ khóa trong bài → lưu vào đây.</div>`}
      <a class="small right mt" href="#/s/vocab">Sổ từ vựng →</a>
    </div>
    <div class="card">
      <h3 style="margin-top:0">⚠️ Ngữ pháp cần nhớ</h3>
      ${(gMist||[]).length ? `<div class="tl">${gMist.map(g=>`
        <div class="ev"><a href="#/s/grammar">${esc(g.grammar_point)}</a>
        <span class="badge red" style="margin-left:6px">sai ${g.wrong_count} lần</span></div>`).join('')}</div>`
        : `<div class="empty small">Chưa có lỗi ngữ pháp nào. Giữ sạch chuỗi này nhé! ✨</div>`}
      <a class="small right mt" href="#/s/grammar">Xem tất cả →</a>
    </div>
  </div>`;
}
function shiftDay(n){ const d = new Date(); d.setDate(d.getDate()+n); return d; }

// ================== BTVN LIST ==================
async function btvnList(root){
  const p = S.profile;
  const asg = p.class_id ? await loadAssignments(p.class_id) : [];
  const btvn = asg.filter(a=>a.kind==='btvn');
  root.innerHTML = `
  <h1>📝 BTVN của tôi</h1>
  <p class="sub">Bài tập về nhà — làm xong bài nào tiến độ cập nhật bài đó.</p>
  ${btvn.length ? btvn.map(async a=>{
    const ats = await loadMyAttempts(p.id, a.id);
    const total = (a.exercise_ids||[]).length;
    const done = ats.length;
    const correct = ats.filter(x=>x.is_correct).length;
    return `<div class="lesson-row mb">
      <div class="lesson-num navy">📚</div>
      <div style="flex:1">
        <div class="row"><b>${esc(a.title)}</b>
          ${a.due_at && new Date(a.due_at) < new Date() ? '<span class="badge red">Quá hạn</span>' : ''}
          ${done>=total && total>0 ? '<span class="badge green">Hoàn thành</span>' : ''}</div>
        <div class="small muted">Hạn: ${fmtDT(a.due_at)} · ${total} câu</div>
        <div class="prog mt" style="max-width:280px"><i style="width:${pct(done,total)}%"></i></div>
      </div>
      <div style="text-align:right">
        <div class="small muted">đúng ${pct(correct, done)}%</div>
        <a class="btn btn-p btn-sm mt" href="#/s/btvn/${a.id}">${done>0?'Làm tiếp':'Bắt đầu'}</a>
      </div>
    </div>`;
  }).join('') : `<div class="empty">Chưa có BTVN nào.</div>`}`;
}
// render BTVN list một cách tuần tự (do dùng await trong map)
function seq(arr){ return Promise.all(arr); }
const _btvnList = btvnList;
btvnList = async function(root){
  const p = S.profile;
  const asg = p.class_id ? await loadAssignments(p.class_id) : [];
  const btvn = asg.filter(a=>a.kind==='btvn');
  const rows = await Promise.all(btvn.map(async a=>{
    const ats = await loadMyAttempts(p.id, a.id);
    const total = (a.exercise_ids||[]).length;
    const done = ats.length;
    const correct = ats.filter(x=>x.is_correct).length;
    return `<div class="lesson-row mb">
      <div class="lesson-num navy">📚</div>
      <div style="flex:1">
        <div class="row"><b>${esc(a.title)}</b>
          ${a.due_at && new Date(a.due_at) < new Date() ? '<span class="badge red">Quá hạn</span>' : ''}
          ${done>=total && total>0 ? '<span class="badge green">Hoàn thành</span>' : ''}</div>
        <div class="small muted">Hạn: ${fmtDT(a.due_at)} · ${total} câu</div>
        <div class="prog mt" style="max-width:280px"><i style="width:${pct(done,total)}%"></i></div>
      </div>
      <div style="text-align:right">
        <div class="small muted">đúng ${pct(correct, done)}%</div>
        <a class="btn btn-p btn-sm mt" href="#/s/btvn/${a.id}">${done>0?'Làm tiếp':'Bắt đầu'}</a>
      </div>
    </div>`;
  }));
  root.innerHTML = `
  <h1>📝 BTVN của tôi</h1>
  <p class="sub">Bài tập về nhà — làm xong bài nào tiến độ cập nhật bài đó.</p>
  ${rows.join('') || `<div class="empty">Chưa có BTVN nào.</div>`}`;
};

// ================== BTVN PLAYER ==================
async function player(root, assignmentId){
  const p = S.profile;
  const { data: asg } = await sb.from('assignments').select('*').eq('id', assignmentId).maybeSingle();
  if(!asg){ root.innerHTML = '<div class="empty">Không tìm thấy bài tập.</div>'; return; }
  const exs = await loadExercises(asg.exercise_ids || []);
  const prev = await loadMyAttempts(p.id, asg.id);
  const prevMap = new Map(prev.map(a=>[a.exercise_id, a]));

  // nhóm: vocab đi flashcards; kanji đi game; còn lại đi quiz
  const vocab = exs.filter(e=>e.kind==='vocab');
  const kanji = exs.filter(e=>e.kind==='kanji');
  const rest  = exs.filter(e=>!['vocab','kanji'].includes(e.kind));
  const { data: lesson } = asg.lesson_id
    ? await sb.from('lessons').select('number,title,grammar').eq('id', asg.lesson_id).maybeSingle()
    : { data: null };

  root.innerHTML = `
  <div class="row"><h1 style="margin:0">📝 ${esc(asg.title)}</h1>
    <a class="btn btn-o right" href="#/s/btvn">← Danh sách</a></div>
  ${lesson ? `<p class="sub jp">Bài ${lesson.number}: ${esc(lesson.title)}</p>` : '<p class="sub">Bài tập về nhà</p>'}
  ${lesson?.grammar?.length ? `<div class="note-box mb"><b>Ngữ pháp trong bài:</b> ${lesson.grammar.map(esc).join(' · ')}</div>` : ''}

  ${vocab.length ? `<div class="card mb"><div class="row"><b>🃏 Từ vựng</b><span class="badge">${vocab.length} từ</span>
    <a class="btn btn-p btn-sm right" href="#/s/flashcards/${asg.id}">Học flashcards</a></div></div>` : ''}
  ${kanji.length ? `<div class="card mb"><div class="row"><b>⛩️ Kanji</b><span class="badge">${kanji.length} bộ</span>
    <a class="btn btn-p btn-sm right" href="#/s/kanji/${asg.id}">Chơi ghép thẻ</a></div></div>` : ''}
  ${rest.length ? `<div class="card"><h3 style="margin-top:0">✍️ Bài tập</h3>
    <div class="row"><span class="badge ${prev.length>=rest.length?'green':'amber'}">${prev.length}/${rest.length} câu đã làm</span></div>
    <a class="btn btn-p mt" href="#/s/quiz/${asg.id}">${prev.length ? 'Làm tiếp' : 'Vào làm bài'} →</a></div>` : ''}`;
}

// ================== QUIZ PLAYER (ABCD) ==================
export async function renderQuiz(root, assignmentId, mode='btvn'){
  const p = S.profile;
  const { data: asg } = await sb.from('assignments').select('*').eq('id', assignmentId).maybeSingle();
  if(!asg){ root.innerHTML = '<div class="empty">Không tìm thấy bài.</div>'; return; }
  let exs = await loadExercises(asg.exercise_ids || []);
  exs = exs.filter(e=>!['vocab','kanji'].includes(e.kind));
  const prev = await loadMyAttempts(p.id, asg.id);
  const prevMap = new Map(prev.map(a=>[a.exercise_id, a]));
  const list = exs.filter(e=>!prevMap.has(e.id));
  if(!list.length){
    const correct = prev.filter(x=>x.is_correct).length;
    root.innerHTML = `<div class="card" style="text-align:center">
      <div style="font-size:44px">🎉</div><h2>Đã hoàn thành!</h2>
      <p class="sub">Kết quả: <b>${correct}/${prev.length}</b> câu đúng (${pct(correct, prev.length)}%)</p>
      <a class="btn btn-n" href="#/s/btvn">← Về danh sách BTVN</a></div>`;
    return;
  }
  quizRunner(root, list, asg, prevMap, async (ex, isCorrect)=>{
    await sb.from('attempts').upsert({
      student_id: p.id, exercise_id: ex.id, assignment_id: asg.id,
      mode: 'btvn', answer: '', is_correct: isCorrect
    }, { onConflict: 'student_id,exercise_id,assignment_id' });
    if(!isCorrect && ex.explanation) await rememberMistake(p.id, asg.lesson_id, ex.explanation);
    await logStudy(p.id, 2);
  });
}

export function quizRunner(root, list, ctx, prevMap, onAnswer){
  let idx = 0, correct = 0;
  render();
  function render(){
    const ex = list[idx];
    const prevAns = prevMap?.get(ex.id);
    const choices = (ex.choices || []).map((c,i)=>({ key: KEYS[i] || String(i+1), text: c }));
    const isListening = ex.kind === 'listening';
    const isReading = ex.kind === 'reading';
    root.innerHTML = `
    <div class="row"><h1 style="margin:0">${isListening?'🎧 Nghe hiểu':isReading?'📖 Đọc hiểu':'✍️ Luyện tập'}</h1>
      <span class="badge right">Câu ${idx+1}/${list.length}</span></div>
    <div class="prog mt mb" style="max-width:300px"><i style="width:${pct(idx, list.length)}%"></i></div>
    <div class="card">
      <div class="qmeta">
        <span class="badge">${EX_KIND_VI[ex.kind] || ex.kind}</span>
        ${ex.session_no ? `<span class="badge gold">Buổi ${ex.session_no}</span>` : ''}
        ${isListening ? spkBtn(ex.audio_text || ex.prompt, 'btn-sm btn-n audio-btn') : ''}
      </div>
      ${isReading && ex.passage ? `<div class="passage" data-dict>${fmtJP(ex.passage)}</div>` : ''}
      <div class="qprompt ${isListening?'jp-s':''}" data-dict>${isListening ? '🎧 ' + esc(ex.prompt) : fmtJP(ex.prompt)} ${isListening?spkBtn(ex.prompt,'btn-sm'):''}</div>
      <div id="opts">
        ${choices.map(c=>`<button class="quiz-opt" data-k="${c.key}">
          <span class="key">${c.key}</span><span class="jp">${esc(c.text)}</span></button>`).join('')}
      </div>
      <div id="fb"></div>
      ${isListening && prevAns !== undefined ? '' : ''}
    </div>
    <div class="row mt"><button class="btn btn-o" id="quit">Lưu và thoát</button><span class="small muted right">💡 Giữ <span class="kbd">Ctrl</span> + kéo chọn từ để tra nghĩa</span></div>`;

    qsa('.quiz-opt', root).forEach(b => b.onclick = ()=>answer(b.dataset.k, b, ex, choices));
    qs('#quit', root).onclick = ()=>{ location.hash = ctx.back || '#/s/btvn'; };
  }

  async function answer(k, btn, ex, choices){
    const opts = qsa('.quiz-opt', root);
    opts.forEach(o=>o.disabled = true);
    const isCorrect = k === ex.answer;
    if(isCorrect) correct++;
    const rightBtn = opts.find(o=>o.dataset.k === ex.answer);
    if(rightBtn) rightBtn.classList.add('ok');
    btn.classList.add(isCorrect ? 'ok' : 'bad');
    if(ex.script){ // nghe hiểu: hiện script + highlight đáp án
      const keyText = choices.find(c=>c.key===ex.answer)?.text || '';
      const marked = esc(ex.script).split(keyText).join(`<mark>${esc(keyText)}</mark>`);
      const wrap = `<div class="script" data-dict>${scriptDictHtml(marked)}</div>`;
      qs('#fb', root).insertAdjacentHTML('beforeend', wrap);
    }
    qs('#fb', root).insertAdjacentHTML('beforeend', `
      <div class="expl"><b>${isCorrect?'✅ Chính xác!':'❌ Chưa đúng'}</b>
      ${!isCorrect ? ` — đáp án: <b class="jp">${esc(ex.answer)}. ${esc(choices.find(c=>c.key===ex.answer)?.text||'')}</b>` : ''}
      ${ex.explanation ? `<br>${fmtJP(ex.explanation)}` : ''}</div>
      <div class="row mt"><button class="btn btn-p" id="next">${idx+1<list.length?'Câu tiếp theo →':'Hoàn thành 🎉'}</button></div>`);
    await onAnswer(ex, isCorrect);
    qs('#next', root).onclick = ()=>{
      idx++;
      if(idx < list.length) render();
      else finish();
    };
  }

  async function finish(){
    await logStudy(S.profile.id, 3);
    root.innerHTML = `<div class="card" style="text-align:center">
      <div style="font-size:46px">${correct===list.length?'🏆':'🎉'}</div>
      <h2>Hoàn thành ${esc(ctx.title||'bài tập')}!</h2>
      <p class="sub">Đúng <b>${correct}/${list.length}</b> câu (${pct(correct, list.length)}%)</p>
      <a class="btn btn-n" href="#/s/btvn">← Về danh sách</a></div>`;
  }
}

// mỗi từ tiếng Nhật trong chuỗi → span tra được (cho script nghe)
export function scriptDictHtml(html){
  return html; // dict handler bắt ở cấp [data-dict] bằng Ctrl+drag, không cần bọc từng từ
}
export function fmtJP(text){
  // in đậm phần trong 〔…〕(mẫu ngữ pháp) và bọc data-dict qua thẻ cha
  return esc(text).replace(/〔(.*?)〕/g, '<b class="jp">$1</b>');
}
export async function rememberMistake(studentId, lessonId, grammarPoint){
  const { data } = await sb.from('grammar_mistakes').select('*')
    .eq('student_id', studentId).eq('grammar_point', grammarPoint).maybeSingle();
  if(data){
    await sb.from('grammar_mistakes').update({ wrong_count: data.wrong_count+1, resolved:false })
      .eq('id', data.id);
  } else {
    await sb.from('grammar_mistakes').insert({ student_id: studentId, lesson_id: lessonId, grammar_point: grammarPoint });
  }
}

// ================== FLASHCARDS ==================
async function flashcards(root, assignmentId){
  const p = S.profile;
  let cards = [];
  let title = 'Flashcards từ vựng';
  if(assignmentId){
    const { data: asg } = await sb.from('assignments').select('*').eq('id', assignmentId).maybeSingle();
    if(asg){ title = asg.title; cards = await loadExercises((asg.exercise_ids||[]).filter((_,i=>true)).filter(id=>true)); }
  }
  if(!assignmentId || !cards.length){
    // fallback: các thẻ vocab theo bài hiện tại
    const lessons = p.class_id ? await sb.from('lessons').select('*').eq('class_id', p.class_id).order('number') : { data: [] };
    const les = lessons.data || [];
    const cur = les.find(l=>l.number === (p._cur||les[0]?.number)) || les[les.length-1];
    if(cur){
      const { data } = await sb.from('exercises').select('*').eq('lesson_id', cur.id).eq('kind','vocab').order('order_index');
      cards = data || [];
      title = `Bài ${cur.number} — ${cur.title}`;
    }
  }
  if(!cards.length){ root.innerHTML = '<div class="empty">Chưa có thẻ từ vựng. Hãy đợi giảng viên nạp giáo trình.</div>'; return; }

  const { data: prog } = await sb.from('card_progress').select('*').eq('student_id', p.id);
  const progMap = new Map((prog||[]).map(x=>[x.exercise_id, x.status]));

  let mode = 'flip';
  root.innerHTML = `
  <div class="row"><h1 style="margin:0">🃏 ${esc(title)}</h1>
    <a class="btn btn-o right" href="${assignmentId?'#/s/btvn/'+assignmentId:'#/s'}">← Quay lại</a></div>
  <p class="sub">Đã nhớ <b>${[...progMap.values()].filter(s=>s==='known').length}</b>/${cards.length} từ</p>
  <div class="tabs" id="modes">
    <button data-m="flip" class="on">🔁 Lật thẻ</button>
    <button data-m="type">⌨️ Nhìn nghĩa gõ chữ</button>
    <button data-m="match">🧩 Ghép thẻ</button>
  </div>
  <div id="fcarea"></div>`;

  qsa('#modes button', root).forEach(b=>b.onclick = ()=>{
    mode = b.dataset.m;
    qsa('#modes button', root).forEach(x=>x.classList.toggle('on', x===b));
    run();
  });

  function run(){
    if(mode === 'flip') flipMode();
    else if(mode === 'type') typeMode();
    else matchMode();
  }

  // ---- lật thẻ ----
  function flipMode(){
    let i = 0;
    const draw = ()=>{
      const c = cards[i];
      const st = progMap.get(c.id) || 'new';
      qs('#fcarea', root).innerHTML = `
      <div class="fcwrap">
        <span class="badge ${st==='known'?'green':st==='learning'?'amber':''}">${st==='known'?'Đã nhớ':st==='learning'?'Đang học':'Mới'}</span>
        <div class="fc mt" id="fc"><div class="inner">
          <div class="face">
            <div class="w jp">${esc(c.prompt)}</div>
            ${c.furigana ? `<div class="r jp">${esc(c.furigana)}</div>` : ''}
            ${c.kanji ? `<div class="k jp">${esc(c.kanji)}</div>` : ''}
            ${spkBtn(c.audio_text || c.prompt)}
          </div>
          <div class="face back">
            ${c.image_url ? (c.image_url.startsWith('http') ? `<img src="${esc(c.image_url)}" style="height:70px;border-radius:10px">` : `<div class="em">${esc(c.image_url)}</div>`) : ''}
            <div class="w" style="font-size:24px">${esc(c.meaning)}</div>
            ${c.example ? `<div class="ex jp" data-dict>${esc(c.example)}</div>` : ''}
            ${spkBtn(c.example || c.prompt)}
          </div>
        </div></div>
        <div class="ctr">
          <button class="btn btn-o" id="prev">←</button>
          <button class="btn btn-danger" id="again">🤔 Cần học</button>
          <button class="btn btn-g" id="known">✅ Đã nhớ</button>
          <button class="btn btn-o" id="next">→</button>
        </div>
        <p class="small muted mt">${i+1}/${cards.length} — bấm vào thẻ để lật</p>
      </div>`;
      qs('#fc', root).onclick = e=>{ if(!e.target.closest('button')) qs('#fc', root).classList.toggle('flip'); };
      qs('#prev', root).onclick = ()=>{ i = (i-1+cards.length)%cards.length; draw(); };
      qs('#next', root).onclick = ()=>{ i = (i+1)%cards.length; draw(); };
      qs('#known', root).onclick = ()=>setStatus(c, 'known', ()=>{ i=(i+1)%cards.length; draw(); });
      qs('#again', root).onclick = ()=>setStatus(c, 'learning', ()=>{ i=(i+1)%cards.length; draw(); });
    };
    draw();
  }
  async function setStatus(c, st, then){
    progMap.set(c.id, st);
    await sb.from('card_progress').upsert({
      student_id: p.id, exercise_id: c.id, status: st,
      review_count: 1, last_reviewed: new Date().toISOString()
    }, { onConflict: 'student_id,exercise_id' });
    await logStudy(p.id, 1);
    then?.();
  }

  // ---- nhìn nghĩa gõ chữ ----
  function typeMode(){
    let i = 0, score = 0;
    const order = shuffle(cards);
    const draw = ()=>{
      const c = order[i];
      qs('#fcarea', root).innerHTML = `
      <div class="card" style="max-width:480px;margin:0 auto;text-align:center">
        <span class="badge">Gõ cách đọc (romaji hoặc kana)</span>
        ${c.image_url && !c.image_url.startsWith('http') ? `<div style="font-size:64px;margin:10px 0">${esc(c.image_url)}</div>` : ''}
        <div class="big" style="font-size:22px;margin-top:8px">${esc(c.meaning || 'Nghĩa của từ')}</div>
        ${c.example ? `<div class="ex jp small muted mt" data-dict>${esc(c.example)}</div>` : ''}
        <input id="tin" class="mt" style="text-align:center;font-size:18px" placeholder="vd: watashi" autocomplete="off">
        <div class="ctr row" style="justify-content:center">
          <button class="btn btn-p" id="ck">Kiểm tra</button>
          <button class="btn btn-o" id="skip">Bỏ qua</button>
        </div>
        <p class="small muted">${i+1}/${order.length} · đúng ${score}</p>
      </div>`;
      const inp = qs('#tin', root); inp.focus();
      const check = async ()=>{
        if(matchesTyping(inp.value, c.prompt, c.furigana)){
          score++; toast('✅ Đúng!','ok');
          await sb.from('card_progress').upsert({ student_id:p.id, exercise_id:c.id, status:'known', review_count:1, last_reviewed:new Date().toISOString() }, { onConflict:'student_id,exercise_id' });
          await logStudy(p.id, 1);
          next();
        } else {
          inp.style.borderColor = 'var(--red)';
          toast(`❌ Đáp án: ${c.prompt}（${c.furigana}）`,'err');
          setTimeout(next, 1200);
        }
      };
      const next = ()=>{ i = (i+1)%order.length; draw(); };
      qs('#ck', root).onclick = check;
      inp.onkeydown = e=>{ if(e.key==='Enter') check(); };
      qs('#skip', root).onclick = ()=>{ toast(`「${c.prompt}」= ${esc(c.furigana)}`); next(); };
    };
    draw();
  }

  // ---- ghép thẻ ----
  function matchMode(){
    const picks = shuffle(cards).slice(0, 6);
    if(picks.length < 3){ qs('#fcarea', root).innerHTML = '<div class="empty">Cần ít nhất 3 thẻ để chơi ghép.</div>'; return; }
    const left = shuffle(picks.map(c=>({ id:c.id, t:c.prompt })));
    const right = shuffle(picks.map(c=>({ id:c.id, t:c.meaning || c.furigana })));
    let selL = null, selR = null, done = 0;
    const draw = ()=>{
      qs('#fcarea', root).innerHTML = `
      <div class="match" data-dict>
        <div class="col">${left.map(x=>`<div class="mtile jp" data-s="${x.id}" data-side="L">${esc(x.t)}</div>`).join('')}</div>
        <div class="col">${right.map(x=>`<div class="mtile" data-s="${x.id}" data-side="R">${esc(x.t)}</div>`).join('')}</div>
      </div>
      <p class="small muted" style="text-align:center" id="mm"></p>`;
      qsa('.mtile', root).forEach(t => t.onclick = ()=>{
        if(t.dataset.side === 'L'){
          qsa('[data-side="L"]', root).forEach(x=>x.classList.remove('sel'));
          t.classList.add('sel'); selL = t;
        } else {
          qsa('[data-side="R"]', root).forEach(x=>x.classList.remove('sel'));
          t.classList.add('sel'); selR = t;
        }
        if(selL && selR){
          if(selL.dataset.s === selR.dataset.s){
            selL.classList.add('ok'); selR.classList.add('ok');
            qsa('.mtile', root).forEach(x=>x.classList.remove('sel'));
            selL = selR = null; done++;
            if(done === picks.length){
              logStudy(p.id, 3);
              qs('#mm', root).textContent = '🎉 Ghép hết rồi! Chọn "Ghép thẻ" để chơi lại với bộ mới.';
            }
          } else {
            const l = selL, r = selR;
            l.classList.add('bad'); r.classList.add('bad');
            setTimeout(()=>{ l.classList.remove('bad','sel'); r.classList.remove('bad','sel'); }, 500);
            selL = selR = null;
          }
        }
      });
    };
    draw();
  }
}

// ================== KANJI GAME ==================
async function kanjiGame(root, assignmentId){
  const p = S.profile;
  let sets = [];
  if(assignmentId){
    const { data: asg } = await sb.from('assignments').select('*').eq('id', assignmentId).maybeSingle();
    if(asg) sets = await loadExercises(asg.exercise_ids||[]).then(a=>a.filter(e=>e.kind==='kanji' && e.pairs));
  }
  if(!sets.length){
    const { data } = await sb.from('exercises').select('*, lessons!inner(class_id)').eq('kind','kanji').eq('lessons.class_id', p.class_id);
    sets = data || [];
  }
  root.innerHTML = `<div class="row"><h1 style="margin:0">⛩️ Ghép thẻ Kanji</h1>
    <span class="badge right">furigana ⇄ kanji</span></div>
    <p class="sub">Học kanji trên lớp xong? Chơi ghép thẻ để nhớ lâu hơn.</p>
    <div id="kg"></div>`;
  const allPairs = sets.flatMap(s=>s.pairs||[]);
  if(!allPairs.length){ qs('#kg', root).innerHTML = '<div class="empty">Chưa có bộ kanji nào.</div>'; return; }
  const group = allPairs.slice(0, 8);
  let selL = null, selR = null, done = 0;
  const left = shuffle(group.map((x,i)=>({ id:i, t:x.r })));
  const right = shuffle(group.map((x,i)=>({ id:i, t:x.k })));
  qs('#kg', root).innerHTML = `
    <div class="match" data-dict>
      <div class="col">${left.map(x=>`<div class="mtile jp" data-s="${x.id}" data-side="L">${esc(x.t)}</div>`).join('')}</div>
      <div class="col">${right.map(x=>`<div class="mtile jp" data-s="${x.id}" data-side="R">${esc(x.t)}</div>`).join('')}</div>
    </div>
    <p class="small muted" style="text-align:center" id="kgm">Ghép cách đọc ⇄ chữ kanji</p>`;
  qsa('.mtile', root).forEach(t=>t.onclick = async ()=>{
    if(t.dataset.side==='L'){ qsa('[data-side="L"]',root).forEach(x=>x.classList.remove('sel')); t.classList.add('sel'); selL=t; }
    else { qsa('[data-side="R"]',root).forEach(x=>x.classList.remove('sel')); t.classList.add('sel'); selR=t; }
    if(selL && selR){
      if(selL.dataset.s === selR.dataset.s){
        selL.classList.add('ok'); selR.classList.add('ok');
        qsa('.mtile',root).forEach(x=>x.classList.remove('sel'));
        selL=selR=null; done++;
        if(done===group.length){
          await logStudy(p.id, 3);
          qs('#kgm', root).textContent = '🎉 Tuyệt vời! Reload để chơi bộ mới.';
        }
      } else {
        const l=selL, r=selR;
        l.classList.add('bad'); r.classList.add('bad');
        setTimeout(()=>{ l.classList.remove('bad','sel'); r.classList.remove('bad','sel'); },500);
        selL=selR=null;
      }
    }
  });
}

// ================== SỔ TỪ VỰNG ==================
async function vocabBook(root){
  const p = S.profile;
  const { data } = await sb.from('saved_words').select('*').eq('student_id', p.id).order('created_at', { ascending:false });
  root.innerHTML = `
  <div class="row"><h1 style="margin:0">📖 Sổ từ vựng</h1>
    <span class="badge">${(data||[]).length} từ</span></div>
  <p class="sub">Từ đã lưu khi tra từ (giữ <span class="kbd">Ctrl</span> + kéo chọn từ trên bất kỳ trang nào). Chuyển vào phần tự học ở đây.</p>
  ${(data||[]).length ? `<div class="grid g3">
    ${data.map(w=>`<div class="card" style="padding:14px">
      <div class="row" style="justify-content:space-between">
        <b class="jp" style="font-size:18px">${esc(w.word)}</b>${spkBtn(w.word)}
      </div>
      ${w.reading ? `<div class="small muted jp">${esc(w.reading)}</div>` : ''}
      <div class="jp mt">${esc(w.meaning)}</div>
      <button class="btn-danger btn-xs mt" data-del="${w.id}">🗑 Xóa</button>
    </div>`).join('')}</div>`
    : `<div class="empty">Chưa có từ nào. Thử vào <a href="#/s/btvn">BTVN</a> và tra từ bằng Ctrl + kéo chọn.</div>`}`;
  qsa('[data-del]', root).forEach(b=>b.onclick = async ()=>{
    if(await confirmBox('Xóa từ này khỏi sổ?')){
      await sb.from('saved_words').delete().eq('id', b.dataset.del);
      vocabBook(root);
    }
  });
}

// ================== NGỮ PHÁP CẦN NHỚ ==================
async function grammarView(root){
  const p = S.profile;
  const { data } = await sb.from('grammar_mistakes').select('*, lessons(number,title,grammar)')
    .eq('student_id', p.id).order('wrong_count', { ascending:false });
  const { data: lessons } = p.class_id
    ? await sb.from('lessons').select('number,title,grammar').eq('class_id', p.class_id).order('number') : { data: [] };
  root.innerHTML = `
  <h1>⚠️ Ngữ pháp cần nhớ</h1>
  <p class="sub">Những mẫu ngữ pháp bạn từng làm sai — bấm để ôn lại phần ngữ pháp của bài đó.</p>
  ${(data||[]).length ? data.map(g=>`
    <div class="lesson-row mb">
      <div class="lesson-num">❗</div>
      <div style="flex:1">
        <b class="jp">${esc(g.grammar_point)}</b>
        <div class="small muted">Bài ${g.lessons?.number ?? '—'}: ${esc(g.lessons?.title || '')} · sai ${g.wrong_count} lần</div>
      </div>
      <button class="btn btn-n btn-sm" data-l="${g.lessons?.number ?? ''}">Ôn lại ngữ pháp</button>
    </div>`).join('') : `<div class="empty">Không có lỗi nào đang chờ ôn. 🎉</div>`}

  <h2>📚 Toàn bộ ngữ pháp đã học</h2>
  ${(lessons||[]).length ? lessons.map(l=>`
    <div class="lesson-row mb">
      <div class="lesson-num">${l.number}</div>
      <div style="flex:1"><b class="jp">${esc(l.title)}</b></div>
      <button class="btn btn-o btn-sm" data-l="${l.number}">Xem</button>
    </div>`).join('') : ''}`;

  qsa('[data-l]', root).forEach(b=>b.onclick = ()=>{
    const num = Number(b.dataset.l);
    const les = (lessons||[]).find(l=>l.number===num);
    if(!les) return;
    modal(`Bài ${les.number}: ${esc(les.title)}`, `
      <ol style="line-height:2;padding-left:18px" class="jp" data-dict>
        ${(les.grammar||[]).map(g=>`<li>${esc(g)}</li>`).join('')}</ol>`);
  });
}

// ================== LỊCH HỌC ==================
async function calendarView(root){
  const p = S.profile;
  const now = new Date();
  let y = now.getFullYear(), m = now.getMonth();
  const [{ data: sess }, { data: asg }] = await Promise.all([
    p.class_id ? sb.from('sessions').select('*, lessons(number,title)').eq('class_id', p.class_id) : { data: [] },
    p.class_id ? sb.from('assignments').select('*').eq('class_id', p.class_id).not('due_at','is',null) : { data: [] }
  ]);
  draw();
  function draw(){
    const first = new Date(y, m, 1);
    const days = new Date(y, m+1, 0).getDate();
    const startDow = first.getDay();
    const evMap = {};
    (sess||[]).forEach(s=>{
      const k = dayKey(new Date(s.starts_at));
      (evMap[k] = evMap[k] || []).push({ type:'sess', s });
    });
    (asg||[]).forEach(a=>{
      const k = dayKey(new Date(a.due_at));
      (evMap[k] = evMap[k] || []).push({ type:'due', a });
    });
    let cells = '';
    for(let i=0;i<startDow;i++) cells += `<td class="mute"></td>`;
    for(let d=1;d<=days;d++){
      const k = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const evs = evMap[k] || [];
      const cls = [k===dayKey() ? 'today':'', evs.some(e=>e.type==='sess')?'isev':'', evs.some(e=>e.type==='due')?'due':'', new Date(y,m,d).getDay()===0?'sun':''].join(' ');
      cells += `<td class="${cls}" data-d="${k}" title="${evs.map(e=>e.type==='sess'?`Buổi học: Bài ${e.s.lessons?.number||''}`:`Hạn BTVN: ${e.a.title}`).join('\n')}"><div class="dbox">${d}${evs.length?'<br><small>📌</small>':''}</div></td>`;
    }
    qs('#cal tbody', root).innerHTML = `<tr>${cells}</tr>`;
    qs('#calt', root).textContent = `${MONTHS[m]} ${y}`;
    qsa('td[data-d]', root).forEach(td=>td.onclick = ()=>{
      const evs = evMap[td.dataset.d] || [];
      if(!evs.length) return;
      modal(fmtDate(td.dataset.d), evs.map(e=>e.type==='sess'
        ? `<div class="lb"><div class="nm">🏫 Buổi học — Bài ${e.s.lessons?.number||'?'}（buổi ${e.s.session_no}）</div>
           <div class="ans">${fmtDT(e.s.starts_at)}</div></div>`
        : `<div class="lb"><div class="nm">⏰ Hạn BTVN — ${esc(e.a.title)}</div><div class="ans">${fmtDT(e.a.due_at)}</div></div>`).join(''));
    });
  }
  root.innerHTML = `
  <h1>📅 Lịch học</h1>
  <p class="sub">Lịch tháng — buổi học trên lớp và hạn BTVN.</p>
  <div class="cal" id="cal">
    <div class="hd"><button class="btn-o btn-sm" id="pm">←</button><span id="calt"></span><button class="btn-o btn-sm" id="nm">→</button></div>
    <table><thead><tr>${DOW.map(d=>`<th>${d}</th>`).join('')}</tr></thead><tbody></tbody></table>
    <div class="lg"><span>🟦 Buổi học</span><span>🟨 Hạn BTVN</span><span>🟥 Hôm nay</span></div>
  </div>`;
  qs('#pm', root).onclick = ()=>{ m--; if(m<0){ m=11; y--; } draw(); };
  qs('#nm', root).onclick = ()=>{ m++; if(m>11){ m=0; y++; } draw(); };
  draw();
}

// ================== MATERIALS ==================
async function materialsView(root){
  const p = S.profile;
  const { data } = await sb.from('materials').select('*, lessons(number,title)')
    .eq('class_id', p.class_id).order('created_at', { ascending:false });
  root.innerHTML = `
  <h1>📚 Tài liệu học tập</h1>
  <p class="sub">Slide (từ vựng / ngữ pháp / kanji), handout — kết nối Google Drive của giáo viên.</p>
  ${(data||[]).length ? `<div class="grid g2">${data.map(mt=>`
    <div class="card" style="padding:14px">
      <div class="row" style="justify-content:space-between">
        <b>${esc(mt.title)}</b><span class="badge">${MATKIND(mt.kind)}</span></div>
      ${mt.lessons ? `<div class="small muted">Bài ${mt.lessons.number}: ${esc(mt.lessons.title)}</div>` : ''}
      ${mt.how_to ? `<p class="small mt" style="margin-bottom:6px">💡 ${esc(mt.how_to)}</p>` : ''}
      ${mt.url ? `<a class="btn btn-n btn-sm mt" href="${esc(mt.url)}" target="_blank" rel="noopener">Mở tài liệu ↗</a>` : ''}
    </div>`).join('')}</div>` : `<div class="empty">Chưa có tài liệu.</div>`}`;
}
function MATKIND(k){ return { slide_tv:'Slide từ vựng', slide_grammar:'Slide ngữ pháp', slide_kanji:'Slide Kanji', handout:'Handout', audio:'Audio', book:'Ảnh sách', other:'Khác' }[k] || k; }

// ================== LIVE JOIN ==================
async function liveJoin(root, code){
  const p = S.profile;
  if(!code){ root.innerHTML = '<div class="empty">Thiếu mã phòng.</div>'; return; }
  const { data: room } = await sb.from('live_rooms').select('*').eq('code', code.toUpperCase()).maybeSingle();
  if(!room || room.status === 'closed'){ root.innerHTML = '<div class="empty">Phòng không tồn tại hoặc đã kết thúc.</div>'; return; }
  const exs = await loadExercises(room.exercise_ids || []);
  let exsLocal = exs; // cập nhật khi teacher đổi câu
  root.innerHTML = `
  <div class="row"><h1 style="margin:0">🎮 ${esc(room.title || 'Luyện tập trên lớp')}</h1>
    <span class="badge green right"><span class="pulse"></span> Đang kết nối…</span></div>
  <p class="sub">Giảng viên đang điều khiển — chọn đáp án khi câu hỏi mở.</p>
  <div id="qarea"></div>`;

  let lastQ = -1;
  const tick = async ()=>{
    const { data: r } = await sb.from('live_rooms').select('*').eq('id', room.id).maybeSingle();
    if(!r || r.status === 'closed'){
      qs('#qarea', root).innerHTML = '<div class="empty">Giáo viên đã kết thúc buổi học. Cảm ơn bạn! 👋</div>';
      clearInterval(timer); return;
    }
    if(r.current_index !== lastQ){ lastQ = r.current_index; drawQuestion(r); }
    else if(r.revealed){ revealIfNeeded(r); }
  };
  function drawQuestion(r){
    const ex = exsLocal[r.current_index];
    if(!ex){ qs('#qarea', root).innerHTML = '<div class="empty">Đang chờ giáo viên mở câu hỏi…</div>'; return; }
    const choices = (ex.choices||[]).map((c,i)=>({ key:KEYS[i]||String(i+1), text:c }));
    qs('#qarea', root).innerHTML = `
      <div class="card">
        <div class="qmeta"><span class="badge red">Câu ${r.current_index+1}</span>
          ${ex.kind==='listening' ? spkBtn(ex.audio_text||ex.prompt,'btn-sm btn-n') : ''}</div>
        <div class="qprompt jp" data-dict>${esc(ex.prompt)}</div>
        ${ex.passage ? `<div class="passage" data-dict>${esc(ex.passage)}</div>` : ''}
        <div id="lopts">${choices.map(c=>`<button class="quiz-opt" data-k="${c.key}">
          <span class="key">${c.key}</span><span class="jp">${esc(c.text)}</span></button>`).join('')}</div>
        <div id="lfb"></div>
      </div>`;
    let sent = false;
    qsa('.quiz-opt', root).forEach(b=>b.onclick = async ()=>{
      if(sent) return; sent = true;
      qsa('.quiz-opt', root).forEach(o=>o.disabled = true);
      await sb.from('live_answers').upsert({
        room_id: room.id, exercise_id: ex.id, student_id: p.id,
        answer: b.dataset.k, is_correct: b.dataset.k === ex.answer
      }, { onConflict: 'room_id,exercise_id,student_id' });
      qs('#lfb', root).innerHTML = '<p class="small muted mt">✅ Đã gửi! Chờ giáo viên reveal đáp án…</p>';
      b.classList.add('sel');
    });
  }
  function revealIfNeeded(r){
    const fb = qs('#lfb', root);
    if(!fb || fb.dataset.done) return;
    const ex = exsLocal[r.current_index];
    if(!ex) return;
    fb.dataset.done = '1';
    sb.from('live_answers').select('*').eq('room_id', room.id).eq('student_id', p.id)
      .eq('exercise_id', ex.id).maybeSingle().then(({ data: mine })=>{
        const ok = mine?.is_correct;
        fb.innerHTML = `<div class="expl"><b>${ok?'✅ Bạn đúng rồi!':'❌ Bạn sai rồi'}</b> — đáp án: <b>${esc(ex.answer)}</b>
          ${ex.explanation?`<br>${esc(ex.explanation)}`:''}</div>`;
      });
    const rightBtn = qsa('.quiz-opt', root).find(o=>o.dataset.k===ex.answer);
    if(rightBtn) rightBtn.classList.add('ok');
  }
  const timer = setInterval(tick, 2500);
  tick();
}
