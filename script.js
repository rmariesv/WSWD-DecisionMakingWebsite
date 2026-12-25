'use strict';

/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id);
const $$ = selector => document.querySelectorAll(selector);
const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const randomInt = n => Math.floor(Math.random() * n);
const sum = numbers => numbers.reduce((total, n) => total + n, 0);
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = '#382634';

/** Restarts a CSS animation. */
function replay(element, className) {
  element.classList.remove(className);
  element.getBoundingClientRect(); // force a reflow
  element.classList.add(className);
}

/** Locks a page's controls during its animation. Re-render afterwards to restore limits. */
function setLocked(pageId, locked) {
  $(pageId)
    .querySelectorAll('.panel button, .panel input, .stage > .go')
    .forEach(control => (control.disabled = locked));
}

/* ---------- Pixel drawing ---------- */
const rect = (x, y, w, h, fill, attrs = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${attrs}/>`;

const label = (x, y, size, fill, text, attrs = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" style="fill:${fill}" ${attrs}>${text}</text>`;

/** Fills an area with square pixels. A falsy color leaves a gap. */
function grid(x0, y0, x1, y1, size, colorAt) {
  let svg = '';
  for (let y = y0; y < y1; y += size) {
    // Merge neighbouring pixels of one color into a single rect, so there is far less to repaint.
    let run;
    let start = x0;
    for (let x = x0; ; x += size) {
      const color = x < x1 ? colorAt(x + size / 2, y + size / 2) : null;
      if (color !== run) {
        if (run) svg += rect(start, y, x - start, size, run);
        run = color;
        start = x;
      }
      if (x >= x1) break;
    }
  }
  return svg;
}

/** Pixel circle. colorAt gets offsets from the center and the distance. */
const disc = (cx, cy, r, size, colorAt) =>
  grid(cx - r, cy - r, cx + r, cy + r, size, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    return d <= r && colorAt(x - cx, y - cy, d);
  });

/** Clockwise degrees from 12 o'clock. */
const clockAngle = (x, y) => (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;

/* ---------- Navigation ---------- */
const PAGES = [
  { hash: '#home', id: 'home', name: 'Home' },
  { hash: '#wheel', id: 'wheel', name: 'Wheel' },
  { hash: '#coin', id: 'coinPage', name: 'Coin' },
  { hash: '#dice', id: 'dicePage', name: 'Dice' },
  { hash: '#pros-cons', id: 'proscons', name: 'Pros & Cons' },
];

const navLinks = PAGES.map(({ hash, name }) => make('a', { href: hash, textContent: name }));
$('nav').append(...navLinks);

function route() {
  const current = PAGES.find(page => page.hash === location.hash) ?? PAGES[0];
  PAGES.forEach((page, i) => {
    $(page.id).hidden = page !== current;
    if (page === current) navLinks[i].setAttribute('aria-current', 'page');
    else navLinks[i].removeAttribute('aria-current');
  });
  scrollTo({ top: 0, behavior: 'instant' });
}

addEventListener('hashchange', route);
route();
$('explore').onclick = () => $('tools').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });

/* ---------- Home ---------- */
// [title, description, color, 9x9 icon], in the same order as PAGES.slice(1)
const CARDS = [
  ['Spin the Wheel', 'Pick from a list of possibilities.', '#f8d5dd',
    '001111100010010010100010001100010001111111111100010001100010001010010010001111100'],
  ['Flip a Coin', 'Settle a two-way choice in one toss.', '#fdf0cf',
    '001111100011000110110010011100111001100010001100010001110111011011000110001111100'],
  ['Roll the Dice', 'Put a number to your next move.', '#fde0c8',
    '111111111100000001101000001100000001100010001100000001100000101100000001111111111'],
  ['Weigh Pros & Cons', 'See which side carries more weight.', '#f4d6d4',
    '000010000111111111100010001101010101101010101111010111000010000000010000001111100'],
];

CARDS.forEach(([title, text, color, bitmap], i) => {
  const { hash } = PAGES[i + 1];
  const pixels = [...bitmap]
    .map((bit, p) => (bit === '1' ? rect(p % 9, Math.floor(p / 9), 1, 1, INK) : ''))
    .join('');
  const icon = `<svg viewBox="0 0 9 9">${pixels}</svg>`;

  $('cards').append(make('a', {
    href: hash,
    innerHTML: `<i style="background:${color}">${icon}</i><h3>${title}</h3><p>${text}</p>`,
  }));

  const shortcut = make('a', { href: hash, title, ariaLabel: title, innerHTML: icon });
  shortcut.style.background = color;
  $('shortcuts').append(shortcut);
});

