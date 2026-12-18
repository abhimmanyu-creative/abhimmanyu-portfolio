// A stack of anodised aluminium vanes, each turned around its local tangent.
function sculpture(count=156, turns=1.5, phase=.36, radius=1, wide=.48, deep=.265){
 const {sin,cos,PI,max}=Math, TAU=2*PI;
 const verts=[],indices=[],spokes=[];
 const steps=4, n=4*(steps+1), corner=.045;
 for(let i=0;i<count;i++){
  const u=TAU*i/count, a=u*turns+phase;
  const cu=cos(u),su=sin(u),ca=cos(a),sa=sin(a);
  const start=verts.length/6;
  const length=wide*(1+.08*cos(3*u+.25)), depth=deep*(1+.15*sin(3*u+.4));
  const h=.0085, bevel=.003;
  // From shaded recess to rolled edge, across the rim and back.
  const bands=[[-h,.16,0,.03],[-h,.057,0,.085],[-h,.024,0,.26],[-h,.008,0,.56],[-h,bevel,0,.94],[-h+.0008,.0008,.5,1],[-h+bevel,0,1,1],[h-bevel,0,1,1],[h-.0008,.0008,.5,1],[h,bevel,0,.94],[h,.008,0,.56],[h,.024,0,.26],[h,.057,0,.085],[h,.16,0,.03]];
  for(let k=0;k<bands.length;k++){
   const [t,b,f,occ]=bands[k];
   for(let j=0;j<n;j++){
    const q=Math.floor(j/(steps+1)), angle=(q+(j%(steps+1))/steps)*PI/2;
    const dx=cos(angle),dy=sin(angle),sx=q===0||q===3?1:-1,sy=q<2?1:-1;
    const x=sx*(length-max(corner,b))+(max(corner,b)-b)*dx;
    const y=sy*(depth-max(corner,b))+(max(corner,b)-b)*dy;
    const r=radius+x*ca-y*sa,z=x*sa+y*ca;
    const s=sin(PI*.5*f),c=cos(PI*.5*f)*Math.sign(t);
    const rn=(dx*ca-dy*sa)*s;
    // Store normals in the local frame of each blade. Only occlusion and
    // a narrow bevel accent stay attached to the material as it revolves.
    spokes.push(cu,su,occ,f===.5?.11:0);
    verts.push(r*cu-t*su,r*su+t*cu,z,rn,c,(dx*sa+dy*ca)*s);
    if(k>0){const e=start+k*n+j,p=start+k*n+(j+1)%n;indices.push(e,p,p-n,e,p-n,e-n)}
   }
  }
  for(const end of [start,start+(bands.length-1)*n])for(let j=1;j<n-1;j++)indices.push(end,end+j,end+j+1);
 }
 return {v:new Float32Array(verts),i:new Uint16Array(indices),spokes:new Float32Array(spokes)};
}
function pose(x=-.48,y=-.55,z=.15){
 const a=Math.sin(x),b=Math.cos(x),c=Math.sin(y),d=Math.cos(y),e=Math.sin(z),f=Math.cos(z);
 return [f*d,e*d,-c,f*c*a-e*b,e*c*a+f*b,d*a,f*c*b+e*a,e*c*b-f*a,d*b];
}
// Integrate a gently varying, strictly forward angular velocity analytically.
// Each fin turns about the ring's own tilted axis, before camera projection.
function ringMotion(seconds,away=false,close=0,x=0,y=0){
 const {sin,cos,PI}=Math;
 const t=seconds, gain=1-close;
 const phase=2*PI*t/12.8+.12*sin(.251*t);
 const beat=2*PI*t/6.4+.14*sin(.339*t);
 const breath=sin(beat+.18*sin(beat));
 const rotation=2*PI*t/18.6+.17*sin(.428*t)+.065*sin(.743*t)-.11*sin(.159*t);
 const tiltX=(away?.44:-.48)+.098*sin(.307*t)+.032*sin(.691*t)+y*.115;
 const tiltY=(away?-.44:-.55)+.09*sin(.223*t)-.043*sin(.561*t)+x*.12;
 const roll=(away?1.65:.15)+.115*sin(.279*t)+x*.075+close*1.2;
 const basis=pose(tiltX*(1-.86*close),tiltY*(1-.86*close),roll);
 const c=cos(rotation),s=sin(rotation),matrix=basis.slice();
 for(let k=0;k<3;k++){
  matrix[k]=c*basis[k]+s*basis[k+3];
  matrix[k+3]=c*basis[k+3]-s*basis[k];
 }
 const waves=[.39*cos(phase),-.39*sin(phase),.102*cos(beat),.102*sin(beat)];
 const twist=.18*sin(.367*t)+.094*breath;
 const drift=sin(.224*t)*.56+.44*sin(.473*t);
 return {matrix,waves,breath,gain,twist,rotation,drift};
}
if(typeof module!=='undefined') module.exports={sculpture,pose,ringMotion};

