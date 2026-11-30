(() => {
  const canvas = document.querySelector('#porcelainRelief');
  const available = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const mural = new Image();
  const panel = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;

  // A soft brush reveals a stationary ceramic surface. Only the brush history
  // fades; every pass over a given part of the page finds the same carving.
  const brush = document.createElement('canvas');
  brush.width = brush.height = 128;
  const brushInk = brush.getContext('2d');
  const falloff = brushInk.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [stop, alpha] of [[0, 1], [.32, .96], [.58, .66], [.8, .2], [1, 0]]) {
    falloff.addColorStop(stop, 'rgba(0,0,0,' + alpha + ')');
  }
  brushInk.fillStyle = falloff;
  brushInk.fillRect(0, 0, 128, 128);

  const mask = document.createElement('canvas');
  const maskInk = mask.getContext('2d');
  const exclusion = document.createElement('canvas');
  const exclusionInk = exclusion.getContext('2d');
  const textRoots = document.querySelectorAll('.profile, .content');
  const artwork = document.querySelectorAll('#face,.hat-note,.homepage-signature img,.opening-cards,.cycle-sketch');
  const range = document.createRange();
  const wake = [];
  const lifetime = 1150;
  const maskScale = .5;
  let width, height, ratio, radius, frame = 0, dirty = true;
  let pointer = null, head = null, entered = 0, lastFrame = 0, strength = 1;
  let protectedAreas = [];

  function schedule() {
    if (!frame && !document.hidden && (head || wake.length)) frame = requestAnimationFrame(render);
  }
  function resize() {
    width = document.documentElement.clientWidth;
    height = innerHeight;
    ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    mask.width = exclusion.width = Math.ceil(width * maskScale);
    mask.height = exclusion.height = Math.ceil(height * maskScale);
    radius = Math.max(145, Math.min(255, width * .19, height * .30));
    dirty = true;
  }
  function refreshExclusion() {
    exclusionInk.clearRect(0, 0, exclusion.width, exclusion.height);
    exclusionInk.save();
    exclusionInk.scale(maskScale, maskScale);
    protectedAreas = [];
    function protect(box, padX, padY) {
      if (!box.width || !box.height || box.bottom < -padY || box.top > height + padY) return;
      protectedAreas.push(box);
      // Overlapping soft ovals follow the ink on each line. The transparent
      // fringe blends into the relief even when the pointer is just outside it.
      exclusionInk.drawImage(brush, box.left - padX, box.top - padY,
        box.width + 2 * padX, box.height + 2 * padY);
    }
    for (const root of textRoots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        if (!walker.currentNode.textContent.trim()) continue;
        range.selectNodeContents(walker.currentNode);
        for (const box of range.getClientRects()) protect(box, 38, 25);
      }
    }
    for (const element of artwork) protect(element.getBoundingClientRect(), 28, 22);
    exclusionInk.restore();
    dirty = false;
  }

  function remember(x, y, now) {
    const previous = wake.at(-1);
    if (!previous || Math.hypot(previous.x - x, previous.y - y) > radius * .15) {
      wake.push({x, y, time: now});
      if (wake.length > 64) wake.shift();
    } else {
      previous.time = now;
    }
  }
  function leave() {
    if (head) remember(head.x, head.y + scrollY, performance.now());
    pointer = head = null;
    schedule();
  }
  function clear() {
    cancelAnimationFrame(frame); frame = 0;
    pointer = head = null; wake.length = 0;
    canvas.width = 0; width = 0;
  }
  function move(event) {
    if (!available.matches || event.pointerType === 'touch' || event.buttons) { if (head) leave(); return; }
    if (!mural.src) mural.src = 'assets/song-relief.webp';
    if (!width) resize();
    pointer = {x: event.clientX, y: event.clientY};
    if (!head) { head = {...pointer}; entered = performance.now(); }
    schedule();
  }

  function render(now) {
    frame = 0;
    if (!mural.complete || !mural.naturalWidth || !panelReady) return;
    if (dirty) refreshExclusion();
    const dt = Math.min(80, Math.max(1, now - lastFrame)); lastFrame = now;
    const settle = Math.min(1, (now - entered) / 160);
    const reading = pointer && protectedAreas.some(box => pointer.x >= box.left && pointer.x <= box.right &&
      pointer.y >= box.top && pointer.y <= box.bottom);
    const targetStrength = reading ? .32 : 1;
    strength += (targetStrength - strength) * (1 - Math.exp(-dt / 95));
    let moving = false;
    if (head) {
      const dx = pointer.x - head.x, dy = pointer.y - head.y;
      moving = Math.hypot(dx, dy) > .5;
      if (moving) {
        remember(head.x, head.y + scrollY, now);
        const follow = 1 - Math.exp(-dt / 52);
        head.x += dx * follow; head.y += dy * follow;
      }
    }
    while (wake.length && now - wake[0].time >= lifetime) wake.shift();
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    if (!head && !wake.length) return;
    maskInk.setTransform(maskScale, 0, 0, maskScale, 0, 0);
    maskInk.clearRect(0, 0, width, height);
    let left = width, right = 0, top = height, bottom = 0;
    function reveal(x, y, opacity) {
      left = Math.min(left, x - radius); right = Math.max(right, x + radius);
      top = Math.min(top, y - radius); bottom = Math.max(bottom, y + radius);
      maskInk.globalAlpha = opacity * strength;
      maskInk.drawImage(brush, x - radius, y - radius, radius * 2, radius * 2);
    }
    for (const point of wake) {
      const remaining = 1 - (now - point.time) / lifetime;
      reveal(point.x, point.y - scrollY, .47 * remaining * remaining);
    }
    if (pointer) reveal(pointer.x, pointer.y, settle);
    maskInk.setTransform(1, 0, 0, 1, 0, 0);
    maskInk.globalAlpha = 1;
    maskInk.globalCompositeOperation = 'destination-out';
    maskInk.drawImage(exclusion, 0, 0);
    maskInk.globalCompositeOperation = 'source-over';

    left = Math.max(0, left); right = Math.min(width, right);
    top = Math.max(0, top); bottom = Math.min(height, bottom);
    if (left < right && top < bottom) {
      context.save();
      context.beginPath(); context.rect(left, top, right - left, bottom - top); context.clip();
      // Keep the cranes and mountains upright throughout the scroll.
      const tileW = Math.max(760, Math.min(1360, width * .88));
      const tileH = tileW * panel.height / panel.width;
      for (let row = Math.floor((top + scrollY) / tileH); row <= Math.floor((bottom + scrollY) / tileH); row++) {
        for (let col = Math.floor(left / tileW); col <= Math.floor(right / tileW); col++) {
          context.save();
          const flipX = col % 2 !== 0;
          context.translate((col + Number(flipX)) * tileW, row * tileH - scrollY);
          context.scale(flipX ? -1 : 1, 1);
          context.drawImage(panel, 0, 0, tileW, tileH);
          context.restore();
        }
      }
      context.restore();
      context.globalCompositeOperation = 'destination-in';
      context.drawImage(mask, 0, 0, mask.width / maskScale, mask.height / maskScale);
      context.globalCompositeOperation = 'source-over';
    }
    if (moving || wake.length || (head && (settle < 1 || Math.abs(strength - targetStrength) > .003))) schedule();
  }
  let panelReady = false;
  mural.onload = () => {
    const seam = Math.round(mural.naturalHeight * .08);
    panel.width = mural.naturalWidth; panel.height = mural.naturalHeight - seam;
    const ink = panel.getContext('2d');
    ink.drawImage(mural, 0, -panel.height);
    const feather = ink.createLinearGradient(0, 0, 0, seam);
    feather.addColorStop(0, 'black'); feather.addColorStop(1, 'transparent');
    ink.globalCompositeOperation = 'destination-in';
    ink.fillStyle = feather; ink.fillRect(0, 0, panel.width, seam);
    ink.globalCompositeOperation = 'destination-over';
    ink.drawImage(mural, 0, 0);
    panelReady = true;
    schedule();
  };
  window.addEventListener('pointermove', move, {passive: true});
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) leave(); });
  window.addEventListener('pointerdown', leave, {passive: true});
  window.addEventListener('blur', leave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
  available.addEventListener('change', clear);
  function invalidate() { dirty = true; schedule(); }
  window.addEventListener('scroll', invalidate, {passive: true});
  window.addEventListener('resize', () => { if (width) resize(); schedule(); });
  document.fonts?.ready.then(invalidate);
  const observer = new ResizeObserver(invalidate);
  for (const element of document.querySelectorAll('.content,.profile,.hat-controls')) observer.observe(element);
})();
