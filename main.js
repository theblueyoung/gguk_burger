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

// 스크롤이 멈췄고 요소가 충분히 보이면 한 번 실행한다 (Safari에는 scrollend가 없어 타이머로 판단)
function whenStill(el, run) {
  let timer;
  const check = () => {
    const r = el.getBoundingClientRect();
    if (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) < Math.min(r.height, innerHeight) * 0.6) return;
    removeEventListener('scroll', wait);
    run();
  };
  const wait = () => { clearTimeout(timer); timer = setTimeout(check, 160); };
  addEventListener('scroll', wait, { passive: true });
  wait();
}

const stage = document.querySelector('.stage');
if (!landed) whenStill(stage, () => {
  landed = true;
  stage.style.setProperty('--drop', `${stage.clientHeight}px`);
  [...$('stack').children].forEach((el, i) => {
    el.style.animationDelay = `${i * 105}ms`;
    el.style.setProperty('--tilt', i % 2 ? 1 : -1);
    el.classList.replace('wait', 'fall');
  });
});

// 숫자 4개가 같은 시간에 올라가고(냉동 패티만 99→0) 함께 느려지며 멈춘다
const facts = document.querySelector('.facts');
const nums = [...facts.querySelectorAll('[data-count]')];
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const paint = t => nums.forEach(n => {
    const from = +n.dataset.from;
    n.textContent = Math.round(from + (n.dataset.count - from) * (1 - (1 - t) ** 4));
  });
  paint(0);
  // 지나갈 때마다 다시 센다: 보이면 시작, 화면에서 완전히 벗어나면 처음 값으로 되돌린다
  let frame = 0;
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) {
      cancelAnimationFrame(frame);
      frame = 0;
      paint(0);
    } else if (e.intersectionRatio >= 0.6 && !frame) {
      const t0 = performance.now();
      frame = requestAnimationFrame(function step(now) {
        const t = Math.min(1, Math.max(0, (now - t0) / 2400));
        paint(t);
        if (t < 1) frame = requestAnimationFrame(step);
      });
    }
  }, { threshold: [0, 0.6] }).observe(facts);
}

// 꾹 배지: 화면에 붙은 채 계속 돌면서 철판 영상까지 부드럽게 내려간다
const stamp = document.querySelector('.stamp');
let gliding = false;
stamp.addEventListener('click', e => {
  e.preventDefault();
  const target = document.getElementById('sizzle');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return target.scrollIntoView();
  if (gliding) return;
  gliding = true;

  stamp.style.bottom = `${innerHeight - stamp.getBoundingClientRect().bottom}px`;
  stamp.style.position = 'fixed';
  stamp.style.zIndex = 20;
  const spin = stamp.animate({ rotate: ['0deg', '1800deg'] }, { duration: 2400, easing: 'cubic-bezier(.45,0,.35,1)' });

  const from = scrollY;
  const to = from + target.getBoundingClientRect().top;
  const t0 = performance.now() + 300;
  let stopped = false;
  const stop = () => { stopped = true; }; // 사용자가 직접 스크롤하면 자동 이동을 멈춘다
  addEventListener('wheel', stop, { once: true, passive: true });
  addEventListener('touchstart', stop, { once: true, passive: true });
  requestAnimationFrame(function step(now) {
    const t = Math.min(1, Math.max(0, (now - t0) / 1800));
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    if (!stopped) scrollTo({ top: from + (to - from) * eased, behavior: 'instant' });
    if (t < 1 && !stopped) requestAnimationFrame(step);
  });

  spin.finished.then(() => stamp.animate({ opacity: [1, 0] }, 250).finished).then(() => {
    stamp.removeAttribute('style');
    gliding = false;
  });
});
