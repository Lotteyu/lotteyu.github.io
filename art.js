(() => {
  const $ = id => document.getElementById(id);
  const tau = 2 * Math.PI;
  const ink = '#273dc1';
  function surface(canvas) {
    const {width:w,height:h} = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(w * ratio), height = Math.round(h * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width; canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0); ctx.clearRect(0,0,w,h);
    return {ctx,w,h};
  }

  let yaw = -.22, pitch = .72;
  function drawOrbit(canvas) {
    const {ctx,w,h} = surface(canvas);
    ctx.fillStyle='#e9edfb';ctx.fillRect(0,0,w,h);
    const rings = [], scale = Math.min(w*.212,h*.33);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    for(let i=0;i<116;i++) {
      const t = i*tau/116, ct = Math.cos(t), st = Math.sin(t);
      const path = new Path2D();
      let depth = 0;
      for(let j=0;j<=56;j++) {
        const u=j*tau/56;
        const twist = t+.45, a=.43*Math.cos(u), b=.215*Math.sin(u);
        const radial=1.04+.1*Math.cos(2*t-.5)+a*Math.cos(twist)-b*Math.sin(twist);
        const x=radial*ct, y=radial*st;
        const z=.41*Math.sin(2*t+.4)+a*Math.sin(twist)+b*Math.cos(twist);
        const dx=x*cy-y*sy, dy=x*sy+y*cy;
        const screenY=dy*cp-z*sp;
        const tilt=-.18;
        const px=w*.51+(dx*Math.cos(tilt)-screenY*Math.sin(tilt))*scale;
        const py=h*.47+(dx*Math.sin(tilt)+screenY*Math.cos(tilt))*scale;
        j ? path.lineTo(px,py) : path.moveTo(px,py);
        depth+=dy*sp+z*cp;
      }
      path.closePath(); rings.push({path,depth});
    }
    rings.sort((a,b)=>a.depth-b.depth);
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(.85,scale*.0085);
    rings.forEach(({path})=>{ctx.fillStyle='rgba(232,237,252,.36)';ctx.fill(path);ctx.stroke(path)});
  }
  function graph(canvas, phase, focus) {
    const {ctx,w,h}=surface(canvas);ctx.fillStyle='#e9ebe2';ctx.fillRect(0,0,w,h);
    const pts=Array.from({length:16},(_,i)=>{
      const t=i*tau/16+phase*.3;
      const radius=.79+.10*Math.sin(3*t+phase);
      return [w*(.5+.43*radius*Math.cos(t)),h*(.5+.51*radius*Math.sin(t))];
    });
    if(focus)pts[0]=focus;
    ctx.strokeStyle='#586958';ctx.lineWidth=Math.max(.58,w*.0011);
    pts.forEach(([x,y],i)=>{
      [1,4,7].forEach(step=>{const [nx,ny]=pts[(i+step)%pts.length];ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(nx,ny);ctx.stroke()});
    });
    ctx.fillStyle='#243c2a';pts.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,Math.max(1.35,w*.006),0,tau);ctx.fill()});
  }
  function waves(canvas, phase, focus) {
    const {ctx,w,h}=surface(canvas);ctx.fillStyle='#f2e4d7';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#a54e37';ctx.lineWidth=Math.max(.8,w*.002);
    for(let i=0;i<24;i++){
      ctx.beginPath();
      for(let j=0;j<=150;j++){
        const t=j/150, band=i/23, anchor=focus?focus[0]/w:.52;
        const envelope=Math.exp(-5*(t-anchor)**2);
        const strength=focus?.length? .1+.25*(1-focus[1]/h):.22;
        const y=h*(.06+band*.88+envelope*strength*Math.sin(8*t+phase+band*3.5));
        j?ctx.lineTo(t*w,y):ctx.moveTo(0,y);
      }
      ctx.stroke();
    }
  }
  const studies={
    orbit:{title:'Orbit Study',info:'拖动环面，观察线条在前后交叠处的变化。',action:'转一转',draw:drawOrbit},
    graph:{title:'Graph Paper',info:'按住画布拖动顶点，观察与它相连的边。',action:'重排顶点',draw:graph},
    wave:{title:'Tidal Lines',info:'在画布上滑动，改变波峰的位置和起伏。',action:'移动波峰',draw:waves}
  };
  const dialog=$('study'),canvas=$('studyCanvas'),preview=$('preview');
  let selected='orbit',phase=0,focus=null,drag=null,hover=null;
  function render(){studies[selected].draw(canvas,phase,focus)}
  function hidePreview(){hover=null;preview.hidden=true}
  function showPreview(name){
    if(dialog.open||!matchMedia('(min-width:701px) and (hover:hover)').matches)return;
    hover=name;preview.hidden=false;studies[name].draw($('previewCanvas'),.45,null);
  }
  document.querySelectorAll('[data-project]').forEach(row=>{
    row.onpointerenter=e=>{if(e.pointerType==='mouse')showPreview(row.dataset.project)};
    row.onpointerleave=hidePreview;
  });
  document.querySelectorAll('[data-study]').forEach(b=>{
    b.onfocus=()=>showPreview(b.dataset.study);b.onblur=hidePreview;
    b.onclick=()=>{
      hidePreview();selected=b.dataset.study;phase=0;focus=null;drag=null;
      const s=studies[selected];$('studyTitle').textContent=s.title;$('studyInfo').textContent=s.info;
      $('vary').textContent=s.action;canvas.setAttribute('aria-label',s.info);dialog.showModal();render();
    };
  });
  function update(e){
    const rect=canvas.getBoundingClientRect();
    if(selected==='orbit'){yaw+=(e.clientX-drag.x)*.007;pitch+=(e.clientY-drag.y)*.009}
    else focus=[Math.min(rect.width,Math.max(0,e.clientX-rect.left)),Math.min(rect.height,Math.max(0,e.clientY-rect.top))];
    drag.x=e.clientX;drag.y=e.clientY;render();
  }
  canvas.onpointerdown=e=>{if(drag||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(drag.id);update(e)};
  canvas.onpointermove=e=>{if(drag?.id===e.pointerId)update(e)};
  canvas.onlostpointercapture=()=>{drag=null};
  function vary(){if(selected==='orbit'){yaw+=.6;pitch+=.17}else{phase+=1.2;focus=null}render()}
  $('vary').onclick=vary;canvas.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();vary()}};
  $('close').onclick=()=>dialog.close();
  dialog.onclick=e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()};
  addEventListener('resize',()=>{if(dialog.open)render();if(hover)showPreview(hover)});
})();