// Hairline icons on a 24-unit grid (stroke-based, currentColor).
const P = {
  open: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  download: '<path d="M12 4.5v10M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  compare: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M12 3v18"/>',
  left: '<path d="m14 6.5-5.5 5.5 5.5 5.5"/>',
  right: '<path d="m10 6.5 5.5 5.5-5.5 5.5"/>',
  chevron: '<path d="m7.5 10 4.5 4.5 4.5-4.5"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.05-4.95M5 5v3.5h3.5"/>',
  close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.6-2h5.4l1.6 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.75" r="3.5"/>',
  flip: '<path d="M5 10a7 7 0 0 1 12.3-3.6M19 14a7 7 0 0 1-12.3 3.6M17.5 3.5v3h-3M6.5 20.5v-3h3"/>',
  image: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="m4 16 4.5-4.5 4 4L15 13l5 5"/><circle cx="15.5" cy="8.5" r="1.3"/>',
  grip:'<path d="m9.5 8.5-3.5 3.5 3.5 3.5M14.5 8.5l3.5 3.5-3.5 3.5"/>',
};

export function icon(name, size = 20) {
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
}