function drawHeroArt() {
  const colors = ['#EA9DAE', '#F99256', '#FBDE9C', '#C74E51'];
  const shadow = disc(310, 210, 150, 10, () => '#38263433');
  const wheel = disc(300, 200, 150, 10, (x, y, d) =>
    d > 138 ? INK : colors[Math.floor(clockAngle(x, y) / 90)]);
  const hub = rect(240, 140, 120, 120, INK) + label(300, 232, 96, '#fff', '?');
  const pointer = [60, 40, 20].map((w, i) => rect(300 - w / 2, 30 + i * 10, w, 10, INK)).join('');
  const coin = disc(470, 110, 60, 10, (x, y, d) =>
    d > 48 || Math.abs(x) + Math.abs(y) < 30 ? INK : '#FBDE9C');
  const die = rect(90, 240, 110, 110, INK) + rect(100, 250, 90, 90, '#fff8ec')
    + times(3, i => rect(110 + i * 30, 260 + i * 30, 10, 10, '#C74E51')).join('');

  $('art').innerHTML =
    `${shadow}<g class="spin">${wheel}</g>${hub}${pointer}<g class="bob">${coin}</g><g class="bob">${die}</g>`;
}

/* ---------- Popups and confetti ---------- */
const PALETTE = ['#EA9DAE', '#FBDE9C', '#F99256', '#d9777a', '#f6c6d0', '#fcc7a8'];

function confetti(origin) {
  if (reducedMotion || !origin.offsetParent) return; // skip if the person left this page
  const box = origin.getBoundingClientRect();
  times(28, i => {
    const bit = make('i', { className: 'bit' });
    bit.style.cssText = `left:${box.x + box.width / 2}px;top:${box.y}px;background:${PALETTE[i % 6]}`;
    document.body.append(bit);
    const end = `translate(${randomInt(300) - 150}px, ${randomInt(220) - 160}px) rotate(${randomInt(360)}deg)`;
    bit.animate(
      [{ transform: 'none', opacity: 1 }, { transform: end, opacity: 0 }],
      { duration: 1100 + randomInt(600), easing: 'cubic-bezier(.15, .7, .4, 1)' },
    ).onfinish = () => bit.remove();
  });
}

/** Result popup for one tool. "Go Again" clicks the tool's main button. */
function createPopup(button, result, ...extras) {
  const root = make('div', { className: 'win', hidden: true });
  let closeTimer;

  const hide = () => {
    clearTimeout(closeTimer);
    root.hidden = true;
  };
  const again = make('button', { className: 'first', textContent: 'Go Again', onclick: () => button.click() });
  const close = make('button', {
    className: 'quiet',
    textContent: 'Close',
    onclick: () => {
      root.classList.add('closing');
      closeTimer = setTimeout(() => { hide(); button.focus(); }, reducedMotion ? 0 : 200);
    },
  });

  root.setAttribute('role', 'status');
  root.append(make('div', { className: 'win-label', textContent: 'What Next?' }), again, ...extras, close);
  button.parentNode.append(root);

  return {
    hide,
    show() {
      clearTimeout(closeTimer);
      replay(result, 'pop');
      result.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
      root.classList.remove('closing');
      root.hidden = false;
      replay(root, 'pop');
      again.focus({ preventScroll: true });
    },
  };
}

