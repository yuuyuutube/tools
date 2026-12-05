const soundKey = 'beep-lab:composer-sound';

export function soundIsMuted() {
  try { return localStorage.getItem(soundKey) !== 'on'; }
  catch { return true; }
}

export function rememberSound(muted: boolean) {
  try { localStorage.setItem(soundKey, muted ? 'off' : 'on'); }
  catch { /* 音效仍可在目前頁面切換。 */ }
}
