const $ = id => document.getElementById(id);
const uah = n => Math.round(n).toLocaleString('uk-UA') + ' грн';

// Калькулятор
function calc() {
  const [n, p, q, c] = ['n', 'p', 'q', 'c'].map(k => +$(k).value);
  $('o-n').value = n; $('o-p').value = uah(p); $('o-q').value = q + '%'; $('o-c').value = c + '%';
  const deals = n * q / 100 * c / 100 * 52 / 12;
  $('r-deal').textContent = uah(p / (q / 100 * c / 100));
  $('r-week').textContent = uah(n * p);
  $('r-month').textContent = '≈ ' + deals.toLocaleString('uk-UA', { maximumFractionDigits: deals < 10 ? 1 : 0 });
}
$('calc').addEventListener('input', calc); calc();

// До / після
const ba = $('ba'), baIn = ba.querySelector('input');
const setX = v => { baIn.value = v = Math.max(0, Math.min(100, v)); ba.style.setProperty('--x', v + '%'); };
const fromPointer = e => { const r = ba.getBoundingClientRect(); setX((e.clientX - r.left) / r.width * 100); };
let drag = false;
ba.addEventListener('pointerdown', e => { if (e.button) return; drag = true; ba.setPointerCapture(e.pointerId); fromPointer(e); });
ba.addEventListener('pointermove', e => { if (drag) fromPointer(e); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => ba.addEventListener(t, () => { drag = false; }));
baIn.addEventListener('input', () => setX(+baIn.value));

// Переходи по сторінці
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const hash = a.getAttribute('href'), to = document.querySelector(hash);
  if (!to) return;
  e.preventDefault();
  if (location.hash !== hash) history.pushState(null, '', hash);
  to.scrollIntoView({ block: 'start' });
});
const links = [...document.querySelectorAll('.bar-nav a')];
const secs = links.map(a => document.querySelector(a.getAttribute('href')));
function mark() {
  let i = 0; secs.forEach((s, k) => { if (s.getBoundingClientRect().top < innerHeight * .4) i = k; });
  links.forEach((a, k) => a.classList.toggle('cur', k === i && k > 0));
}
addEventListener('scroll', mark, { passive: true }); mark();

// Відео
const SC = [
  ['Ключі є. Жити ніде', 'Порожня бетонна коробка, камера заходить у двері'],
  ['Плиточник буде «завтра»', 'Телефон у руці: п’ятий дзвінок за день'],
  ['Одна команда. Один договір', 'Рух камери стирає бетон, з’являється готова кімната'],
  ['Кошторис не змінився', 'Власник кладе кошторис на новий стіл'],
  ['Скільки коштує ваш?', 'Кнопка веде на квіз']
];
const LEN = 3, TOTAL = SC.length * LEN;
let t = 0, on = false, last = 0, shown = -1;
SC.forEach((s, i) => {
  const li = document.createElement('li'), b = document.createElement('button'), a = document.createElement('span');
  a.textContent = `${i * LEN}–${(i + 1) * LEN} с`;
  b.append(a, s[1]); b.onclick = () => { t = i * LEN; if (!on) toggle(); draw(); };
  li.append(b); $('scenes').append(li);
});
function draw() {
  const i = Math.min(SC.length - 1, Math.floor(t / LEN));
  $('bar').style.width = t / TOTAL * 100 + '%';
  if (i === shown) return;
  shown = i; $('cap').textContent = SC[i][0];
  $('phone').classList.toggle('done', i > 1); $('phone').classList.toggle('fin', i === SC.length - 1);
  document.querySelectorAll('#scenes button').forEach((b, k) => b.classList.toggle('cur', k === i));
}
function tick(now) {
  if (!on) return;
  t += Math.min(.1, (now - last) / 1000); last = now;
  if (t >= TOTAL) { t = TOTAL; draw(); toggle(); return; }
  draw(); requestAnimationFrame(tick);
}
function toggle() {
  on = !on;
  if (on) { if (t >= TOTAL) t = 0; last = performance.now(); requestAnimationFrame(tick); }
  $('phone').classList.toggle('on', on);
  $('play').setAttribute('aria-label', on ? 'Поставити на паузу' : 'Відтворити відео');
}
$('play').onclick = toggle; draw();

// Квіз: усе лишається в браузері, нічого не надсилається
const Q = [
  ['Що ремонтуємо?', 'Об’єкт', ['Квартира в новобудові', 'Квартира на вторинному ринку', 'Будинок', 'Комерційне приміщення']],
  ['Яка площа?', 'Площа', ['До 45 м²', '45–70 м²', '70–100 м²', 'Понад 100 м²']],
  ['Коли хочете почати?', 'Старт', ['Якнайшвидше', 'За 1–3 місяці', 'Пізніше цього року', 'Поки придивляюся']],
  ['Дизайн-проєкт уже є?', 'Дизайн-проєкт', ['Так, є', 'Ні, потрібен', 'Ще не знаю', 'Хочу без нього']]
];
const V = [
  ['Дзвонити зараз', 'Людина готова починати. Якщо набрати за кілька хвилин, вона ще не встигне залишити заявку іншим.'],
  ['Дзвонити сьогодні', 'Час на вибір ще є. Запросити на екскурсію на об’єкт.'],
  ['Написати й нагадати', 'Надіслати приклади робіт, повернутися ближче до старту.'],
  ['Без дзвінка', 'Показувати рекламу з готовими об’єктами. Час менеджера не витрачати.']
];
let ans = [];
function el(tag, txt, cls) { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; }
function quiz(focus) {
  const box = $('quiz'), i = ans.length; box.replaceChildren();
  const h = el('h3'); h.tabIndex = -1;
  if (i < Q.length) {
    h.textContent = Q[i][0];
    const o = el('div', '', 'opts');
    Q[i][2].forEach((x, k) => { const b = el('button', x); b.onclick = () => { ans.push(k); quiz(true); }; o.append(b); });
    box.append(el('p', `Питання ${i + 1} з ${Q.length}`, 'step'), h, o);
  } else {
    h.textContent = 'Що бачить менеджер';
    const g = el('div', '', 'crm'), dl = el('dl'), v = el('div', '', 'verdict');
    [...Q.map((q, k) => [q[1], q[2][ans[k]]]), ['Звідки', 'TikTok, відео «Ключі є»']].forEach(r => { const d = el('div'); d.append(el('dt', r[0]), el('dd', r[1])); dl.append(d); });
    v.append(el('b', V[ans[2]][0]), V[ans[2]][1]);
    const a = el('button', 'Пройти ще раз', 'again'); a.onclick = () => { ans = []; quiz(true); };
    g.append(dl, v); box.append(h, g, a);
  }
  if (focus) h.focus({ preventScroll: true });
}
quiz();