/* ---------- Wheel ---------- */
function initWheel() {
  const MIN = 2;
  const MAX = 12;
  const options = ['Pizza', 'Tacos', 'Sushi', 'Burgers', 'Pasta', 'Thai'];
  const respin = $('again');
  const popup = createPopup($('spin'), $('wheelResult'), respin);
  let rotation = 0;
  let winner = 0;

  // Keeps the first and last slices from sharing a color.
  const color = i => PALETTE[i === options.length - 1 && options.length % 6 === 1 ? 3 : i % 6];

  function drawFrame() {
    const bulbs = times(24, i => {
      const a = i * Math.PI / 12 + .13;
      return rect(196 + 180 * Math.sin(a), 196 - 180 * Math.cos(a), 8, 8, '#fbde9c',
        `class="bulb${i % 2 ? ' alt' : ''}"`);
    }).join('');
    const rim = disc(200, 200, 192, 8, (x, y, d) => (d > 184 ? INK : d > 168 ? '#4a161d' : d > 160 && '#e9b44c'));
    const hub = disc(200, 200, 48, 8, (x, y, d) => (d > 38 ? '#e9b44c' : '#4a161d'))
      + label(200, 206, 18, '#fbde9c', 'SPIN');
    const pointer = [48, 40, 32, 24, 16, 8]
      .map((w, i) => rect(200 - w / 2, 8 + i * 8, w, 8, i ? '#e9b44c' : INK))
      .join('');
    $('wheelSvg').innerHTML = `${rim}${bulbs}<g id="wheelG"></g>${hub}${pointer}`;
  }

  function drawSlices() {
    const n = options.length;
    const step = 360 / n;
    const slices = disc(200, 200, 164, 8, (x, y) =>
      color(Math.floor(((clockAngle(x, y) + step / 2) % 360) / step)));
    const names = times(n, i =>
      label(308, 205, n > 8 ? 13 : 17, INK, '', `transform="rotate(${i * step - 90} 200 200)"`)).join('');

    $('wheelG').innerHTML = slices + names;
    // textContent keeps typed text from being parsed as HTML.
    $('wheelG').querySelectorAll('text').forEach((node, i) => {
      const name = options[i];
      node.textContent = name.length > 11 ? `${name.slice(0, 10)}…` : name;
    });
    respin.hidden = true;
    popup.hide();
  }

  function render() {
    const rows = options.map((name, i) => {
      const row = make('div', { className: 'row' });
      const dot = make('span', { className: 'dot' });
      const input = make('input', { value: name, ariaLabel: `Option ${i + 1}` });
      const remove = make('button', { textContent: '×', ariaLabel: 'Remove option', disabled: options.length <= MIN });
      dot.style.background = color(i);
      input.oninput = () => { options[i] = input.value; drawSlices(); };
      remove.onclick = () => { options.splice(i, 1); render(); };
      row.append(dot, input, remove);
      return row;
    });
    $('options').replaceChildren(...rows);
    $('addOpt').disabled = options.length >= MAX;
    drawSlices();
  }

  function spin() {
    winner = randomInt(options.length);
    // Five full turns, plus whatever puts the winner under the pointer.
    rotation += 1800 + (360 - winner * 360 / options.length - rotation % 360 + 360) % 360;

    setLocked('wheel', true);
    popup.hide();
    $('wheelResult').textContent = '';
    $('wheelG').style.transform = `rotate(${rotation}deg)`;

    setTimeout(() => {
      setLocked('wheel', false);
      render();
      $('wheelResult').textContent = options[winner] || `Option ${winner + 1}`;
      respin.hidden = options.length <= MIN;
      popup.show();
      confetti($('wheelResult'));
    }, 3600);
  }

  drawFrame();
  render();
  $('spin').onclick = spin;
  respin.onclick = () => { options.splice(winner, 1); render(); spin(); };
  $('addOpt').onclick = () => {
    options.push('New Option');
    render();
    $('options').lastChild.querySelector('input').select();
  };
}

/* ---------- Coin ---------- */
function initCoin() {
  const DARK = '#7a4612';
  const popup = createPopup($('flip'), $('coinSide'));

  const face = disc(200, 200, 152, 8, (x, y, d) =>
    d > 144 ? INK : d > 128 ? '#a86a1f' : d > 112 ? '#fbde9c' : '#e9b44c');
  const snap = v => Math.round(v / 8) * 8 - 8;
  const rays = times(8, i => {
    const a = i * Math.PI / 4;
    return rect(snap(200 + 54 * Math.sin(a)), snap(178 - 54 * Math.cos(a)), 16, 16, DARK);
  }).join('');
  const sun = disc(200, 178, 32, 8, () => DARK) + rays;
  const moon = disc(200, 178, 56, 8, (x, y) => Math.hypot(x - 28, y + 12) > 44 && DARK);

  $('coin').innerHTML = `${face}<g class="sun">${sun}</g><g class="moon">${moon}</g>`
    + label(200, 282, 26, DARK, 'FLIP ME', 'id="coinFace"');

  $('flip').onclick = () => {
    const isHeads = randomInt(2) === 0;
    const side = isHeads ? 'Heads' : 'Tails';
    setLocked('coinPage', true);
    popup.hide();
    replay($('coin'), 'flip');
    $('coinSide').textContent = '';

    setTimeout(() => {
      setLocked('coinPage', false);
      $('coin').classList.toggle('tails', !isHeads);
      $('coinFace').textContent = side;
      // Announce the person's choice for this side, or the side if left blank.
      $('coinSide').textContent = $(side.toLowerCase()).value.trim() || side;
      popup.show();
    }, 1000);
  };
}

