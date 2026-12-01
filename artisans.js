// Fixed torso silhouettes and shoulder pivots in the illustration's 192px cells.
const artisanPoses=[
  ['M0 0H124L122 75 129 91 112 103 94 100 89 115 83 139 118 144 119 192H0Z',[56,100],[113,86]],
  ['M0 0H118L118 66 127 88 109 99 87 101 81 130 72 145 111 156 108 192H0Z',[43,98],[108,82]],
  ['M0 0H121L116 78 124 94 106 104 89 100 82 127 73 145 88 169 91 192H0Z',[46,110],[110,90]],
  ['M0 0H130L126 66 127 78 112 91 91 89 87 114 74 129 104 137 110 192H0Z',[49,88],[114,68]],
  ['M0 0H117L113 56 123 72 106 89 86 85 78 104 72 119 103 130 111 192H0Z',[47,83],[104,69]],
  ['M0 0H116L114 59 123 74 104 89 78 86 72 111 63 122 104 145 100 192H0Z',[45,89],[107,69]]
].map(([outline,near,far])=>({body:new Path2D(outline),near,far}));

function drawArtisan(c,image,cell,clock,activity){
  const pose=artisanPoses[cell],ta=2*Math.PI;
  const tempo=[1.28,2.05,2.3,1.85,1.54,2.1][cell];
  const phase=clock/1000*ta/tempo+1.18*cell;
  const beat=Math.sin(phase),lift=Math.cos(phase),power=.52+.48*activity;
  const x=[125,134,121,122,128,118][cell]+[21,5,9,6,24,18][cell]*beat*power;
  const y=[119,116,116,103,103,108][cell]+[3,6,13,3,4,12][cell]*lift*power;
  const tilt=[-.10,.02,-.24,-.18,-.04,-.12][cell]+[.045,.16,.53,.16,.065,.30][cell]*lift*power;
  c.save();c.translate(-.5,-.5);c.scale(1/192,1/192);
  c.lineJoin=c.lineCap='round';
  const ink='#4e463a',linen=cell===1?'#b7ad98':'#e5d9c5',skin='#d8ac7c';
  function line(ax,ay,bx,by,colour,width){
    c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.strokeStyle=colour;c.lineWidth=width;c.stroke();
  }
  function disk(cx,cy,r,fill){
    c.beginPath();c.arc(cx,cy,r,0,ta);c.fillStyle=fill;c.fill();
  }
  function shape(d,fill,edge=ink){
    const p=new Path2D(d);c.fillStyle=fill;c.fill(p);
    if(edge){c.strokeStyle=edge;c.lineWidth=1.8;c.stroke(p)}
  }
  // Solve a two-link arm for each hand separately. The inner hand steadies
  // the handle while the outer elbow supplies the push. Boots and head stay put.
  function arm(pivot,goal,side){
    const [ax,ay]=pivot,dx=goal.x-ax,dy=goal.y-ay,dist=Math.hypot(dx,dy)||1;
    const upper=side>0?42:34,lower=side>0?42:32;
    const reach=Math.max(Math.abs(upper-lower)+.1,Math.min(dist,upper+lower-.1));
    const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
    const bend=side*Math.sqrt(Math.max(0,upper*upper-along*along));
    const ex=ax+(along*dx-bend*dy)/dist,ey=ay+(along*dy+bend*dx)/dist;
    const cuffX=ex+(goal.x-ex)*.23,cuffY=ey+(goal.y-ey)*.23;
    line(ex,ey,goal.x,goal.y,ink,11);line(ex,ey,goal.x,goal.y,skin,8.4);
    c.save();c.translate(ax,ay);c.rotate(Math.atan2(ey-ay,ex-ax));
    const L=upper;
    shape(`M-5 -9 Q10 -16 ${L-8} -9 Q${L+9} -8 ${L+7} 1 Q${L+3} 12 ${L-10} 10 Q6 15 -5 9Z`,linen);
    for(let j=8;j<L;j+=6)line(j,-8,j-3,-2,'#8f8372',1);
    c.restore();
    line(ex,ey,cuffX,cuffY,ink,13);line(ex,ey,cuffX,cuffY,linen,10);
  }
  function grip(d){
    return {x:x+d*Math.cos(tilt),y:y+d*Math.sin(tilt)};
  }
  const near=cell===5?{x:85,y:111}:grip(-14),far=grip(12);
  arm(pose.far,far,-1);arm(pose.near,near,1);
  c.save();c.clip(pose.body);
  c.drawImage(image,cell%3*192,Math.floor(cell/3)*192,192,192,0,0,192,192);c.restore();

  c.save();c.translate(x,y);c.rotate(tilt);
  if(cell===0){
    line(-25,0,49,0,ink,6);line(-25,0,49,0,'#b59362',3.8);
    shape('M44 -16L53 -16 55 15 45 15Z','#bb9464');
    for(let i=-14;i<15;i+=3)line(54,i,64,i+beat,'#8c7760',2.2);
  }else if(cell===1){
    shape('M-24 -5L14 -5 30 -2 47 -5 47 5 30 2 14 5 -24 5Z','#b89a65');
    for(const k of [-16,13,46])line(k,-5,k,5,'#6c5a3e',2);
  }else if(cell===2){
    line(-24,0,60,0,ink,4.8);line(-24,0,60,0,'#ccab64',2.5);
    shape('M60 -10L63 -3 72 -2 65 3 66 12 59 6 51 10 54 2 49 -4 57 -4Z','#d5b268');
  }else if(cell===3){
    const gap=10+6*lift;
    line(-23,0,30,-gap,'#826942',4);line(-23,0,30,gap,'#826942',4);
    line(30,-gap,34,3-gap,'#5e5b53',2.6);line(30,gap,34,gap-3,'#5e5b53',2.6);
    disk(-11,0,4,'#c3a668');
  }else if(cell===4){
    line(-25,0,24,0,'#344463',6);
    line(24,0,35,0,'#666967',2.8);line(35,0,35,-12,'#666967',2.8);
    line(35,-12,48,-12,'#666967',2.8);line(48,-14,48,15,ink,12);
    line(48,-14,48,15,'#374e8c',9.4);line(46,-12,46,12,'#7a91be',1.8);
  }else{
    line(-12,0,37,0,'#876a47',6);
    shape('M33 -6L44 -6 44 6 33 6Z','#b8b7aa');
    shape('M44 -6Q54 -9 62 -6L62 6 44 6Z','#334c8d');
  }
  c.restore();
  if(cell===5){disk(85,105,14,ink);disk(85,104,12,'#c5bfb0');disk(85,104,9,'#34508e')}
  for(const hand of [near,far]){
    c.save();c.translate(hand.x,hand.y);c.rotate(tilt);
    shape('M-6 -3Q-5 -8 0 -6L5 -4Q9 -1 5 4Q3 7 -3 5L-7 3Z',skin);
    line(0,0,3,3,'#aa7854',1.1);c.restore();
  }
  c.restore();
  return {x:(x+48*Math.cos(tilt))/192-.5,y:(y+48*Math.sin(tilt))/192-.5};
}
