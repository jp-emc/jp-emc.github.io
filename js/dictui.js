// ============================================================
// dictui.js — phần phụ trợ cho dict.js (tránh phụ thuộc vòng)
// ============================================================
import { qs, toast, esc } from './ui.js';

export { esc };

export function popupRoot(){
  let r = qs('#popup-root');
  if(!r){ r = document.createElement('div'); r.id = 'popup-root'; document.body.appendChild(r); }
  return r;
}

export function saveWordToast(msg, isErr=false){
  toast(msg, isErr ? 'err' : 'ok');
}
