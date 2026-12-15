// ============================================================
// dict.js — tra từ bằng Ctrl + kéo chọn, popup nghĩa, lưu từ mới
// ============================================================
import { sb } from './db.js';
import { esc, popupRoot, saveWordToast } from './dictui.js';

// romaji helper cho chế độ gõ chữ
const KANA = {
  あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',
  さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',
  な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',
  ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',
  ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',ゐ:'i',ゑ:'e',を:'wo',ん:'n',
  が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',
  だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do',ば:'ba',び:'bi',ぶ:'bu',べ:'be',ぼ:'bo',
  ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po',
  きゃ:'kya',きゅ:'kyu',きょ:'kyo',しゃ:'sha',しゅ:'shu',しょ:'sho',
  ちゃ:'cha',ちゅ:'chu',ちょ:'cho',にゃ:'nya',にゅ:'nyu',にょ:'nyo',
  ひゃ:'hya',ひゅ:'hyu',ひょ:'hyo',みゃ:'mya',みゅ:'myu',みょ:'myo',
  りゃ:'rya',りゅ:'ryu',りょ:'ryo',ぎゃ:'gya',ぎゅ:'gyu',ぎょ:'gyo',
  じゃ:'ja',じゅ:'ju',じょ:'jo',びゃ:'bya',びゅ:'byu',びょ:'byo',
  ぴゃ:'pya',ぴゅ:'pyu',ぴょ:'pyo',ふぁ:'fa',ふぃ:'fi',ふぇ:'fe',ふぉ:'fo',
  うぃ:'wi',うぇ:'we',てぃ:'ti',でぃ:'di',とぅ:'tu',どぅ:'du',ちぇ:'che',しぇ:'she',じぇ:'je'
};
const VOW = { a:'a', i:'i', u:'u', e:'e', o:'o' };

export function toRomaji(s){
  let out = '', i = 0;
  const small = { 'ぁ':'ゃ','ぃ':'ゅ','ぅ':'ょ','ぇ':'ぇ','ぉ':'ょ' };
  while(i < s.length){
    // sokuon っ → gấp đôi phụ âm sau
    if(s[i] === 'っ'){
      const rest = toRomaji(s.slice(i+1));
      out += rest[0] ? rest[0].repeat(2) : '';
      break;
    }
    if(s[i] === 'ー'){ // trường âm — lặp nguyên âm cuối
      out += out.slice(-1) || '-';
      i++; continue;
    }
    const two = s.slice(i, i+2);
    if(KANA[two]){ out += KANA[two]; i += 2; continue; }
    const one = s[i];
    if(KANA[one]){ out += KANA[one]; i++; continue; }
    // katakana → hiragana rồi tra lại
    const code = one.codePointAt(0);
    if(code >= 0x30A1 && code <= 0x30F6){
      const hira = String.fromCodePoint(code - 0x60);
      const twoH = hira + (s[i+1] ? String.fromCodePoint(s.codePointAt(i+1) - 0x60) : '');
      if(KANA[twoH]){ out += KANA[twoH]; i += 2; continue; }
      if(KANA[hira]){ out += KANA[hira]; i++; continue; }
    }
    if(one === '・' || one === '　' || one === ' '){ out += ' '; i++; continue; }
    out += one; i++;
  }
  return out;
}

// so khớp khi gõ: chấp nhận kana/kanji/romaji
export function matchesTyping(input, word, reading){
  const norm = x => String(x||'').trim().toLowerCase().replace(/\s+/g,'');
  const inp = norm(input);
  if(!inp) return false;
  const targets = [word, reading, toRomaji(reading||''), toRomaji(word||'')].map(norm).filter(Boolean);
  return targets.includes(inp);
}

