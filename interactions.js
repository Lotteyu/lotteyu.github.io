(() => {
  const face = document.getElementById('face');
  const photo = document.getElementById('original');
  const canvas = document.getElementById('faceCanvas');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const size = 480;
  const smooth = x => {x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  // The cheek masks follow this portrait's lower spectacle rims and the corners of its mouth.
  // The outer margin is transparent paper into which the cheek outline may stretch.
  const cheekAt = (x,y,side) => {
    const u = side === 'left' ? x/size : 1-x/size;
    const v = y/size;
    const rim = .661 + .020*smooth((u-.24)/.11);
    const chin = .862 - .065*smooth((.36-u)/.18);
    const inner = .411 - .025*Math.exp(-((v-.742)**2)/.0007);
    return smooth((v-rim)/.022)*smooth((chin-v)/.035)*smooth((inner-u)/.025)*smooth((u-.095)/.045);
  };
  let source, output, masks, active=null, side='left', anchor={x:0,y:0};
  let dx=0,dy=0,vx=0,vy=0,tx=0,ty=0,ticket=0,moved=false;
  const startledImage=document.getElementById('startled');
  let reactionTimer, tap=null, previousTap=null, mouseTaps=0;
  function repaintAccessories(){
    if(face.classList.contains('dressed'))face.dispatchEvent(new Event('portraitpaint'));
  }
  function calm(){
    clearTimeout(reactionTimer);
    face.classList.remove('is-startled');repaintAccessories();
  }
  function startle(){
    if(!startledImage.naturalWidth)return;
    clearTimeout(reactionTimer);
    face.classList.add('is-startled');repaintAccessories();
    reactionTimer=setTimeout(calm,1400);
  }
  function prepare(){
    canvas.width=canvas.height=size;ctx.drawImage(photo,0,0,size,size);
    source=ctx.getImageData(0,0,size,size);output=ctx.createImageData(size,size);
    masks={left:new Float32Array(size*size),right:new Float32Array(size*size)};
    for(let y=Math.floor(size*.655);y<size*.87;y++)for(let x=0;x<size;x++){
      masks.left[y*size+x]=cheekAt(x,y,'left');masks.right[y*size+x]=cheekAt(x,y,'right');
    }
    face.classList.add('ready');repaintAccessories();
  }
  if(photo.complete && photo.naturalWidth)prepare();else photo.addEventListener('load',prepare,{once:true});
  function point(event){
    const rect=canvas.getBoundingClientRect(), width=Math.min(rect.width,rect.height);
    const x=(event.clientX-rect.left-(rect.width-width)/2)*size/width;
    const y=(event.clientY-rect.top-(rect.height-width)/2)*size/width;
    const fit=face.portraitPlacement;
    return fit?{x:(x-fit.x)/fit.scale,y:(y-fit.y)/fit.scale}:{x,y};
  }
  function hit(p){
    if(!source||p.x<0||p.y<0||p.x>=size||p.y>=size)return null;
    const i=Math.floor(p.y)*size+Math.floor(p.x);
    if(source.data[i*4+3]<48)return null;
    return masks.left[i]>.10?'left':masks.right[i]>.10?'right':null;
  }
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  // Map each side of a displaced pivot back to its own side of the original.
  // The smoothstep derivative peaks at 1.5. Bounding the shift against both
  // spans keeps this inverse strictly increasing, even at maximum extension.
  function inverseAxis(v, lo, pivot, hi, delta) {
    if(v<=lo || v>=hi || !delta)return v;
    const shift=clamp(delta,-Math.min(.68*(pivot-lo),1.15*(hi-pivot)),
                             Math.min(.68*(hi-pivot),1.15*(pivot-lo)));
    const peak=pivot+shift;
    const t=v<peak ? (v-lo)/(peak-lo) : (hi-v)/(hi-peak);
    return v-shift*smooth(t);
  }
  function bell(v,lo,pivot,hi){
    return smooth(v<pivot ? (v-lo)/(pivot-lo) : (hi-v)/(hi-pivot));
  }
  function draw(){
    const mirror=side==='right', sign=mirror?-1:1;
    const outer=.08*size,inner=.38*size,top=.662*size,bottom=.858*size;
    const pivotX=clamp(mirror?size-anchor.x:anchor.x,.255*size,.335*size);
    const pivotY=clamp(anchor.y,.710*size,.797*size);
    output.data.set(source.data);
    for(let y=Math.ceil(top);y<bottom;y++){
      for(let u=Math.ceil(outer);u<inner;u++){
        // Undo the vertical bend, then the horizontal stretch. Each stage
        // is one-to-one; every output pixel has exactly one source position.
        const sy=inverseAxis(y,top,pivotY,bottom,dy*bell(u,outer,pivotX,inner));
        const su=inverseAxis(u,outer,pivotX,inner,sign*dx*bell(sy,top,pivotY,bottom));
        const x=mirror?size-u:u, sx=mirror?size-su:su;
        if(Math.abs(x-sx)+Math.abs(y-sy)<.015)continue;
        const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
        const a=(iy*size+ix)*4,b=a+size*4,i=(y*size+x)*4,src=source.data;
        // Filter partially transparent outline pixels in premultiplied alpha.
        const w0=(1-fx)*(1-fy)*src[a+3], w1=fx*(1-fy)*src[a+7];
        const w2=(1-fx)*fy*src[b+3], w3=fx*fy*src[b+7];
        const alpha=w0+w1+w2+w3;
        output.data[i+3]=alpha;
        for(let c=0;c<3;c++)output.data[i+c]=alpha?
          (w0*src[a+c]+w1*src[a+4+c]+w2*src[b+c]+w3*src[b+4+c])/alpha:0;
      }
    }
    ctx.putImageData(output,0,0);repaintAccessories();
  }
  function tick(){
    ticket=0;
    vx=(vx+(tx-dx)*.26)*.66;vy=(vy+(ty-dy)*.26)*.66;dx+=vx;dy+=vy;
    if(active===null&&Math.hypot(dx,dy,vx,vy)<.18){
      dx=dy=vx=vy=0;ctx.putImageData(source,0,0);repaintAccessories();return;
    }
    draw();
    if(Math.hypot(dx-tx,dy-ty,vx,vy)>.07)wake();
  }
  function wake(){if(!ticket)ticket=requestAnimationFrame(tick)}
  face.onpointerdown=e=>{
    if(active!==null||e.button!==0)return;
    if(!e.isPrimary||!source)return;
    const p=point(e);
    if(p.x<0||p.y<0||p.x>=size||p.y>=size||source.data[(Math.floor(p.y)*size+Math.floor(p.x))*4+3]<48){
      tap=previousTap=null;mouseTaps=0;return;
    }
    tap={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now()};
    const which=hit(p);if(!which)return;
    side=which;anchor=p;active=e.pointerId;moved=false;
    dx=dy=vx=vy=0;tx=side==='left'?4:-4;ty=1;face.setPointerCapture(active);face.style.cursor='grabbing';wake();
  };
  window.addEventListener('pointermove',e=>{
    if(tap?.id===e.pointerId && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>7){
      tap=previousTap=null;mouseTaps=0;
      if(active===e.pointerId)calm();
    }
    const p=point(e);
    if(active===null){if(face.contains(e.target))face.style.cursor=hit(p)?'grab':'default';return}
    if(active!==e.pointerId)return;
    const x=p.x-anchor.x,y=p.y-anchor.y,d=Math.hypot(x,y);
    moved ||= d>4;
    const reach=.054*size, gain=d?reach*Math.tanh(d/reach)/d:0;tx=x*gain;ty=y*gain*.64;wake();
  },{passive:true});
  function finishTap(e){
    if(tap?.id!==e.pointerId)return;
    const down=tap;tap=null;
    const now=performance.now();
    if(e.type!=='pointerup'||moved&&active===e.pointerId||now-down.time>450||
        Math.hypot(e.clientX-down.x,e.clientY-down.y)>7){
      previousTap=null;mouseTaps=0;return;
    }
    if(e.pointerType==='mouse'){mouseTaps=Math.min(2,mouseTaps+1);return}
    mouseTaps=0;
    if(previousTap && previousTap.type===e.pointerType && now-previousTap.time<410 &&
        Math.hypot(e.clientX-previousTap.x,e.clientY-previousTap.y)<18){
      previousTap=null;startle();
    }else previousTap={x:e.clientX,y:e.clientY,time:now,type:e.pointerType};
  }
  face.ondblclick=e=>{
    if(mouseTaps===2){e.preventDefault();mouseTaps=0;startle()}
  };
  function release(e){
    finishTap(e);
    if(active!==e.pointerId)return;
    active=null;tx=ty=0;face.style.cursor='grab';
    if(!moved&&e.type==='pointerup'){vx=side==='left'?-11:11;vy=3}wake();
  }
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  face.onlostpointercapture=release;
  window.addEventListener('blur',()=>{tap=previousTap=null;mouseTaps=0;calm();if(active!==null)release({pointerId:active,type:'blur'})});
  face.onclick=e=>{if(e.detail===0&&source)startle()};
})();