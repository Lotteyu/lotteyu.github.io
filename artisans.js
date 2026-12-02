// Animate the original ink drawing. Each vertical section has a shared edge
// with its neighbour. The sleeves flex; beyond the wrist the tool moves rigidly.
const artisanTools=[
  {wrist:144,tip:[187,115],period:1.1,push:8,sweep:.12},
  {wrist:136,tip:[186,108],period:2.3,push:2,sweep:.07},
  {wrist:127,tip:[182,106],period:1.8,push:4,sweep:.22},
  {wrist:144,tip:[181,104],period:2.1,push:3,sweep:.09},
  {wrist:131,tip:[182,100],period:2.4,push:3,sweep:.08},
  {wrist:145,tip:[187,97],period:1.35,push:7,sweep:.13}
];
function drawArtisan(c,image,cell,clock,activity,aim){
  const tool=artisanTools[cell], phase=clock*.001*Math.PI*2/tool.period+cell;
  const weight=.1+.9*activity, joint=76;
  const tilt=weight*Math.sin(phase)*tool.sweep+
    Math.max(-.44,Math.min(.44,aim))*activity;
  const advance=tool.push*Math.cos(phase)*weight;
  const [tx,ty]=tool.tip, sx=cell%3*192,sy=Math.floor(cell/3)*192;
  const cs=Math.cos(tilt),sn=Math.sin(tilt);
  c.save();c.translate(-.5,-.5);c.scale(1/192,1/192);
  c.drawImage(image,sx,sy,joint,192,0,0,joint,192);
  // Blend into the wrist rotation with a zero-slope ease at both ends.
  function deform(x,y){
    const u=Math.max(0,Math.min(1,(x-joint)/(tool.wrist-joint))),t=u*u*(3-2*u);
    return {x:x+t*(advance+(x-tool.wrist)*(cs-1)-(y-ty)*sn),
      y:y+t*((x-tool.wrist)*sn+(y-ty)*(cs-1))};
  }
  // Shear each sleeve strip about its midline. A subpixel overlap closes
  // filtering seams; the hand and tool beyond it share one rigid transform.
  for(let x=joint;x<tool.wrist;x+=4){
    const width=Math.min(4,tool.wrist-x);
    const p=deform(x,ty),q=deform(x+width,ty),top=deform(x,ty+1);
    c.save();c.transform((q.x-p.x)/width,(q.y-p.y)/width,top.x-p.x,top.y-p.y,p.x,p.y);
    c.drawImage(image,sx+x,sy,width+.45,192,0,-ty,width+.45,192);c.restore();
  }
  c.translate(tool.wrist+advance,ty);c.rotate(tilt);
  const end=cell===4?144:192;
  c.drawImage(image,sx+tool.wrist,sy,end-tool.wrist,192,0,-ty,end-tool.wrist,192);
  if(cell===4){
    c.translate(13,0);
    const barrel=new Path2D('M-3 -5 L8 -7 18 -6 31 -12 38 -12 38 12 31 12 18 6 8 7 -3 5Z');
    const brass=c.createLinearGradient(0,-12,0,12);
    for(const [n,col] of [[0,'#695c4b'],[.29,'#e2d4b4'],[.48,'#ae9777'],[1,'#715e47']])brass.addColorStop(n,col);
    c.fillStyle=brass;c.fill(barrel);c.strokeStyle='#605746';c.lineWidth=1.6;c.stroke(barrel);
    c.fillStyle='#344774';c.fillRect(3,-12,9,6);c.fillRect(35,-11,3,22);
  }
  c.restore();
  const tip=deform(tx,ty);
  return {x:tip.x/192-.5,y:tip.y/192-.5};
}
