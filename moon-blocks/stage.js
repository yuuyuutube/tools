const cupStage = (() => {
  const canvas = document.querySelector('#cups');
  const screenContext = canvas.getContext('2d');
  // Swapped briefly while a share snapshot is painted.
  let context = screenContext;
  const width = 640;
  const height = 560;
  const stage = canvas.parentElement;
  const turn = Math.PI * 2;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  if (!context) return { toss: async () => {}, snapshot: () => null };

  const paintCups = createCupModel(context, width, height);
  const grip = { x: 320, y: 309, angle: -0.32, lift: 47, support: 0, upright: 0 };
  const held = [{ ...grip, roll: 0 }, { ...grip, roll: Math.PI }];
  let cups = held;
  let restingStanding = -1;
  let headroom = 0;
  let goldBurst;
  let restFrame;
  let rocking;
  let emberSprite;
  let snapshotCanvas;
  let paintSnapshot;

  function gradient(x, y, radius, stops) {
    const fill = context.createRadialGradient(x, y, 0, x, y, radius);
    for (const [stop, color] of stops) fill.addColorStop(stop, color);
    return fill;
  }

  function pool(x, y, rx, ry, stops, rotation = 0) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.scale(rx, ry);
    context.fillStyle = gradient(0, 0, 1, stops);
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }

  function drawTable() {
    pool(318, 315, 317, 201, [[0, '#2b2017'], [0.52, '#1b1510'], [1, 'rgba(9, 8, 7, 0)']]);
    pool(301, 267, 221, 120, [[0, 'rgba(199, 141, 80, 0.12)'], [1, 'rgba(199, 141, 80, 0)']]);

    const rim = context.createLinearGradient(140, 150, 485, 430);
    rim.addColorStop(0, 'rgba(197, 152, 96, 0.05)');
    rim.addColorStop(0.58, 'rgba(197, 152, 96, 0.18)');
    rim.addColorStop(1, 'rgba(197, 152, 96, 0)');
    context.strokeStyle = rim;
    context.lineWidth = 0.85;
    for (const inset of [0, 7]) {
      context.beginPath();
      context.ellipse(320, 313, 275 - inset, 154 - inset, 0, 0, turn);
      context.stroke();
    }
  }

  function drawShadow({ x, y, angle, roll, lift, upright }, index = 0) {
    const handed = index === 0 ? 1 : -1;
    const center = 51 * handed * Math.cos(roll) - 17 * Math.sin(roll);
    const projectedAngle = Math.atan2(0.79 * Math.sin(angle), Math.cos(angle));
    const darkness = Math.max(0.22, 0.77 - lift / 170);
    pool(x + Math.sin(angle) * center + 9, y - Math.cos(angle) * center * 0.79 + 11,
      112 + lift * 0.16, 40 + lift * 0.12 - upright * 21, [
      [0, `rgba(0, 0, 0, ${darkness})`],
      [1, 'rgba(0, 0, 0, 0)'],
    ], projectedAngle);
  }

  function draw(poses = cups, now = performance.now()) {
    const verticalScale = canvas.height / (height + headroom);
    context.setTransform(canvas.width / width, 0, 0, verticalScale, 0, headroom * verticalScale);
    context.clearRect(0, -headroom, width, height + headroom);
    drawTable();

    if (poses === held) drawShadow(held[0]);
    else poses.forEach(drawShadow);
    if (goldBurst) {
      const { x, y, quiet, start } = goldBurst;
      const age = Math.max(0, (now - start) / 1000);
      const glow = (quiet ? 0.28 : 0.66) * Math.exp(-age * (quiet ? 2.5 : 2.1));
      pool(x, y - 8, 158, 82, [
        [0, `rgba(255, 191, 87, ${glow})`],
        [0.42, `rgba(255, 143, 44, ${glow * 0.36})`],
        [1, 'rgba(255, 143, 44, 0)'],
      ]);
    }
    paintCups(poses, headroom);
    if (goldBurst?.embers.length) drawGoldEmbers((now - goldBurst.start) / 1000);
  }

  function makeEmberSprite() {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 32;
    const brush = sprite.getContext('2d');
    const glow = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, '#fff5cc');
    glow.addColorStop(0.24, '#ffe095');
    glow.addColorStop(0.52, 'rgba(252, 162, 48, 0.58)');
    glow.addColorStop(1, 'rgba(246, 125, 23, 0)');
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 32, 32);
    return sprite;
  }

  function drawGoldEmbers(age) {
    context.save();
    context.globalCompositeOperation = 'lighter';
    for (const ember of goldBurst.embers) {
      const { dx, dy, offset, speed, lift, life, size, phase } = ember;
      const time = Math.max(0, age - offset);
      const rise = time * (lift - 57 * time);
      if (!time || time >= life || rise < 0) continue;

      const distance = 11 + speed * (1 - Math.exp(-1.8 * time));
      const x = goldBurst.x + dx * distance;
      const y = goldBurst.y + dy * distance * 0.51 - rise;
      const fade = (1 - time / life) ** 1.4;
      const shimmer = 0.78 + 0.22 * Math.sin(24 * time + phase);
      const radius = size * (0.52 + 0.48 * fade);
      context.globalAlpha = fade * shimmer * Math.min(1, time * 42);
      context.drawImage(emberSprite, x - radius, y - radius, 2 * radius, 2 * radius);
    }
    context.restore();
  }

  // A cup lying flat side up rests on its curved back, so it rocks for a moment before it stops.
  function rockingFor(landed, strength, standingIndex) {
    const motions = landed.map((cup, index) => {
      if (index === standingIndex || Math.cos(cup.roll) > -0.5) return null;
      const amplitude = (0.1 + 0.11 * strength) * (0.75 + 0.5 * Math.random());
      return {
        amplitude: Math.random() < 0.5 ? -amplitude : amplitude,
        frequency: 2.1 + 0.7 * Math.random(),
        damping: 2.3 + 0.9 * Math.random(),
        drift: (Math.random() * 2 - 1) * 0.05,
      };
    });
    return motions.some(Boolean) ? { motions, start: performance.now(), duration: 1900 } : undefined;
  }

  function restingPoses(now) {
    if (!rocking) return cups;
    const time = (now - rocking.start) / 1000;
    const ending = Math.max(0, 1 - time * 1000 / rocking.duration);
    return cups.map((cup, index) => {
      const motion = rocking.motions[index];
      if (!motion || !ending) return cup;
      const decay = Math.exp(-motion.damping * time) * ending;
      const sway = Math.sin(turn * motion.frequency * time);
      return {
        ...cup,
        roll: cup.roll + motion.amplitude * decay * sway,
        angle: cup.angle + motion.drift * decay * Math.sin(Math.PI * motion.frequency * time),
      };
    });
  }

  function settle(landed, standingIndex, rock) {
    cups = landed;
    restingStanding = standingIndex;
    rocking = rock;
    if (standingIndex >= 0) {
      const { x, y } = landed[standingIndex];
      const quiet = reducedMotion.matches;
      const count = canvas.clientWidth < 480 ? 108 : 166;
      const embers = quiet ? [] : Array.from({ length: count }, () => {
        const angle = Math.random() * turn;
        return {
          dx: Math.cos(angle), dy: Math.sin(angle),
          offset: Math.random() * 0.17,
          speed: 25 + Math.random() ** 0.6 * 132,
          lift: 52 + Math.random() * 166,
          life: 0.68 + Math.random() * 1.69,
          size: 1.2 + Math.random() ** 2 * 4.6,
          phase: Math.random() * turn,
        };
      });
      if (embers.length) emberSprite ??= makeEmberSprite();
      goldBurst = { x, y, quiet, embers, start: performance.now(), duration: quiet ? 1350 : 2550 };
    }
    function frame(now) {
      if (goldBurst && now - goldBurst.start >= goldBurst.duration) goldBurst = undefined;
      if (rocking && now - rocking.start >= rocking.duration) rocking = undefined;
      draw(restingPoses(now), now);
      if (goldBurst || rocking) restFrame = requestAnimationFrame(frame);
    }
    frame(performance.now());
  }

  // Paints the settled cups, without motion, onto a canvas of their own for the share card.
  function snapshot(scale = 2) {
    if (cups === held) return null;
    if (!snapshotCanvas) {
      snapshotCanvas = document.createElement('canvas');
      snapshotCanvas.width = width * scale;
      snapshotCanvas.height = height * scale;
      paintSnapshot = createCupModel(snapshotCanvas.getContext('2d'), width, height);
    }
    const brush = snapshotCanvas.getContext('2d');
    context = brush;
    try {
      brush.setTransform(snapshotCanvas.width / width, 0, 0, snapshotCanvas.height / height, 0, 0);
      brush.clearRect(0, 0, width, height);
      drawTable();
      cups.forEach(drawShadow);
      if (restingStanding >= 0) {
        const { x, y } = cups[restingStanding];
        pool(x, y - 8, 158, 82, [
          [0, 'rgba(255, 191, 87, 0.3)'],
          [0.42, 'rgba(255, 143, 44, 0.11)'],
          [1, 'rgba(255, 143, 44, 0)'],
        ]);
      }
      paintSnapshot(cups);
    } finally {
      context = screenContext;
    }
    const copy = document.createElement('canvas');
    copy.width = snapshotCanvas.width;
    copy.height = snapshotCanvas.height;
    copy.getContext('2d').drawImage(snapshotCanvas, 0, 0);
    return copy;
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    const extra = Math.max(0, rect.top);
    headroom = extra * width / Math.max(1, rect.width);
    canvas.style.height = `${rect.height + extra}px`;
    canvas.width = Math.max(1, Math.round(rect.width * scale));
    canvas.height = Math.max(1, Math.round((rect.height + extra) * scale));
    draw();
  }

  new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);
  resize();

  function landingPoses(faces, strength, standingIndex) {
    const bearing = Math.random() * turn;
    const radius = 112 + 8 * strength + 7 * Math.random();
    const offsetX = Math.cos(bearing) * radius;
    const offsetY = Math.sin(bearing) * radius;
    const centerX = 320 + (Math.random() * 2 - 1) * 51;
    const centerY = 323 + (Math.random() * 2 - 1) * Math.min(32, 127 - Math.abs(offsetY));

    return faces.map((flat, index) => {
      const side = index === 0 ? -1 : 1;
      const upright = index === standingIndex ? 1 : 0;
      const yaw = Math.random();
      let angle = (yaw - 0.5) * turn;
      if (upright) {
        angle = Math.PI + (yaw - 0.5) * 0.75;
      }
      // An upright cup rests on both horns, with the curved back lifted off the floor.
      const roll = upright ? -side * Math.PI / 2 : flat ? Math.PI : 0;
      return {
        x: centerX + side * offsetX,
        y: centerY + side * offsetY,
        angle,
        roll,
        upright,
        lift: 0,
        support: 1,
      };
    });
  }

  function gatheringPoses(progress) {
    const ease = progress * progress * (3 - 2 * progress);
    return cups.map((cup, index) => {
      const end = held[index];
      const delta = end.angle - cup.angle;
      const angle = cup.angle + Math.atan2(Math.sin(delta), Math.cos(delta)) * ease;
      const rollDelta = end.roll - cup.roll;
      const roll = cup.roll + Math.atan2(Math.sin(rollDelta), Math.cos(rollDelta)) * ease;
      return {
        x: cup.x + (end.x - cup.x) * ease,
        y: cup.y + (end.y - cup.y) * ease,
        angle,
        roll,
        support: 1 - ease,
        lift: end.lift * ease,
        upright: cup.upright * (1 - ease),
      };
    });
  }

  function toss(faces, strength, standingIndex = -1, exitHeight = 0) {
    cancelAnimationFrame(restFrame);
    goldBurst = undefined;
    // Gather from where the cups are drawn now, even mid-rock.
    cups = restingPoses(performance.now());
    rocking = undefined;
    const landed = landingPoses(faces, strength, standingIndex);

    if (reducedMotion.matches) {
      settle(landed, standingIndex);
      return Promise.resolve();
    }

    resize();
    const gatherDuration = cups === held ? 0 : 190;
    const flightDuration = 290 + 810 * strength;
    const reboundDuration = 95 + 610 * strength;
    const duration = flightDuration + reboundDuration;
    const spread = 6 + 66 * strength;
    const throwHeight = 12 + 128 * strength + (headroom + 330) * exitHeight;
    const start = performance.now();
    return new Promise(resolve => {
      function frame(now) {
        const elapsed = now - start - gatherDuration;
        if (gatherDuration && elapsed < 0) {
          const progress = Math.min(1, Math.max(0, (now - start) / 150));
          draw(progress === 1 ? held : gatheringPoses(progress));
          requestAnimationFrame(frame);
          return;
        }

        const tossTime = Math.min(duration, Math.max(0, elapsed));
        const flight = Math.min(tossTime / flightDuration, 1);
        const bounce = Math.max(0, (tossTime - flightDuration) / reboundDuration);
        const arc = 4 * flight * (1 - flight);
        const rock = Math.sin(3 * turn * bounce) * (1 - bounce) * (0.08 + 0.27 * strength);

        const poses = held.map((cup, index) => {
          const end = landed[index];
          const direction = index === 0 ? -1 : 1;
          const dx = end.x - cup.x;
          const dy = end.y - cup.y;
          const travel = Math.hypot(dx, dy);
          const apex = throwHeight + index * 12 * strength;
          const rotation = Math.max(0, (flight - 0.09) / 0.91);
          const roll = cup.roll + (end.roll - cup.roll) * rotation;
          const tumble = direction * strength * turn * Math.sin(Math.PI * rotation) * (1.3 + 1.4 * strength);
          const release = (4 + 9 * strength) * Math.sin(Math.PI * Math.min(1, flight / 0.24));
          const bounceHeight = end.upright ? 2 + 16 * strength : 3 + 74 * strength ** 2;
          let rebound = 0;
          let start = 0;
          for (const [length, amplitude] of [[0.46, 1], [0.27, 0.44], [0.17, 0.18], [0.10, 0.07]]) {
            const hop = (bounce - start) / length;
            if (hop >= 0 && hop <= 1) {
              rebound = 4 * hop * (1 - hop) * amplitude ** (2.7 - 1.7 * strength);
              break;
            }
            start += length;
          }
          return {
            x: cup.x + dx * flight + dx / travel * spread * arc,
            y: cup.y + dy * flight,
            angle: cup.angle + (end.angle - cup.angle) * flight + direction * (arc * strength * turn + rock),
            roll: roll + tumble + direction * rock * 0.45,
            lift: cup.lift * (1 - flight) + arc * apex + rebound * bounceHeight - direction * release,
            support: Math.min(1, flight * 3),
            upright: end.upright * flight ** 5,
          };
        });
        draw(poses);

        if (tossTime < duration) {
          requestAnimationFrame(frame);
        } else {
          settle(landed, standingIndex, rockingFor(landed, strength, standingIndex));
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });
  }

  return { toss, snapshot };
})();
