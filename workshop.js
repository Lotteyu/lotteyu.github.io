// All distances, the wire taper and the crew's cues share one arc-length scale.
const workshopCrew=new Image();
workshopCrew.src='assets/workshop-crew.png';
const workshopFurniture=new Image();
workshopFurniture.src='assets/workshop-furniture.webp';

function createWireWorkshop(canvas,w,h,mouth,large,small,home){
  const reach=mouth.x-home.x, startY=large+2;
  const narrow=w<600;
  // A single swept half-ellipse has continuous curvature through the bend.
  // Its vertical inlet meets the collar; the tilted exit eases back to home.
  const depth=h*(narrow?.79:.76)-(startY+home.y)/2;
  let length=0;
  const curve=[];
  for(let i=0;i<=640;i++){
    const t=i/640,angle=Math.PI*t,sine=Math.sin(angle),along=(1-Math.cos(angle))/2;
    const x=mouth.x-reach*along+reach*(narrow?.19:-.13)*sine*along;
    const y=startY+(home.y-startY)*along+depth*sine;
    const prev=curve[curve.length-1];
    if(prev)length+=Math.hypot(x-prev.x,y-prev.y);
    curve.push({x,y,length});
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
  function meshSection(first,last,f,load){
    const mesh=new Path2D();
    let previous;
    for(let i=first;i<=last;i++){
      const row=rows[i],distance=(i/bays-f)*length;
      const pressure=load?Math.exp(-((distance/(load.r*1.25))**2)):0;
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
  // Reuse unloaded wire panels. Only resample the few panels under the ball.
  const panels=[];
  for(let first=0;first<bays;first+=8){
    const last=Math.min(first+8,bays);
    panels.push({first,last,rest:meshSection(first,last,0,null)});
  }
  function loadedMesh(f){
    const mesh=new Path2D(),load=at(f),extent=load.r*3.5/length;
    for(const {first,last,rest} of panels){
      const nearby=first/bays<=f+extent&&last/bays>=f-extent;
      mesh.addPath(nearby?meshSection(first,last,f,load):rest);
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
  // Furnish the room on a separate floor plate, behind the moving mesh.
  const floor=document.createElement('canvas');
  floor.width=canvas.width;floor.height=canvas.height;
  const room=floor.getContext('2d');
  room.setTransform(dpr,0,0,dpr,0,headroom*dpr);
  function furnish(){
    room.clearRect(0,0,w,h);
    if(!workshopFurniture.naturalWidth)return;
    const placed=[];
    function placeProp(cell,cx,cy,size,angle){
      // Find the nearest clear patch of floor. Keep walkways around crew and rails.
      let best,score=Infinity;
      for(const factor of [1,.83,.68]){
        const side=size*factor,rad=side*.49;
        for(let ring=0;ring<=8;ring++){
          const steps=ring?16:1;
          for(let j=0;j<steps;j++){
            const a=j*Math.PI*2/steps;
            const x=cx+Math.cos(a)*ring*crewSize*.38,y=cy+Math.sin(a)*ring*crewSize*.38;
            if(x-rad<3||y-rad<4||x+rad>w-3||y+rad>h-4)continue;
            if(Math.hypot(x-mouth.x,y)<mouth.r+rad)continue;
            if(rows.some(p=>Math.hypot(x-p.x,y-p.y)<rad+p.r+4))continue;
            if(crew.some(p=>Math.hypot(x-p.x,y-p.y)<rad+crewSize*.42))continue;
            if(placed.some(p=>Math.hypot(x-p.x,y-p.y)<rad+p.rad+5))continue;
            const cost=ring+(1-factor)*9;
            if(cost<score){score=cost;best={x,y,rad,side}}
          }
          if(best&&score<=ring)break;
        }
      }
      if(!best)return;
      const {x,y,side}=best,tile=workshopFurniture.width/3;
      room.save();room.translate(x,y);room.rotate(angle);
      room.drawImage(workshopFurniture,cell%3*tile,Math.floor(cell/3)*tile,tile,tile,-side/2,-side/2,side,side);
      room.restore();placed.push(best);return best;
    }
    function besideWorker(worker,cell,scale,angle,along=0){
      const p=crew[worker],d=crewSize*(.48+scale/2);
      const dx=Math.cos(p.angle),dy=Math.sin(p.angle);
      return placeProp(cell,p.x-d*dx-along*dy,p.y-d*dy+along*dx,crewSize*scale,angle);
    }
    function besideRail(f,side,cell,scale,angle,gap=.12){
      const p=at(f),d=side*(p.r+crewSize*(scale*.5+gap));
      return placeProp(cell,p.x+p.nx*d,p.y+p.ny*d,crewSize*scale,angle);
    }
    // The joiner works from the outside of the bend. Leave a passage
    // between the bench and the rail, with supplies tucked off its short end.
    const bench=besideRail(narrow?.60:.68,-1,0,narrow?1.40:1.66,-.36,.34);
    if(bench){
      placeProp(6,bench.x+bench.side*.60,bench.y+bench.side*.56,
        crewSize*.96,.19);
    }
    besideWorker(1,1,1.17,-.24,crewSize*.16);
    besideWorker(1,7,.76,.43,-crewSize*.82);
    besideWorker(4,3,1.23,-.29,crewSize*.12);
    besideWorker(3,4,1.03,.34,-crewSize*.23);
    // Turn the loose chair toward the rug, with the fern behind its shoulder.
    const tea=besideRail(.91,1,2,narrow?1.52:1.8,-.23);
    if(tea){
      const chair=placeProp(5,tea.x+tea.side*.56,tea.y-tea.side*.48,crewSize*1.06,.66);
      const anchor=chair||tea;
      placeProp(8,anchor.x+anchor.side*.48,anchor.y+anchor.side*.29,crewSize*.74,.27);
    }
  }
  furnish();
  let furnished=!!workshopFurniture.naturalWidth;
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
    if(!furnished&&workshopFurniture.naturalWidth){furnish();furnished=true}
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(floor,0,0);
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
