import { useEffect, useRef } from 'react';

// 마우스(손가락)를 따라 별가루가 계속 흩날리는 효과
const COLORS = ['#fff6ec', '#d9a596', '#b3a9c4', '#a3bdb2'];
const IDLE_RATE = 12; // 가만히 있을 때 초당 별 개수
const MOVE_RATE = 0.25; // 움직인 거리 1px당 별 개수
const MAX = 300;

const rand = (a, b) => a + Math.random() * (b - a);

// 별마다 조금씩 다른 별 모양을 만든다: 갈래 수(4~6)와 길이가 제각각
function makeShape() {
  const n = Math.floor(rand(4, 7));
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = (i + rand(-0.2, 0.2)) * Math.PI / n;
    const len = i % 2 ? rand(0.25, 0.4) : rand(0.8, 1.5); // 뾰족한 끝과 안쪽을 번갈아
    return [Math.cos(a) * len, Math.sin(a) * len];
  });
}

function drawStar(ctx, s, r) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.beginPath();
  s.shape.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * r, y * r));
  ctx.fill();
  ctx.restore();
}

export default function StarDust() {
  const ref = useRef(null);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let stars = [], pointer = null, pending = 0, frame, last = performance.now();

    const resize = () => {
      const dpr = devicePixelRatio || 1;
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const follow = (x, y) => {
      if (pointer) pending += Math.hypot(x - pointer.x, y - pointer.y) * MOVE_RATE;
      pointer = { x, y };
    };
    // 손가락은 터치 이벤트로 따라감: 화면이 스크롤되면 포인터 이벤트는 끊기기 때문
    const move = e => { if (e.pointerType !== 'touch') follow(e.clientX, e.clientY); };
    const touch = e => follow(e.touches[0].clientX, e.touches[0].clientY);
    const touchEnd = e => { if (!e.touches.length) pointer = null; };
    // 마우스가 창을 벗어나거나 펜을 떼면 멈춘다
    const leave = e => { if (e.pointerType !== 'touch' && (e.type !== 'pointerup' || e.pointerType !== 'mouse')) pointer = null; };
    // 끼워 넣은 화면(만들기의 털) 위에서의 움직임은 이 이벤트로 전달받음
    const remote = e => { if (e.detail) follow(e.detail.x, e.detail.y); else pointer = null; };

    const spawn = () => {
      // 대부분은 가까이, 가끔은 멀리 튄다
      const dist = Math.random() ** 2 * 34, dir = rand(0, Math.PI * 2), speed = rand(5, 55);
      const heading = rand(0, Math.PI * 2);
      stars.push({
        x: pointer.x + Math.cos(dir) * dist,
        y: pointer.y + Math.sin(dir) * dist,
        vx: Math.cos(heading) * speed,
        vy: Math.sin(heading) * speed,
        r: 2.5 + Math.random() ** 2.5 * 8, // 작은 것이 많고 큰 것은 드물게
        shape: makeShape(),
        angle: rand(0, Math.PI * 2),
        spin: rand(-3, 3),
        gravity: rand(-10, 45),
        phase: rand(0, Math.PI * 2),
        twinkle: rand(4, 14),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 1,
        fade: rand(0.5, 2),
      });
    };

    const tick = now => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (pointer) {
        pending += IDLE_RATE * dt;
        for (; pending >= 1 && stars.length < MAX; pending--) spawn();
      }
      pending %= 1;

      ctx.clearRect(0, 0, innerWidth, innerHeight);
      stars = stars.filter(s => (s.life -= s.fade * dt) > 0);
      for (const s of stars) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += s.gravity * dt;
        s.angle += s.spin * dt;
        s.phase += s.twinkle * dt;
        ctx.globalAlpha = s.life * (0.65 + 0.35 * Math.sin(s.phase)); // 반짝임
        ctx.fillStyle = ctx.shadowColor = s.color;
        ctx.shadowBlur = 8;
        drawStar(ctx, s, s.r * (0.4 + s.life * 0.6));
      }
      frame = requestAnimationFrame(tick);
    };

    const events = {
      resize, pointermove: move, pointerdown: move, pointerup: leave, pointercancel: leave,
      touchstart: touch, touchmove: touch, touchend: touchEnd, touchcancel: touchEnd, stardust: remote,
    };
    for (const [name, fn] of Object.entries(events)) addEventListener(name, fn, { passive: true });
    document.documentElement.addEventListener('mouseleave', leave);
    resize();
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      for (const [name, fn] of Object.entries(events)) removeEventListener(name, fn);
      document.documentElement.removeEventListener('mouseleave', leave);
    };
  }, []);

  return <canvas ref={ref} className="stardust" aria-hidden="true" />;
}
