(() => {
  const face=document.getElementById('face');
  const layer=document.getElementById('dressedPortrait');
  const normal=document.getElementById('faceCanvas');
  const surprise=document.getElementById('startled');
  const label=document.getElementById('hatName');
  const remove=document.getElementById('removeHat');
  const ctx=layer.getContext('2d');
  const size=480;
  // Each brim has its own contact points. Its placement is measured in the
  // original portrait coordinates, independently of the CSS size of the head.
  const styles=[
    {id:'none',name:'No hat'},
    {id:'santa',name:'Santa hat',box:[103,2,325,237]},
    {id:'guapi',name:'Old Beijing guapi cap',box:[111,46,256,157]},
    {id:'duck',name:'Duck bucket hat',box:[81,12,318,199]},
    {id:'propeller',name:'Propeller beanie',box:[103,4,274,204]},
    {id:'chef',name:'Chef’s toque',box:[31,-49,410,253]},
    {id:'wizard',name:'Wizard hat',box:[63,-29,354,243]},
    {id:'shark',name:'Shark hood',box:[74,-16,334,262]},
    {id:'beret',name:'Artist’s beret',box:[62,-1,342,217]}
  ];
  const images=new Map();
  const crown=document.createElement('canvas');
  crown.width=size;crown.height=246;
  const top=crown.getContext('2d');
  const storageKey='lotte-yu.hat.v1';
  let chosen=0,frame=0;
  try{const id=localStorage.getItem(storageKey);chosen=Math.max(0,styles.findIndex(s=>s.id===id))}catch{}
  function image(id){
    if(!images.has(id)){
      const asset=new Image();images.set(id,asset);
      asset.onload=schedule;asset.src='assets/hats/'+id+(id==='fit-mask'?'.png':'.webp');
    }
    const asset=images.get(id);return asset.naturalWidth?asset:null;
  }
  function render(){
    const hat=styles[chosen];
    if(!hat.box){face.classList.remove('dressed');face.portraitPlacement=null;return}
    const accessory=image(hat.id),mask=image('fit-mask');
    if(!accessory||!mask||!face.classList.contains('ready'))return;
    const source=face.classList.contains('is-startled')&&surprise.naturalWidth?surprise:normal;
    const sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;
    const split=sh*crown.height/size;
    // Keep the actual fringe beneath the brim. The skull silhouette removes
    // the original hair volume that would otherwise poke above a close cap.
    top.clearRect(0,0,size,crown.height);
    top.drawImage(source,0,0,sw,split,0,0,size,crown.height);
    top.globalCompositeOperation='destination-in';top.drawImage(mask,0,0);
    top.globalCompositeOperation='source-over';
    const [hx,hy,hw,hh]=hat.box;
    const overshoot=Math.max(0,5-hy),scale=454/(454+overshoot);
    const x=(1-scale)*size/2,y=overshoot*scale;
    face.portraitPlacement={scale,x,y};
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,size,size);
    ctx.setTransform(scale,0,0,scale,x,y);
    ctx.drawImage(crown,0,0);
    ctx.drawImage(source,0,split,sw,sh-split,0,crown.height,size,size-crown.height);
    ctx.save();ctx.globalCompositeOperation='source-atop';
    ctx.shadowColor='rgba(32,24,21,.42)';ctx.shadowBlur=3;ctx.shadowOffsetY=2.2*scale;
    ctx.drawImage(accessory,hx,hy,hw,hh);ctx.restore();
    ctx.drawImage(accessory,hx,hy,hw,hh);
    face.classList.add('dressed');
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;render()});
  }
  function update(){
    const hat=styles[chosen];label.textContent=hat.name;remove.disabled=chosen===0;schedule();
  }
  function select(index){
    chosen=(index+styles.length)%styles.length;
    try{if(chosen)localStorage.setItem(storageKey,styles[chosen].id);else localStorage.removeItem(storageKey)}catch{}
    update();
  }
  const changeHat=document.getElementById('nextHat');
  changeHat.onclick=()=>select(chosen+1);
  changeHat.onkeydown=event=>{
    if(event.key!=='ArrowLeft' && event.key!=='ArrowRight')return;
    event.preventDefault();
    select(chosen+(event.key==='ArrowLeft'?-1:1));
  };
  remove.onclick=()=>{
    select(0);
    changeHat.focus({preventScroll:true});
  };
  face.addEventListener('portraitpaint',render);
  document.getElementById('original').addEventListener('load',schedule);
  surprise.addEventListener('load',schedule);
  update();
})();
