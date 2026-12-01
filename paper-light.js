(() => {
  const paper = document.getElementById('paperLight');
  const ink = paper.getContext('2d');
  const enabled = matchMedia('(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)');
  if (!ink) return;
  const signature = document.querySelector('.homepage-signature img');
  const reading = document.querySelectorAll('.prose,.profile h1,.role,.footlinks,.hat-controls,.content h2,.paper-rail h3,.phone-paper');
  const tile = 512, wrap = tile - 1;
  const grain = document.createElement('canvas');
  const grainInk = grain.getContext('2d');
  let normals, pixels, edges, readingRects, lettering, point, frame = 0;
  let width, height, scale;

  // Lay short, irregular filaments across a seamless sheet. Store slopes, so
  // the same fibres catch a different side of the light as the pointer moves.
  function makePaper() {
    const heights = new Float32Array(tile * tile);
    let seed = 81731;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < 17000; i++) {
      const x = random() * tile, y = random() * tile, angle = random() * Math.PI;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const length = 2 + 12 * random() ** 2, bend = random() - .5, relief = .25 + random();
      for (let k = 0; k < length; k++) {
        const tip = Math.sin(Math.PI * k / length), bow = tip * bend;
        const px = x + k * dx - bow * dy, py = y + k * dy + bow * dx;
        const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy;
        const row = (iy & wrap) * tile, next = ((iy + 1) & wrap) * tile;
        const a = ix & wrap, b = (ix + 1) & wrap, z = relief * tip;
        heights[row+a] += z*(1-fx)*(1-fy); heights[row+b] += z*fx*(1-fy);
        heights[next+a] += z*(1-fx)*fy; heights[next+b] += z*fx*fy;
      }
    }
    const slopes = new Float32Array(2 * heights.length);
    for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) {
      const i = y*tile+x;
      slopes[2*i] = heights[y*tile+((x+1)&wrap)] - heights[y*tile+((x-1)&wrap)];
      slopes[2*i+1] = heights[((y+1)&wrap)*tile+x] - heights[((y-1)&wrap)*tile+x];
    }
    return slopes;
  }

  function tintSignature(color) {
    const mask = document.createElement('canvas');
    mask.width = Math.ceil(lettering.width*scale); mask.height = Math.ceil(lettering.height*scale);
    const ctx = mask.getContext('2d');
    ctx.drawImage(signature, 0, 0, mask.width, mask.height);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color; ctx.fillRect(0, 0, mask.width, mask.height);
    return mask;
  }
  function measure() {
    readingRects = Array.from(reading, e => e.getBoundingClientRect()).filter(r => r.width && r.height);
    lettering = signature.getBoundingClientRect();
    width = Math.min(820, Math.max(540, Math.round(innerWidth * .62)));
    height = Math.round(width * .66);
    scale = Math.min(2, devicePixelRatio || 1);
    if (paper.width !== Math.ceil(width*scale) || paper.height !== Math.ceil(height*scale)) {
      paper.width = Math.ceil(width*scale); paper.height = Math.ceil(height*scale);
      paper.style.width = width+'px'; paper.style.height = height+'px';
      grain.width = width; grain.height = height;
      pixels = grainInk.createImageData(width,height);
    }
    if (signature.complete && signature.naturalWidth && lettering.width &&
        (!edges || edges[0].width !== Math.ceil(lettering.width*scale) ||
         edges[0].height !== Math.ceil(lettering.height*scale))) {
      edges = [tintSignature('#554f49'), tintSignature('#fff')];
    }
  }
  function distance(rect) {
    return Math.hypot(Math.max(rect.left-point.x, 0, point.x-rect.right),
      Math.max(rect.top-point.y, 0, point.y-rect.bottom));
  }
  function render() {
    frame = 0;
    if (!point) return;
    if (!readingRects) measure();
    normals ??= makePaper();
    const left = Math.round(point.x-width/2), top = Math.round(point.y-height/2);
    const pageTop = top + Math.round(scrollY);
    const clearance = Math.min(1, ...readingRects.map(rect => distance(rect)/100));
    const openness = clearance * clearance * (3 - 2 * clearance);
    const strength = .13 + .87 * openness;
    const highlight = strength * (230 + 25 * openness);
    const shadow = strength * (28 + 13 * openness);
    // A distant, grazing source has nearly parallel rays across this small
    // patch. Changing azimuth lights the fibres without making a bright ring.
    const lx = 2*point.x/document.documentElement.clientWidth-1;
    const ly = .45*point.y/innerHeight-.85;
    const magnitude = Math.hypot(lx,ly,.24);
    const lightX = lx/magnitude, lightY = ly/magnitude;
    const data = pixels.data;
    for (let y = 0; y < height; y++) {
      const dy = y-height/2, row = ((pageTop+y)&wrap)*tile;
      const band = 1 - (2*dy/height)**2;
      for (let x = 0; x < width; x++) {
        const p = 4*(y*width+x), dx = x-width/2, falloff = band-(2*dx/width)**2;
        if (falloff<=0) {data[p+3]=0; continue;}
        const n = 2*(row+((left+x)&wrap));
        const light = normals[n]*lightX+normals[n+1]*lightY;
        const bright = light>0;
        data[p] = data[p+1] = data[p+2] = bright ? 255 : 80;
        data[p+3] = Math.min(1,Math.abs(light))*falloff*falloff*(bright ? highlight : shadow);
      }
    }
    grainInk.putImageData(pixels,0,0);
    paper.style.transform = 'translate('+left+'px,'+top+'px)';
    ink.setTransform(scale,0,0,scale,0,0);
    ink.clearRect(0,0,width,height);
    ink.drawImage(grain,0,0);
    if (edges && distance(lettering)<150) {
      const dx = point.x-(lettering.left+lettering.width/2);
      const dy = point.y-(lettering.top+lettering.height/2);
      const norm = Math.hypot(dx,.65*dy,26);
      const sx = 2.7*dx/norm, sy = 1.5*.65*dy/norm;
      const x = lettering.left-left, y = lettering.top-top;
      const proximity = 1-distance(lettering)/150;
      // A close contact shadow joins the ink to the wider, directional lip.
      ink.globalAlpha = .48*proximity;
      ink.drawImage(edges[0],x-.45*sx,y-.45*sy,lettering.width,lettering.height);
      ink.globalAlpha = .64*proximity;
      ink.drawImage(edges[0],x-sx,y-sy,lettering.width,lettering.height);
      ink.globalAlpha = .99*proximity;
      ink.drawImage(edges[1],x+sx,y+sy,lettering.width,lettering.height);
      ink.globalAlpha = 1;
    }
    // Feather the impression into the same broad pool of side light.
    ink.save(); ink.scale(width/2,height/2);
    const feather = ink.createRadialGradient(1,1,.28,1,1,1);
    feather.addColorStop(0,'black'); feather.addColorStop(1,'transparent');
    ink.globalCompositeOperation = 'destination-in';
    ink.fillStyle = feather; ink.fillRect(0,0,2,2); ink.restore();
    paper.classList.add('lit');
  }
  function schedule() { if (point && !frame) frame = requestAnimationFrame(render); }
  function invalidate() { readingRects = null; schedule(); }
  function leave() {
    point = null; cancelAnimationFrame(frame); frame = 0;
    paper.classList.remove('lit');
  }
  window.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType === 'touch' || event.buttons) { leave(); return; }
    point = {x:event.clientX, y:event.clientY}; schedule();
  },{passive:true});
  window.addEventListener('pointerdown',leave,{passive:true});
  document.addEventListener('pointerout',event => { if (!event.relatedTarget) leave(); });
  document.addEventListener('visibilitychange',() => { if (document.hidden) leave(); });
  window.addEventListener('blur',leave);
  enabled.addEventListener('change',leave);
  window.addEventListener('scroll',invalidate,{passive:true});
  window.addEventListener('resize',invalidate);
  signature.addEventListener('load',invalidate);
  document.fonts?.ready.then(invalidate);
  const observer = new ResizeObserver(invalidate);
  for (const element of document.querySelectorAll('.profile,.content,.hat-controls')) observer.observe(element);
})();
