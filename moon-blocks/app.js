const guide = document.querySelector('#guide');
const guideButton = document.querySelector('#open-guide');
guideButton.addEventListener('click', () => {
  clearTimeout(shakeSample?.timer);
  shakeSample = undefined;
  quietSince = null;
  readyToToss = false;
  guide.showModal();
});
guide.addEventListener('close', () => guideButton.focus());

const enableButton = document.querySelector('#enable-motion');
const castButton = document.querySelector('#cast');
const switchButton = document.querySelector('#switch-input');
const meterButton = document.querySelector('#open-meter');
const meter = document.querySelector('#motion-meter');
const meterStatus = document.querySelector('#meter-status');
const meterTests = [...meter.querySelectorAll('.meter-tests button')];
const motionStatus = document.querySelector('#motion-status');
const resultText = document.querySelector('#result');
const streakText = document.querySelector('#streak');
const announcement = document.querySelector('#announcement');

const motionAPI = window.DeviceMotionEvent;
const meterEnabled = new URLSearchParams(window.location.search).get('mode') === 'dev';
const probeDuration = 1800;
const restDuration = 150;
const sampleDuration = 85;
const standingOdds = 100_000; // Simulation setting, no universal measured rate is available.
const uint32Range = 2 ** 32;
// Observed counts in Table 3 of the 44th national science fair study.
// https://twsf.ntsec.gov.tw/activity/race-1/44/pdf/080407.pdf#page=10
const observed = [
  { count: 2818, name: '聖筊', description: '一平一凸', holy: true },
  { count: 1377, name: '笑筊', description: '兩平面', flat: true },
  { count: 1405, name: '陰筊', description: '兩凸面', flat: false },
];
const observedTotal = observed.reduce((total, outcome) => total + outcome.count, 0);
let inputMode = 'checking';
let prefersButton = false;
let probeTimer;
let quietSince = null;
let readyToToss = false;
let shakeSample;
let casting = false;
let streak = 0;
let measurement;
const launchScore = 400;
const clearScreenScore = 475;
const throwCalibration = [[0, 0], [125, 0.18], [175, 0.48], [clearScreenScore, 1]];

function calibratedStrength(score) {
  for (let index = 1; index < throwCalibration.length; index++) {
    const [upperScore, upperStrength] = throwCalibration[index];
    if (score <= upperScore) {
      const [lowerScore, lowerStrength] = throwCalibration[index - 1];
      const progress = (score - lowerScore) / (upperScore - lowerScore);
      return lowerStrength + (upperStrength - lowerStrength) * progress;
    }
  }
  return 1;
}

function tossForScore(score) {
  const t = Math.min(1, Math.max(0, (score - launchScore) / (clearScreenScore - launchScore)));
  return toss(calibratedStrength(score), t * t * (3 - 2 * t));
}

function finishMeasurement(cancelled = false) {
  if (!measurement) return;
  const { timer, peak, output } = measurement;
  clearTimeout(timer);
  measurement = undefined;
  meterTests.forEach(button => { button.disabled = false; });
  if (!cancelled) {
    output.textContent = peak ? `${Math.round(peak.score)} 分｜${Math.round(peak.rotation)}°/秒｜${peak.linear.toFixed(1)} m/s²` : '未收到感測資料';
    meterStatus.textContent = output.textContent;
  }
}

meterButton.addEventListener('click', () => {
  clearTimeout(shakeSample?.timer);
  shakeSample = undefined;
  quietSince = null;
  readyToToss = false;
  meterStatus.textContent = `飛出畫面的效果從 ${launchScore} 分開始，${clearScreenScore} 分會完全飛出。`;
  meter.showModal();
});
meter.addEventListener('close', () => {
  finishMeasurement(true);
  meterButton.focus();
});
for (const button of meterTests) {
  button.addEventListener('click', () => {
    meterTests.forEach(test => { test.disabled = true; });
    meterStatus.textContent = `正在測量${button.textContent}，請甩一次手機。`;
    measurement = { output: button.nextElementSibling, timer: setTimeout(finishMeasurement, 2500) };
  });
}

