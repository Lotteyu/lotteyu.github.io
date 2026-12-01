function createPocketReturn() {
  const pocket=document.getElementById('returnPocket');
  const track=document.getElementById('returnTrack');
  const sheet=document.body, reading=[document.querySelector('.profile'),document.querySelector('.content')];
  const unit=t=>Math.min(1,Math.max(0,t));
  const ease=t=>{t=unit(t);return t*t*(3-2*t)};
  const mix=(a,b,t)=>a+(b-a)*t;
  let mouth, trip;
  function holdPage(e){
    if(e.cancelable&&!e.ctrlKey&&(!e.touches||e.touches.length===1))e.preventDefault();
  }

  function place(cx,cy,r) {
    pocket.style.width=pocket.style.height=2*r+'px';
    pocket.style.transform='translate3d('+(cx-r)+'px,'+(cy-r)+'px,0)';
  }
  function idle(w,h,base,progress,remaining) {
    const visible=progress>=.93 && remaining<h*.15;
    pocket.hidden=!visible;
    if(!visible){mouth=null;return}
    const radius=base*4.15;
    // The cut belongs to the very last edge of the sheet.
    mouth={x:w*.67,y:h+remaining,r:radius};
    place(mouth.x,mouth.y,radius);
  }
  function catches(x0,y0,x,y,r) {
    if(!mouth)return false;
    const dx=x-x0,dy=y-y0;
    const t=unit(((mouth.x-x0)*dx+(mouth.y-y0)*dy)/(dx*dx+dy*dy||1));
    return Math.hypot(x0+t*dx-mouth.x,y0+t*dy-mouth.y)<mouth.r-.19*r;
  }
  function begin(now,x,y,r,base,w,h,home) {
    const workshop=createWireWorkshop(track,w,h,mouth,r,base,home);
    trip={start:now,x,y,r,atTop:false,mouth:{...mouth},workshop,lastDraw:-Infinity};
    workshop.draw(0,0);
    track.style.transform='translateY('+mouth.y+'px)';
    track.style.opacity='1';track.hidden=false;
    sheet.classList.add('pocket-return');reading.forEach(el=>el.inert=true);
    window.addEventListener('wheel',holdPage,{passive:false});
    window.addEventListener('touchmove',holdPage,{passive:false});
  }
  function goTop() {
    window.scrollTo({top:0,behavior:'instant'});
    if(location.hash&&location.hash!=='#top'){
      try{history.replaceState(history.state,'','#top')}catch{ /* Local file history can be restricted. */ }
    }
  }
  function resize(w,h,base,home){
    const q=trip;
    q.x*=(w*.67)/q.mouth.x;q.y*=h/q.mouth.y;
    q.mouth={x:w*.67,y:h,r:base*4.15};q.r=base*2.9;
    q.workshop=createWireWorkshop(track,w,h,q.mouth,q.r,base,home);
    q.lastDraw=-Infinity;
  }
  // The workshop sits on the next sheet, just past the existing pocket.
  // One translation brings it into view without cutting away from the hole.
  function sample(now) {
    const q=trip,t=now-q.start;
    const sink=ease(t/420),lift=ease((t-150)/1440),rise=-q.mouth.y*lift;
    const cy=q.mouth.y+rise;
    if(lift===1&&!q.atTop){goTop();q.atTop=true}
    place(q.mouth.x,cy,q.mouth.r);
    track.style.transform='translateY('+cy+'px)';
    // Accelerate out of the pocket, cruise past the crew, then settle at home.
    const departure=1590,duration=6900,ramp=.12;
    const u=unit((t-departure)/duration);
    const ride=u<ramp?u*u/(2*ramp*(1-ramp)):
      u>1-ramp?1-(1-u)**2/(2*ramp*(1-ramp)):(u-ramp/2)/(1-ramp);
    const after=Math.max(0,t-departure-duration);
    const erase=1-ease((after-80)/800);
    pocket.style.opacity=track.style.opacity=erase;
    const depart=1-ease((lift-.72)/.24);
    sheet.style.setProperty('--sheet-rise',(q.atTop?0:rise)+'px');
    sheet.style.setProperty('--signature-ink',q.atTop?ease((after-290)/800):depart);
    sheet.style.setProperty('--body-ink',q.atTop?ease((after-480)/900):depart);
    sheet.style.setProperty('--trail-ink',q.atTop?0:depart);
    if(now-q.lastDraw>=1000/30){
      q.workshop.draw(ride,t);q.lastDraw=now;
    }
    if(t<1180){
      return {x:mix(q.x,q.mouth.x,sink),y:mix(q.y,q.mouth.y+q.r*1.02,sink)+rise,
        r:q.r,alpha:1-ease((sink-.55)/.45),colour:0};
    }
    const point=q.workshop.at(ride);
    const lip=q.mouth.r*.18-(point.y-point.r);
    return {x:point.x,y:point.y+cy,r:point.r,alpha:ease((t-1180)/410),lip:ride<.15?lip:0,wash:ease((ride-.15)/.15),
      spell:Math.sin(Math.PI*unit((ride-.39)/.21)),colour:ease((ride-.685)/.175),ride,done:after>=1380};
  }
  function finish(){
    if(!trip)return;
    if(!trip.atTop||scrollY)goTop();
    trip=mouth=null;track.setAttribute('hidden','');pocket.hidden=true;
    pocket.style.opacity='';
    sheet.classList.remove('pocket-return');
    window.removeEventListener('wheel',holdPage);window.removeEventListener('touchmove',holdPage);
    for(const prop of ['--sheet-rise','--signature-ink','--body-ink','--trail-ink'])sheet.style.removeProperty(prop);
    reading.forEach(el=>el.inert=false);
  }
  return {idle,catches,begin,sample,finish,resize,get active(){return !!trip}};
}
