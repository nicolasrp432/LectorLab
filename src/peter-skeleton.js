// Coordinates are measured on each transparent plate. Z points at the
// viewer. The skull and muzzle have different depths, and the neck eases
// into the shoulders. The feet and the table never leave their anchors.
const models={
  lantern:{size:[625,625],skull:[266,133,132,120,105],nose:[329,121],neck:[276,209],joint:[505,126]},
  guide:{size:[625,625],skull:[302,129,133,118,97],nose:[363,146],neck:[303,204],joint:[414,313]},
  seal:{size:[1672,941],skull:[1068,262,251,227,202],nose:[1146,362],neck:[1094,410],joint:[865,613]}
};
function smooth(a,b,n){
  const t=Math.max(0,Math.min(1,(n-a)/(b-a)));
  return t*t*(3-2*t);
}

function surface(kind){
  const {size:[w,h],skull:[cx,cy,rx,ry,z],nose:[mx,my]}=models[kind];
  const points=[],indices=[];
  const cols=Math.ceil(w/10),rows=Math.ceil(h/9);
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const x=i*w/cols,y=j*h/rows;
    const r=((x-cx)/rx)**2+((y-cy)/ry)**2;
    const depth=z*(.82*smooth(1.38,.03,r)+.18*Math.exp(-((x-mx)**2+(y-my)**2)/(.25*rx*rx)));
    let head,arm,base;
    if(kind==='guide'){
      arm=smooth(395,470,x)*smooth(487,335,y);
      head=(1-smooth(194,284,y))*(1-smooth(419,463,x));
      base=1-smooth(264,444,y);
    }else if(kind==='lantern'){
      // The hanging light pivots around the ring held in the raised paw.
      arm=smooth(370,449,x)*(1-smooth(302,350,y));
      head=(1-smooth(182,289,y))*(1-smooth(371,427,x));
      base=1-smooth(272,460,y);
    }else{
      // The paw and stamp pass in front of the chest.
      arm=smooth(384,466,y)*(1-smooth(1116,1210,x))*smooth(816,967,x);
      head=(1-smooth(397,571,y))*(1-arm);
      base=1-smooth(457,677,y);
    }
    points.push(x,y,depth,head,arm,base);
    if(i<cols&&j<rows){
      const a=j*(cols+1)+i,b=a+cols+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  return {points:new Float32Array(points),indices:new Uint16Array(indices)};
}

const vertex=`
attribute vec3 position, weight;
uniform vec2 size, neck, joint;
uniform vec3 angles;
uniform vec3 action;
varying vec2 uv;
vec2 rotate(vec2 p,float a){
  float s=sin(a), c=cos(a);
  return mat2(c,s,-s,c)*p;
}
void main(){
  uv=position.xy/size;
  vec3 p=position-vec3(neck,0.);
  p.xz=rotate(p.xz,-angles.y);
  p.yz=rotate(p.yz,-angles.x);
  p.xy=rotate(p.xy,angles.z);
  vec2 q=mix(position.xy,p.xy+neck,weight.x);
  vec2 hand=joint+rotate(position.xy-joint,action.x);
  q+=(hand-position.xy+vec2(0.,action.y))*weight.y;
  q.y+=action.z*weight.z;
  gl_Position=vec4((q/size*2.-1.)*vec2(1.,-1.),0.,1.);
}`;
const fragment=`
precision highp float;
uniform sampler2D coat,expression;
uniform vec4 box;
varying vec2 uv;
void main(){
  vec4 fur=texture2D(coat,uv);
  vec2 local=(uv-box.xy)/box.zw;
  vec4 face=texture2D(expression,clamp(local,0.,1.));
  if(any(lessThan(local,vec2(0.)))||any(greaterThan(local,vec2(1.))))face=vec4(0.);
  gl_FragColor=fur*(1.-face.a)+face;
}`;

// Keep the original accessible image as the fallback, including while
// restoring a lost GPU context. No continuous render loop of its own.
export function skeleton(f,kind){
  const {size,neck,joint}=models[kind];
  const [w,h]=size;
  if(f.img.naturalWidth!==w || f.img.naturalHeight!==h)return;
  const canvas=document.createElement('canvas');
  canvas.className='p-body';
  canvas.setAttribute('aria-hidden','true');
  canvas.width=w;canvas.height=h;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'});
  if(!gl)return;
  const {points,indices}=surface(kind);
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  const loc=name=>gl.getUniformLocation(program,name);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  for(const [index,name] of ['position','weight'].entries()){
    const id=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(id);
    gl.vertexAttribPointer(id,3,gl.FLOAT,false,24,index*12);
  }
  const [x,y,bw,bh]=f.ctx.bounds;
  gl.uniform4f(loc('box'),x/w,y/h,bw/w,bh/h);
  gl.uniform2fv(loc('size'),size);
  gl.uniform2fv(loc('neck'),neck);
  gl.uniform2fv(loc('joint'),joint);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  for(const [unit,name] of ['coat','expression'].entries()){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.uniform1i(loc(name),unit);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,unit?f.canvas:f.img);
  }
  const angles=loc('angles'),action=loc('action');
  canvas.addEventListener('webglcontextlost',()=>{
    f.rig.classList.remove('p-posed');
    canvas.remove();
    f.skin=null;
  });
  f.rig.append(canvas);
  const resize=()=>Object.assign(canvas.style,f.plate);
  resize();
  return {
    resize,
    release:()=>gl.getExtension('WEBGL_lose_context')?.loseContext(),
    draw({pitch,yaw,roll,arm,lift,bob},changed){
      if(gl.isContextLost())return;
      if(changed)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,f.canvas);
      gl.uniform3f(angles,pitch,yaw,roll);
      gl.uniform3f(action,arm,lift,bob);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      f.rig.classList.add('p-posed');
    }
  };
}
