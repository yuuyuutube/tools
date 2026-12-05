const paths = {
  back:'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.42-1.41L7.83 13H20v-2z',
  close:'M18.3 5.71 12 12l6.3 6.29-1.42 1.42L10.59 13.4 4.29 19.7 2.88 18.3l6.3-6.3-6.3-6.3 1.41-1.41 6.3 6.3 6.29-6.3z',
  wand:'M7.5 5.6 5 7l1.4-2.5L5 2l2.5 1.4L10 2 8.6 4.5 10 7zm12 7L17 14l1.4-2.5L17 9l2.5 1.4L22 9l-1.4 2.5L22 14zM3 19l13-13 2 2L5 21z',
  muted:'M3 9v6h4l5 5V4L7 9H3zm13.4.6L18.8 12l-2.4 2.4 1.2 1.2L20 13.2l2.4 2.4 1.2-1.2-2.4-2.4 2.4-2.4-1.2-1.2-2.4 2.4-2.4-2.4z',
  sound:'M3 9v6h4l5 5V4L7 9H3zm11-1.5v9a5 5 0 0 0 0-9zm0-4v2a7 7 0 0 1 0 13v2a9 9 0 0 0 0-17z',
  upload:'M5 20h14v-2H5zm7-17-6 6h4v6h4V9h4z',
  image:'M3 3h18v18H3zm2 2v14h14V5zm1 12 4-5 3 3 2-2 3 4zM14 9a2 2 0 1 1 4 0 2 2 0 0 1-4 0z',
  gallery:'M2 6h2v14h14v2H2zm4-4h16v16H6zm2 2v12h12V4zm1 10 3-4 3 3 2-2 2 3z',
  barcode:'M3 5h2v14H3zm4 0h1v14H7zm3 0h3v14h-3zm5 0h1v14h-1zm3 0h3v14h-3z',
  crop:'M7 3v4h10v10h4v2h-4v2h-2v-2H5V9H3V7h2V3zm0 6v8h8V9z',
  trash:'M6 19c0 1 .9 2 2 2h8c1 0 2-1 2-2V7H6zm13-15h-3.5l-1-1h-5l-1 1H5v2h14z',
  rotate:'M12 5a7 7 0 1 1-7 7H3a9 9 0 1 0 9-9V0L7 4l5 4z',
  reset:'M12 5a7 7 0 1 1-7 7H3a9 9 0 1 0 9-9 9 9 0 0 0-7 3.4V3H3v7h7V8H6.4A7 7 0 0 1 12 5z',
  swap:'m16 3 5 5-5 5V9H3V7h13zm-8 8v4h13v2H8v4l-5-5z',
  minus:'M5 11h14v2H5z',
  plus:'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  top:'M4 4h16v2H4zm8 4 5 6h-4v6h-2v-6H7z',
  center:'M4 11h16v2H4zm8-8 4 5H8zm0 18-4-5h8z',
  bottom:'M4 18h16v2H4zm8-2-5-6h4V4h2v6h4z',
  flash:'M8 2h8l-2 7h4L9 22l2-10H7z',
  camera:'M3 6h5l2-2h4l2 2h5v14H3zm9 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  chevron:'m6 9 6 6 6-6-1.4-1.4L12 12.2 7.4 7.6z',
  check:'m9 16.2-4.2-4.2L3.4 13.4 9 19 21 7l-1.4-1.4z',
  download:'M5 20h14v-2H5zm7-4 6-6h-4V3h-4v7H6z',
  open:'M14 3h7v7h-2V6.4l-9 9-1.4-1.4 9-9H14zM3 5h8v2H5v12h12v-6h2v8H3z',
  share:'M18 16a3 3 0 0 0-2.5 1.3l-6.7-4a3 3 0 0 0 0-2.6l6.7-4A3 3 0 1 0 15 5l-6.7 4A3.5 3.5 0 1 0 8.3 15l6.7 4a3 3 0 1 0 3-3z',
};
export function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="${paths[name]}"/></svg>`;
}
export const clerkArt = `<svg viewBox="0 0 120 122" aria-hidden="true">
  <ellipse cx="63" cy="114" rx="44" ry="5" fill="#24221f" opacity=".14"/>
  <path d="M31 111c0-32 12-45 32-45s33 13 33 45z" fill="#0078bf"/>
  <path d="M37 108h52v8H37z" fill="#0078bf"/>
  <path d="M42 82h38l-4 31H46z" fill="#ffe800" style="mix-blend-mode:multiply"/>
  <path d="M48 92h26v17H48z" fill="#fbfaf6"/>
  <path d="M52 96h2v9h-2zm4 0h1v9h-1zm3 0h3v9h-3zm5 0h1v9h-1zm3 0h2v9h-2z" fill="#24221f"/>
  <ellipse cx="60" cy="54" rx="43" ry="31" fill="#f3e3cf"/>
  <path d="M19 43c-3-17 11-33 34-33 20 0 36 9 38 24-21-6-45-2-72 9z" fill="#ffe800" transform="translate(5 3)"/>
  <path d="M19 43c-3-17 11-33 34-33 20 0 36 9 38 24-21-6-45-2-72 9z" fill="#ff48b0" style="mix-blend-mode:multiply"/>
  <ellipse cx="43" cy="60" rx="7" ry="4" fill="#ff48b0" opacity=".48"/>
  <ellipse cx="76" cy="59" rx="7" ry="4" fill="#ff48b0" opacity=".48"/>
  <g class="eyes" fill="#24221f"><circle cx="52" cy="51" r="2.8"/><circle cx="66" cy="51" r="2.8"/></g>
  <path class="mouth-rest" d="M55 59q4 5 8 0" fill="none" stroke="#24221f" stroke-width="1.6" stroke-linecap="round"/>
  <path class="mouth-open" d="M55 59h8a4 4 0 0 1-8 0" fill="#24221f"/>
</svg>`;
export const propsArt = `<svg viewBox="0 0 122 110">
  <ellipse cx="62" cy="103" rx="59" ry="5" fill="#24221f" opacity=".12"/>
  <g transform="rotate(-11 43 75)">
    <path fill="#ff48b0" d="M9 53h65v46H9z"/>
    <path fill="#fbfaf6" d="M5 48h65v46H5z"/>
    <path fill="#0078bf" d="M13 56h49v20H13z"/>
    <path fill="#24221f" d="M38 81h2v8h-2zm4 0h1v8h-1zm3 0h3v8h-3zm5 0h1v8h-1zm3 0h2v8h-2zm4 0h1v8h-1z"/>
  </g>
  <path fill="#0078bf" d="M79 79c0-13 7-15 11-18l-4-13a10 10 0 1 1 21-1l-4 14c4 3 11 5 11 18z"/>
  <path fill="#ffe800" d="M76 79h41v13H76z"/>
  <path fill="#24221f" d="M75 92h43v7H75z"/>
</svg>`;