function smoothBand(start,end,value){
 const t=Math.max(0,Math.min(1,(value-start)/(end-start)));
 return t*t*(3-2*t);
}

// The static image and the GPU use the same mesh and camera projection.
function makeRenderer(canvas,still){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,powerPreference:'low-power'});
 if(!gl)return null;
 const program=gl.createProgram();
 function add(type,src){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 add(gl.VERTEX_SHADER,`
  attribute vec3 position, localNormal;
  attribute vec4 blade;
  uniform mat3 spin;
  uniform vec4 waves;
  uniform vec3 cycle;
  // Screen-space framing, perspective distance, and a wave travelling from a touch.
  uniform vec4 framing;
  uniform float eyeDistance;
  uniform vec4 ripple;
  uniform vec3 hoverFan;
  varying lowp vec3 rgb;
  void main() {
    // Share one rigid turn across each fin, preserving the bevels and the gaps.
    vec2 spoke=blade.xy;
    float breath=cycle.x, gain=cycle.y;
    vec2 harmonic=vec2(2.0*spoke.x*spoke.y,spoke.x*spoke.x-spoke.y*spoke.y);
    float crest=dot(waves.xy,spoke.yx);
    float band=1.0-dot(ripple.xy,spoke)-ripple.z;
    float pulse=ripple.w*exp(-14.0*band*band);
    float turn=gain*(cycle.z+crest+dot(waves.zw,harmonic)+.32*pulse);
    float c=cos(turn), s=sin(turn);
    float localRadius=dot(position.xy,spoke);
    vec2 section=mat2(c,s,-s,c)*vec2(localRadius-1.0,position.z);
    float radius=1.0+gain*(.053*breath+.033*crest+.028*pulse);
    float altitude=section.y+gain*(.052*crest+.016*breath);
    vec2 xy=position.xy+spoke*(radius+section.x-localRadius);
    vec2 fanRotation=vec2(1.0,0.0);
    if (hoverFan.z>0.0 && section.x>0.0) {
      // Turn the rim tangentially away from the cursor on either side.
      // Keeping the radius fixed creates real gaps without stretching the fins.
      float alignment=dot(hoverFan.xy,spoke);
      float side=hoverFan.x*spoke.y-hoverFan.y*spoke.x;
      float influence=pow(clamp(.5+.5*alignment,0.0,1.0),10.0);
      float angle=.70*hoverFan.z*side*influence*smoothstep(0.0,.38,section.x);
      fanRotation=vec2(cos(angle),sin(angle));
      xy=mat2(fanRotation,vec2(-fanRotation.y,fanRotation.x))*xy;
    }
    vec3 p=spin*vec3(xy,altitude);
    p*=.974+.026*(1.0-gain);
    // Keep the camera on the optical axis. Near fins sweep past the lens
    // before the rear fins, even on a narrow or ultrawide screen.
    float w=eyeDistance-.115*p.z;
    vec2 plane=.59*framing.xy*p.xy+framing.zw*w;
    gl_Position=vec4(plane,w-.036,w);
    // The key and rim lights remain stationary while the surface turns.
    vec2 rz=mat2(c,s,-s,c)*localNormal.xz;
    vec2 normalXY=spoke*rz.x+vec2(-spoke.y,spoke.x)*localNormal.y;
    normalXY=mat2(fanRotation,vec2(-fanRotation.y,fanRotation.x))*normalXY;
    vec3 n=spin*vec3(normalXY,rz.y);
    float key=dot(n,vec3(-.42,.79,.44));
    float glint=pow(max(0.0,dot(n,vec3(-.36,.44,.823))),16.0)
             +.8*pow(max(0.0,dot(n,vec3(.77,.52,.37))),22.0);
    float light=(.78+.21*key+.12*max(0.0,n.y)+.05*max(0.0,-n.x))
       *(.72+.28*min(1.0,radius+section.x))*(.91+.09*p.z);
    float v=light*blade.z;
    float shine=glint*.36*blade.z+blade.w;
    vec3 metal=vec3(.095+1.2*v,.017+.325*pow(v,1.75),.006+.035*v)+shine*vec3(1.,1.,.88);
    rgb=min(vec3(1.),metal*(1.0+gain*(.072*crest+.032*breath+.20*pulse)));
  }`);
 add(gl.FRAGMENT_SHADER,`
  precision mediump float;
  varying lowp vec3 rgb;
  void main(){gl_FragColor=vec4(rgb,1.);}`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const {v,i,spokes}=sculpture();
 for(const [target,data] of [[gl.ARRAY_BUFFER,v],[gl.ELEMENT_ARRAY_BUFFER,i]]){
  gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW);
 }
 for(const [key,offset] of [['position',0],['localNormal',12]]){
  const a=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,offset);
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,spokes,gl.STATIC_DRAW);
 const spoke=gl.getAttribLocation(program,'blade');
 gl.enableVertexAttribArray(spoke);gl.vertexAttribPointer(spoke,4,gl.FLOAT,false,0,0);
 gl.enable(gl.DEPTH_TEST);
 const cycle=gl.getUniformLocation(program,'cycle'),wave=gl.getUniformLocation(program,'waves');
 const rot=gl.getUniformLocation(program,'spin');
 const framing=gl.getUniformLocation(program,'framing'),eye=gl.getUniformLocation(program,'eyeDistance'),ripple=gl.getUniformLocation(program,'ripple');
 const fan=gl.getUniformLocation(program,'hoverFan');
 let budget=3350000;
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(budget/(w*h)),4096/Math.max(w,h));
  const width=Math.round(w*ratio),height=Math.round(h*ratio);
  if(width!==canvas.width||height!==canvas.height){
   canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);
  }
 }
 resize();
 return {resize,cheaper(){budget=1500000;resize()},draw({matrix,waves,breath,gain,twist},frame=[1,1,0,0],distance=1,touch=[0,0,0,0],hoverX=0,hoverY=0,hoverStrength=0){
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4fv(framing,frame);
  gl.uniform1f(eye,distance);
  gl.uniform4fv(ripple,touch);
  if(hoverStrength>0){
   // Invert the perspective projection on the plane of the ring.
   const a=matrix[0]+.115*hoverX*matrix[2], b=matrix[3]+.115*hoverX*matrix[5];
   const c=matrix[1]+.115*hoverY*matrix[2], d=matrix[4]+.115*hoverY*matrix[5];
   const det=a*d-b*c;
   const u=(d*hoverX-b*hoverY)*Math.sign(det);
   const v=(a*hoverY-c*hoverX)*Math.sign(det);
   const length=Math.hypot(u,v);
   const radius=length*distance/Math.max(.001,Math.abs(det)*(.974+.026*(1-gain)));
   const proximity=smoothBand(.35,.72,radius)*(1-smoothBand(1.30,1.66,radius));
   gl.uniform3f(fan,u/(length||1),v/(length||1),hoverStrength*proximity);
  }else gl.uniform3f(fan,0,0,0);
  gl.uniform3f(cycle,breath,gain,twist);
  gl.uniform4fv(wave,waves);
  gl.uniformMatrix3fv(rot,false,matrix);gl.drawElements(gl.TRIANGLES,i.length,gl.UNSIGNED_SHORT,0);
  if(!still.hidden)still.hidden=true;
 }};
}