/* ---------- Dice ---------- */
const PIPS = { // cells of a 3x3 grid, numbered 1-9
  1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9],
};
// Non-cube dice: the facets (front face first, as 'x,y' points) and where the number sits.
const SHAPES = {
  4: { at: [48, 76], faces: ['60,6 72,104 6,104', '60,6 114,104 72,104'] },
  8: { at: [60, 52], faces: ['60,4 96,72 24,72', '60,4 24,72 8,60', '60,4 112,60 96,72',
    '24,72 96,72 60,116', '8,60 24,72 60,116', '112,60 60,116 96,72'] },
  10: { at: [60, 52], faces: ['60,4 88,66 60,80 32,66', '60,4 32,66 6,52', '60,4 114,52 88,66',
    '6,52 32,66 60,80 60,116', '114,52 88,66 60,80 60,116'] },
  12: { at: [60, 60], faces: ['60,30 89,51 78,85 42,85 31,51', '60,30 60,4 93,14 113,42 89,51',
    '89,51 113,42 113,78 93,106 78,85', '78,85 93,106 60,116 27,106 42,85',
    '42,85 27,106 7,78 7,42 31,51', '31,51 7,42 27,14 60,4 60,30'] },
  20: { at: [60, 66], faces: ['60,28 92,83 28,83', '60,4 109,32 60,28', '60,28 109,32 92,83',
    '109,32 109,88 92,83', '92,83 109,88 60,116', '28,83 92,83 60,116', '11,88 28,83 60,116',
    '11,32 28,83 11,88', '11,32 60,28 28,83', '60,4 60,28 11,32'] },
};

