// 모션 최소화 설정이면 영상을 멈추고 포스터만 보여 준다
const video = document.querySelector('.sizzle video');
if (matchMedia('(prefers-reduced-motion: reduce)').matches) video.pause();

const BASE = 4500; // 번 포함 기본가
// sink: 아래층에 파묻히는 깊이(버거 폭 대비 %). 레이어 이미지에 맞춘 값
const ING = {
  patty:   { name: '스매시 패티', price: 2500, max: 3, sink: 11 },
  cheese:  { name: '아메리칸 치즈', price: 800, max: 3, sink: 19 },
  tomato:  { name: '토마토', price: 600, max: 2, sink: 17 },
  lettuce: { name: '양상추', price: 500, max: 2, sink: 16 },
};
const START = ['patty', 'cheese', 'lettuce'];
const BUN_TOP_SINK = 17;

let picked = [...START];
const $ = id => document.getElementById(id);
const won = n => n.toLocaleString('ko-KR');
const count = k => picked.filter(x => x === k).length;
const price = () => BASE + picked.reduce((s, k) => s + ING[k].price, 0);

function layer(file, sink) {
  const d = document.createElement('div');
  d.className = 'layer';
  d.dataset.file = file;
  d.style.marginBottom = `-${sink}cqw`;
  d.innerHTML = `<img src="assets/img/${file}.webp" alt="">`;
  return d;
}

// 카드가 화면에 보이기 전까지는 재료를 숨겨 둔다
let landed = matchMedia('(prefers-reduced-motion: reduce)').matches;

function render() {
  const stack = $('stack');
  const want = ['bun-bottom', ...picked, 'bun-top'];
  const sinks = { 'bun-bottom': 0, 'bun-top': BUN_TOP_SINK };
  // 바뀌지 않은 아래층은 그대로 두고 달라진 지점부터만 다시 올린다
  let same = 0;
  while (same < stack.children.length && stack.children[same].dataset.file === want[same]) same++;
  while (stack.children.length > same) stack.lastChild.remove();
  want.slice(same).forEach((f, i) => {
    const el = layer(f, sinks[f] ?? ING[f].sink);
    el.style.zIndex = same + i;
    el.style.animationDelay = `${i * 60}ms`;
    if (!landed) el.classList.add('wait');
    stack.append(el);
  });
  stack.setAttribute('aria-label', '버거 구성: ' + (picked.map(k => ING[k].name).join(', ') || '번만'));
  $('total').textContent = won(price());
  for (const [k, v] of Object.entries(ING)) {
    $(`n-${k}`).textContent = count(k);
    $(`m-${k}`).disabled = !count(k);
    $(`p-${k}`).disabled = count(k) >= v.max;
  }
  $('ticket').hidden = true;
  document.querySelector('.stage').classList.remove('smashed');
}

$('ings').innerHTML = Object.entries(ING).map(([k, v]) => `
  <li><img src="assets/img/${k}.webp" alt=""><div><b>${v.name}</b><small>+${won(v.price)}원</small></div>
  <div class="qty"><button type="button" id="m-${k}" data-k="${k}" data-d="-1" aria-label="${v.name} 빼기">−</button>
  <output id="n-${k}">0</output><button type="button" id="p-${k}" data-k="${k}" data-d="1" aria-label="${v.name} 추가">+</button></div></li>`).join('');

$('ings').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const k = b.dataset.k;
  if (b.dataset.d === '1') picked.push(k);
  else picked.splice(picked.lastIndexOf(k), 1);
  render();
});
$('reset').addEventListener('click', () => { picked = [...START]; render(); });

function order() {
  press.classList.remove('holding');
  document.querySelector('.stage').classList.add('smashed');
  const rows = [['감자번 + 꾹소스', BASE], ...Object.keys(ING).filter(count).map(k => [`${ING[k].name} × ${count(k)}`, ING[k].price * count(k)])];
  $('lines').innerHTML = rows.map(([n, p]) => `<li><span>${n}</span><span>${won(p)}</span></li>`).join('');
  $('sum').textContent = won(price()) + '원';
  $('no').textContent = 'No.' + String(Math.floor(Math.random() * 90) + 10);
  $('ticket').hidden = false;
}

const press = $('press');
let timer = 0;
const start = () => {
  if (timer) return;
  press.classList.add('holding');
  timer = setTimeout(order, 900);
};
const stop = () => { clearTimeout(timer); timer = 0; press.classList.remove('holding'); };
press.addEventListener('pointerdown', e => { if (e.button === 0) start(); });
['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(t => press.addEventListener(t, stop));
press.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start(); } });
press.addEventListener('keyup', stop);
press.addEventListener('contextmenu', e => e.preventDefault());
// 스크린리더의 활성화(click, detail 0)는 길게 누르기 없이 바로 주문
press.addEventListener('click', e => { if (e.detail === 0) order(); });

render();

if (!landed) new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect();
  landed = true;
  e.target.style.setProperty('--drop', `${e.target.clientHeight}px`);
  [...$('stack').children].forEach((el, i) => {
    el.style.animationDelay = `${i * 320}ms`;
    el.classList.replace('wait', 'fall');
  });
}, { threshold: 0.45 }).observe(document.querySelector('.stage'));

// 숫자 4개가 같은 시간에 올라가고(냉동 패티만 99→0) 함께 느려지며 멈춘다
const facts = document.querySelector('.facts');
const nums = [...facts.querySelectorAll('[data-count]')];
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const paint = t => nums.forEach(n => {
    const from = +n.dataset.from;
    n.textContent = Math.round(from + (n.dataset.count - from) * (1 - (1 - t) ** 4));
  });
  paint(0);
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const t0 = performance.now();
    requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - t0) / 2200));
      paint(t);
      if (t < 1) requestAnimationFrame(step);
    });
  }, { threshold: 0.6 }).observe(facts);
}

// 꾹 배지: 빠르게 한 바퀴 돈 뒤 철판 영상으로 이동
const stamp = document.querySelector('.stamp');
stamp.addEventListener('click', async e => {
  e.preventDefault();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    await stamp.animate({ rotate: ['0deg', '360deg'] }, { duration: 500, easing: 'cubic-bezier(.6,0,.3,1)' }).finished;
  }
  document.getElementById('sizzle').scrollIntoView();
});
