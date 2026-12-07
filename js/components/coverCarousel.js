/**
 * 표지 바퀴 (원호 캐러셀)
 *
 * 화면 아래쪽 먼 곳에 중심이 있는 커다란 원을 상상하고, 표지들을 그 원의 위쪽 테두리에
 * 부채처럼 겹쳐 세운다. 드래그하면 바퀴 전체가 옆으로 돌아간다.
 *
 * - 드래그/스와이프: 손가락을 따라 돌고, 놓으면 가장 가까운 표지에 멈춘다. 빠르게 튕기면 더 돈다.
 *   양 끝을 넘어가면 고무줄처럼 버티다가 돌아온다.
 * - 가운데 표지를 누르면 onOpen(index, coverEl), 옆 표지를 누르면 그 표지가 가운데로 온다.
 * - 키보드 ← → / Enter, 마우스 휠도 지원.
 *
 * stage 안의 [data-cover] 요소들을 표지로 쓴다.
 * 반환: { goTo(index), destroy() } — 화면을 떠날 때 destroy()로 window 이벤트를 정리한다.
 */
export function createCarousel(stage, { initial = 0, onOpen, onChange } = {}) {
  const covers = [...stage.querySelectorAll('[data-cover]')];
  const max = Math.max(0, covers.length - 1);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clampIndex = (v) => Math.max(0, Math.min(max, v));

  let pos = clampIndex(initial); // 현재 위치 (소수 가능: 2.4 = 2번과 3번 표지 사이)
  let target = pos;
  let frame = 0;
  let drag = null;
  let lastIndex = -1;
  let geo = null;

  const activeIndex = () => clampIndex(Math.round(pos));
  const dragUnit = () => geo.w * 0.82; // 이만큼 끌면 표지 하나가 넘어간다

  // ---------- 크기 계산: 화면 너비에 맞춰 표지 크기와 바퀴 반지름을 정한다 ----------
  function measure() {
    const W = stage.clientWidth || window.innerWidth;
    const H = stage.clientHeight || window.innerHeight;
    const narrow = W < 640;
    const SCALE = 1.7; // 표지 크기 배율 (1 = 기본 크기)
    const RATIO = 1.42; // 표지 세로/가로 비율
    let w = narrow ? Math.min(200 * SCALE, W * 0.7) : Math.max(150 * SCALE, Math.min(220 * SCALE, W * 0.135 * SCALE));
    w = Math.min(w, (H - 150) / RATIO); // 화면 높이에 다 들어가도록 (위 라벨 공간 150px)
    const h = w * RATIO;
    // 바퀴 반지름: 표지가 커진 만큼 함께 키워야 휘는 정도가 그대로 유지된다
    const R = narrow ? Math.max(560, W * 1.5) * SCALE : Math.max(700, Math.min(1400, W * 0.78)) * SCALE;
    // 가운데 표지의 위쪽 끝: 위에는 라벨 공간, 아래로는 화면 안에 들어오게
    const top = Math.max(110, Math.min(H * 0.36, H - h - 30));
    // step: 표지 하나가 차지하는 각도(라디안). 표지 위쪽 끝 기준 너비의 82%만 벌려서 옆 표지와 살짝 겹치게
    geo = { w, R, step: (w * 0.82) / (R + h) };

    covers.forEach((cover) => {
      Object.assign(cover.style, {
        width: `${w}px`,
        height: `${h}px`,
        left: `${W / 2 - w / 2}px`,
        top: `${top}px`,
        fontSize: `${w / 12}px`, // 표지 안 글자는 em 단위 → 표지 크기에 비례
        transformOrigin: `50% ${R + h}px`, // 회전 중심 = 바퀴 중심
      });
    });
    layout();
  }

  // ---------- 배치: 위치(pos)에 따라 각 표지를 바퀴 위에서 회전 ----------
  function layout() {
    covers.forEach((cover, i) => {
      const o = i - pos;
      const a = Math.abs(o);
      const deg = (o * geo.step * 180) / Math.PI;
      const lift = Math.max(0, 1 - a) * 18; // 가운데 표지는 바깥쪽으로 살짝 솟는다

      cover.style.transform = `rotate(${deg}deg) translateY(${-lift}px)`;
      cover.style.zIndex = String(1000 - Math.round(a * 10));
      cover.style.visibility = Math.abs(deg) > 80 ? 'hidden' : '';

      const active = a < 0.5;
      cover.classList.toggle('is-active', active);
      cover.tabIndex = active ? 0 : -1;
    });

    const index = activeIndex();
    if (index !== lastIndex) {
      const hadFocus = stage.contains(document.activeElement);
      lastIndex = index;
      if (hadFocus) covers[index].focus({ preventScroll: true });
      onChange?.(index);
    }
  }

  // ---------- 애니메이션 ----------
  function animateTo(next, duration = 520) {
    cancelAnimationFrame(frame);
    next = clampIndex(next);
    target = next;
    if (reduceMotion) {
      pos = next;
      layout();
      return;
    }
    const from = pos;
    let start = null; // 첫 프레임 시각을 기준으로 삼는다 (호출 시각과 프레임 시각이 어긋나도 안전)
    const tick = (now) => {
      start ??= now;
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      pos = from + (next - from) * (1 - (1 - t) ** 3); // easeOutCubic
      layout();
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  const step = (delta) => animateTo(target + delta);
  const goTo = (index) => animateTo(index);
  const open = (index) => onOpen?.(index, covers[index]);

  // 양 끝을 넘어서 끌면 덜 움직이게 (고무줄 효과)
  function rubber(v) {
    if (v < 0) return v * 0.3;
    if (v > max) return max + (v - max) * 0.3;
    return v;
  }

  // ---------- 드래그 ----------
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelAnimationFrame(frame);
    drag = {
      id: e.pointerId,
      x0: e.clientX,
      pos0: pos,
      moved: false,
      cover: e.target.closest('[data-cover]'),
      samples: [[e.clientX, e.timeStamp]],
    };
  }

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved) {
      if (Math.abs(dx) < 6) return; // 살짝 흔들린 건 클릭으로 본다
      drag.moved = true;
      stage.classList.add('is-dragging');
    }
    // 표지 하나 너비만큼 끌면 표지 하나가 넘어간다
    pos = rubber(drag.pos0 - dx / dragUnit());
    layout();
    drag.samples.push([e.clientX, e.timeStamp]);
    if (drag.samples.length > 8) drag.samples.shift();
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    stage.classList.remove('is-dragging');

    // 움직이지 않았으면 클릭: 가운데 표지는 열고, 옆 표지는 가운데로 가져온다
    if (!d.moved) {
      if (e.type === 'pointerup' && d.cover) {
        const index = Number(d.cover.dataset.index);
        if (index === activeIndex()) {
          animateTo(index, 150);
          open(index);
        } else {
          goTo(index);
        }
      } else {
        animateTo(Math.round(pos));
      }
      return;
    }

    // 놓기 직전 속도로 얼마나 더 돌지 계산 (빠르게 튕기기)
    const recent = d.samples.filter(([, t]) => e.timeStamp - t < 120);
    let velocity = 0; // px/ms
    if (recent.length >= 2) {
      const [x1, t1] = recent[0];
      const [x2, t2] = recent[recent.length - 1];
      if (t2 > t1) velocity = (x2 - x1) / (t2 - t1);
    }
    const projected = pos - (velocity * 260) / dragUnit();
    animateTo(Math.round(projected));
  }

  // ---------- 키보드 / 휠 ----------
  function onKeyDown(e) {
    if (e.target.closest?.('input, textarea, select, [contenteditable="true"], dialog')) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if ((e.key === 'Enter' || e.key === ' ') && stage.contains(e.target)) {
      e.preventDefault();
      open(activeIndex());
    }
  }

  let wheelSum = 0;
  let wheelLocked = false;
  function onWheel(e) {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    e.preventDefault();
    if (wheelLocked) return;
    wheelSum += delta;
    if (Math.abs(wheelSum) >= 40) {
      step(Math.sign(wheelSum));
      wheelSum = 0;
      wheelLocked = true;
      setTimeout(() => (wheelLocked = false), 260);
    }
  }

  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('wheel', onWheel, { passive: false });
  stage.addEventListener('dragstart', (e) => e.preventDefault());
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', measure);

  measure();

  return {
    goTo,
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', measure);
    },
  };
}
