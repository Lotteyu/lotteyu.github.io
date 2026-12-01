(() => {
  const ball=document.getElementById('sphere'),paper=document.getElementById('paperTrail');
  const ink=paper.getContext('2d'), view=ball.getContext('2d');
  const runout=document.getElementById('runout');
  const pocket=createPocketReturn();
  let pocketAimed=false;
  let lastReturnRide;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phoneLayout=matchMedia('(max-width:700px), (pointer:coarse) and (max-width:980px) and (max-height:520px)');
  let progress=0;
  let w,h,r,base,runoutBlend=0,home,x,y,vx=0,vy=0,lastWorld,scrollPrev=scrollY;
  let held=null,aim,offset,lastPointer,free=false,loose=false,frame=0,previousTime=0;
  let wheelForward=0,wheelSide=0,heading=0,coastStart=0;
  // Each solid gets the same share of the scroll distance, with the cue-ball white reserved for the inlays.
  const solids = [
    [2, [32, 65, 207]], [6, [17, 143, 94]], [1, [244, 196, 42]], [5, [240, 116, 36]],
    [3, [207, 48, 54]], [4, [124, 67, 169]], [7, [112, 43, 60]], [8, [26, 26, 30]]
  ];
  const stepsPerSolid = 48;
  const palette = Array.from({length:(solids.length-1)*stepsPerSolid+1}, (_, index) => {
    const position = index/stepsPerSolid, low = Math.floor(position);
    const next = solids[Math.min(low+1,solids.length-1)][1];
    return solids[low][1].map((channel,k)=>Math.round(channel+(next[k]-channel)*(position-low)));
  });
  const paint = createPaintTrail(palette);
  let orientation=[Math.cos(.14),0,Math.sin(.14),0];
  const badgeSize=96, badgeRadius=.49;
  function makeBadge(label) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=badgeSize;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#faf5e5';ctx.fillRect(0,0,badgeSize,badgeSize);
    ctx.fillStyle='#1c1920';
    ctx.font=label==='LY'?'bold 48px Georgia':'bold 70px Arial';
    ctx.textAlign='center';
    const metrics=ctx.measureText(label);
    ctx.fillText(label,badgeSize/2,badgeSize/2+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
    return ctx.getImageData(0,0,badgeSize,badgeSize).data;
  }
  const badges=solids.map(([number])=>makeBadge(String(number)));
  const monogram=makeBadge('LY');
  const n=128, spherePixels=view.createImageData(n,n);
  ball.width=ball.height=n;
  const normals=[];
  for(let py=0;py<n;py++)for(let px=0;px<n;px++){
    const nx=(px+.5-n/2)/(n/2),ny=(n/2-py-.5)/(n/2),rr=nx*nx+ny*ny;
    if(rr<1)normals.push([4*(py*n+px),nx,ny,Math.sqrt(1-rr),clamp((1-Math.sqrt(rr))*n*.7,0,1)]);
  }
  function spin(dx,dy){
    const length=Math.hypot(dx,dy);if(length<.01)return;
    const half=(length/r)*.5,s=Math.sin(half)/length;
    const a=Math.cos(half),b=dy*s,c=dx*s;
    const [qw,qx,qy,qz]=orientation;
    const q=[a*qw-b*qx-c*qy,a*qx+b*qw+c*qz,a*qy+c*qw-b*qz,a*qz+b*qy-c*qx];
    const mag=Math.hypot(...q);orientation=q.map(k=>k/mag);
  }
  function drawSphere(returnColour,wash=0,spell=0,now=0){
    const [a,b,c,d]=orientation;
    const xx=1-2*(c*c+d*d),xy=2*(b*c+a*d),xz=2*(b*d-a*c);
    const yx=2*(b*c-a*d),yy=1-2*(b*b+d*d),yz=2*(c*d+a*b);
    const zx=2*(b*d+a*c),zy=2*(c*d-a*b),zz=1-2*(b*b+c*c);
    const dst=spherePixels.data;
    const returning=returnColour!==undefined;
    const rgb=returning ? solids[7][1].map((ink,i)=>ink+([186,185,176][i]-ink)*wash)
      : palette[Math.round(progress*(palette.length-1))];
    const numberBadge=badges[Math.round(progress*(badges.length-1))];
    for(const [i,nx,ny,nz,edge] of normals){
      const lx=xx*nx+xy*ny+xz*nz,ly=yx*nx+yy*ny+yz*nz,lz=zx*nx+zy*ny+zz*nz;
      // The roller lays pigment onto the rotating surface. Its wet edge follows
      // the same material coordinates as the number and the LY inlay.
      const coat=returning?clamp((returnColour*1.24-(.5+.39*lx+.10*ly))/.22,0,1):0;
      const badge=lz<0?monogram:returning?(coat>.5?badges[0]:badges[7]):numberBadge;
      const distance=Math.hypot(lx,ly);
      const alpha=clamp((badgeRadius-distance)*n*.55+.5,0,1);
      let j=0;
      if(alpha){
        const u=clamp(Math.floor((.5+(lz>=0?lx:-lx)/(2*badgeRadius))*badgeSize),0,badgeSize-1);
        const v=clamp(Math.floor((.5-ly/(2*badgeRadius))*badgeSize),0,badgeSize-1);
        j=4*(v*badgeSize+u);
      }
      const light=clamp(.37+.66*(nz*.75-nx*.38+ny*.52),.24,1);
      const reflection=Math.max(0,nz*.78-nx*.39+ny*.49);
      const shine=48*Math.pow(reflection,13)+138*Math.pow(reflection,85);
      const glint=spell*Math.max(0,1-Math.abs(nz-.39)*5);
      for(let k=0;k<3;k++){
        const pigment=rgb[k]+(solids[0][1][k]-rgb[k])*coat;
        dst[i+k]=(pigment*(1-alpha)+badge[j+k]*alpha)*light+shine+glint*(k===2?6:23);
      }
      dst[i+3]=edge*255;
    }
    view.putImageData(spherePixels,0,0);
    if(wash>0&&wash<1){
      view.save();view.globalAlpha=Math.sin(Math.PI*wash)*.86;
      // Suds catch the light on the turning upper surface, then clear away.
      for(let i=0;i<10;i++){
        const t=(now/790+i*.313)%1, a=2.9+i*.26+t*.54;
        const radius=(1.8+2.4*Math.sin(i*4.7)**2)*Math.sin(Math.PI*t);
        const reach=n*(.3+t*.12),cx=n/2+Math.cos(a)*reach,cy=n/2+Math.sin(a)*reach;
        view.beginPath();view.arc(cx,cy,radius,0,Math.PI*2);
        view.fillStyle='#edf9f744';view.fill();view.strokeStyle='#e2f3f1';view.lineWidth=1;view.stroke();
        view.fillStyle='#fff';view.fillRect(cx-radius*.45,cy-radius*.55,.95,.95);
      }
      view.restore();
    }
    if(spell>.01){
      view.save();view.translate(n/2,n/2);view.rotate(-.45);view.globalAlpha=spell*.95;
      view.strokeStyle='#f5dea1';view.lineWidth=1.25;
      const orbit=now/520;
      view.beginPath();view.ellipse(0,0,n*.467,n*.22,0,orbit,orbit+2.4);view.stroke();
      const cx=Math.cos(orbit)*n*.467,cy=Math.sin(orbit)*n*.22;
      view.beginPath();view.moveTo(cx-4,cy);view.quadraticCurveTo(cx,cy,cx,cy-7);
      view.quadraticCurveTo(cx,cy,cx+4,cy);view.quadraticCurveTo(cx,cy,cx,cy+7);
      view.quadraticCurveTo(cx,cy,cx-4,cy);view.fillStyle='#fff6cc';view.fill();view.restore();
    }
  }
  function layout(){
    w=document.documentElement.clientWidth;h=innerHeight;
    const ratio=Math.min(devicePixelRatio||1,2);
    paper.width=Math.round(w*ratio);paper.height=Math.round(h*ratio);ink.setTransform(ratio,0,0,ratio,0,0);
    base=phoneLayout.matches?12:clamp(.0164*w,14,34);
  }
  function topPosition(){
    return {x:phoneLayout.matches?base+2:w*.281,y:phoneLayout.matches?78:Math.min(.147*w,.42*h)};
  }
  function measureHome(){
    const runStart=runout.getBoundingClientRect().top+scrollY;
    const entrance=Math.max(0,runStart-h);
    const maxScroll=Math.max(1,document.documentElement.scrollHeight-h);
    progress=clamp(scrollY/maxScroll,0,1);
    pocket.idle(w,h,base,progress,Math.max(0,maxScroll-scrollY));
    if(progress<.93)pocketAimed=false;
    const travel=clamp(scrollY/Math.max(1,entrance),0,1);
    let blend=clamp((scrollY-entrance)/Math.max(1,maxScroll-entrance),0,1);
    blend=blend*blend*(3-2*blend);runoutBlend=blend;
    const {x:railX,y:startY}=topPosition();
    // Ease out of the margin in a shallow arc, turning towards the open page.
    return {x:railX+(w*.50-railX)*blend*(.58+.42*blend),
      y:(startY+(h-base*2-startY)*travel)*(1-blend)+h*.50*blend};
  }
  function drawTrail(now){
    ink.clearRect(0,0,w,h);
    paint.draw(ink,now,w,h,scrollY);
    if(loose && !free && Math.hypot(x-home.x,y-home.y)>r){
      ink.strokeStyle='#656565';ink.lineWidth=1;ink.beginPath();ink.arc(home.x,home.y,base*.8,0,2*Math.PI);ink.stroke();
      ink.fillStyle='rgb('+palette[Math.round(progress*(palette.length-1))].join(',')+')';ink.beginPath();ink.arc(home.x,home.y,base*.2,0,2*Math.PI);ink.fill();
    }
  }
  function tick(now){
    frame=0;const elapsed=now-previousTime,dt=clamp(elapsed/16.667,.3,2.3);previousTime=now;
    if(pocket.active){
      const p=pocket.sample(now);
      if(p.done){finishReturn();return}
      r=p.r;
      if(p.ride===undefined||p.ride!==lastReturnRide){
        if(p.alpha>0&&ball.style.opacity!=='0')spin(p.x-x,p.y-y);
        drawSphere(p.colour,p.wash,p.spell,(p.ride||0)*6900);
      }
      lastReturnRide=p.ride;
      x=p.x;y=p.y;positionBall();
      ball.style.maskImage=p.lip>0?'linear-gradient(to bottom,transparent '+(p.lip-4)+'px,black '+(p.lip+3)+'px)':'';
      ball.style.opacity=p.alpha;
      wake();return;
    }
    const scrolled=scrollY-scrollPrev;scrollPrev=scrollY;home=measureHome();r=base*(1+1.9*runoutBlend);
    if(!Number.isFinite(x)){x=home.x;y=home.y}
    const beforeX=x,beforeY=y;
    // On a jump to the bottom, let the ball clear the margin as it grows.
    if(!free&&!loose)r=Math.min(r,Math.max(base,Math.min(x,w-x,y,h-y)));
    if(runoutBlend>.99&&!free && (loose || Math.hypot(home.x-x,home.y-y)<base)){
      const speed=Math.hypot(vx,vy);
      // Carry the incoming velocity into free play. On a very slow arrival,
      // feed a small follow-through along the tangent over several frames.
      heading=speed>.15?Math.atan2(vy,vx):Math.atan2(h*.50-(h-base*2),1.42*(w*.50-(phoneLayout.matches?base+2:w*.281)));
      wheelForward=reduced||loose?0:Math.max(0,1.6-speed);
      wheelSide=0;coastStart=now;free=true;loose=true;
    }
    if(runoutBlend<.93&&free){free=false;loose=true;wheelForward=wheelSide=0}
    if(held!==null){
      const ax=clamp(aim.x-offset.x,r,w-r),ay=clamp(aim.y-offset.y,r,h-r);
      // A little rolling inertia rounds the turn when the hand changes direction.
      for(let left=dt;left>.001;left-=.5){
        const step=Math.min(left,.5),damping=Math.pow(.64,step);
        vx=(vx+(ax-x)*.32*step)*damping;vy=(vy+(ay-y)*.32*step)*damping;
        x=clamp(x+vx*step,r,w-r);y=clamp(y+vy*step,r,h-r);
      }
    }else if(free){
      const speed=Math.hypot(vx,vy);
      if(speed>.15)heading=Math.atan2(vy,vx);
      const portion=1-Math.pow(.88,dt);
      const gain=portion*clamp(1-speed/(phoneLayout.matches?13:17),0,1);
      vx+=(Math.cos(heading)*wheelForward+wheelSide)*gain;
      vy+=Math.sin(heading)*wheelForward*gain;
      wheelForward*=1-portion;wheelSide*=1-portion;
      x+=vx*dt;y+=vy*dt;
      if(x<r||x>w-r){if((x<r&&vx<0)||(x>w-r&&vx>0))vx*=-.8;x=clamp(x,r,w-r)}
      if(y<r||y>h-r){if((y<r&&vy<0)||(y>h-r&&vy>0))vy*=-.8;y=clamp(y,r,h-r)}
      const drag=Math.pow(.987,dt);
      vx*=drag;vy*=drag;
    }else{
      const k=loose?.010:.115,friction=Math.pow(loose?.934:.64,dt);
      vx=(vx+(home.x-x)*k*dt)*friction;vy=(vy+(home.y-y)*k*dt)*friction;
      if(runoutBlend>0&&!loose){
        const limit=clamp(base*.34,4,8),speed=Math.hypot(vx,vy);
        if(speed>limit){vx*=limit/speed;vy*=limit/speed}
      }
      x+=vx*dt;y+=vy*dt;
      if(Math.hypot(x-home.x,y-home.y,vx,vy)<.16){x=home.x;y=home.y;vx=vy=0;loose=false}
    }
    if(pocketAimed&&pocket.catches(beforeX,beforeY,x,y,r)){
      pocket.begin(now,x,y,r,base,w,h,topPosition());
      if(held!==null&&ball.hasPointerCapture(held))ball.releasePointerCapture(held);
      held=null;document.body.classList.remove('rolling');pocketAimed=false;
      if(matchMedia('(prefers-reduced-motion:reduce)').matches)finishReturn();else wake();
      return;
    }
    const world={x,y:y+scrollY,progress},moving=lastWorld?Math.hypot(x-lastWorld.x,world.y-lastWorld.y):0;
    if(lastWorld && moving>.12){
      paint.add(lastWorld,world,r,now,elapsed);
      spin(world.x-lastWorld.x,world.y-lastWorld.y);
    }
    lastWorld=world;
    if(moving>.02||scrolled||!ball.style.transform||needsPaint){
      drawSphere();
      positionBall();
      needsPaint=false;
    }
    drawTrail(now);
    if(held!==null||paint.visible||Math.abs(vx)+Math.abs(vy)>.06||Math.hypot(x-home.x,y-home.y)>.2&&!free)wake();
  }
  let needsPaint=true;
  function positionBall(){
    ball.style.width=ball.style.height=2*r+'px';
    ball.style.transform='translate3d('+(x-r)+'px,'+(y-r)+'px,0)';
  }
  function finishReturn(){
    pocket.finish();ball.style.opacity=ball.style.maskImage='';reset();
  }
  function wake(){if(!frame)frame=requestAnimationFrame(tick)}
  function reset(){
    lastReturnRide=undefined;
    if(pocket.active){layout();pocket.resize(w,h,base,topPosition());wake();return}
    pocketAimed=false;
    layout();home=measureHome();r=base*(1+1.9*runoutBlend);x=home.x;y=home.y;vx=vy=0;lastWorld=null;
    free=loose=false;wheelForward=wheelSide=0;scrollPrev=scrollY;
    if(held!==null&&ball.hasPointerCapture(held))ball.releasePointerCapture(held);
    held=null;document.body.classList.remove('rolling');
    paint.reset(phoneLayout.matches ? h : 0);needsPaint=true;wake();
  }
  ball.onpointerdown=e=>{
    if(pocket.active||held!==null||e.button!==0)return;
    pocketAimed=progress>=.93;
    e.preventDefault();held=e.pointerId;document.body.classList.add('rolling');loose=true;aim={x:e.clientX,y:e.clientY};offset={x:e.clientX-x,y:e.clientY-y};
    lastPointer={x:e.clientX,y:e.clientY,t:performance.now()};vx=vy=0;wheelForward=wheelSide=0;ball.setPointerCapture(held);wake();
  };
  addEventListener('pointermove',e=>{
    if(held!==e.pointerId)return;
    if(progress>=.93)pocketAimed=true;
    const t=performance.now(),elapsed=Math.max(8,t-lastPointer.t);
    lastPointer={x:e.clientX,y:e.clientY,t,throwX:clamp((e.clientX-lastPointer.x)*16/elapsed,-38,38),throwY:clamp((e.clientY-lastPointer.y)*16/elapsed,-38,38)};
    aim={x:e.clientX,y:e.clientY};wake();
  },{passive:true});
  function release(e){
    if(held!==e.pointerId)return;
    const now=performance.now();held=null;document.body.classList.remove('rolling');
    if(e.type==='pointerup'&&now-lastPointer.t<110){vx=vx*.72+(lastPointer.throwX||0)*.28;vy=vy*.72+(lastPointer.throwY||0)*.28}else{vx=vy=0}
    if(reduced){vx*=.25;vy*=.25}wake();
  }
  addEventListener('pointerup',release);addEventListener('pointercancel',release);ball.onlostpointercapture=release;
  addEventListener('blur',()=>{if(held!==null)release({pointerId:held,type:'blur'})});
  ball.onkeydown=e=>{
    if(pocket.active)return;
    const impulse={ArrowRight:[13,0],ArrowLeft:[-13,0],ArrowUp:[0,-13],ArrowDown:[0,13],Enter:[14,-8],' ':[14,-8]}[e.key];
    if(!impulse)return;e.preventDefault();pocketAimed=progress>=.93;loose=true;vx+=impulse[0];vy+=impulse[1];wake();
  };
  addEventListener('scroll',wake,{passive:true});
  addEventListener('wheel',e=>{
    if(pocket.active||!free||held!==null||e.ctrlKey||e.deltaY<0)return;
    if(e.deltaY||e.deltaX)pocketAimed=true;
    const unit=e.deltaMode===1?16:e.deltaMode===2?h:1;
    const gain=.023*clamp((performance.now()-coastStart)/300,0,1)*(reduced?.35:1);
    wheelForward=clamp(wheelForward+e.deltaY*unit*gain,0,6);
    wheelSide=clamp(wheelSide+e.deltaX*unit*gain,-6,6);
    wake();
  },{passive:true});
  addEventListener('keydown',e=>{
    if(!pocket.active)return;
    if(e.key==='Escape'){e.preventDefault();finishReturn()}
    else if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))e.preventDefault();
  });
  addEventListener('resize',reset);reset();
})();
