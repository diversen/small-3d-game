'use strict';
const byId=id=>document.getElementById(id);
const view=byId('view'), screenBox=document.querySelector('.screen'), guide=byId('guide');
const gl=view.getContext('webgl',{antialias:false,alpha:false});
if(!gl){byId('message').textContent='Aktivér WebGL i browseren for at spille.';byId('start').disabled=true;}
else run();

function run(){
  const vertex=`attribute vec3 p,n,c;attribute float emit;uniform vec3 camera,offset;uniform vec2 rot;uniform float aspect,spin;varying vec3 pos,col,norm;varying float glow,depth;
  void main(){float a=cos(spin),b=sin(spin);pos=vec3(a*p.x+b*p.z,p.y,-b*p.x+a*p.z)+offset;norm=vec3(a*n.x+b*n.z,n.y,-b*n.x+a*n.z);col=c;glow=emit;vec3 d=pos-camera;float x=d.x*rot.x-d.z*rot.y;depth=d.x*rot.y+d.z*rot.x;gl_Position=vec4(x*1.46/aspect,d.y*1.46,depth*1.002-.06,depth);}`;
  const fragment=`precision highp float;varying vec3 pos,col,norm;varying float glow,depth;uniform float clock,held;
  float hash(vec3 v){return fract(sin(dot(mod(v,127.),vec3(12.9898,78.233,37.719)))*4375.5453);}
  void main(){float grain=hash(floor(pos*42.));float directional=.64+.29*max(dot(norm,normalize(vec3(-.6,.9,-.35))),0.);
  float light=1./(1.+.14*pow(abs(abs(pos.x)-4.5),2.)+.07*pow(abs(mod(pos.z+2.,4.)-2.),2.)+.2*pow(abs(pos.y-1.6),2.));
  float door=1./(1.+.4*pos.x*pos.x+.12*pow(abs(pos.z-10.),2.));
  vec3 base=col*directional*(.88+.12*grain)+vec3(.30,.086,.016)*light*(.34+col.r)+vec3(.36,.055,.012)*door;
  base=mix(base,col*(.8+.24*directional)+grain*.025,held);base=mix(base,col*(.94+.06*sin(clock*4.)),glow);base=mix(base,vec3(.13,.095,.086),min(.32,max(depth-7.,0.)*.017));gl_FragColor=vec4(base,1.);}`;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const u=Object.fromEntries(['camera','offset','rot','aspect','spin','clock','held'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const attrs=['p','n','c','emit'].map(k=>gl.getAttribLocation(program,k));attrs.forEach(a=>gl.enableVertexAttribArray(a));
  gl.enable(gl.DEPTH_TEST);
  let verts=[];
  const palette=new Map();
  function rgb(hex){if(!palette.has(hex))palette.set(hex,[16,8,0].map(s=>((parseInt(hex,16)>>s)&255)/255));return palette.get(hex);}
  function quad(a,b,c,d,normal,color,e=0){for(const p of [a,b,c,a,c,d])verts.push(...p,...normal,...rgb(color),e);}
  function box(x,y,z,w,h,l,color,e=0){
    const X=x+w/2,Y=y+h/2,Z=z+l/2;x-=w/2;y-=h/2;z-=l/2;
    const A=[x,y,z],B=[X,y,z],C=[X,Y,z],D=[x,Y,z],E=[x,y,Z],F=[X,y,Z],G=[X,Y,Z],H=[x,Y,Z];
    quad(A,B,C,D,[0,0,-1],color,e);quad(E,F,G,H,[0,0,1],color,e);quad(A,E,H,D,[-1,0,0],color,e);quad(B,F,G,C,[1,0,0],color,e);quad(D,C,G,H,[0,1,0],color,e);quad(A,B,F,E,[0,-1,0],color,e);
  }
  function mesh(){const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);const m={buf,count:verts.length/10};verts=[];return m;}
  function draw(m,x=0,y=0,z=0,a=0){gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);attrs.forEach((v,i)=>gl.vertexAttribPointer(v,i===3?1:3,gl.FLOAT,false,40,i*12));gl.uniform3f(u.offset,x,y,z);gl.uniform1f(u.spin,a);gl.drawArrays(gl.TRIANGLES,0,m.count);}
  const layout=['#############','#...........#','#...........#','#...........#','#...........#','#...........#','#...........#','#...........#','#...........#','#...........#','#####...#####','#####...#####','#####...#####','#####...#####','#####...#####','##.........##','##.........##','##.........##','##.........##','##.........##','##.........##','#############'];
  const free=(x,z)=>layout[Math.floor(z)]?.[Math.floor(x+6.5)]==='.';
  const metal=['414542','454844','494a45','3d413e','4d4e47'];
  function wall(x,z,dx,dz,i,j){
    const tile=(y,out,w,h,d,c,e=0,shift=0)=>box(x+dx*out+dz*shift,y,z+dz*out+dx*shift,dx?d:w,h,dx?w:d,c,e);
    tile(2,-.08,1.01,4.02,.16,'252928');
    tile(.32,.035,.97,.56,.07,'3c403b');tile(1.47,.012,.97,1.62,.05,metal[(i+j)%5]);tile(3.13,.02,.97,1.57,.06,metal[(i*3+j)%5]);
    tile(.67,.085,1,.08,.14,'191f1e');tile(2.31,.08,1,.13,.14,'252927');tile(3.82,.12,1,.19,.24,'262925');
    if((dx?j:i)%3===0){tile(1.97,.13,.26,3.94,.26,'292c29');tile(2.75,.28,.14,1.36,.1,'595952');tile(1.68,.3,.28,.46,.16,'272825');tile(1.7,.39,.19,.29,.035,'ff7732',1);tile(1.71,.41,.13,.19,.025,'ffd08a',1);}
    else if((i+j)%3===0){tile(1.32,.06,.65,.51,.1,'222623');for(let k=0;k<5;k++)tile(1.12+k*.09,.13,.58,.035,.04,'62615a');}
  }
  for(let j=0;j<layout.length;j++)for(let i=0;i<13;i++){
    const x=i-6,z=j+.5;if(!free(x,z))continue;
    box(x,-.065,z,.986,.12,.986,metal[(i*19+j*7+i*j)%5]);
    box(x,4.07,z,.986,.14,.986,(i+j)%3?'303431':'393c36');
    if(i===4||i===8){box(x,.005,z,.067,.012,.97,'a67c44');}
    if(i===6&&j%3===0){box(x,.007,z,.68,.014,.84,'262926');for(let k=0;k<6;k++)box(x,.025,z-.34+k*.13,.65,.03,.044,'53544d');}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!free(x-dx,z-dz))wall(x-dx*.5,z-dz*.5,dx,dz,i,j);
    if(j%3===0)box(x,3.86,z,1.01,.26,.23,'242a28');
    if(i===3||i===9){box(x,3.77,z,.2,.17,1.01,'50473d');if(j%3===0)box(x,3.65,z,.25,.13,.25,'292b28');}
  }
  // Lit steel doorframes mark the two ends of the passage.
  for(const z of [9.94,14.95]){
    for(const s of [-1,1]){box(s*1.45,1.65,z,.27,3.3,.44,'363b38');box(s*1.28,1.73,z,.055,2.9,.26,'ff883e',1);box(s*1.47,.32,z,.48,.64,.59,'252927');}
    box(0,3.63,z,3.12,.73,.52,'333632');box(0,3.28,z,2.62,.055,.32,'ffae63',1);
  }
  // Pixel-stencilled bay number.
  const digits=['111011','101001','101001','101001','111011'];
  digits.forEach((row,r)=>[...row].forEach((v,k)=>{if(v==='1')box(-3.85+k*.20,2.7-r*.20,9.94,.194,.194,.05,'d0ad82');}));
  const crates=[[-3.8,7.4],[-2.8,8.35],[3.85,7.8],[3.83,6.6],[-3.3,17.4],[2.9,19.5]];
  function crate(x,y,z){box(x,y+.51,z,1.05,1.01,1.05,'585343');for(const s of [-1,1]){box(x+s*.43,y+.53,z,.13,1.04,1.12,'32372f');box(x,y+.5+s*.43,z,1.12,.13,1.12,'343930');}box(x,y+.63,z-.54,.34,.11,.015,'b4975c');}
  crates.forEach(([x,z])=>crate(x,0,z));crate(-3.8,1.05,7.4);
  const world=mesh();
  // Stepped armour, luminous optics and twin hover engines.
  box(0,0,0,.79,.43,.58,'883f30');box(0,.23,0,.61,.12,.47,'a85b42');
  box(0,-.045,-.31,.72,.24,.1,'252929');box(0,.005,-.373,.43,.1,.036,'ff3b18',1);box(0,.017,-.398,.19,.057,.02,'ffda93',1);
  box(0,-.26,0,.48,.15,.4,'393e38');
  for(const s of [-1,1]){box(s*.49,-.02,0,.22,.21,.23,'383b35');box(s*.62,.015,.025,.27,.39,.47,'a34d35');box(s*.62,.19,.03,.19,.08,.35,'c0714b');box(s*.62,-.21,.025,.2,.09,.28,'ff913b',1);box(s*.27,.32,.11,.075,.22,.08,'67655a');}
  const drone=mesh();
  box(0,-.21,.01,.16,.34,.18,'493a31');box(0,-.065,.13,.21,.16,.48,'363d3c');box(0,.05,.13,.225,.13,.53,'666e69');box(0,.126,.13,.185,.028,.48,'81877c');
  for(let k=0;k<5;k++)for(const s of [-1,1])box(s*.112,.046,-.074+k*.024,.012,.09,.011,'313633');
  box(0,.09,-.142,.19,.078,.028,'343b38');for(const s of [-1,1])box(s*.07,.142,-.08,.032,.045,.033,'fbc37a',1);
  box(0,.148,.346,.038,.06,.044,'323733');box(0,.181,.35,.024,.016,.02,'ff9553',1);
  box(.016,-.237,-.064,.24,.16,.25,'53473b');box(.041,-.34,-.16,.27,.15,.33,'343b35');box(.07,-.42,-.19,.3,.14,.32,'565b4e');
  const gun=mesh();
  box(0,.056,.55,.13,.14,.33,'ffac37',1);box(0,.057,.51,.23,.068,.12,'fff1aa',1);const flash=mesh();
  let player,enemies,mode='ready',ammo,hp,kills,reload,recoil,shotDelay,damage,time=0,steps=0,muted=false,stepDistance=0;
  const audio = createGameAudio();
  let stickX=0,stickY=0,look=null,stickId=null;
  const keys=new Set(), map=byId('map').getContext('2d');
  function reset(){
    player={x:0,z:2.1,a:0};enemies=[[-1.28,6.9],[1.7,16.9],[-2.2,19.1]].map(([x,z],i)=>({x,z,life:2,i,hurt:0,attack:2+i*.3}));
    hp=100;ammo=8;kills=reload=recoil=shotDelay=damage=steps=stepDistance=0;updateHUD();
  }
  function updateHUD(){byId('hp').textContent=hp;byId('bars').style.clipPath='inset(0 '+(100-hp)+'% 0 0)';byId('ammo').textContent=reload?'··':String(ammo).padStart(2,'0');byId('score').textContent=String(kills).padStart(2,'0');}
  function state(next){mode=next;audio.setPlaying(next==='play');keys.clear();stickX=stickY=0;stickId=look=null;screenBox.classList.toggle('playing',next==='play');byId('menu').hidden=next==='play';byId('message').textContent=({pause:'Spillet er sat på pause',win:'Støberiet er sikret!',lose:'Du blev slået ud'})[next]||'';byId('label').textContent=next==='pause'?'Fortsæt':next==='ready'?'Start spil':'Spil igen';if(next!=='play'&&document.pointerLockElement)document.exitPointerLock();}
  async function start(){if(mode==='win'||mode==='lose')reset();audio.unlock();state('play');if(matchMedia('(pointer:fine)').matches){try{await view.requestPointerLock();}catch{/* Arrow keys also turn the camera. */}}}
  function clearAt(x,z,r){return [[-r,-r],[r,-r],[-r,r],[r,r]].every(([dx,dz])=>free(x+dx,z+dz))&&!crates.some(([cx,cz])=>Math.abs(x-cx)<.57+r&&Math.abs(z-cz)<.57+r);}
  function visible(x,z){const dx=x-player.x,dz=z-player.z,n=Math.ceil(Math.hypot(dx,dz)*9);for(let i=1;i<n;i++)if(!clearAt(player.x+dx*i/n,player.z+dz*i/n,0))return false;return true;}
  function move(obj,dx,dz,r){if(clearAt(obj.x+dx,obj.z,r))obj.x+=dx;if(clearAt(obj.x,obj.z+dz,r))obj.z+=dz;}
  function load(){if(mode==='play'&&!reload&&ammo<8){reload=1.05;audio.effect('reload');updateHUD();}}
  function shoot(){
    if(mode!=='play'||reload||shotDelay)return;if(!ammo){load();return;}
    ammo--;recoil=1;shotDelay=.23;audio.effect('shot');
    let target=null,nearest=Infinity;
    for(const e of enemies){const dx=e.x-player.x,dz=e.z-player.z,front=dx*Math.sin(player.a)+dz*Math.cos(player.a),side=dx*Math.cos(player.a)-dz*Math.sin(player.a);if(e.life&&front>0&&front<nearest&&Math.abs(side)<.73&&visible(e.x,e.z)){target=e;nearest=front;}}
    if(target){target.life--;target.hurt=.18;if(!target.life){kills++;audio.effect('destroyed');}else audio.effect('hit');}
    if(kills===enemies.length)state('win');updateHUD();
  }
  byId('start').onclick=start;byId('help').onclick=()=>{if(mode==='play')state('pause');guide.showModal();};byId('close').onclick=()=>guide.close();
  byId('sound').onclick=e=>{muted=!muted;audio.setMuted(muted);e.currentTarget.style.opacity=muted?.48:1;e.currentTarget.setAttribute('aria-label',muted?'Slå lyd til':'Slå lyd fra');e.currentTarget.title=e.currentTarget.getAttribute('aria-label');};
  byId('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await byId('console').requestFullscreen();}catch{byId('full').hidden=true;}};
  document.addEventListener('keydown',e=>{if(mode!=='play')return;if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Escape')state('pause');if(e.code==='KeyR')load();if(e.code==='Space'&&!e.repeat)shoot();});
  document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{if(mode==='play')state('pause');});
  document.addEventListener('pointerlockchange',()=>{if(mode==='play'&&!document.pointerLockElement)state('pause');});
  document.addEventListener('mousemove',e=>{if(mode==='play'&&document.pointerLockElement===view)player.a+=e.movementX*.0027;});
  view.onpointerdown=e=>{if(mode!=='play')return;if(e.pointerType==='mouse'){if(e.button===0)shoot();}else{look={id:e.pointerId,x:e.clientX};view.setPointerCapture(e.pointerId);}};
  view.onpointermove=e=>{if(look?.id===e.pointerId){player.a+=(e.clientX-look.x)*.008;look.x=e.clientX;}};
  view.onpointerup=view.onpointercancel=()=>{look=null;};
  byId('trigger').onpointerdown=shoot;
  const stick=byId('stick');function joystick(e){const r=stick.getBoundingClientRect();stickX=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/25));stickY=Math.max(-1,Math.min(1,(r.top+r.height/2-e.clientY)/25));}
  stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e);};stick.onpointermove=e=>{if(e.pointerId===stickId)joystick(e);};stick.onpointerup=stick.onpointercancel=()=>{stickId=null;stickX=stickY=0;};
  function tick(dt){
    if(mode!=='play')return;
    shotDelay=Math.max(0,shotDelay-dt);recoil=Math.max(0,recoil-dt*6.4);damage=Math.max(0,damage-dt*2.7);
    if(reload){reload=Math.max(0,reload-dt);if(!reload){ammo=8;updateHUD();audio.effect('loaded');}}
    player.a+=((+keys.has('ArrowRight'))-(+keys.has('ArrowLeft')))*dt*1.9;
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))+stickY,side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+stickX;
    const scale=3*dt/Math.max(1,Math.hypot(forward,side)),s=Math.sin(player.a),c=Math.cos(player.a);
    const oldX=player.x,oldZ=player.z;
    move(player,(c*side+s*forward)*scale,(c*forward-s*side)*scale,.23);steps+=Math.hypot(side,forward)*dt*9;
    stepDistance+=Math.hypot(player.x-oldX,player.z-oldZ);
    if(stepDistance>=1.15){stepDistance-=1.15;audio.effect('step');}
    for(const e of enemies){if(!e.life)continue;e.hurt=Math.max(0,e.hurt-dt);const dx=player.x-e.x,dz=player.z-e.z,dist=Math.hypot(dx,dz);if(dist>9||!visible(e.x,e.z))continue;
      if(dist>1.3)move(e,dx/dist*dt*.69,dz/dist*dt*.69,.28);
      if(dist<2.1){e.attack-=dt;if(e.attack<=0){e.attack=1.4;hp=Math.max(0,hp-14);damage=1;audio.effect('damage');updateHUD();if(!hp){state('lose');break;}}}
    }
    screenBox.style.boxShadow=damage?'inset 0 0 60px #dd4029':'none';view.style.filter=damage?'sepia(.4) saturate(1.7)':'';
  }
  function radar(){
    map.clearRect(0,0,118,74);const zoom=3.35,ox=59,oz=73;
    map.strokeStyle='#282c25';map.lineWidth=.5;map.beginPath();for(let x=3;x<118;x+=10){map.moveTo(x,0);map.lineTo(x,74);}for(let y=3;y<74;y+=10){map.moveTo(0,y);map.lineTo(118,y);}map.stroke();
    layout.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='.')return;map.fillStyle='#575a49';map.fillRect(ox+(i-6.5)*zoom,oz-(j+1)*zoom,zoom+.1,zoom+.1);}));
    for(const e of enemies)if(e.life){map.fillStyle='#ff8550';map.fillRect(ox+e.x*zoom-1,oz-e.z*zoom-1,2.4,2.4);}
    map.save();map.translate(ox+player.x*zoom,oz-player.z*zoom);map.rotate(player.a);map.fillStyle='#ffe2a1';map.beginPath();map.moveTo(0,-4);map.lineTo(2.8,3);map.lineTo(0,1.7);map.lineTo(-2.8,3);map.fill();map.restore();
  }
  function render(){
    const w=Math.min(740,Math.round(view.clientWidth*.68)),h=Math.max(1,Math.round(w*view.clientHeight/view.clientWidth));
    if(w!==view.width||h!==view.height){view.width=w;view.height=h;gl.viewport(0,0,w,h);}
    gl.clearColor(.12,.115,.1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.aspect,w/h);gl.uniform1f(u.clock,time);
    gl.uniform2f(u.rot,Math.cos(player.a),Math.sin(player.a));gl.uniform3f(u.camera,player.x,1.45+.025*Math.sin(steps),player.z);gl.uniform1f(u.held,0);draw(world);
    for(const e of enemies){if(!e.life)continue;gl.uniform1f(u.held,e.hurt?1:0);draw(drone,e.x,1.43+.09*Math.sin(time*2.3+e.i),e.z,Math.atan2(e.x-player.x,e.z-player.z));}
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform2f(u.rot,1,0);gl.uniform3f(u.camera,0,0,0);gl.uniform1f(u.held,1);
    const gx=.345*Math.min(1,w/h)+.012*Math.sin(steps*.5),gy=-.335-.22*Math.sin(Math.PI*reload/1.05)+recoil*.035,gz=.72-recoil*.082;draw(gun,gx,gy,gz,-.24);if(recoil>.66)draw(flash,gx,gy,gz,-.24);
    radar();
  }
  reset();let last=0;function frame(ms){const dt=Math.min(.05,(ms-last)/1000);last=ms;time+=dt;tick(dt);render();requestAnimationFrame(frame);}requestAnimationFrame(frame);
}
