import { random } from './rules.js';

const RINGS={
  found:[{x:.50,y:.39,count:22,radius:.104,delay:0}],
  patriot:[
    {x:.27,y:.32,count:30,radius:.17,delay:0},
    {x:.73,y:.31,count:34,radius:.18,delay:180},
    {x:.50,y:.23,count:40,radius:.21,delay:370},
  ],
};
const PATRIOT_COLORS=['#e65359','#fff4dc','#6694ed','#f6bf68'];
const FOUND_COLORS=['#e8ad54','#ffe7a6','#fff8e8','#d58e5e'];

function rgba(hex,alpha){
  const value=hex.slice(1);
  const r=parseInt(value.slice(0,2),16),g=parseInt(value.slice(2,4),16),b=parseInt(value.slice(4,6),16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function makeCelebration(canvas,capture=false){
  const ctx=canvas?.getContext('2d');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,clearTimer=0,sequence=0;

  function clear(){
    cancelAnimationFrame(frame);
    clearTimeout(clearTimer);
    if(!canvas)return;
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    ctx.shadowBlur=0;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    canvas.hidden=true;
    delete canvas.dataset.effect;
  }

  function drawParticle(x,y,angle,tail,size,color,alpha,glow=true){
    ctx.globalAlpha=alpha;
    ctx.strokeStyle=color;
    ctx.lineWidth=Math.max(.8,size*.72);
    ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(x-Math.cos(angle)*tail,y-Math.sin(angle)*tail);
    ctx.lineTo(x,y);
    ctx.stroke();
    if(glow){
      ctx.shadowBlur=Math.max(3,size*4.5);
      ctx.shadowColor=color;
    }
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(x,y,Math.max(.8,size*.72),0,Math.PI*2);ctx.fill();
    ctx.shadowBlur=0;
  }

  function drawLaughingBobo(x,y,size,rotation,alpha){
    ctx.save();
    ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha=alpha;
    ctx.fillStyle='#26252b';
    ctx.beginPath();ctx.moveTo(-size*.58,-size*.36);ctx.lineTo(-size*.38,-size*1.02);ctx.lineTo(-size*.06,-size*.58);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(size*.58,-size*.36);ctx.lineTo(size*.38,-size*1.02);ctx.lineTo(size*.06,-size*.58);ctx.closePath();ctx.fill();
    ctx.fillStyle='#d98f93';
    ctx.beginPath();ctx.moveTo(-size*.42,-size*.58);ctx.lineTo(-size*.35,-size*.87);ctx.lineTo(-size*.18,-size*.59);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(size*.42,-size*.58);ctx.lineTo(size*.35,-size*.87);ctx.lineTo(size*.18,-size*.59);ctx.closePath();ctx.fill();
    ctx.fillStyle='#26252b';ctx.beginPath();ctx.arc(0,0,size*.56,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f5eee1';ctx.beginPath();ctx.arc(-size*.19,-size*.04,size*.12,0,Math.PI*2);ctx.arc(size*.19,-size*.04,size*.12,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#c4d079';ctx.beginPath();ctx.arc(-size*.17,-size*.02,size*.052,0,Math.PI*2);ctx.arc(size*.17,-size*.02,size*.052,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#d27c80';ctx.beginPath();ctx.arc(0,size*.14,size*.075,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f5eee1';ctx.beginPath();ctx.ellipse(0,size*.32,size*.25,size*.15,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#5b3438';ctx.beginPath();ctx.ellipse(0,size*.32,size*.16,size*.08,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#f5eee1';ctx.lineWidth=Math.max(1,size*.025);ctx.lineCap='round';
    for(const side of [-1,1])for(let whisker=0;whisker<2;whisker++){
      ctx.beginPath();ctx.moveTo(side*size*.42,size*(.13+whisker*.07));ctx.lineTo(side*size*(.82+whisker*.05),size*(.08+whisker*.12));ctx.stroke();
    }
    ctx.restore();
  }

  function drawMoney(x,y,size,rotation,alpha){
    ctx.save();
    ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha=alpha;
    const width=size*1.42,height=size*.76;
    ctx.fillStyle='#2f8954';ctx.strokeStyle='#d7f0b5';ctx.lineWidth=Math.max(1,size*.06);
    ctx.beginPath();ctx.rect(-width/2,-height/2,width,height);ctx.fill();ctx.stroke();
    ctx.fillStyle='#d7f0b5';ctx.font=`700 ${Math.max(10,size*.56)}px Georgia, serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',0,size*.02);
    ctx.restore();
  }

  function drawPizza(x,y,size,rotation,alpha){
    ctx.save();
    ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha=alpha;
    ctx.fillStyle='#b96535';
    ctx.beginPath();ctx.moveTo(0,-size*.82);ctx.lineTo(size*.66,size*.44);ctx.lineTo(-size*.66,size*.44);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f3c85e';
    ctx.beginPath();ctx.moveTo(0,-size*.68);ctx.lineTo(size*.52,size*.32);ctx.lineTo(-size*.52,size*.32);ctx.closePath();ctx.fill();
    ctx.fillStyle='#c65338';
    for(const [px,py] of [[-.22,.03],[.21,.17],[.05,-.29]]){ctx.beginPath();ctx.arc(size*px,size*py,size*.095,0,Math.PI*2);ctx.fill();}
    ctx.strokeStyle='#e7a24d';ctx.lineWidth=Math.max(2,size*.16);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-size*.53,size*.39);ctx.lineTo(size*.53,size*.39);ctx.stroke();
    ctx.restore();
  }

  function playLoss(){
    if(!ctx)return;
    clear();canvas.hidden=false;canvas.dataset.effect='lose';
    const {width,height}=canvas.getBoundingClientRect();
    const ratio=Math.min(devicePixelRatio,1.5);
    canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const rng=random((capture?1:++sequence)*0x7b0b);
    const heads=Array.from({length:34},()=>({
      x:rng(),start:-rng()*height*.9,size:18+rng()*34,speed:45+rng()*110,
      sway:8+rng()*24,phase:rng()*Math.PI*2,rotation:(rng()-.5)*.9,spin:(rng()-.5)*.9,
    }));
    function paint(elapsed,still){
      ctx.clearRect(0,0,width,height);
      const seconds=still?.46:elapsed/1000;
      for(const head of heads){
        const y=still?height*(.18+(head.x*.64)) : ((head.start+seconds*head.speed)%(height+head.size*2))-head.size;
        const x=head.x*width+Math.sin(seconds*1.8+head.phase)*head.sway;
        const rotation=head.rotation+Math.sin(seconds*1.3+head.phase)*.12+seconds*head.spin;
        drawLaughingBobo(x,y,head.size,rotation,.78);
      }
      ctx.globalAlpha=1;
    }
    if(capture||motion.matches){paint(0,true);return;}
    const start=performance.now();
    function step(now){paint(now-start,false);frame=requestAnimationFrame(step);}
    frame=requestAnimationFrame(step);
  }

  function playWin(){
    if(!ctx)return;
    clear();canvas.hidden=false;canvas.dataset.effect='win';
    const {width,height}=canvas.getBoundingClientRect();
    const ratio=Math.min(devicePixelRatio,1.5);
    canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const rng=random((capture?1:++sequence)*0x9b0b);
    const treats=Array.from({length:42},(_,index)=>({
      kind:index%2?'pizza':'money',x:.03+rng()*.94,start:-rng()*height*1.15,
      size:18+rng()*25,speed:55+rng()*125,sway:8+rng()*25,phase:rng()*Math.PI*2,
      rotation:(rng()-.5)*.9,spin:(rng()-.5)*1.2,
    }));
    function paint(elapsed,still){
      ctx.clearRect(0,0,width,height);
      const seconds=still?.62:elapsed/1000;
      for(const treat of treats){
        const y=still?height*(.06+treat.x*.86):((treat.start+seconds*treat.speed)%(height+treat.size*2))-treat.size;
        const x=treat.x*width+Math.sin(seconds*1.5+treat.phase)*treat.sway;
        const rotation=treat.rotation+Math.sin(seconds*1.2+treat.phase)*.14+seconds*treat.spin;
        const draw=treat.kind==='pizza'?drawPizza:drawMoney;
        draw(x,y,treat.size,rotation,.84);
      }
      ctx.globalAlpha=1;
    }
    if(capture||motion.matches){paint(0,true);return;}
    const start=performance.now();
    function step(now){paint(now-start,false);frame=requestAnimationFrame(step);}
    frame=requestAnimationFrame(step);
  }

  function play(kind,photo){
    if(!ctx)return;
    clear();
    canvas.hidden=false;
    canvas.dataset.effect=kind;
    const {width,height}=canvas.getBoundingClientRect();
    const ratio=Math.min(devicePixelRatio,1.5);
    canvas.width=Math.max(1,Math.round(width*ratio));
    canvas.height=Math.max(1,Math.round(height*ratio));
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const patriotic=kind==='patriot';
    const lifetime=patriotic?1420:760;
    const radius=Math.min(width,height);
    const rng=random((capture?1:++sequence)*0x5b0b);
    const colors=patriotic?PATRIOT_COLORS:FOUND_COLORS;
    const bursts=RINGS[kind].map((burst,burstIndex)=>({...burst,
      sparks:Array.from({length:burst.count},(_,i)=>({
        angle:Math.PI*2*(i+rng()*.56)/burst.count,
        reach:radius*burst.radius*(.62+rng()*.58),
        size:1.15+rng()*2.1,
        color:colors[(i+burstIndex)%colors.length],
        wobble:(rng()-.5)*.12,
        phase:rng()*Math.PI*2,
      })),
    }));
    const confetti=patriotic?Array.from({length:34},()=>({
      x:rng(),y:rng()*.44-.12,fall:.22+rng()*.78,
      size:2+rng()*3,spin:rng()*Math.PI*2,color:colors[Math.floor(rng()*colors.length)],
    })):[];

    function paint(elapsed,still){
      ctx.clearRect(0,0,width,height);
      ctx.globalCompositeOperation='lighter';
      for(const burst of bursts){
        const t=still?.54:(elapsed-burst.delay)/lifetime;
        if(t<=0||t>=1)continue;
        const originX=burst.x*width,originY=burst.y*height;
        const launch=Math.min(1,t/.18);
        if(!still && t<.23){
          const shellY=height+(originY-height)*launch;
          ctx.globalAlpha=(1-launch)*.85;
          ctx.strokeStyle=rgba('#fff4d2',.72);
          ctx.lineWidth=1.6;
          ctx.shadowBlur=8;ctx.shadowColor='#ffe7a8';
          ctx.beginPath();ctx.moveTo(originX,height);ctx.lineTo(originX,shellY);ctx.stroke();
          ctx.fillStyle='#fff4d2';ctx.beginPath();ctx.arc(originX,shellY,2.2,0,Math.PI*2);ctx.fill();
          ctx.shadowBlur=0;
        }
        const explosion=Math.max(0,Math.min(1,(t-.16)/.84));
        if(explosion<=0)continue;
        const ease=1-(1-explosion)**2;
        const fade=(1-explosion)*Math.min(1,explosion*10);
        const intensity=still?Math.max(.62,fade):fade;
        if(explosion<.13){
          ctx.globalAlpha=(1-explosion/.13)*.65;
          ctx.fillStyle='#fff9df';ctx.shadowBlur=28;ctx.shadowColor='#ffe6a5';
          ctx.beginPath();ctx.arc(originX,originY,8+explosion*40,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
        }
        for(const spark of burst.sparks){
          const angle=spark.angle+spark.wobble*explosion;
          const distance=spark.reach*ease;
          const x=originX+Math.cos(angle)*distance;
          const y=originY+Math.sin(angle)*distance+radius*.16*explosion*explosion;
          const tail=still?spark.size*4:Math.max(0,1-explosion)*spark.size*6;
          const twinkle=.72+.28*Math.sin((still?.7:elapsed/38)+spark.phase);
          drawParticle(x,y,angle,tail,still?spark.size*1.18:spark.size,spark.color,intensity*twinkle);
        }
      }
      if(confetti.length){
        ctx.globalCompositeOperation='source-over';
        const fall=still?.42:Math.min(1,elapsed/1050);
        for(const piece of confetti){
          const x=(piece.x+Math.sin(piece.spin+fall*5)*.018)*width;
          const y=(piece.y+fall*piece.fall)*height;
          ctx.globalAlpha=.72*(1-Math.max(0,fall-.82)/.18);
          ctx.fillStyle=piece.color;
          ctx.save();ctx.translate(x,y);ctx.rotate(piece.spin+fall*8);
          ctx.fillRect(-piece.size*.5,-piece.size*.25,piece.size,piece.size*.5);ctx.restore();
        }
      }
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation='source-over';
    }

    if(photo){
      paint(0,true);
      photo.getContext('2d').drawImage(canvas,0,0,photo.width,photo.height);
    }
    if(capture||motion.matches){
      paint(0,true);
      if(!capture)clearTimer=setTimeout(clear,patriotic?1550:700);
      return;
    }
    const start=performance.now();
    function step(now){
      const elapsed=now-start;
      if(elapsed>=lifetime+bursts.at(-1).delay){clear();return;}
      paint(elapsed,false);
      frame=requestAnimationFrame(step);
    }
    frame=requestAnimationFrame(step);
  }

  return {play,playLoss,playWin,clear};
}
