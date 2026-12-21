// The same horizontal angle positions the panorama and the object buttons.
export function panorama(stage,turn){
 const canvas=stage.querySelector('canvas'), gl=canvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true})
 let drawImage,textureReady=false,src,drag,frame,block=0
 if(gl){
  const program=gl.createProgram()
  function compile(kind,source){
   const shader=gl.createShader(kind)
   gl.shaderSource(shader,source);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(program,shader)
  }
  compile(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 pos;void main(){pos=p;gl_Position=vec4(p,0.,1.);}')
  compile(gl.FRAGMENT_SHADER,`precision highp float;
  varying vec2 pos;
  uniform sampler2D room;
  uniform vec3 view;
  void main(){
   vec2 xy=pos*view.xy;
   float u=fract(view.z+atan(xy.x)/6.2831853);
   float v=0.5-atan(xy.y,length(vec2(1.,xy.x)))/3.14159265;
   gl_FragColor=texture2D(room,vec2(u,v));
  }`)
  gl.linkProgram(program);gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
  const p=gl.getAttribLocation(program,'p')
  gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  const view=gl.getUniformLocation(program,'view')
  drawImage=(a,b,c)=>{gl.viewport(0,0,canvas.width,canvas.height);gl.uniform3f(view,a,b,c);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 }
 const tau=Math.PI*2
 function project(u,v,w,h,lens,real){
  const angle=(u-turn.value)*tau
  const d=Math.atan2(Math.sin(angle),Math.cos(angle))
  const depth=real?1/Math.cos(d):1
  const x=w/2+(real?lens*Math.tan(d):d*h/Math.PI)
  const y=h/2+(real?lens*Math.tan((v-.5)*Math.PI)*depth:h*(v-.5))
  return {x,y,depth,behind:real&&Math.abs(d)>1.51}
 }
 function camera(){
  const w=stage.clientWidth,h=stage.clientHeight,lens=Math.max(w*.34,h*.30)
  const real=gl&&textureReady
  return {w,h,point:(u,v)=>project(u/560,v/280,w,h,lens,real)}
 }
 function render(){
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h)return
  const lens=Math.max(w*.34,h*.30),scale=Math.min(2,devicePixelRatio)
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  }
  const real=gl&&textureReady
  if(real)drawImage(w/2/lens,h/2/lens,turn.value)
  else{
   stage.style.backgroundSize=2*h+'px '+h+'px'
   stage.style.backgroundPosition=(w/2-turn.value*2*h)+'px center'
  }
  for(const node of stage.querySelectorAll('[data-u]')){
   const {x,y,behind}=project(Number(node.dataset.u),Number(node.dataset.v),w,h,lens,real)
   node.hidden=behind||x<18||x>w-18
   const label=node.querySelector('b')
   if(label)label.style.translate=Math.max(0,59-x)+Math.min(0,w-59-x)+'px'
   node.style.left=x+'px';node.style.top=Math.min(h*.76,Math.max(h*.21,y))+'px'
  }
 }
 function load(url){
  cancelAnimationFrame(frame);if(url===src){render();return}
  src=url;textureReady=false;canvas.hidden=true
  stage.style.backgroundImage='url("'+url+'")'
  const img=new Image()
  img.onload=()=>{
   if(url!==src)return
   if(gl&&!gl.isContextLost()){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    textureReady=true;canvas.hidden=false
   }
   render()
  }
  img.src=url;render()
 }
 canvas.onwebglcontextlost=()=>{textureReady=false;canvas.hidden=true;render()}
 function set(v){turn.value=(v%1+1)%1;render()}
 function move(delta){
  cancelAnimationFrame(frame)
  const start=performance.now(),from=turn.value
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return set(from+delta)
  const step=t=>{const f=Math.max(0,Math.min(1,(t-start)/370));set(from+delta*(1-(1-f)**3));if(f<1)frame=requestAnimationFrame(step)}
  frame=requestAnimationFrame(step)
 }
 stage.onpointerdown=e=>{
  if(!e.isPrimary)return
  cancelAnimationFrame(frame);drag={x:e.clientX,from:turn.value}
 }
 stage.onpointermove=e=>{
  if(!drag||!e.isPrimary)return
  const dx=e.clientX-drag.x
  if(Math.abs(dx)>5||drag.active){
   drag.active=true;stage.setPointerCapture(e.pointerId)
   set(drag.from-dx/Math.max(900,stage.clientWidth*3.4))
  }
 }
 stage.onpointercancel=stage.onpointerup=()=>{if(drag?.active)block=performance.now()+200;drag=null}
 stage.addEventListener('click',e=>{if(e.detail&&performance.now()<block)e.stopImmediatePropagation()},true)
 const observer=new ResizeObserver(render);observer.observe(stage)
 return {camera,load,move,render,destroy(){observer.disconnect();cancelAnimationFrame(frame);src=null;gl?.getExtension('WEBGL_lose_context')?.loseContext()}}
}