function setInput(mode, message) {
  inputMode = mode;
  document.body.dataset.input = mode;
  motionStatus.textContent = message;
  enableButton.hidden = mode !== 'permission';
  castButton.hidden = mode !== 'button';
  switchButton.hidden = mode !== 'motion' && !prefersButton;
  meterButton.hidden = !meterEnabled || mode !== 'motion';
  switchButton.textContent = prefersButton ? '改為甩動擲筊' : '改為點擊按鈕擲筊';
}

switchButton.addEventListener('click', () => {
  clearTimeout(shakeSample?.timer);
  shakeSample = undefined;
  quietSince = null;
  readyToToss = false;
  prefersButton = !prefersButton;
  if (prefersButton) {
    useButton('默念後，請點擊擲筊');
  } else {
    setInput('motion', '默念後，輕甩手機擲筊');
  }
});

function useButton(message = '無法取得動態感測，請點擊擲筊') {
  clearTimeout(probeTimer);
  setInput('button', message);
}

function startProbe() {
  clearTimeout(probeTimer);
  setInput('checking', '正在偵測動態感測');
  if (!document.hidden) probeTimer = setTimeout(useButton, probeDuration);
}

function watchMotion() {
  window.addEventListener('devicemotion', onMotion, { passive: true });
  startProbe();
}

enableButton.addEventListener('click', async () => {
  if (inputMode !== 'permission' || enableButton.disabled) return;
  enableButton.disabled = true;

  let permission;
  try {
    permission = await motionAPI.requestPermission();
  } catch {
    permission = 'denied';
  }

  if (permission === 'granted') {
    watchMotion();
  } else {
    useButton('未取得動態感測權限，請點擊擲筊');
    castButton.focus();
  }
});

function onMotion({ rotationRate, acceleration }) {
  if (prefersButton || !rotationRate || document.hidden) return;
  const rates = [rotationRate.alpha, rotationRate.beta, rotationRate.gamma];
  if (!rates.some(Number.isFinite)) return;

  if (inputMode !== 'motion') {
    clearTimeout(probeTimer);
    setInput('motion', '默念後，輕甩手機擲筊');
  }

  if (casting || guide.open) return;
  const now = performance.now();
  const rotation = Math.hypot(...rates.filter(Number.isFinite));
  const linear = acceleration ? Math.hypot(...[acceleration.x, acceleration.y, acceleration.z].filter(Number.isFinite)) : 0;
  const movement = Math.hypot(rotation / 280, linear / 14);
  if (meter.open) {
    const score = movement * 100;
    if (measurement && (!measurement.peak || score > measurement.peak.score)) {
      measurement.peak = { score, rotation, linear };
    }
    return;
  }

  // A twist can trigger on its own, while a flick can combine rotation and acceleration.
  const impulse = Math.max(rotation / 100, Math.min(rotation / 54, linear / 3.2));
  const strength = movement;
  if (shakeSample) {
    shakeSample.peak = Math.max(shakeSample.peak, strength);
    return;
  }

  // Rearm only after the phone settles, so a single shake counts once.
  if (rotation < 45 && linear < 3) {
    quietSince ??= now;
    if (now - quietSince >= restDuration) readyToToss = true;
    return;
  }

  quietSince = null;
  if (!readyToToss || impulse < 1) return;

  readyToToss = false;
  // The first sample can precede the strongest part of the flick.
  const timer = setTimeout(() => {
    const { peak } = shakeSample;
    shakeSample = undefined;
    void tossForScore(peak * 100);
  }, sampleDuration);
  shakeSample = { peak: strength, timer };
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) finishMeasurement(true);
  clearTimeout(shakeSample?.timer);
  shakeSample = undefined;
  quietSince = null;
  readyToToss = false;
  if (inputMode === 'checking' || inputMode === 'motion') startProbe();
});

castButton.addEventListener('click', () => {
  if (inputMode !== 'button' || casting) return;
  // Bias clicks toward gentler throws while allowing the occasional off-screen toss.
  void tossForScore(70 + 430 * Math.random() ** 2);
});

function randomBelow(limit) {
  const random = new Uint32Array(1);
  const cutoff = uint32Range - uint32Range % limit;
  // Discard the incomplete range so every value is equally likely.
  do {
    crypto.getRandomValues(random);
  } while (random[0] >= cutoff);
  return random[0] % limit;
}