/** Point-in-polygon test (ray casting). */
const inside = (x, y, points) => points.reduce((hit, [ax, ay], i) => {
  const [bx, by] = points[(i + 1) % points.length];
  const crosses = (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax;
  return crosses ? !hit : hit;
}, false);

const isInterior = (x, y, step, points) =>
  [[step, 0], [-step, 0], [0, step], [0, -step]].every(([dx, dy]) => inside(x + dx, y + dy, points));

/** Isometric d6 with the rolled value on top. */
function cubeSvg(value) {
  const top = [[60, 3], [111, 31], [60, 59], [9, 31]];
  const left = [[9, 31], [60, 59], [60, 117], [9, 89]];
  const outline = [[60, 3], [111, 31], [111, 89], [60, 117], [9, 89], [9, 31]];
  const [leftValue, rightValue] = [[3, 5], [6, 3], [2, 6], [6, 5], [1, 3], [5, 4]][value - 1];

  const body = grid(0, 0, 120, 120, 3, (x, y) => {
    if (!inside(x, y, outline)) return;
    if (!isInterior(x, y, 3, outline)) return '#222';
    const seam = (Math.abs(x - 60) < 3 && y > 59)
      || (y < 62 && Math.abs(y - 59 + Math.abs(x - 60) * 28 / 51) < 3);
    if (seam) return '#b9ae9f';
    if (inside(x, y, top)) return '#fbf8f0';
    return inside(x, y, left) ? '#f1ebe0' : '#d6cdc0';
  });

  // Pips on a skewed face, given its origin and two edge vectors.
  const pips = (n, [ox, oy], [ax, ay], [bx, by], w, h) => PIPS[n].map(cell => {
    const u = .25 + .25 * ((cell - 1) % 3);
    const v = .24 + .25 * Math.floor((cell - 1) / 3);
    const x = Math.round((ox + ax * u + bx * v) / 3) * 3;
    const y = Math.round((oy + ay * u + by * v) / 3) * 3;
    return rect(x - w / 2, y - h / 2 + 3, w, h - 6, '#222') + rect(x - w / 2 + 3, y - h / 2, w - 6, h, '#222');
  }).join('');

  return `<svg viewBox="0 0 120 120">${body}`
    + pips(value, [9, 31], [51, -28], [51, 28], 15, 12)
    + pips(leftValue, [9, 31], [51, 28], [0, 58], 12, 12)
    + pips(rightValue, [60, 59], [51, -28], [0, 58], 12, 12)
    + '</svg>';
}

/** Flat die with the value printed in the middle. */
function flatSvg(sides, value) {
  const { at: [cx, cy], faces } = SHAPES[sides];
  const polygons = faces.map(face => face.split(' ').map(point => point.split(',').map(Number)));
  const faceAt = (x, y) => polygons.findIndex(points => inside(x, y, points));
  const body = grid(0, 0, 120, 120, 3, (x, y) => {
    const face = faceAt(x, y);
    const around = [faceAt(x + 3, y), faceAt(x - 3, y), faceAt(x, y + 3), faceAt(x, y - 3)];
    if (face < 0) return around.filter(n => n >= 0).length > 1 && '#b9ae9f'; // fill cracks
    if (around.includes(-1)) return '#222';
    if (around.some(n => n !== face)) return '#b9ae9f';
    return face === 0 ? '#fbf8f0' : face % 2 ? '#e6ded0' : '#d3c9b8';
  });
  const top = value || sides;
  // Every other visible face gets its own number, counting on from the front one.
  const others = polygons.slice(1).map((points, i) => {
    const [x, y] = [0, 1].map(axis => sum(points.map(point => point[axis])) / points.length);
    return label(x, y + 4, sides > 10 ? 10 : 12, '#5a4356', (top + i) % sides + 1);
  }).join('');
  return `<svg viewBox="0 0 120 120">${body}${others}${label(cx, cy + 8, 22, '#222', top)}</svg>`;
}

function initDice() {
  const popup = createPopup($('roll'), $('total'));
  let count = 2;
  let sides = 6;
  let rolls = [];

  const sideButtons = [4, 6, 8, 10, 12, 20].map(n => {
    const button = make('button', { textContent: `D${n}`, onclick: () => { sides = n; reset(); } });
    button.dataset.sides = n;
    return button;
  });
  $('sides').append(...sideButtons);

  function render() {
    $('dice').replaceChildren(...times(count, i => {
      const value = rolls[i];
      const die = make('div', {
        className: i % 2 ? 'die alt' : 'die',
        innerHTML: sides === 6 ? cubeSvg(value || 1) : flatSvg(sides, value),
        ariaLabel: value ? `Die showing ${value}` : 'Die not rolled',
      });
      die.setAttribute('role', 'img');
      return die;
    }));
    $('count').textContent = count;
    $('less').disabled = count <= 1;
    $('more').disabled = count >= 6;
    $('range').textContent =
      `With ${count} ${sides}-sided ${count > 1 ? 'dice' : 'die'}, totals can range from ${count} to ${count * sides}.`;
    sideButtons.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.sides) === sides));
  }

  function reset() {
    rolls = [];
    $('total').textContent = '–';
    $('lastRoll').textContent = 'No Rolls Yet';
    popup.hide();
    render();
  }

  $('less').onclick = () => { count--; reset(); };
  $('more').onclick = () => { count++; reset(); };
  $('roll').onclick = () => {
    setLocked('dicePage', true);
    popup.hide();
    [...$('dice').children].forEach(die => replay(die, 'roll'));

    setTimeout(() => {
      setLocked('dicePage', false);
      rolls = times(count, () => 1 + randomInt(sides));
      const total = sum(rolls);
      render();
      $('lastRoll').textContent = `Last Roll: ${rolls.join(' + ')}${count > 1 ? ` = ${total}` : ''}`;
      $('total').textContent = total;
      popup.show();
      confetti($('total'));
    }, 900);
  };
  reset();
}