// ============================================================
// TỪ ĐIỂN NỘI TỊAL — nạp từ content.js vocab (nếu có) + cache
// ============================================================
let DICT = new Map();
export function loadDictInto(entries){
  for(const e of entries){
    if(e.w && !DICT.has(e.w)) DICT.set(e.w, e);
    if(e.r && !DICT.has(e.r)) DICT.set(e.r, e);
  }
}
export function lookup(word){
  const w = (word||'').trim();
  if(!w) return null;
  if(DICT.has(w)) return DICT.get(w);
  // thử cắt đuôi trợ từ/phần mở rộng phổ biến
  for(const suf of ['さん','ちゃん','くん','です','ます','た','て','に','で','を','は','が','の','と','も','か','へ','から','まで','より','ね','よ','な','なさい','ましょう','ください']){
    if(w.length > suf.length && w.endsWith(suf)){
      const base = w.slice(0, -suf.length);
      if(DICT.has(base)) return DICT.get(base);
    }
  }
  // tra prefix dài nhất (từ ghép)
  for(let len = Math.min(w.length, 8); len >= 2; len--){
    const pre = w.slice(0, len);
    if(DICT.has(pre)) return DICT.get(pre);
  }
  return null;
}

// ============================================================
// Ctrl + kéo → popup nghĩa
// ============================================================
let popEl = null;
function closePop(){ popEl?.remove(); popEl = null; }
if(typeof document !== 'undefined'){
  document.addEventListener('mousedown', e=>{ if(popEl && !popEl.contains(e.target)) closePop(); }, true);
  document.addEventListener('keydown', e=>{ if(e.key==='Escape') closePop(); });
}

export async function saveWord(entry){
  const user = (await sb.auth.getUser()).data.user;
  if(!user) return;
  const { error } = await sb.from('saved_words').upsert({
    student_id: user.id,
    word: entry.w,
    reading: entry.r || '',
    meaning: entry.m || '',
  }, { onConflict: 'student_id,word' });
  if(error){
    if(error.code === '23505') saveWordToast(`「${entry.w}」đã có trong sổ từ vựng`);
    else saveWordToast('Lỗi lưu từ: ' + error.message, true);
  } else saveWordToast(`Đã lưu 「${entry.w}」→ sổ từ vựng 📖`);
}

function showPop(x, y, entry, rawWord){
  closePop();
  popEl = document.createElement('div');
  popEl.className = 'dpop';
  if(entry){
    popEl.innerHTML = `
      <div class="dw jp">${esc(entry.w)}</div>
      ${entry.r ? `<div class="dr jp">${esc(entry.r)}</div>` : ''}
      <div class="dm">${esc(entry.m)}</div>
      <div class="act">
        <button class="btn-xs btn-n" data-save>＋ Lưu từ</button>
      </div>
      <a class="jisho" href="https://jisho.org/search/${encodeURIComponent(rawWord||entry.w)}" target="_blank" rel="noopener">Tra chi tiết trên jisho.org ↗</a>`;
    popEl.querySelector('[data-save]').onclick = ()=> saveWord(entry);
  } else {
    popEl.innerHTML = `
      <div class="dw jp">${esc(rawWord)}</div>
      <div class="dnone">Chưa có trong từ điển nội bộ.</div>
      <div class="act"></div>
      <a class="jisho" href="https://jisho.org/search/${encodeURIComponent(rawWord)}" target="_blank" rel="noopener">Tra jisho.org ↗</a>`;
  }
  popupRoot().appendChild(popEl);
  const r = popEl.getBoundingClientRect();
  let left = Math.min(Math.max(6, x), window.innerWidth - r.width - 8);
  let top  = Math.min(Math.max(6, y + 14), window.innerHeight - r.height - 8);
  popEl.style.left = left + 'px';
  popEl.style.top  = top + 'px';
}

if(typeof document !== 'undefined'){
  document.addEventListener('mouseup', e=>{
    if(!e.ctrlKey) return;
    const sel = window.getSelection();
    const text = sel ? String(sel).trim() : '';
    if(!text || text.length > 40) return;
    const host = sel.anchorNode?.parentElement;
    if(!host || !host.closest('[data-dict]')) return;
    const entry = lookup(text);
    showPop(e.clientX, e.clientY, entry, text);
    if(entry){ sel.removeAllRanges(); }
  });
}