function drawOutcome() {
  if (randomBelow(standingOdds) === 0) {
    const pose = randomBelow(8);
    return {
      name: '立筊', description: '一片直立',
      faces: [Boolean(pose & 1), Boolean(pose & 2)], standingIndex: pose >> 2,
    };
  }

  let roll = randomBelow(observedTotal);
  for (const outcome of observed) {
    if (roll < outcome.count) {
      const flat = outcome.holy ? randomBelow(2) === 0 : outcome.flat;
      return { ...outcome, faces: [flat, outcome.holy ? !flat : flat], standingIndex: -1 };
    }
    roll -= outcome.count;
  }
}

const shareButton = document.querySelector('#share');
const viewer = document.querySelector('#viewer');
const viewerImage = viewer.querySelector('img');
// Phones and tablets get the share sheet; desktops download the image.
const canShareFiles = (() => {
  if (!matchMedia('(pointer: coarse)').matches) return false;
  try {
    return Boolean(navigator.canShare?.({ files: [new File([new Blob(['x'])], 'x.png', { type: 'image/png' })] }));
  } catch {
    return false;
  }
})();
let card;
let sharing = false;

// Render the card as soon as the cups land, so a tap opens the share sheet while it still counts as a tap.
function prepareCard({ name, holy, standingIndex }) {
  const art = cupStage.snapshot();
  if (!art) return;
  const date = new Date();
  const blob = shareCard.compose({
    art, name, date,
    streak: holy ? streak : 0,
    standing: standingIndex >= 0,
  }).then(canvas => new Promise(resolve => canvas.toBlob(resolve, 'image/png')));
  card = { blob, fileName: `擲筊-${name}-${shareCard.fileDate(date)}.png` };
  blob.then(ready => { if (card?.blob === blob) card.ready = ready; }, () => {});
}

async function shareBlob(blob, fileName) {
  try {
    await navigator.share({ files: [new File([blob], fileName, { type: 'image/png' })] });
    return true;
  } catch (error) {
    // Closing the sheet is a choice; other failures (an expired tap, an in-app browser) fall back.
    return error?.name === 'AbortError';
  }
}

function downloadBlob(blob, fileName) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}

function showViewer(blob) {
  if (viewerImage.src) URL.revokeObjectURL(viewerImage.src);
  viewerImage.src = URL.createObjectURL(blob);
  viewer.hidden = false;
  requestAnimationFrame(() => viewer.classList.add('open'));
}

viewer.addEventListener('click', () => {
  viewer.classList.remove('open');
  setTimeout(() => { viewer.hidden = true; }, 400);
});

shareButton.addEventListener('click', async () => {
  if (!card || sharing || casting) return;
  const { ready, blob, fileName } = card;
  sharing = true;
  shareButton.disabled = true;
  try {
    const image = ready ?? await blob;
    if (!image) return;
    if (!canShareFiles) {
      downloadBlob(image, fileName);
    } else if (!(await shareBlob(image, fileName))) {
      showViewer(image);
    }
  } finally {
    sharing = false;
    shareButton.disabled = casting;
  }
});

async function toss(strength, exitHeight) {
  if (casting || sharing || !viewer.hidden || guide.open || meter.open) return;
  casting = true;
  card = undefined;
  shareButton.disabled = true;
  readyToToss = false;
  quietSince = null;
  castButton.disabled = true;
  castButton.textContent = '擲筊中';
  announcement.textContent = '';
  resultText.textContent = '擲筊中';
  resultText.classList.remove('standing');

  const outcome = drawOutcome();
  const { name, description, holy, faces, standingIndex } = outcome;
  await cupStage.toss(faces, strength, standingIndex, exitHeight);

  const standing = standingIndex >= 0;
  if (!standing) streak = holy ? streak + 1 : 0;
  resultText.classList.toggle('standing', standing);
  resultText.textContent = name;
  streakText.textContent = streak;
  announcement.textContent = `${name}，${description}。連續聖筊 ${streak} 次。`;
  castButton.textContent = '再擲一次';
  castButton.disabled = false;
  casting = false;
  prepareCard(outcome);
  shareButton.classList.add('ready');
  shareButton.disabled = false;
}

if (!window.isSecureContext || !motionAPI) {
  useButton();
} else if (typeof motionAPI.requestPermission === 'function') {
  setInput('permission', '允許動態感測後即可輕甩手機擲筊');
} else {
  watchMotion();
}
