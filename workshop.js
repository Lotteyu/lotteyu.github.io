// All distances, the wire taper and the crew's cues share one arc-length scale.
const workshopCrew=new Image();
workshopCrew.src='assets/workshop-crew.png';

function createWireWorkshop(canvas,w,h,mouth,large,small,home){
  const reach=mouth.x-home.x, startY=large+2;
  const narrow=w<600;
  // Place the low point left of centre. Tangents agree at both joins;
  // arc-length sampling below keeps speed and wire spacing evenly paced.
  const shoulderX=mouth.x-reach*.035, shoulderY=h*.45;
  const turnX=mouth.x-reach*(narrow?.44:.59), turnY=h*(narrow?.78:.76);
  const shoulderDX=-reach*.095, shoulderDY=h*.145;
  const turnDX=-reach*(narrow?.34:.26);
  const cubics=[
    [[mouth.x,startY],[mouth.x,startY+(shoulderY-startY)*.45],
      [shoulderX-shoulderDX,shoulderY-shoulderDY],[shoulderX,shoulderY]],
    [[shoulderX,shoulderY],[shoulderX+shoulderDX,shoulderY+shoulderDY],
      [turnX-turnDX,turnY],[turnX,turnY]],
    [[turnX,turnY],[turnX+turnDX,turnY],
      [home.x+reach*(narrow?.19:-.18),home.y+(turnY-home.y)*.50],[home.x,home.y]]
  ];
  let length=0;
  const curve=[];
  for(const [a,b,c,d] of cubics){
    for(let i=curve.length?1:0;i<=220;i++){
      const t=i/220,u=1-t;
      const x=u**3*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t**3*d[0];
      const y=u**3*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t**3*d[1];
      const prev=curve[curve.length-1];
      if(prev)length+=Math.hypot(x-prev.x,y-prev.y);
      curve.push({x,y,length});
    }
  }
  const count=Math.ceil(length/4),route=[];
  let k=1;
  for(let i=0;i<=count;i++){
    const d=length*i/count;
    while(k<curve.length-1&&curve[k].length<d)k++;
    const a=curve[k-1],b=curve[k],t=(d-a.length)/(b.length-a.length);
    route.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  }
  const frames=route.map((p,i)=>{
    const a=route[Math.max(0,i-1)], b=route[Math.min(count,i+1)];
    const dx=b.x-a.x,dy=b.y-a.y,span=Math.hypot(dx,dy)||1;
    return {x:p.x,y:p.y,nx:-dy/span,ny:dx/span,r:large+(small-large)*i/count};
  });
  function at(f){
    const v=Math.min(1,Math.max(0,f))*count, i=Math.min(count-1,Math.floor(v)),t=v-i;
    const a=frames[i],b=frames[i+1];
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,nx:a.nx+(b.nx-a.nx)*t,
      ny:a.ny+(b.ny-a.ny)*t,r:large+(small-large)*v/count};
  }
  function offset(p,lane){
    const d=lane*(p.r+1.5);
    return {x:p.x+d*p.nx,y:p.y+d*p.ny};
  }
  const dpr=Math.min(devicePixelRatio||1,2);
  // Leave space above the deck origin for the part of the pocket visible
  // during the lift. The inlet and wires travel on this one painted surface.
  const headroom=Math.ceil(mouth.r)+4;
  canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil((h+headroom)*dpr);
  canvas.style.top=-headroom+'px';canvas.style.height=(h+headroom)+'px';
  const ctx=canvas.getContext('2d');
  const deck=document.createElement('canvas');
  deck.width=canvas.width;deck.height=canvas.height;
  const wire=deck.getContext('2d');
  wire.setTransform(dpr,0,0,dpr,0,headroom*dpr);wire.lineCap=wire.lineJoin='round';
  function segment(line,a,b){line.moveTo(a.x,a.y);line.lineTo(b.x,b.y)}
  function stroke(c,line,colour,width){
    c.strokeStyle=colour;c.lineWidth=width;c.stroke(line);
  }
  let join=frames.findIndex(p=>p.y>=mouth.r*1.41);
  if(join<1)join=1;
  function rail(lane){
    const line=new Path2D();
    for(let i=join;i<=count;i++){
      const q=offset(frames[i],lane);
      if(i===join)line.moveTo(q.x,q.y);else line.lineTo(q.x,q.y);
    }
    return line;
  }
  const left=rail(-1),right=rail(1);
  const braces=new Path2D(),ties=new Path2D();
  const bays=Math.ceil(length/(w<600?11:17)),columns=w<600?4:6;
  const rows=Array.from({length:bays+1},(_,i)=>at(i/bays));
  // Both selvedges and each fourth (lashed) crossbar carry the load.
  // Only the suspended wire between them yields under the contact patch.
  function loadedMesh(f){
    const mesh=new Path2D(), load=at(f);
    let previous;
    for(let i=0;i<=bays;i++){
      const row=rows[i],distance=(i/bays-f)*length;
      const pressure=Math.exp(-((distance/(load.r*1.25))**2));
      const slack=Math.abs(Math.sin(Math.PI*i/4))*pressure;
      const points=[];
      for(let j=0;j<=columns;j++){
        const lane=2*j/columns-1, q=offset(row,lane);
        const sag=slack*(1-lane*lane)*row.r*.19;
        q.y+=sag;
        q.x-=row.nx*lane*sag*.52;
        points.push(q);
        if(previous&&j){
          segment(mesh,previous[j-1],q);
          segment(mesh,previous[j],points[j-1]);
        }
      }
      previous=points;
    }
    return mesh;
  }
  for(let i=0;i<bays;i++){
    const a=rows[i];
    if(i%4===0&&i/bays>=join/count){
      segment(braces,offset(a,-1.02),offset(a,1.02));
      for(const side of [-1,1]){
        segment(ties,offset(a,side*1.05),offset(at(Math.min(1,i/bays+3.5/length)),side*.95));
      }
    }
  }
  segment(braces,offset(frames[count],-1),offset(frames[count],1));
  // Raised outer wires carry a contact shadow and a narrow polished edge.
  wire.save();wire.translate(1.3,3);
  for(const line of [left,right])stroke(wire,line,'rgba(53,44,32,.12)',1.6);
  wire.restore();
  stroke(wire,braces,'#8a8780',1.15);
  for(const line of [left,right]){
    stroke(wire,line,'#615e59',3.1);stroke(wire,line,'#c6c6bf',1.95);
    wire.save();wire.translate(-.48,-.56);stroke(wire,line,'#fffefa',.79);wire.restore();
  }
  stroke(wire,ties,'#8e7854',2.05);

  const crewSize=Math.max(40,Math.min(78,w*.057,h*.109));
  // Pairs work across from one another, leaving the inside of the U open.
  const crew=[[.19,1,0],[.25,-1,1],[.45,-1,2],[.53,1,3],[.73,1,4],[.81,-1,5]].map(([f,side,cell])=>{
    const p=at(f),clear=p.r+crewSize*([1,4].includes(cell)?.79:.42);
    const margin=crewSize*(cell===1||cell===5?1.05:.65);
    const fits=s=>p.x+s*p.nx*clear>margin&&p.x+s*p.nx*clear<w-margin
      &&p.y+s*p.ny*clear<h-crewSize*.47;
    if(!fits(side)&&fits(-side))side*=-1;
    const dx=p.nx*side,dy=p.ny*side;
    return {f,cell,x:p.x+dx*clear,y:p.y+dy*clear,angle:Math.atan2(-dy,-dx)};
  });
  const tau=Math.PI*2;
  // The hose and two open pigment tins belong to the floor plate, so the
  // workers can lean toward the moving ball independently of their equipment.
  for(const person of [crew[0],crew[1],crew[3],crew[4],crew[5]]){
    wire.save();wire.translate(person.x,person.y);wire.rotate(person.angle);
    wire.scale(crewSize,crewSize);
    const tin=(x,y,r,paint)=>{
      wire.beginPath();wire.ellipse(x+.025,y+.025,r*1.13,r,0,0,tau);
      wire.fillStyle='#b7b3a7';wire.fill();
      wire.beginPath();wire.arc(x,y,r,0,tau);wire.fillStyle='#f5efe0';wire.fill();
      wire.strokeStyle='#595952';wire.lineWidth=.015;wire.stroke();
      wire.beginPath();wire.arc(x,y,r*.78,0,tau);wire.fillStyle=paint;wire.fill();
      wire.beginPath();wire.arc(x,y,r*.64,3.6,5.4);wire.strokeStyle='#fffae6';wire.lineWidth=.014;wire.stroke();
    };
    if(person.cell===0){
      // Slatted drying rack, with a folded cloth and a bar of soap.
      wire.translate(-.73,.09);wire.rotate(.12);
      wire.fillStyle='#a69e8d';wire.fillRect(-.27,-.32,.59,.68);
      wire.fillStyle='#d0bda0';wire.fillRect(-.29,-.35,.57,.67);
      for(let i=0;i<7;i++)
        stroke(wire,new Path2D('M-.25 '+(-.29+i*.089)+' h.49'),'#998a72',.014);
      const towel=new Path2D('M-.23 -.26 Q-.13 -.3 .08 -.25 L.09 .11 Q-.07 .09 -.23 .13 Z');
      wire.fillStyle='#ece8d9';wire.fill(towel);stroke(wire,towel,'#aaa391',.012);
      for(const y of [.03,.065])stroke(wire,new Path2D('M-.22 '+y+' q.16 -.04 .3 -.012'),'#899da1',.014);
      wire.fillStyle='#e6ce94';wire.beginPath();wire.roundRect(.025,.16,.17,.085,.035);wire.fill();
    }else if(person.cell===1){
      const hose=new Path2D('M.15 .24 C.18 .5 -.57 .46 -.63 .24 C-.72 -.03 -.51 -.26 -.31 -.16');
      stroke(wire,hose,'#555e59',.039);stroke(wire,hose,'#b8b7a3',.014);
      tin(-.58,.31,.2,'#a9c0bf');tin(-.92,.08,.17,'#829fa3');
      tin(-.78,.64,.145,'#c5d6d0');
      const handle=new Path2D('M-.98 .09 Q-.92 -.14 -.79 .08');
      stroke(wire,handle,'#746e61',.017);
    }else if(person.cell===3||person.cell===4){
      // A dovetailed tool tray, with dividers or a pair of stained brushes.
      wire.translate(-.65,-.14);wire.rotate(-.19);
      wire.fillStyle='#c0b39a';wire.fillRect(-.28,-.19,.58,.4);
      wire.fillStyle='#dfd3bc';wire.fillRect(-.29,-.22,.56,.39);
      wire.strokeStyle='#88785f';wire.lineWidth=.014;wire.strokeRect(-.29,-.22,.56,.39);
      for(let i=0;i<3;i++){
        const y=-.14+i*.115;
        stroke(wire,new Path2D('M-.22 '+y+' l.32 .018'),'#85704f',.028);
        wire.fillStyle=person.cell===4?['#2f437c','#586795','#8c93ac'][i]:'#a29a85';
        wire.fillRect(.09,y-.018,.12,.055);
      }
      if(person.cell===4){
        tin(-.07,.43,.19,'#334982');
        const supply=new Path2D('M.04 .53 C.23 .78 .49 .55 .44 .36 S.39 .16 .55 .14');
        stroke(wire,supply,'#5f5b53',.042);stroke(wire,supply,'#bcb39e',.018);
      }
    }else{
      tin(-.40,.34,.135,'#203584');tin(-.66,.30,.105,'#577ba9');
    }
    wire.restore();
  }
  function drawWorker(person,f,now){
    const {cell,angle}=person;
    const proximity=Math.max(0,1-Math.abs(person.f-f)/.104);
    const active=proximity*proximity*(3-2*proximity);
    ctx.save();ctx.translate(person.x,person.y);ctx.rotate(angle);
    // Mirror the far crew instead of turning the illustrated faces upside down.
    if(Math.cos(angle)<0)ctx.scale(1,-1);
    const size=crewSize;
    ctx.scale(size,size);
    const ball=at(f),dx=(ball.x-person.x)/size,dy=(ball.y-person.y)/size;
    const forward=dx*Math.cos(angle)+dy*Math.sin(angle);
    const across=(-dx*Math.sin(angle)+dy*Math.cos(angle))*(Math.cos(angle)<0?-1:1);
    const aim=Math.atan2(across,forward);
    let tip={x:.41,y:.06};
    if(workshopCrew.complete&&workshopCrew.naturalWidth){
      tip=drawArtisan(ctx,workshopCrew,cell,now,active,aim);
    }
    // Effects originate at the actual brush, wand or roller tip.
    if(active>.01){
      ctx.globalAlpha=active;
      if(cell===1||cell===4){
        const vx=forward-tip.x,vy=across-tip.y;
        const span=Math.hypot(vx,vy),reach=Math.max(.03,span-ball.r/size+.08);
        ctx.save();ctx.translate(tip.x,tip.y);ctx.rotate(Math.atan2(vy,vx));
        const paint=cell===4, fan=paint?.15:.085;
        const mist=ctx.createLinearGradient(0,0,reach,0);
        mist.addColorStop(0,paint?'#345195':'#83aeba');
        mist.addColorStop(.72,paint?'#5977b998':'#b3d7ddaa');mist.addColorStop(1,'transparent');
        ctx.beginPath();ctx.moveTo(0,-.012);ctx.lineTo(reach,-fan);
        ctx.quadraticCurveTo(reach+.05,0,reach,fan);ctx.lineTo(0,.012);ctx.closePath();
        ctx.fillStyle=mist;ctx.fill();
        for(let i=0;i<36;i++){
          const t=(now/310+i*.618)%1;
          const py=Math.sin(i*73.1)*fan*t;
          ctx.fillStyle=paint?'#395aa3':'#d4e9ea';
          ctx.beginPath();ctx.ellipse(reach*t,py,.009+t*.014,.008,0,0,tau);ctx.fill();
        }
        ctx.restore();
      }
      for(let i=0;i<(cell===1||cell===4?0:8);i++){
        const age=(now/(cell<2?620:870)+i*.382)%1;
        const x=tip.x+age*(cell<2?.42:.34);
        const y=tip.y+Math.sin(i*8.2+age*2)*(age*.16+.03);
        const radius=(.016+.022*Math.sin(i+1)**2)*Math.sin(age*Math.PI);
        ctx.beginPath();
        if(cell===2||cell===3){
          for(let j=0;j<8;j++){
            const a=j*Math.PI/4,len=radius*(j%2?.23:1.65);
            const px=x+Math.cos(a)*len,py=y+Math.sin(a)*len;
            if(j)ctx.lineTo(px,py);else ctx.moveTo(px,py);
          }
          ctx.closePath();ctx.fillStyle='#b48b40';ctx.fill();
        }else{
          ctx.arc(x,y,radius,0,tau);
          ctx.fillStyle=cell<2?'#f9ffff':'#334eab';ctx.fill();
          if(cell<2){ctx.lineWidth=.009;ctx.strokeStyle='#749198';ctx.stroke()}
        }
      }
    }
    ctx.restore();
  }
  function draw(f,now){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(dpr,0,0,dpr,0,headroom*dpr);
    const mesh=loadedMesh(f);
    ctx.save();ctx.translate(1.2,2.8);stroke(ctx,mesh,'#514b3b26',1.4);ctx.restore();
    stroke(ctx,mesh,'#aaa79d',.8);
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(deck,0,0);
    ctx.setTransform(dpr,0,0,dpr,0,headroom*dpr);
    for(const person of crew)drawWorker(person,f,now);
  }
  // A split metal ferrule replaces the front of the rim. Its two cheeks
  // leave the circle tangentially and meet the actual first pair of wires.
  function fitCollar(c){
    const r=mouth.r;
    const p=frames[join];
    const l=offset(p,1),rr=offset(p,-1),cx=mouth.x,angle=.58;
    const sx=Math.cos(angle)*r,sy=Math.sin(angle)*r;
    const shell=new Path2D();
    shell.arc(cx,0,r,Math.PI-angle,2*Math.PI+angle);
    shell.bezierCurveTo(cx+sx-.19*r,sy+.28*r,rr.x-p.ny*.12*r,rr.y-.23*r,rr.x,rr.y);
    shell.lineTo(l.x,l.y);
    shell.bezierCurveTo(l.x-p.ny*.12*r,l.y-.23*r,cx-sx+.19*r,sy+.28*r,cx-sx,sy);
    shell.closePath();
    const lining=c.createLinearGradient(0,-r*.55,0,p.y);
    for(const [pos,col] of [[0,'#1c1c1f'],[.48,'#202023'],[.65,'#3a3938'],[.79,'rgba(108,105,99,.89)'],[.90,'rgba(184,181,170,.55)'],[1,'rgba(222,220,212,0)']])lining.addColorStop(pos,col);
    c.fillStyle=lining;c.fill(shell);
    c.save();c.clip(shell);
    const bounce=c.createRadialGradient(cx-r*.54,-r*.65,0,cx-r*.54,-r*.65,r*1.57);
    bounce.addColorStop(0,'rgba(157,148,131,.36)');
    bounce.addColorStop(.57,'rgba(115,108,97,.12)');bounce.addColorStop(1,'transparent');
    c.fillStyle=bounce;c.fillRect(cx-r,-r,r*2,r*2.5);c.restore();
    const rim=new Path2D();rim.arc(cx,0,r,Math.PI-angle,2*Math.PI+angle);
    stroke(c,rim,'#655f55',3.4);stroke(c,rim,'#eeeae1',1.4);
    for(const [side,end] of [[-1,l],[1,rr]]){
      const flange=new Path2D();
      const next=offset(frames[join+1],-side);
      const factor=.23*r/Math.hypot(next.x-end.x,next.y-end.y);
      const c2x=end.x-(next.x-end.x)*factor,c2y=end.y-(next.y-end.y)*factor;
      flange.moveTo(cx+side*sx,sy);
      flange.bezierCurveTo(cx+side*(sx-.19*r),sy+.28*r,c2x,c2y,end.x,end.y);
      // The folded cheek is wide at the rim and pinches down to one wire.
      const cheek=new Path2D(flange);
      cheek.bezierCurveTo(c2x-side*r*.055,c2y,cx+side*(sx-.29*r),sy+.23*r,cx+side*sx,sy);
      cheek.closePath();
      const metal=c.createLinearGradient(0,sy,0,end.y);
      metal.addColorStop(0,'#827d73');metal.addColorStop(.37,'#cfc9bc');
      metal.addColorStop(.61,'#a8a498');metal.addColorStop(1,'#d4d2ca');
      c.fillStyle=metal;c.fill(cheek);
      stroke(c,flange,'#605d57',3.15);stroke(c,flange,'#bbb9af',1.95);
      c.save();c.translate(-.48,-.56);stroke(c,flange,'#fffdf6',.8);c.restore();
      const t=.42,u=1-t;
      const pinX=u**3*(cx+side*sx)+3*u*u*t*(cx+side*(sx-.19*r))+3*u*t*t*c2x+t**3*end.x-side*r*.029;
      const pinY=u**3*sy+3*u*u*t*(sy+.28*r)+3*u*t*t*c2y+t**3*end.y;
      c.beginPath();c.arc(pinX,pinY,Math.max(1,r*.022),0,tau);
      c.fillStyle='#948674';c.fill();c.strokeStyle='#6f675b';c.lineWidth=.65;c.stroke();
      c.beginPath();c.moveTo(pinX-.8,pinY+.6);c.lineTo(pinX+.8,pinY-.6);c.stroke();
    }
  }
  fitCollar(wire);
  return {at,draw,length};
}
