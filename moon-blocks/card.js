const shareCard = (() => {
  const serif = '"Noto Serif TC", "Songti TC", "PMingLiU", serif';
  const digits = '〇一二三四五六七八九';

  function cnNumber(n) {
    if (n <= 10) return n === 10 ? '十' : digits[n];
    if (n < 20) return '十' + digits[n - 10];
    if (n < 100) return digits[Math.floor(n / 10)] + '十' + (n % 10 ? digits[n % 10] : '');
    return String(n).split('').map(c => digits[+c]).join('');
  }

  function cnDate(date) {
    const year = String(date.getFullYear()).split('').map(c => digits[+c]).join('');
    return `${year}年${cnNumber(date.getMonth() + 1)}月${cnNumber(date.getDate())}日`;
  }

  const branches = '子丑寅卯辰巳午未申酉戌亥';

  // Each 時辰 spans two hours; 子時 begins at 23:00, so 7–9 is 辰時.
  function shichen(date) {
    return branches[Math.floor((date.getHours() + 1) / 2) % 12] + '時';
  }

  function makeSeal(px, text) {
    const seal = document.createElement('canvas');
    seal.width = seal.height = px;
    const g = seal.getContext('2d');
    const pad = px * 0.04;
    const radius = px * 0.05;
    g.fillStyle = '#a8301c';
    g.beginPath();
    g.roundRect(pad, pad, px - pad * 2, px - pad * 2, radius);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.strokeStyle = '#000';
    g.lineWidth = px * 0.028;
    g.beginPath();
    g.roundRect(pad + px * 0.06, pad + px * 0.06, px - pad * 2 - px * 0.12, px - pad * 2 - px * 0.12, radius * 0.6);
    g.stroke();
    const chars = [...text];
    // Four characters sit two by two; longer counts such as 連續十二次 take three rows.
    const rows = chars.length <= 4 ? 2 : 3;
    const columns = Math.ceil(chars.length / rows);
    const inner = px - pad * 2 - px * 0.16;
    const cellWidth = inner / columns;
    const cellHeight = inner / rows;
    const start = pad + px * 0.08;
    g.font = `500 ${Math.min(cellWidth, cellHeight) * 0.82}px ${serif}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#000';
    // Read top to bottom, right column first.
    chars.forEach((char, index) => {
      const column = columns - 1 - Math.floor(index / rows);
      const row = index % rows;
      g.fillText(char, start + cellWidth * (column + 0.5), start + cellHeight * (row + 0.53));
    });
    // Worn ink.
    for (let i = 0; i < px * 3; i++) {
      g.globalAlpha = Math.random() * 0.6;
      g.beginPath();
      g.arc(Math.random() * px, Math.random() * px, Math.random() * px * 0.008, 0, Math.PI * 2);
      g.fill();
    }
    return seal;
  }

  function drawTracked(g, text, centerX, y, tracking) {
    const chars = [...text];
    const widths = chars.map(char => g.measureText(char).width);
    let x = centerX - (widths.reduce((sum, w) => sum + w, 0) + tracking * (chars.length - 1)) / 2;
    g.textAlign = 'left';
    chars.forEach((char, index) => {
      g.fillText(char, x, y);
      x += widths[index] + tracking;
    });
  }

  function goldGradient(g, x0, x1) {
    const gold = g.createLinearGradient(x0, 0, x1, 0);
    gold.addColorStop(0, '#8a6a32');
    gold.addColorStop(0.3, '#e8cf92');
    gold.addColorStop(0.5, '#fff1c8');
    gold.addColorStop(0.7, '#d6b06a');
    gold.addColorStop(1, '#8a6a32');
    return gold;
  }

  /** 1080×1350 card: the cups as they landed, the outcome, and when; a run of 聖筊 is sealed with its length. */
  async function compose({ art, name, streak, standing, date }) {
    const width = 1080;
    const height = 1350;
    const meta = `${cnDate(date)}　${shichen(date)}`;
    const sealText = streak > 1 ? `連續${cnNumber(streak)}次` : '';
    await Promise.all([
      document.fonts.load(`300 120px ${serif}`, name),
      document.fonts.load(`400 24px ${serif}`, '擲筊' + meta),
      sealText && document.fonts.load(`500 30px ${serif}`, sealText),
    ]).catch(() => {});

    const card = document.createElement('canvas');
    card.width = width;
    card.height = height;
    const g = card.getContext('2d');

    g.fillStyle = '#080706';
    g.fillRect(0, 0, width, height);
    const glow = g.createRadialGradient(width / 2, 540, 0, width / 2, 540, 640);
    glow.addColorStop(0, standing ? 'rgba(190, 128, 48, 0.34)' : 'rgba(150, 98, 38, 0.26)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, width, height);

    // The stage is 640×560; scaled to 1000 wide it spans 875 tall.
    const artWidth = 1000;
    const artHeight = artWidth * art.height / art.width;
    g.drawImage(art, (width - artWidth) / 2, 30, artWidth, artHeight);
    const fade = g.createLinearGradient(0, 780, 0, 960);
    fade.addColorStop(0, 'rgba(8, 7, 6, 0)');
    fade.addColorStop(1, 'rgba(8, 7, 6, 1)');
    g.fillStyle = fade;
    g.fillRect(0, 780, width, 200);

    // Fine grain.
    const image = g.getImageData(0, 0, width, height);
    for (let i = 0; i < image.data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 7;
      image.data[i] += noise;
      image.data[i + 1] += noise;
      image.data[i + 2] += noise;
    }
    g.putImageData(image, 0, 0);

    // Double gold rule.
    g.strokeStyle = goldGradient(g, 0, width);
    g.globalAlpha = 0.55;
    g.lineWidth = 1.5;
    g.strokeRect(36, 36, width - 72, height - 72);
    g.globalAlpha = 0.3;
    g.lineWidth = 1;
    g.strokeRect(46, 46, width - 92, height - 92);
    g.globalAlpha = 1;

    g.textBaseline = 'alphabetic';
    g.font = `400 20px ${serif}`;
    g.fillStyle = 'rgba(214, 180, 112, 0.7)';
    drawTracked(g, '擲筊', width / 2, 112, 18);

    const nameY = 1056;
    g.font = `300 112px ${serif}`;
    const nameGold = g.createLinearGradient(0, nameY - 100, 0, nameY + 10);
    nameGold.addColorStop(0, standing ? '#fff6dc' : '#f8eed8');
    nameGold.addColorStop(1, standing ? '#ecc373' : '#d9b877');
    g.fillStyle = nameGold;
    if (standing) {
      g.shadowColor = 'rgba(234, 190, 114, 0.45)';
      g.shadowBlur = 36;
    }
    drawTracked(g, name, width / 2, nameY, 34);
    g.shadowBlur = 0;

    g.fillStyle = goldGradient(g, width / 2 - 60, width / 2 + 60);
    g.fillRect(width / 2 - 60, nameY + 54, 120, 1);

    g.font = `400 22px ${serif}`;
    g.fillStyle = 'rgba(214, 180, 112, 0.92)';
    drawTracked(g, meta, width / 2, nameY + 114, 8);

    if (sealText) g.drawImage(makeSeal(240, sealText), width - 46 - 30 - 92, height - 46 - 30 - 92, 92, 92);
    return card;
  }

  function fileDate(date) {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('');
  }

  return { compose, fileDate };
})();
