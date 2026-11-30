// World-space paint is deposited once. Separate sheets let the older pigment fade
// while the latest pass stays saturated, including when a stroke crosses itself.
function createPaintTrail(palette) {
  const tileSize = 256;
  let phoneSignatureGap = 0, lifetime = 14000;
  const sheets = [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let seed = 9127;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Outline of “Lotte” set in Great Vibes. Keeping the outline makes the
  // handwritten impression identical offline and at small mobile sizes.
  const lettering = new Path2D('M18.79,55.87C14.86,55.87 11.62,56.27 9.07,57.06 6.53,57.85 4.64,58.84 3.42,60.01 2.2,61.19 1.58,62.35 1.58,63.51 1.58,64.71 2.23,65.75 3.53,66.64 4.82,67.53 6.67,67.97 9.07,67.97 12.62,67.97 15.84,66.83 18.72,64.55 21.6,62.27 24.17,59.5 26.42,56.23 23.88,55.99 21.34,55.87 18.79,55.87z M68.98,38.31C67.97,38.31 66.91,38.74 65.81,39.6 64.7,40.47 63.66,41.62 62.68,43.06 61.69,44.5 60.84,46.11 60.12,47.88 59.5,49.37 59.02,50.77 58.68,52.09 58.34,53.41 58.18,54.63 58.18,55.73 58.18,56.93 58.39,57.89 58.82,58.61 59.26,59.33 59.93,59.69 60.84,59.69 61.94,59.69 63.05,59.22 64.15,58.29 65.26,57.35 66.26,56.28 67.18,55.08 68.09,53.88 68.74,52.85 69.12,51.99 68.35,50.59 67.91,49.55 67.79,48.85 67.67,48.16 67.61,47.64 67.61,47.31 67.61,46.39 67.85,45.7 68.33,45.22 68.81,44.74 69.29,44.5 69.77,44.5 70.44,44.5 71.02,44.79 71.5,45.36 71.59,44.83 71.66,44.34 71.71,43.89 71.76,43.43 71.78,42.99 71.78,42.55 71.78,41.31 71.56,40.29 71.1,39.49 70.64,38.7 69.94,38.31 68.98,38.31z M124.99,37.15C124.42,37.15 123.62,37.54 122.62,38.31 121.61,39.07 120.36,40.37 118.87,42.19 117.96,43.35 117.1,44.59 116.28,45.94 115.46,47.28 114.89,48.27 114.55,48.89 115.22,48.89 116.35,48.64 117.94,48.13 119.52,47.63 120.96,46.83 122.26,45.72 123.5,44.62 124.46,43.41 125.14,42.09 125.81,40.77 126.14,39.65 126.14,38.74 126.14,37.68 125.76,37.15 124.99,37.15z M89.93,30.6C89.5,31.47 88.96,32.74 88.31,34.42 87.66,36.1 86.96,37.96 86.22,40 85.48,42.04 84.77,44.09 84.1,46.15 83.42,48.22 82.88,50.09 82.48,51.77 82.07,53.45 81.86,54.72 81.86,55.59 81.86,57.03 82.16,58.09 82.76,58.79 83.36,59.49 84.1,59.83 84.96,59.83 85.92,59.83 86.89,59.44 87.88,58.65 88.86,57.85 89.8,56.87 90.68,55.69 91.57,54.52 92.38,53.29 93.1,52.02 93.82,50.75 94.39,49.61 94.82,48.6 95.3,46.78 95.87,44.93 96.52,43.06 97.16,41.19 97.8,39.46 98.42,37.87 99.05,36.29 99.58,34.99 100.01,33.99L100.3,33.34C100.44,33.05 100.58,32.75 100.73,32.44 100.87,32.13 101.02,31.8 101.16,31.47 99.19,31.37 97.15,31.19 95.04,30.93 92.93,30.66 91.22,30.55 89.93,30.6z M97.99,15.99C99.14,15.99 99.91,16.61 100.3,17.86 98.95,18.15 97.67,18.93 96.44,20.2 95.22,21.47 94.12,22.9 93.13,24.48 92.15,26.07 91.37,27.48 90.79,28.73 92.47,28.78 94.33,28.9 96.37,29.09 98.41,29.28 100.34,29.4 102.17,29.45 103.13,27.43 104.21,25.39 105.41,23.33 106.61,21.27 107.88,19.53 109.22,18.11 110.57,16.69 111.94,15.99 113.33,15.99 114.48,15.99 115.25,16.61 115.63,17.86 114.58,18.1 113.5,18.82 112.39,20.02 111.29,21.22 110.22,22.67 109.19,24.37 108.16,26.08 107.21,27.75 106.34,29.38 107.64,29.33 109,29.2 110.41,28.98 111.83,28.77 113.08,28.41 114.16,27.9 115.24,27.4 115.94,26.71 116.28,25.85 116.86,25.85 117.14,26.02 117.14,26.35 116.71,27.55 115.86,28.51 114.59,29.23 113.32,29.95 111.84,30.48 110.16,30.82 108.48,31.15 106.85,31.37 105.26,31.47 105.12,31.8 104.98,32.11 104.83,32.4 104.69,32.69 104.54,32.98 104.4,33.27L104.11,33.91C103.58,34.97 102.94,36.48 102.17,38.45 101.4,40.42 100.63,42.51 99.86,44.71 99.1,46.92 98.46,49.01 97.96,50.98 97.45,52.95 97.2,54.48 97.2,55.59 97.2,57.03 97.5,58.09 98.1,58.79 98.7,59.49 99.43,59.83 100.3,59.83 101.4,59.83 102.49,59.35 103.57,58.39 104.65,57.43 105.67,56.25 106.63,54.83 107.59,53.41 108.43,52.02 109.15,50.65 109.51,49.97 109.82,49.35 110.09,48.81L110.17,48.62 110.27,48.31C111.16,46.11 112.33,44.03 113.8,42.09 115.26,40.14 116.89,38.56 118.69,37.33 120.49,36.11 122.3,35.5 124.13,35.5 125.04,35.5 125.93,35.76 126.79,36.29 127.66,36.82 128.09,37.73 128.09,39.03 128.09,40.23 127.63,41.55 126.72,42.99 125.81,44.43 124.51,45.77 122.83,47.02 122.11,47.55 121.2,48.05 120.1,48.53 118.99,49.01 117.89,49.41 116.78,49.72 115.68,50.03 114.77,50.19 114.05,50.19 113.81,50.76 113.58,51.53 113.36,52.49 113.15,53.45 113.04,54.43 113.04,55.44 113.04,56.64 113.28,57.72 113.76,58.68 114.24,59.64 115.13,60.12 116.42,60.12 118.01,60.12 119.48,59.67 120.85,58.75 122.22,57.84 123.44,56.69 124.52,55.3 125.6,53.91 126.53,52.49 127.3,51.05 128.06,49.61 128.66,48.39 129.1,47.38 129.67,47.38 129.96,47.59 129.96,48.03 129.34,49.37 128.63,50.83 127.84,52.42 127.04,54 126.11,55.48 125.03,56.85 123.95,58.21 122.65,59.34 121.14,60.23 119.63,61.12 117.86,61.56 115.85,61.56 114.07,61.56 112.48,60.99 111.06,59.83 109.64,58.68 108.94,56.93 108.94,54.58L109.1,53.06 107.1,56.41C106.07,57.88 104.86,59.09 103.46,60.05 102.07,61.01 100.51,61.49 98.78,61.49 96.77,61.49 95.4,60.96 94.68,59.91 93.96,58.85 93.6,57.55 93.6,56.02 93.6,55.15 93.7,54.15 93.89,52.99 93.12,54.39 92.23,55.73 91.22,57.03 90.22,58.32 89.08,59.39 87.8,60.23 86.53,61.07 85.08,61.49 83.45,61.49 81.43,61.49 80.06,60.95 79.34,59.87 78.62,58.79 78.26,57.51 78.26,56.02 78.26,54.87 78.46,53.4 78.84,51.63L78.93,51.27 77.58,52.89C76.4,53.92 74.9,54.41 73.08,54.36 71.98,54.36 71.06,54.05 70.34,53.43 69,55.63 67.4,57.49 65.56,59.01 63.71,60.52 61.8,61.27 59.83,61.27 57.86,61.27 56.41,60.57 55.48,59.15 54.54,57.73 54.07,56.02 54.07,54 54.07,52.13 54.43,50.19 55.15,48.17 55.92,45.96 56.99,43.95 58.36,42.12 59.72,40.3 61.24,38.82 62.89,37.69 64.55,36.57 66.19,36 67.82,36 69.79,36 71.24,36.67 72.18,38.02 73.12,39.36 73.58,41.07 73.58,43.13 73.58,44.57 73.34,46.08 72.86,47.67 72.38,49.25 71.74,50.81 70.92,52.35 71.54,52.97 72.43,53.28 73.58,53.28 74.93,53.28 76.08,52.85 77.04,51.99 78,51.12 78.94,49.59 79.85,47.38L79.96,47.4 80.35,45.9C80.98,43.86 81.62,41.85 82.3,39.85 82.97,37.86 83.63,36.06 84.28,34.45 84.92,32.85 85.44,31.59 85.82,30.67 84.67,30.72 83.64,30.89 82.73,31.18 81.82,31.47 80.95,32.28 80.14,33.63L79.92,33.99C79.78,34.18 79.63,34.27 79.49,34.27 79.34,34.27 79.22,34.2 79.13,34.06 79.03,33.91 79.01,33.75 79.06,33.55 79.68,31.92 80.71,30.75 82.15,30.03 83.59,29.31 85.1,28.9 86.69,28.8 87.26,27.65 87.92,26.34 88.67,24.88 89.41,23.41 90.26,22.01 91.22,20.67 92.18,19.32 93.23,18.21 94.36,17.32 95.48,16.43 96.7,15.99 97.99,15.99z M59.9,7.99C57.84,7.99 55.9,8.89 54.07,10.69 52.25,12.49 50.51,14.87 48.85,17.82 47.2,20.77 45.58,24.05 43.99,27.65 42.41,31.25 40.82,34.83 39.24,38.38 42.07,37.99 44.71,37.13 47.16,35.79 49.61,34.44 51.84,32.8 53.86,30.85 55.87,28.91 57.6,26.83 59.04,24.63 60.48,22.42 61.58,20.25 62.35,18.11 63.12,15.97 63.5,14.07 63.5,12.39 63.5,11.04 63.22,9.97 62.64,9.18 62.06,8.39 61.15,7.99 59.9,7.99z M59.9,4.32C62.02,4.32 63.66,4.92 64.84,6.12 66.01,7.32 66.6,8.98 66.6,11.09 66.6,13.15 66.12,15.42 65.16,17.89 64.2,20.37 62.86,22.83 61.13,25.27 59.4,27.72 57.36,30 55.01,32.11 52.66,34.23 50.09,35.98 47.3,37.37 44.52,38.76 41.59,39.63 38.52,39.96 37.8,41.5 36.89,43.43 35.78,45.76 34.68,48.09 33.36,50.47 31.82,52.92 36,53.88 39.95,55.18 43.67,56.81 47.39,58.44 50.68,60.3 53.53,62.39 56.39,64.48 58.63,66.71 60.26,69.09 61.9,71.46 62.71,73.83 62.71,76.18 62.71,78.29 62.18,80.07 61.13,81.51 60.07,82.95 58.87,83.67 57.53,83.67 57.05,83.67 56.74,83.58 56.59,83.41 56.45,83.25 56.38,83.07 56.38,82.87 57.24,82.73 58.08,82.09 58.9,80.97 59.71,79.84 60.12,78.53 60.12,77.04 60.12,74.69 59.35,72.42 57.82,70.24 56.28,68.05 54.12,66.05 51.34,64.23 48.55,62.4 45.3,60.83 41.58,59.51 37.86,58.19 33.79,57.22 29.38,56.59 27.74,58.9 25.91,61.02 23.87,62.97 21.83,64.91 19.57,66.47 17.1,67.65 14.63,68.82 11.95,69.41 9.07,69.41 6.05,69.41 3.74,68.71 2.16,67.32 0.58,65.93 -0.22,64.32 -0.22,62.5 -0.22,60.82 0.47,59.13 1.84,57.42 3.2,55.72 5.29,54.3 8.1,53.17 10.91,52.05 14.47,51.48 18.79,51.48 22.1,51.48 25.46,51.77 28.87,52.35 30.07,50.23 31.15,48.12 32.11,46.01 33.07,43.9 33.91,41.91 34.63,40.03 29.88,39.84 26.14,39.11 23.4,37.84 20.66,36.57 18.72,34.97 17.57,33.05 16.42,31.13 15.84,29.16 15.84,27.15 15.84,24.6 16.61,22.19 18.14,19.91 19.68,17.63 21.77,15.77 24.41,14.33 27.05,12.89 30,12.17 33.26,12.17 33.65,12.17 33.89,12.31 33.98,12.6 34.08,12.89 34.13,13.13 34.13,13.32 32.3,13.32 30.54,13.73 28.84,14.55 27.13,15.36 25.61,16.45 24.26,17.82 22.92,19.19 21.85,20.71 21.06,22.39 20.27,24.07 19.87,25.8 19.87,27.58 19.87,29.31 20.33,31 21.24,32.65 22.15,34.31 23.71,35.69 25.92,36.79 28.13,37.9 31.22,38.5 35.21,38.59 35.64,37.49 36.01,36.47 36.32,35.53 36.64,34.6 36.91,33.79 37.15,33.12 38.3,29.67 39.54,26.23 40.86,22.83 42.18,19.42 43.69,16.32 45.4,13.54 47.1,10.75 49.13,8.52 51.48,6.84 53.83,5.16 56.64,4.32 59.9,4.32z');
  function makeMasks() {
    const tip = document.createElement('canvas');
    tip.width = tip.height = 64;
    const brush = tip.getContext('2d'), tipPixels = brush.createImageData(64, 64);
    const grain = Array.from({length:64}, () => .68 + random() * .32);
    for (let i = 0; i < 4096; i++) {
      const x = ((i % 64) - 31.5) / 32, y = (Math.floor(i / 64) - 31.5) / 32;
      const d = Math.hypot(x, y * (1 + .035 * Math.sin(8*x + y)));
      const edge = clamp((1 - d) * 4.3, 0, 1);
      const pigment = edge * (.22 + .38 * (1 - d*d)) * grain[i >> 6] * (.67 + random() * .33);
      for (let c = 0; c < 3; c++) tipPixels.data[4*i+c] = 255;
      tipPixels.data[4*i+3] = 255 * Math.max(0, pigment);
    }
    brush.putImageData(tipPixels, 0, 0);
    const signature = document.createElement('canvas');
    signature.width = 280; signature.height = 172;
    const pen = signature.getContext('2d');
    pen.scale(2, 2); pen.translate(4, -1);
    pen.fillStyle = '#fff'; pen.strokeStyle=pen.fillStyle;pen.lineWidth=2.5;pen.lineJoin='round';
    pen.fill(lettering);pen.stroke(lettering);
    return {tip, signature};
  }
  const masks=makeMasks(), cache=new Map();
  // Centre lines in the coordinates of the original ink outline. The L loops
  // back on itself; the two t stems share a separate cross stroke.
  const penStrokes=[
    [.37,'M34 12.8C16 12 8 38.5 34 39.2C50 40 65 21 65 10.8C65 .8 54 3 49 12.8C40 27 34 54.5 20 64.2C4 75 -7 61 8 55.5C22 49.5 48 58.2 57 68.8C63.5 76.5 61.5 82 57 82.8'],
    [.15,'M71.7 42.5C72 32 61.5 35.5 56.5 48.8C51 64.8 62.8 64.3 68.3 54.8C76 43 70.7 39 69.5 47.2C68 56.6 76 55.8 80.7 48.5'],
    [.13,'M99.6 16.9C91 18 83 41 80.7 50.7C77.3 63.8 86.5 66.5 94.8 49.2'],
    [.12,'M114.8 16.9C107.2 18.4 99.6 37.6 96.2 51C92.7 66.3 104.6 63.8 110.4 48.8'],
    [.08,'M79.5 33.8C83 24 108.4 36.8 116.6 26.2'],
    [.15,'M110.6 49.4C119.8 50.1 130.6 40.2 126.4 36.9C121 32.5 109.2 48.5 110.8 57.2C112 65.5 124.7 61.8 130.1 47.4']
  ].map(([duration,d])=>{
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',d);
    return {duration,path:new Path2D(d),length:path.getTotalLength()};
  });
  const writing=document.createElement('canvas');
  writing.width=masks.signature.width;writing.height=masks.signature.height;
  const pen=writing.getContext('2d');
  function writtenInk(image,progress){
    if(progress>=1)return image;
    pen.clearRect(0,0,writing.width,writing.height);
    pen.save();pen.scale(2,2);pen.translate(4,-1);
    pen.strokeStyle='#fff';pen.lineWidth=9;pen.lineCap=pen.lineJoin='round';
    for(const stroke of penStrokes){
      if(progress<=0)break;
      const t=Math.min(1,progress/stroke.duration);
      pen.setLineDash(t===1?[]:[t*stroke.length,stroke.length+2]);
      pen.stroke(stroke.path);
      progress-=stroke.duration;
    }
    pen.restore();
    pen.globalCompositeOperation='source-in';
    pen.drawImage(image,0,0);pen.globalCompositeOperation='source-over';
    return writing;
  }
  function tint(mask,color) {
    const canvas=document.createElement('canvas');
    canvas.width=mask.width;canvas.height=mask.height;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-in';
    ctx.fillStyle=color;ctx.fillRect(0,0,canvas.width,canvas.height);
    return canvas;
  }
  function materialsAt(progress) {
    const index=Math.round(clamp(progress,0,1)*(palette.length-1));
    if(!cache.has(index)){
      if(cache.size>=12)cache.delete(cache.keys().next().value);
      const color='rgb('+palette[index].join(',')+')';
      cache.set(index,{tip:tint(masks.tip,color),signature:tint(masks.signature,color)});
    }
    return cache.get(index);
  }
  const signatures=[];
  let density, tileCount, length, nextLetter, candidate, nextDab, load, prev, end, lastTime;
  function reset(phoneHeight = 0) {
    phoneSignatureGap = phoneHeight;
    lifetime = phoneHeight ? 8500 : 14000;
    sheets.length = 0; tileCount = 0; density = Math.min(1.5, devicePixelRatio || 1);
    length = 0; nextLetter = 92; candidate = null; signatures.length = 0; nextDab = 0; load = .45;
    prev = end = null; lastTime = -Infinity;
  }
  reset();

  function sheetAt(now) {
    let sheet = sheets.at(-1);
    if (!sheet || sheet.word || now - sheet.start > 900) {
      sheet = {start:now, tiles:new Map()}; sheets.push(sheet);
    }
    return sheet;
  }
  function tilePass(sheet, px, py, reach, paint) {
    for (let row = Math.floor((py-reach)/tileSize); row <= Math.floor((py+reach)/tileSize); row++) {
      for (let col = Math.floor((px-reach)/tileSize); col <= Math.floor((px+reach)/tileSize); col++) {
        const key = col + ',' + row;
        let tile = sheet.tiles.get(key);
        if (!tile) {
          const bitmap = document.createElement('canvas');
          bitmap.width = bitmap.height = Math.ceil(tileSize*density);
          tile = {bitmap, ctx:bitmap.getContext('2d'), x:col*tileSize, y:row*tileSize};
          sheet.tiles.set(key, tile); tileCount++;
        }
        const ctx = tile.ctx; ctx.save();
        ctx.setTransform(density, 0, 0, density, (px-tile.x)*density, (py-tile.y)*density);
        paint(ctx); ctx.restore();
      }
    }
  }

  function drawDab(ctx,dab,weight) {
    ctx.rotate(dab.angle);
    // Pressure narrows the contact patch and lets a little pigment carry
    // through the lettering, including the fine filaments along the edge.
    ctx.scale(1,.22+.78*weight);
    ctx.globalAlpha=dab.opacity*weight;
    ctx.drawImage(dab.tip,-dab.along/2,-dab.across/2,dab.along,dab.across);
    if(dab.fringe){
      ctx.globalAlpha=.54*weight;
      ctx.drawImage(dab.tip,-dab.along*.6,dab.across*.41,dab.along*1.2,Math.max(.85,dab.across*.16));
    }
    if(dab.fine){
      ctx.globalAlpha=.65*weight;
      ctx.drawImage(dab.tip,-dab.across*.20,dab.speck,dab.across*.40,Math.max(1.5,dab.across*.23));
    }
  }
  function commitDab(dab,weight=1,sheet=sheetAt(dab.time)) {
    tilePass(sheet,dab.x,dab.y,dab.across*(dab.fine?3:.95),ctx=>drawDab(ctx,dab,weight));
  }
  function finishRun(withSignature) {
    if(!candidate)return;
    const {dabs,width,start}=candidate, first=dabs[0], last=dabs.at(-1);
    const span=last.distance-start;
    const x=(first.x+last.x)/2,y=(first.y+last.y)/2;
    const fits=withSignature && !signatures.some(mark=>Math.hypot(mark.x-x,mark.y-y)<(mark.width+width)*.57);
    if(fits){
      const dx=last.x-first.x,dy=last.y-first.y;
      const reverse=dx < -width*.08;
      const angle=Math.atan2(dy,dx)+(reverse ? Math.PI : 0);
      for(const dab of dabs){
        const u=(dab.distance-start)/span;
        const t=clamp(Math.min(u,1-u)/.27,0,1);
        const taper=t*t*(3-2*t);
        dab.u=reverse?1-u:u;
        dab.weight=1-.94*taper;
        // The entry loop of the L sits lower than the exit of the e.
        const offset=width*(.105-.09*dab.u)*taper;
        dab.joinX=-Math.sin(angle)*offset;dab.joinY=Math.cos(angle)*offset;
      }
      const image=materialsAt((first.progress+last.progress)/2).signature;
      sheetAt(last.time).word={x,y,width,angle,image,dabs,time:last.time,
        duration:clamp(520+width*1.8+(last.time-first.time)*.3,650,1050)};
      signatures.push({x,y,width,time:last.time});
    }else{
      for(const dab of dabs)commitDab(dab);
    }
    candidate=null;
  }

  function renderWord(ctx,word,t,pageY) {
    for(const dab of word.dabs){
      // Lighten only the pigment under the approaching pen.
      const lead=clamp((t-.72*dab.u)/.24,0,1);
      const mix=lead*lead*(3-2*lead);
      ctx.save();
      ctx.translate(dab.x+mix*dab.joinX,dab.y+mix*dab.joinY-pageY);
      drawDab(ctx,dab,1+(dab.weight-1)*mix);ctx.restore();
    }
    if(t<=0)return;
    ctx.save();ctx.translate(word.x,word.y-pageY);ctx.rotate(word.angle);
    ctx.globalAlpha*=.94;
    ctx.drawImage(writtenInk(word.image,t),-word.width/2,-word.width*.24,word.width,word.width*.48);
    ctx.restore();
  }
  function dryWord(sheet) {
    const word=sheet.word;
    for(const dab of word.dabs){
      dab.x+=dab.joinX;dab.y+=dab.joinY;
      commitDab(dab,dab.weight,sheet);
    }
    tilePass(sheet,word.x,word.y,word.width*.58,ctx=>{
      ctx.rotate(word.angle);ctx.globalAlpha=.94;
      ctx.drawImage(word.image,-word.width/2,-word.width*.24,word.width,word.width*.48);
    });
    sheet.word=null;
  }

  function deposit(px, py, a, state, now, progress) {
    const {radius, speed} = state;
    const materials=materialsAt(progress);
    const brushWidth = radius * (.28 + .32 * load) * (.96 + .07*Math.sin(length*.095) + random()*.08);
    const across=brushWidth;
    const along=brushWidth*(.70+.28*speed);
    const offset=brushWidth*(.055*Math.sin(length*.066)+.046*(random()-.5));
    const nx=-Math.sin(a), ny=Math.cos(a);
    const fine=speed>.55 && random()<.025;
    const speck=across*(1+random()*1.4)*(random()<.5?1:-1);
    const spacing=clamp(brushWidth*.205,.85,4.2);
    const dab={x:px+nx*offset,y:py+ny*offset,angle:a,tip:materials.tip,time:now,
      distance:length,progress,along,across,opacity:.77+.2*load,fringe:Math.sin(length*.055)>-.28,fine,speck};
    if(length<nextLetter){
      commitDab(dab);
      return spacing;
    }
    if(candidate && Math.cos(a-candidate.angle)<.97)finishRun(false);
    if(!candidate)candidate={angle:a,start:length,width:clamp(radius*3.1,56,128),dabs:[]};
    candidate.dabs.push(dab);
    // Reserve a short shoulder on either side, so even a word following a
    // hairpin has enough straight track for both ends to taper.
    if(length-candidate.start>=candidate.width*1.28){
      finishRun(true);
      nextLetter=length+Math.max(radius*(8.5+random()*2),phoneSignatureGap);
    }
    return spacing;
  }

  // Quadratics meet at the midpoints of successive samples. Arc-length spacing
  // keeps the brush continuous even when the browser delivers a large wheel step.
  function curve(start, control, stop, state, now) {
    const estimate = Math.hypot(control.x-start.x,control.y-start.y) +
                     Math.hypot(stop.x-control.x,stop.y-control.y);
    const parts = Math.max(1, Math.ceil(estimate/6));
    let p = start;
    for (let i=1; i<=parts; i++) {
      const t=i/parts, s=1-t;
      const q={x:s*s*start.x+2*s*t*control.x+t*t*stop.x, y:s*s*start.y+2*s*t*control.y+t*t*stop.y,
        progress:s*s*start.progress+2*s*t*control.progress+t*t*stop.progress};
      const dx=q.x-p.x, dy=q.y-p.y, span=Math.hypot(dx,dy);
      if (span>0) {
        const a = Math.atan2(dy,dx);
        let used = 0;
        while (used+nextDab < span) {
          used+=nextDab; length+=nextDab;
          load+=(state.pressure-load)*.095;
          nextDab=deposit(p.x+dx*used/span,p.y+dy*used/span,a,state,now,p.progress+(q.progress-p.progress)*used/span);
        }
        nextDab-=span-used; length+=span-used;
      }
      p=q;
    }
  }
  let lastState;
  function add(from,to,radius,now,elapsed) {
    const span=Math.hypot(to.x-from.x,to.y-from.y);
    const speed=clamp((span/Math.max(5,elapsed))/2.5,0,1);
    const state={radius,speed,pressure:.94-.70*speed};
    if (now-lastTime>130 || !end) {
      end=prev=from;load=.53;nextDab=0;
      if(now-lastTime>130)finishRun(false);
    }
    const mid={x:(from.x+to.x)/2,y:(from.y+to.y)/2,progress:(from.progress+to.progress)/2};
    curve(end,from,mid,state,now);
    end=mid;prev=to;lastState=state;lastTime=now;
  }
  function draw(ctx,now,w,h,pageY) {
    // Finish the half segment hidden under the ball when it comes to rest.
    if (end && now-lastTime>32) {
      curve(end,prev,prev,{...lastState,pressure:.18},now);
      prev=end=null;
    }
    if(candidate && now-lastTime>130)finishRun(false);
    while(sheets.length && (now-sheets[0].start>lifetime || tileCount>128 && sheets.length>1))
      tileCount-=sheets.shift().tiles.size;
    for (const sheet of sheets) {
      if(sheet.word && now-sheet.word.time>=sheet.word.duration)dryWord(sheet);
      ctx.globalAlpha=clamp((lifetime-now+sheet.start)/6200,0,1);
      for (const tile of sheet.tiles.values()) {
        const y=tile.y-pageY;
        if(y+tileSize>0 && y<h && tile.x+tileSize>0 && tile.x<w)
          ctx.drawImage(tile.bitmap,tile.x,y,tileSize,tileSize);
      }
      if(sheet.word){
        const word=sheet.word,reach=word.width*1.25;
        if(word.x+reach>0 && word.x-reach<w && word.y-pageY+reach>0 && word.y-pageY-reach<h)
          renderWord(ctx,word,clamp((now-word.time)/word.duration,0,1),pageY);
      }
    }
    while(signatures.length && now-signatures[0].time>lifetime)signatures.shift();
    if(candidate){
      for(const dab of candidate.dabs){
        ctx.save();ctx.translate(dab.x,dab.y-pageY);
        drawDab(ctx,dab,1);
        ctx.restore();
      }
    }
    ctx.globalAlpha=1;
  }
  return {add,draw,reset,get visible(){return !!(sheets.length||candidate)}};
}
