// Coordinates on the original transparent plates, before responsive cropping.
// Each eye has its own orbit, inclination and iris centre (three-quarter view).
const deck=[[407,478,32,25,-17,415,481,22],[554,428,26,27,-26,549,436,21]];
const shop=[[1086,262,29,23,-14,1092,266,20],[1219,214,24,26,-18,1214,221,19]];
const upright=[[798,379,31,25,-13,804,383,22],[939,327,26,27,-15,934,335,19]];
const poses={
  'peter-reading-cutout':[[394,142,15,21,39,392,144,14],[521,183,22,20,43,516,182,17],[421,216,18,33]],
  'carta-peter':[[415,384,37,26,9,425,396,24],[576,339,24,31,32,572,352,20],[538,455,-16,48]],
  'club-peter':[[1039,327,40,30,4,1048,335,28],[1220,267,30,34,14,1214,280,24],[1181,394,-16,53]],
  'barco-peter':deck,'travesia-peter':deck,
  'gabinete-peter':shop,'gabinete-noche-peter':shop,
  'vertical-peter':upright,'vertical-noche-peter':upright,
  'lago-peter':[[991,123,12,17,34,990,125,12],[1105,142,17,15,30,1104,144,14]],
  'peter-0':[[291,143,20,17,-8,289,143,15],[381,106,13,17,-28,379,107,13],[370,169,-18,22]],
  'peter-1':[[263,119,21,17,-30,268,116,14],[343,81,10,17,-42,344,80,10]],
  'guia-0':[[307,167,19,17,-18,305,168,13],[394,128,14,17,-28,391,130,12]],
  'guia-1':[[306,158,20,16,-32,312,157,13],[382,111,11,16,-31,383,112,10]],
  'guia-2':[[325,212,19,14,8,330,215,13],[413,218,10,16,42,411,220,10]],
  'muelle-0':[[340,218,21,14,-27,347,215,13],[428,179,10,16,-22,430,180,10]],
  'muelle-2':[[365,213,21,15,-26,372,212,13],[444,165,10,16,-25,445,166,10]],
  'peter-friend-cutout':[[338,215,19,17,-15,345,215,13],[430,177,10,16,-22,430,177,10]]
};
export const poseFor=img=>poses[img.src.split('/').pop().split('.')[0]];
const rad=Math.PI/180;

function oval(c,x,y,w,h){
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,Math.PI*2);
}
function gaze(c,img,[x,y,w,h,tilt,ix,iy,r],dx,dy){
  if(Math.abs(dx)+Math.abs(dy)<.02)return;
  c.save();
  c.globalAlpha=Math.min(1,Math.hypot(dx,dy)*8);
  c.translate(x,y);
  c.rotate(tilt*rad);
  oval(c,0,0,w*.96,h*.94);
  c.clip();
  c.rotate(-tilt*rad);
  // Fill the narrow crescent behind the moving iris with warm scleral shadow.
  const shade=c.createRadialGradient(0,0,0,0,0,(w+h)*.5);
  shade.addColorStop(0,'#ffecdb');
  shade.addColorStop(.62,'#d7bba2');
  shade.addColorStop(.83,'#8e6248');
  shade.addColorStop(1,'#3b1a0e');
  // In the pier portrait the far eye is foreshortened. Match the two
  // sight lines, keeping the near eye on the same line of print.
  const reading=img.naturalWidth===850 && y<190;
  if(reading){
    dx*=x<450 ? .54 : 1.17;
    dy*=x<450 ? .74 : .85;
    oval(c,0,0,w+h,w+h);
  }else oval(c,ix-x,iy-y,r,r);
  c.fillStyle=shade;
  c.fill();
  const mx=ix-x+r*dx,my=iy-y+r*dy;
  const source=reading?r*.8:r+.75;
  r+=reading?1.1:.75;
  oval(c,mx,my,r,r);
  c.clip();
  c.globalAlpha=1;
  c.drawImage(img,ix-source,iy-source,2*source,2*source,mx-r,my-r,2*r,2*r);
  c.restore();
}

// Upper and lower lids meet on a curved seam. Fur comes from above the
// orbit on the same plate, preserving its lighting, grain and rim colour.
function eyelids(c,img,[x,y,w,h,tilt],amount){
  if(amount<.025)return;
  c.save();
  c.translate(x,y); c.rotate(tilt*rad);
  w+=1.2; h+=1.2;
  const top=h*(-1.08+amount*1.32),bottom=h*(1.08-amount*.84);
  const arc=(height)=>c.bezierCurveTo(-w*.54,height*1.33,w*.54,height*1.33,w,0);
  oval(c,0,0,w,h);
  c.clip();
  for(const [edge,side] of [[top,-1],[bottom,1]]){
    c.save();
    c.beginPath(); c.moveTo(-w,0); arc(edge);
    c.lineTo(w,h*side); c.lineTo(-w,h*side); c.clip();
    const d=Math.hypot(w,h)+1;
    c.save();
    c.translate(0,side<0?h*1.46:-h*1.12);
    c.rotate(-tilt*rad);
    c.drawImage(img,x-d*2,y-d*2,d*4,d*4,-d*2,-d*2,d*4,d*4);
    c.restore();
    const shade=c.createLinearGradient(0,h*side,0,edge);
    shade.addColorStop(0,'rgba(61,23,9,.35)');
    shade.addColorStop(.64,'rgba(241,161,96,.18)');
    shade.addColorStop(1,'rgba(53,16,5,.65)');
    c.fillStyle=shade;
    c.fillRect(-w,-h,2*w,2*h);
    c.restore();
  }
  c.beginPath();c.moveTo(-w,0); arc(top);
  c.lineWidth=Math.max(1.6,h*.13);
  c.strokeStyle='#321508'; c.stroke();
  c.restore();
}

function muzzle(c,[x,y,angle,size],open,round){
  if(open<.04)return;
  c.save();
  c.translate(x,y);c.rotate(angle*rad);
  const w=size*(.28+.61*Math.sqrt(open))*(1-.36*round);
  const h=size*.55*open;
  c.beginPath();
  c.moveTo(-w, w*.11);
  c.bezierCurveTo(-w*.52,w*.12,-w*.16,-w*.01,0,-h*.055);
  c.bezierCurveTo(w*.16,-w*.01,w*.52,w*.12,w,w*.11);
  c.bezierCurveTo(w*.67,h*.31,w*.61,h,0,h);
  c.bezierCurveTo(-w*.61,h,-w*.67,h*.31,-w,w*.11);
  c.closePath();
  c.shadowColor='#65270aaa';c.shadowBlur=size*.13;c.shadowOffsetY=1;
  c.fillStyle='#280e09';c.fill();
  c.shadowColor='transparent';
  c.clip();
  const tint=c.createLinearGradient(0,0,0,h);
  tint.addColorStop(0,'#190805');tint.addColorStop(1,'#692924');
  c.fillStyle=tint;c.fill();
  oval(c,0,h*1.08,w*.59,h*.42);
  c.fillStyle='#9f4e3e'; c.fill();
  c.restore();
}

export function paint(ctx,img,pose,{x,y,lid,jaw,round}){
  ctx.clearRect(...ctx.bounds);
  for(const eye of pose.slice(0,2)){
    gaze(ctx,img,eye,x,y);
    eyelids(ctx,img,eye,lid);
  }
  if(jaw && pose[2])muzzle(ctx,pose[2],jaw,round);
}
