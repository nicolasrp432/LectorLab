// The spine is fixed. Integrate the bend along 32 ribs of paper, then
// project them down the binding. The opposite corner trails the top edge.
const books={
  reader:{size:[850,1062],origin:[609,486],left:[-181,-56],right:[148,-95],spine:[-49,154],
    clip:'M370 205H821V360Q622 437 609 486Q581 459 370 418Z',bounds:[370,205,451,292]},
  guide:{size:[625,625],origin:[333,337],left:[-85,-51],right:[85,-53],spine:[-2,100],
    clip:'M205 176H461V270Q349 310 333 337Q314 304 205 271Z',bounds:[205,176,256,166]}
};
const count=32;
function ribs(book,t,along){
  const [rx,ry]=book.right,[lx,ly]=book.left;
  const [sx,sy]=book.spine;
  const height=Math.hypot(rx,ry);
  let x=book.origin[0]+sx*along,y=book.origin[1]+sy*along;
  const strip=[[x,y]];
  for(let i=1;i<=count;i++){
    const u=i/count;
    const phase=t+Math.sin(Math.PI*t)*(.24*(.55-u)-.12*along);
    const a=phase*Math.PI;
    const normal=Math.sin(a),lateral=Math.cos(a);
    x+=((rx-lx)*.5*lateral+(rx+lx)*.5+height*.09*normal)/count;
    y+=((ry-ly)*.5*lateral+(ry+ly)*.5-height*.72*normal)/count;
    strip.push([x,y]);
  }
  return strip;
}
export function leaf(rig,kind){
  const book=books[kind];
  const [x,y,w,h]=book.bounds;
  const [width,height]=book.size;
  const paper=document.createElement('canvas');
  paper.className='p-paper';
  paper.setAttribute('aria-hidden','true');
  Object.assign(paper.style,{left:100*x/width+'%',top:100*y/height+'%',width:100*w/width+'%',height:100*h/height+'%'});
  paper.width=w*2;paper.height=h*2;
  const ctx=paper.getContext('2d');
  ctx.setTransform(2,0,0,2,-x*2,-y*2);
  const clip=new Path2D(book.clip);
  rig.append(paper);
  return (t,rise)=>{
    ctx.clearRect(x,y,w,h);
    if(t<=0||t>=1)return;
    const top=ribs(book,t,0),bottom=ribs(book,t,1);
    ctx.save();
    ctx.translate(0,rise);
    ctx.clip(clip);
    ctx.globalAlpha=Math.min(1,t*12,(1-t)*12);
    ctx.beginPath();
    for(const p of top)ctx.lineTo(...p);
    for(const p of bottom.slice().reverse())ctx.lineTo(...p);
    ctx.closePath();
    const [ex,ey]=top[count];
    const tone=ctx.createLinearGradient(...book.origin,ex,ey);
    tone.addColorStop(0,'#a47944');
    tone.addColorStop(.21,'#ead2a4');
    tone.addColorStop(.62,t<.5?'#ffedc5':'#e5bf83');
    tone.addColorStop(.95,'#fff1c9');
    tone.addColorStop(1,'#fffae5');
    ctx.fillStyle=tone;ctx.fill();
    ctx.strokeStyle='#fff9df';ctx.lineWidth=1.6;ctx.stroke();
    ctx.clip();
    ctx.lineWidth=kind==='reader'?1.5:1;
    for(let n=0;n<11;n++){
      const row=ribs(book,t,.14+n*.067);
      ctx.beginPath();
      for(const p of row.slice(5,n===10?19:29))ctx.lineTo(...p);
      ctx.strokeStyle=n===0?'#97612c94':'#65412449';
      ctx.stroke();
    }
    ctx.restore();
  };
}