/* ---------- Pros and cons ---------- */
function initScale() {
  const points = {
    pros: [{ text: 'Lower rent', weight: 5 }, { text: 'More space', weight: 3 }],
    cons: [{ text: 'Longer commute', weight: 4 }, { text: 'Moving costs', weight: 2 }],
  };
  let tilt = 0;
  let frame;

  function draw(pros, cons) {
    const dx = 210 * Math.cos(tilt);
    const dy = 210 * Math.sin(tilt);
    const snap = v => Math.round(v * 10) / 10;
    const line = (x1, y1, x2, y2, size, fill) => times(91, i =>
      rect(snap(x1 + (x2 - x1) * i / 90) - size / 2, snap(y1 + (y2 - y1) * i / 90) - size / 2, size, size, fill)).join('');
    const beam = (...ends) => line(...ends, 18, INK) + line(...ends, 6, '#b97f78');
    const knob = (x, y, r) => disc(snap(x), snap(y), r, 6, (u, v, d) =>
      d > r - 7 ? INK : u + v < 0 ? '#FBDE9C' : '#F99256');
    const pan = ([x, y], fill, number, name) => {
      const px = snap(x);
      const py = snap(y);
      return line(x, y, x - 42, y + 96, 6, INK) + line(x, y, x + 42, y + 96, 6, INK)
        + rect(px - 60, py + 96, 120, 18, INK) + rect(px - 48, py + 114, 96, 12, INK)
        + rect(px - 30, py + 126, 60, 6, INK) + rect(px - 54, py + 102, 108, 12, '#fff8ec')
        + rect(px - 42, py + 114, 84, 6, fill) + rect(px - 30, py + 120, 60, 6, fill)
        + label(x, y + 84, 30, INK, number) + label(x, y + 154, 16, INK, name);
    };

    const left = [300 - dx, 90 - dy];
    const right = [300 + dx, 90 + dy];
    const stand = beam(300, 48, 300, 306)
      + rect(258, 300, 84, 12, INK) + rect(228, 312, 144, 18, INK)
      + rect(270, 306, 60, 6, '#b97f78') + rect(246, 318, 108, 6, '#66515f');

    $('scale').innerHTML = stand + beam(...left, ...right)
      + pan(left, '#F99256', `+${pros}`, 'Pros') + pan(right, '#EA9DAE', `−${cons}`, 'Cons')
      + knob(300, 42, 24) + knob(300, 90, 36) + knob(...left, 18) + knob(...right, 18);
  }

  function weigh() {
    const [pros, cons] = [points.pros, points.cons].map(list => sum(list.map(p => p.weight)));
    const target = pros + cons ? (cons - pros) / (pros + cons) * .3 : 0;

    cancelAnimationFrame(frame);
    (function step() {
      tilt += (target - tilt) * (reducedMotion ? 1 : .09);
      if (Math.abs(target - tilt) < .001) tilt = target;
      draw(pros, cons);
      if (tilt !== target) frame = requestAnimationFrame(step);
    })();

    $('verdict').textContent =
      pros === cons ? 'It’s Evenly Balanced' : pros > cons ? 'Pros Carry More Weight' : 'Cons Carry More Weight';
    $('difference').textContent = `${Math.abs(pros - cons)}-Point Difference`;
    $('proMeter').style.flex = pros || .01;
    $('conMeter').style.flex = cons || .01;
    $('points').textContent = `Pros: ${pros} points / Cons: ${cons} points`;
    $('gut').hidden = pros === cons;
    $('gutReply').textContent = '';
  }

  function render(side) {
    $(side).replaceChildren(...points[side].map((point, i) => {
      const row = make('div', { className: 'row' });
      const input = make('input', { value: point.text, placeholder: 'Describe this point', ariaLabel: `${side} point` });
      const select = make('select', { ariaLabel: 'Weight' });
      const remove = make('button', { textContent: '×', ariaLabel: 'Remove point' });
      select.append(...times(5, w => make('option', { textContent: w + 1 })));
      select.value = point.weight;
      input.oninput = () => (point.text = input.value);
      select.onchange = () => { point.weight = Number(select.value); weigh(); };
      remove.onclick = () => { points[side].splice(i, 1); render(side); };
      row.append(input, select, remove);
      return row;
    }));
    weigh();
  }

  $$('[data-add]').forEach(button => {
    button.onclick = () => {
      const side = button.dataset.add;
      points[side].push({ text: '', weight: 3 });
      render(side);
      $(side).lastChild.querySelector('input').focus();
    };
  });
  $$('[data-gut]').forEach(button => {
    button.onclick = () => ($('gutReply').textContent = button.dataset.gut);
  });
  render('pros');
  render('cons');
}

