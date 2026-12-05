export const image = (path, className = 'icon') => `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

export const icons = {
  daily: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5m8-5v5M8 14h2m4 0h2m-8 3h2',
  signal: 'M3 12h4l3-7 4 14 3-7h4',
  about: 'M12 11v6m0-10v1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
  down: 'm5 9 7 7 7-7',
  search: 'M15 15l5 5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  latest: 'M3 5l11 7-11 7zM19 5v14',
  sound: 'M4 9h4l5-4v14l-5-4H4zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  mute: 'M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6-5 6',
  close: 'M6 6l12 12M6 18L18 6',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  share: 'M12 16V3m-5 5 5-5 5 5M5 13v8h14v-8',
  play: 'M8 4l12 8-12 8z',
  pause: 'M8 4v16M16 4v16',
  full: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  shrink: 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5',
};

export const icon = name => image(icons[name]);

export const keeper = `<svg viewBox="0 0 120 126" aria-hidden="true">
  <ellipse cx="60" cy="114" rx="43" ry="6" fill="#24221f" opacity=".1"/>
  <path d="M26 111c0-30 13-43 34-43s35 13 35 43Z" fill="#0078BF"/>
  <path d="M36 112l9-23 15 7 17-7 8 23" fill="#FFE800"/>
  <ellipse cx="60" cy="64" rx="39" ry="34" fill="#F3E3CF"/>
  <path d="M19 53c1-28 20-38 41-38 19 0 34 10 40 31L19 59Z" fill="#0078BF"/>
  <path d="M13 55c33-12 70-15 98-9l-2 8-93 8Z" fill="#24221f"/>
  <circle cx="60" cy="33" r="8" fill="#FFE800"/>
  <g class="keeper-eyes" fill="#24221f"><circle cx="53" cy="65" r="2.7"/><circle cx="67" cy="65" r="2.7"/></g>
  <circle cx="43" cy="73" r="5" fill="#FF48B0" opacity=".45"/><circle cx="77" cy="73" r="5" fill="#FF48B0" opacity=".45"/>
  <path d="M56 73q4 5 8 0" fill="none" stroke="#24221f" stroke-width="1.7" stroke-linecap="round"/>
</svg>`;

export const deskArt = `<svg class="desk-art" viewBox="0 0 430 270" aria-hidden="true">
  <defs><pattern id="ink-dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".67" fill="#24221f" opacity=".22"/></pattern></defs>
  <ellipse cx="229" cy="247" rx="178" ry="10" fill="#24221f" opacity=".10"/>
  <g transform="translate(36 19)">
    <path d="M36 43h244v166H36z" fill="#FF48B0" transform="translate(6 6)"/>
    <path d="M36 43h244v166H36z" fill="#0078BF"/>
    <path d="M36 43h244v166H36z" fill="url(#ink-dots)"/>
    <path d="M52 59h168v133H52z" fill="#fbfaf6"/>
    <path d="M58 161c33-27 63 18 96-9 25-19 39-6 60-20v54H58Z" fill="#0078BF" opacity=".26"/>
    <path d="M58 174c34-18 58 11 91-8 23-14 44 3 65-11v31H58Z" fill="#0078BF"/>
    <circle cx="174" cy="102" r="21" fill="#FFE800"/>
    <path d="M73 145l32-3 10-19 8 1-3 17 21 3-1 5-21 1-8 11-6-1 3-10-36 1z" fill="#24221f"/>
    <path d="M58 78h25v3H58zm0 7h15v3H58zm0 7h8v3h-8z" fill="#b9b4a9"/>
    <circle cx="249" cy="93" r="15" fill="#24221f"/><path d="M247 82h4v11h-4z" fill="#fbfaf6"/>
    <circle cx="249" cy="139" r="9" fill="#FFE800"/>
    <path d="M237 167h24v3h-24zm0 6h24v3h-24zm0 6h24v3h-24zM52 209h27v8H52zm187 0h27v8h-27z" fill="#24221f"/>
    <path d="M213 43l28-37 3 2-22 35z" fill="#24221f"/><circle cx="243" cy="6" r="4" fill="#FF48B0"/>
  </g>
  <g class="desk-notepad" transform="rotate(8 344 222)">
    <path d="M312 187h66v55h-66z" fill="#24221f" opacity=".16" transform="translate(2 4)"/>
    <path d="M312 187h66v55h-66z" fill="#FFE800"/>
    <path d="M322 199h45v3h-45zm0 9h36v2h-36zm0 7h31v2h-31z" fill="#24221f" opacity=".54"/>
  </g>
</svg>`;