/* ---------- Scroll reveal ---------- */
function initReveal() {
  const observer = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(({ target }, i) => {
      target.style.transitionDelay = `${i * 70}ms`;
      target.classList.add('shown');
      observer.unobserve(target);
      // Remove the helpers so hover effects aren't delayed.
      setTimeout(() => {
        target.classList.remove('reveal', 'shown');
        target.style.transitionDelay = '';
      }, 1100);
    });
  }, { threshold: .15 });

  $$('.cards a, .faq details').forEach(element => {
    element.classList.add('reveal');
    observer.observe(element);
  });
}

/* ---------- Pixel headline ---------- */
// Draw small, harden the edges, and let CSS scale it up.
function drawTitle() {
  const ctx = $('title').getContext('2d', { willReadFrequently: true });
  const topFont = size => `800 ${size}px Sora, sans-serif`;
  ctx.letterSpacing = '-1px';
  ctx.wordSpacing = '0px';
  ctx.font = topFont(40);
  const size = Math.floor(40 * 196 / ctx.measureText('What should').width);
  ctx.font = topFont(size);
  ctx.fillStyle = '#8e1f3f';
  ctx.fillText('What should', 1, size);

  ctx.font = `italic 500 ${Math.round(size * 1.45)}px 'Playfair Display', serif`;
  const gradient = ctx.createLinearGradient(0, 0, ctx.measureText('we do?').width, 0);
  gradient.addColorStop(0, '#C74E51');
  gradient.addColorStop(1, '#e8702f');
  ctx.fillStyle = gradient;
  ctx.fillText('we do?', 1, size + Math.round(size * 1.15));

  const image = ctx.getImageData(0, 0, 200, 84);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 110 ? 255 : 0;
  ctx.putImageData(image, 0, 0);
}

/* ---------- Pixel section headings ---------- */
// Same treatment as the top line of the main headline: Sora, pixelated, no cursive.
function drawHeadings() {
  const size = 20;
  const scale = 2.4;
  const lineHeight = 26;
  const font = `800 ${size}px Sora, sans-serif`;
  const maxWidth = Math.floor(Math.min(innerWidth - 40, 1100) / scale);

  $$('#tools h2, main > section:not(#home) > h1').forEach(heading => {
    const text = heading.getAttribute('aria-label') || heading.textContent;
    const canvas = make('canvas', { ariaHidden: 'true' });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const setStyle = () => {
      ctx.font = font;
      ctx.letterSpacing = '-0.5px';
    };
    setStyle();

    // Wrap words so the pixels stay the same size on small screens.
    const lines = text.split(' ').reduce((all, word) => {
      const joined = `${all.at(-1)} ${word}`.trim();
      if (!all.at(-1) || ctx.measureText(joined).width <= maxWidth - 4) all[all.length - 1] = joined;
      else all.push(word);
      return all;
    }, ['']);

    canvas.width = Math.ceil(Math.max(...lines.map(line => ctx.measureText(line).width))) + 4;
    canvas.height = lines.length * lineHeight;
    setStyle(); // resizing a canvas resets its settings
    ctx.fillStyle = '#4a1942';
    lines.forEach((line, i) => ctx.fillText(line, 1, i * lineHeight + size));

    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 110 ? 255 : 0;
    ctx.putImageData(image, 0, 0);

    canvas.style.cssText = `display:block;width:${canvas.width * scale}px;max-width:100%;image-rendering:pixelated`;
    heading.setAttribute('aria-label', text);
    heading.replaceChildren(canvas);
  });
}

/* ---------- Start ---------- */
drawHeroArt();
initWheel();
initCoin();
initDice();
initScale();
initReveal();
Promise.all([
  document.fonts.load('800 40px Sora'),
  document.fonts.load("italic 500 40px 'Playfair Display'"),
]).catch(() => {}).then(() => {
  drawTitle();
  drawHeadings();
  // Phones fire resize while scrolling, so redraw only when the width changes.
  let lastWidth = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastWidth) return;
    lastWidth = innerWidth;
    drawHeadings();
  });
});

