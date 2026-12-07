'use strict';
const byId=id=>document.getElementById(id);
const view=byId('view'), screenBox=document.querySelector('.screen'), guide=byId('guide');
const gl=view.getContext('webgl',{antialias:false,alpha:false});
if(!gl){byId('message').textContent='Aktivér WebGL i browseren for at spille.';byId('start').disabled=true;}
else run();

function run(){
  const vertex=`attribute vec3 p,n,c;attribute float emit;uniform vec3 camera,offset;uniform vec2 rot,pitch;uniform float aspect,spin;varying vec3 pos,col,norm;varying float glow,depth;
  attribute vec2 texcoord;varying vec2 modelUV;
  void main(){
    modelUV=texcoord;
    float a=cos(spin),b=sin(spin);
    pos=vec3(a*p.x+b*p.z,p.y,-b*p.x+a*p.z)+offset;
    norm=vec3(a*n.x+b*n.z,n.y,-b*n.x+a*n.z);
    col=c;glow=emit;vec3 d=pos-camera;
    float x=d.x*rot.x-d.z*rot.y, forward=d.x*rot.y+d.z*rot.x;
    float y=d.y*pitch.x-forward*pitch.y;
    depth=forward*pitch.x+d.y*pitch.y;
    gl_Position=vec4(x*1.46/aspect,y*1.46,depth*1.002-.06,depth);}`;
  const fragment=`precision highp float;varying vec3 pos,col,norm;varying float glow,depth;uniform float clock,held,warning;uniform vec4 textureMap;uniform sampler2D finish;varying vec2 modelUV;
  float hash(vec3 v){return fract(sin(dot(mod(v,127.),vec3(12.9898,78.233,37.719)))*4375.5453);}
  void main(){float grain=hash(floor(pos*42.));float directional=.64+.29*max(dot(norm,normalize(vec3(-.6,.9,-.35))),0.);
  float light=1./(1.+.14*pow(abs(abs(pos.x)-4.5),2.)+.07*pow(abs(mod(pos.z+2.,4.)-2.),2.)+.2*pow(abs(pos.y-1.6),2.));
  float door=1./(1.+.4*pos.x*pos.x+.12*pow(abs(pos.z-10.),2.));
  vec3 surface=col;
  if(textureMap.x>0.){
    vec2 uv=abs(norm.y)>.5?pos.xz:vec2(abs(norm.x)>.5?pos.z:pos.x,-pos.y);
    surface*=texture2D(finish,uv*textureMap.xy+textureMap.zw).rgb;
  }else if(textureMap.x<0.){
    vec4 texel=texture2D(finish,modelUV);
    if(texel.a<.45)discard;
    surface=texel.rgb;
  }
  vec3 base=surface*directional*(.88+.12*grain)+vec3(.30,.086,.016)*light*(.34+surface.r)+vec3(.36,.055,.012)*door;
  base=mix(base,col*(.8+.24*directional)+grain*.025,held);base=mix(base,col*(.94+.06*sin(clock*4.)),glow);base=mix(base,vec3(1.,.86,.52),warning);base=mix(base,vec3(.13,.095,.086),min(.32,max(depth-7.,0.)*.017));gl_FragColor=vec4(base,1.);}`;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const u=Object.fromEntries(['camera','offset','rot','pitch','aspect','spin','clock','held','warning','textureMap'].map(k=>[k,gl.getUniformLocation(program,k)]));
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
  const receptionist=createReceptionist(gl,program,attrs);
  const layout=[
    '#############',
    ...Array(9).fill('#...........#'),
    ...Array(5).fill('#####...#####'),
    ...Array(6).fill('##.........##'),
    ...Array(2).fill('#######...###'),
    ...Array(5).fill('#...........#'),
    '#############'
  ].map((row,z)=>{
    // The east wing folds back alongside the original halls.
    let wing='###############';
    if(z>=6&&z<=15)wing='##............#';
    if(z===16||z===17)wing='######...######';
    if(z>=18&&z<=27)wing='##...........##';
    if(z>=24&&z<=26){row=row.slice(0,-1)+'.';wing='.............##';}
    let pressHall='##############';
    if(z>=3&&z<=12)pressHall='###..........#';
    if(z>=7&&z<=9){wing=wing.slice(0,-1)+'.';pressHall='.............#';}
    return row+wing+pressHall;
  });
  const free=(x,z)=>layout[Math.floor(z)]?.[Math.floor(x+6.5)]==='.';
  const inStartRoom=(x,z)=>x>=-5.5&&x<5.5&&z>=1&&z<10;
  const roomMaterials=createRoomMaterials(gl);
  const roomWalls=[
    {x:-5.5,z:5.5,dx:1,dz:0,width:9},
    {x:5.5,z:5.5,dx:-1,dz:0,width:9},
    {x:0,z:1,dx:0,dz:1,width:11},
    {x:-3.5,z:10,dx:0,dz:-1,width:4},
    {x:3.5,z:10,dx:0,dz:-1,width:4}
  ];
  for(const {x,z,dx,dz,width} of roomWalls){
    const edge=width/2;
    quad([x-edge*dz,0,z-edge*dx],[x+edge*dz,0,z+edge*dx],
      [x+edge*dz,4,z+edge*dx],[x-edge*dz,4,z-edge*dx],[dx,0,dz],'ffffff');
  }
  const paperedWalls=mesh();
  quad([-5.5,0,1],[5.5,0,1],[5.5,0,10],[-5.5,0,10],[0,1,0],'ffffff');
  const carpetFloor=mesh();

  const surfaces=[
    {geometry:paperedWalls,texture:roomMaterials.wallpaper,map:[1,1,0,0]},
    {geometry:carpetFloor,texture:roomMaterials.carpet,map:[.8,.8,0,0]}
  ];
  const wallArt=[
    {x:-3.5,y:2.99,w:2.97,h:1,texture:roomMaterials.sign},
    {x:3.47,y:2.4,w:1.55,h:1.90,texture:roomMaterials.poster}
  ];
  for(const {x,y,w,h,texture} of wallArt){
    const left=x-w/2,right=x+w/2,bottom=y-h/2,top=y+h/2,z=9.87;
    quad([left,bottom,z],[right,bottom,z],[right,top,z],[left,top,z],[0,0,-1],'ffffff');
    surfaces.push({geometry:mesh(),texture,map:[1/w,1/h,-left/w,top/h]});
  }
  for(const {x,y,w,h} of wallArt){
    box(x,y,9.94,w+.14,h+.14,.12,'4d372e');
    box(x,y,9.90,w+.065,h+.065,.05,'bf9a63');
  }
  const furniture=furnishLobby(box,quad);
  furniture.push(receptionist);
  box(0,4.07,5.5,11,.14,9,'c7baa3');
  for(const {x,z,dx,dz,width} of roomWalls){
    function trim(y,out,length,height,thickness,color,along=0,glow=0){
      box(x+dx*out+dz*along,y,z+dz*out+dx*along,
        dx?thickness:length,height,dx?length:thickness,color,glow);
    }
    trim(.11,.028,width,.22,.056,'553d32');
    trim(.22,.038,width,.035,.076,'946d4e');
    trim(3.92,.055,width,.16,.11,'e2d2b0');
    trim(3.81,.075,width,.055,.15,'a8916f');
    // Brass backplates and frosted shades sit proud of the wallpaper.
    if(z===10)continue;
    for(const along of width>8?[-width/3,0,width/3]:[0]){
      trim(2.24,.05,.22,.4,.10,'785b39',along);
      trim(2.17,.17,.08,.08,.24,'b88d53',along);
      trim(2.32,.26,.25,.30,.15,'ffe1a3',along,.8);
      trim(2.15,.26,.27,.045,.17,'aa8048',along);
    }
  }
  const metal=['414542','454844','494a45','3d413e','4d4e47'];
  function wall(x,z,dx,dz,i,j){
    const tile=(y,out,w,h,d,c,e=0,shift=0)=>box(x+dx*out+dz*shift,y,z+dz*out+dx*shift,dx?d:w,h,dx?w:d,c,e);
    tile(2,-.08,1.01,4.02,.16,'252928');
    tile(.32,.035,.97,.56,.07,'3c403b');tile(1.47,.012,.97,1.62,.05,metal[(i+j)%5]);tile(3.13,.02,.97,1.57,.06,metal[(i*3+j)%5]);
    tile(.67,.085,1,.08,.14,'191f1e');tile(2.31,.08,1,.13,.14,'252927');tile(3.82,.12,1,.19,.24,'262925');
    if((dx?j:i)%3===0){tile(1.97,.13,.26,3.94,.26,'292c29');tile(2.75,.28,.14,1.36,.1,'595952');tile(1.68,.3,.28,.46,.16,'272825');tile(1.7,.39,.19,.29,.035,'ff7732',1);tile(1.71,.41,.13,.19,.025,'ffd08a',1);}
    else if((i+j)%3===0){tile(1.32,.06,.65,.51,.1,'222623');for(let k=0;k<5;k++)tile(1.12+k*.09,.13,.58,.035,.04,'62615a');}
  }
  for(let j=0;j<layout.length;j++)for(let i=0;i<layout[j].length;i++){
    const x=i-6,z=j+.5;if(!free(x,z))continue;
    if(inStartRoom(x,z))continue;
    box(x,-.065,z,.986,.12,.986,metal[(i*19+j*7+i*j)%5]);
    box(x,4.07,z,.986,.14,.986,(i+j)%3?'303431':'393c36');
    if(i===4||i===8){box(x,.005,z,.067,.012,.97,'a67c44');}
    if(i===6&&j%3===0){box(x,.007,z,.68,.014,.84,'262926');for(let k=0;k<6;k++)box(x,.025,z-.34+k*.13,.65,.03,.044,'53544d');}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!free(x-dx,z-dz))wall(x-dx*.5,z-dz*.5,dx,dz,i,j);
    if(j%3===0)box(x,3.86,z,1.01,.26,.23,'242a28');
    if(i===3||i===9){box(x,3.77,z,.2,.17,1.01,'50473d');if(j%3===0)box(x,3.65,z,.25,.13,.25,'292b28');}
  }
  // A timber surround frames the corridor on the lobby side.
  for(const x of [-1.46,1.46]){
    box(x,1.69,9.95,.25,3.38,.35,'624335');
    box(x,1.68,9.76,.17,3.36,.055,'a78357');
  }
  box(0,3.68,9.95,3.18,.66,.35,'624335');
  box(0,3.39,9.75,3.18,.09,.08,'bd9b6a');
  { const z=14.95;
    for(const s of [-1,1]){box(s*1.45,1.65,z,.27,3.3,.44,'363b38');box(s*1.28,1.73,z,.055,2.9,.26,'ff883e',1);box(s*1.47,.32,z,.48,.64,.59,'252927');}
    box(0,3.63,z,3.12,.73,.52,'333632');box(0,3.28,z,2.62,.055,.32,'ffae63',1);
  }
  const crates=[[-3.3,17.4],[2.9,19.5],[-3.7,25.1],[4.3,26.8,2],
    [10.2,19.6,2],[17.7,25.7],[11.3,8.4,2],[12.2,12.9,2],[18.4,14.4],
    [26.8,6.6,3],[28.6,10.2,3]];
  function crate(x,y,z){box(x,y+.51,z,1.05,1.01,1.05,'585343');for(const s of [-1,1]){box(x+s*.43,y+.53,z,.13,1.04,1.12,'32372f');box(x,y+.5+s*.43,z,1.12,.13,1.12,'343930');}box(x,y+.63,z-.54,.34,.11,.015,'b4975c');}
  crates.forEach(([x,z,count=1])=>{for(let level=0;level<count;level++)crate(x,level*1.05,z);});
  // Distinct lights and floor markings guide players through the east wing.
  for(const x of [.58,3.42])box(x,2.1,22.94,.09,2.3,.14,'79e2ec',1);
  for(const z of [24.12,26.88])box(7,2,z,.24,2.5,.1,'ffc442',1);
  for(let x=2;x<14;x+=1.3)box(x,.015,25.5,.66,.02,.09,'c59845');
  for(let z=25.5;z>15;z-=1.3)box(14,.015,z,.09,.02,.66,'c59845');
  for(const z of [6.12,15.87])for(const x of [10.5,17.5,19]){
    box(x,2.2,z,.84,2.8,.22,'4c3633');
    for(let i=0;i<5;i++)box(x,1.3+i*.4,z+(z<10?.13:-.13),.64,.12,.08,'ff7951',1);
  }
  for(const z of [7.12,9.88])box(22,2,z,.24,2.7,.1,'ff4131',1);
  for(const z of [4,6,8,10,12]){
    box(34.15,2,z,.48,3.8,.57,'4c3833');
    box(33.89,2.3,z,.05,1.8,.2,'fc5035',1);
  }
  const world=mesh();
  // Stepped armour, luminous optics and twin hover engines.
  box(0,0,0,.79,.43,.58,'883f30');box(0,.23,0,.61,.12,.47,'a85b42');
  box(0,-.045,-.31,.72,.24,.1,'252929');box(0,.005,-.373,.43,.1,.036,'ff3b18',1);box(0,.017,-.398,.19,.057,.02,'ffda93',1);
  box(0,-.26,0,.48,.15,.4,'393e38');
  for(const s of [-1,1]){box(s*.49,-.02,0,.22,.21,.23,'383b35');box(s*.62,.015,.025,.27,.39,.47,'a34d35');box(s*.62,.19,.03,.19,.08,.35,'c0714b');box(s*.62,-.21,.025,.2,.09,.28,'ff913b',1);box(s*.27,.32,.11,.075,.22,.08,'67655a');}
  const drone=mesh();
  box(0,0,0,.52,.33,.47,'315967');box(0,.01,-.25,.34,.12,.045,'82f6ff',1);
  for(const s of [-1,1]){
    box(s*.32,.02,.02,.23,.09,.22,'73949a');
    box(s*.43,.08,.04,.16,.29,.39,'386875');
    box(s*.43,-.09,.04,.12,.05,.22,'67f1fd',1);
  }
  const scoutMesh=mesh();
  box(0,0,0,1.22,.78,.9,'68513a');
  box(0,.35,-.18,.98,.28,.59,'aa803a');
  box(0,.09,-.48,.63,.14,.08,'ffcc51',1);
  for(const s of [-1,1]){
    box(s*.73,-.08,0,.32,.55,1.07,'46463d');
    box(s*.61,-.18,-.56,.23,.22,.46,'e5ac3c');
  }
  const ramMesh=mesh();
  box(0,0,0,.83,.76,.72,'584454');
  box(0,.4,0,.47,.29,.46,'926983');
  for(const s of [-1,1]){
    box(s*.52,-.04,0,.38,.38,.88,'6e5766');
    box(s*.52,-.04,-.45,.24,.25,.07,'ff8cbe',1);
    box(s*.57,.32,.22,.14,.55,.13,'937e81');
  }
  const furnaceMesh=mesh();
  // Slagteren is a baked, flat-shaded glTF mesh with one indexed primitive per material.
  function readButcherMesh(encoded){
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const header=new DataView(bytes.buffer);
    const jsonLength=header.getUint32(12,true);
    const model=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonLength)));
    const binaryOffset=28+jsonLength;
    function values(index,Type,components){
      const accessor=model.accessors[index],view=model.bufferViews[accessor.bufferView];
      const offset=binaryOffset+(view.byteOffset||0)+(accessor.byteOffset||0);
      return new Type(bytes.buffer,offset,accessor.count*components);
    }
    for(const primitive of model.meshes[0].primitives){
      const positions=values(primitive.attributes.POSITION,Float32Array,3);
      const indices=values(primitive.indices,Uint16Array,1);
      const material=model.materials[primitive.material];
      const color=material.pbrMetallicRoughness.baseColorFactor.slice(0,3).map(
        linear=>linear<=.0031308?12.92*linear:1.055*linear**(1/2.4)-.055);
      const glow=material.emissiveFactor?.some(value=>value>0)?1:0;
      for(let i=0;i<indices.length;i+=3){
        const [a,b,c]=[indices[i],indices[i+1],indices[i+2]].map(index=>positions.subarray(3*index,3*index+3));
        const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
        const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
        const length=Math.hypot(nx,ny,nz)||1;
        for(const p of [a,b,c])verts.push(...p,nx/length,ny/length,nz/length,...color,glow);
      }
    }
    return mesh();
  }
  const butcherMesh=readButcherMesh(slagterenGLB);
  box(0,0,0,.25,.25,.25,'ff69a7',1);box(0,0,0,.15,.32,.16,'ffe9cd',1);
  const emberMesh=mesh();
  const models={
    guard:{mesh:drone,life:3,width:.75,height:.34,color:'#ff8550'},
    scout:{mesh:scoutMesh,life:2,width:.51,height:.20,color:'#82f6ff'},
    ram:{mesh:ramMesh,life:7,width:.89,height:.48,color:'#ffcc51'},
    furnace:{mesh:furnaceMesh,life:6,width:.71,height:.56,color:'#ff8cbe'},
    butcher:{mesh:butcherMesh,life:16,width:1.2,height:1.35,color:'#ff4131'}
  };
  const embers=[];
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
    player={x:0,z:2.1,a:0,pitch:0};
    enemies=[
      {x:1.7,z:16.9,altitude:.75},
      {x:-2.2,z:19.1,type:'scout'},
      {x:-1.8,z:25.7,altitude:2.65},
      {x:2.8,z:26.3,type:'scout'},
      {x:15.5,z:23.8,type:'ram',altitude:.83},
      {x:15.6,z:9.1,type:'furnace',altitude:2.65},
      {x:32,z:7.7,type:'butcher',altitude:1.61,burst:0,engaged:false}
    ].map(({type='guard',...e},i)=>({...e,type,phase:i*2.1,life:models[type].life,hurt:0,
      attack:type==='guard'||type==='scout'?2+i*.3:1.2,windup:0,rush:0}));
    embers.length=0;
    byId('bossStatus').hidden=true;
    byId('enemyTotal').textContent=String(enemies.length).padStart(2,'0');
    hp=100;ammo=8;kills=reload=recoil=shotDelay=damage=steps=stepDistance=0;updateHUD();
  }
  function updateHUD(){byId('hp').textContent=hp;byId('bars').style.clipPath='inset(0 '+(100-hp)+'% 0 0)';byId('ammo').textContent=reload?'··':String(ammo).padStart(2,'0');byId('score').textContent=String(kills).padStart(2,'0');}
  function state(next){mode=next;audio.setPlaying(next==='play');keys.clear();stickX=stickY=0;stickId=look=null;screenBox.classList.toggle('playing',next==='play');byId('menu').hidden=next==='play';byId('message').textContent=({pause:'Spillet er sat på pause',win:'Støberiet er sikret!',lose:'Du blev slået ud'})[next]||'';byId('label').textContent=next==='pause'?'Fortsæt':next==='ready'?'Start spil':'Spil igen';if(next!=='play'&&document.pointerLockElement)document.exitPointerLock();}
  async function start(){if(mode==='win'||mode==='lose')reset();audio.unlock();state('play');if(matchMedia('(pointer:fine)').matches){try{await view.requestPointerLock();}catch{/* Mouse look still works within the canvas. */}}}
  function hitsFurniture(x,y,z,r){
    return inStartRoom(x,z)&&furniture.some(item=>{
      if(y>item.h)return false;
      if(item.radius)return Math.hypot(x-item.x,z-item.z)<item.radius+r;
      return Math.abs(x-item.x)<item.w/2+r&&Math.abs(z-item.z)<item.d/2+r;
    });
  }
  function clearAt(x,z,r){return [[-r,-r],[r,-r],[-r,r],[r,r]].every(([dx,dz])=>free(x+dx,z+dz))&&!hitsFurniture(x,0,z,r)&&!crates.some(([cx,cz])=>Math.abs(x-cx)<.57+r&&Math.abs(z-cz)<.57+r);}
  function blocked(x,y,z){
    return !free(x,z)||hitsFurniture(x,y,z,0)||crates.some(([cx,cz,count=1])=>Math.abs(x-cx)<.56&&Math.abs(z-cz)<.56&&y<count*1.05);
  }
  function visible(x,y,z){
    const dx=x-player.x,dz=z-player.z,eye=eyeHeight(),n=Math.ceil(Math.hypot(dx,dz)*9);
    for(let i=1;i<n;i++){
      const t=i/n,px=player.x+dx*t,pz=player.z+dz*t,py=eye+(y-eye)*t;
      if(blocked(px,py,pz))return false;
    }
    return true;
  }
  function move(obj,dx,dz,r){
    const robot=obj===player&&enemies.find(e=>e.type==='butcher'&&e.life);
    const canEnter=(x,z)=>clearAt(x,z,r)&&(!robot||Math.hypot(x-robot.x,z-robot.z)>1+r);
    if(canEnter(obj.x+dx,obj.z))obj.x+=dx;
    if(canEnter(obj.x,obj.z+dz))obj.z+=dz;
  }
  function load(){if(mode==='play'&&!reload&&ammo<8){reload=1.05;audio.effect('reload');updateHUD();}}
  function eyeHeight(){return 1.45+.025*Math.sin(steps);}
  function droneHeight(e){
    if(e.type==='butcher')return e.altitude;
    if(e.type==='scout')return 1.74+.94*Math.sin(e.phase*1.8)+.20*Math.sin(e.phase*4.3);
    return e.altitude+.25*Math.sin(e.phase*1.6);
  }
  function shoot(){
    if(mode!=='play'||reload||shotDelay)return;if(!ammo){load();return;}
    ammo--;recoil=1;shotDelay=.23;audio.effect('shot');
    let target=null,nearest=Infinity;
    for(const e of enemies){
      const dx=e.x-player.x,dz=e.z-player.z;
      const front=dx*Math.sin(player.a)+dz*Math.cos(player.a),side=dx*Math.cos(player.a)-dz*Math.sin(player.a);
      const shotY=eyeHeight()+front*Math.tan(player.pitch);
      const {width:halfWidth,height:halfHeight}=models[e.type];
      if(e.life&&front>0&&front<nearest&&Math.abs(side)<halfWidth&&Math.abs(shotY-droneHeight(e))<halfHeight&&visible(player.x+front*Math.sin(player.a),shotY,player.z+front*Math.cos(player.a))){
        target=e;nearest=front;
      }
    }
    if(target){
      target.life--;target.hurt=.18;
      if(target.type==='butcher')showBossHealth(target);
      if(!target.life){kills++;audio.effect('destroyed');}else audio.effect('hit');
    }
    if(kills===enemies.length)state('win');updateHUD();
  }
  byId('start').onclick=start;byId('help').onclick=()=>{if(mode==='play')state('pause');guide.showModal();};byId('close').onclick=()=>guide.close();
  byId('sound').onclick=e=>{muted=!muted;audio.setMuted(muted);e.currentTarget.style.opacity=muted?.48:1;e.currentTarget.setAttribute('aria-label',muted?'Slå lyd til':'Slå lyd fra');e.currentTarget.title=e.currentTarget.getAttribute('aria-label');};
  byId('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await byId('console').requestFullscreen();}catch{byId('full').hidden=true;}};
  document.addEventListener('keydown',e=>{if(mode!=='play')return;if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Escape')state('pause');if(e.code==='KeyR')load();if(e.code==='Space'&&!e.repeat)shoot();});
  document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{if(mode==='play')state('pause');});
  document.addEventListener('pointerlockchange',()=>{if(mode==='play'&&!document.pointerLockElement)state('pause');});
  function turn(dx,dy,sensitivity){
    const limit=85*Math.PI/180;
    player.a+=dx*sensitivity;
    player.pitch=Math.max(-limit,Math.min(limit,player.pitch-dy*sensitivity));
  }
  document.addEventListener('mousemove',e=>{
    if(mode==='play'&&(document.pointerLockElement===view||e.target===view))turn(e.movementX,e.movementY,.0027);
  });
  view.onpointerdown=e=>{
    if(mode!=='play')return;
    if(e.pointerType==='mouse'){if(e.button===0)shoot();}
    else if(!look){e.preventDefault();look={id:e.pointerId,x:e.clientX,y:e.clientY};view.setPointerCapture(e.pointerId);}
  };
  view.onpointermove=e=>{
    if(look?.id!==e.pointerId)return;
    turn(e.clientX-look.x,e.clientY-look.y,.008);
    look.x=e.clientX;look.y=e.clientY;
  };
  view.onpointerup=view.onpointercancel=e=>{if(look?.id===e.pointerId)look=null;};
  byId('trigger').onpointerdown=shoot;
  const stick=byId('stick');function joystick(e){const r=stick.getBoundingClientRect();stickX=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/25));stickY=Math.max(-1,Math.min(1,(r.top+r.height/2-e.clientY)/25));}
  stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e);};stick.onpointermove=e=>{if(e.pointerId===stickId)joystick(e);};stick.onpointerup=stick.onpointercancel=()=>{stickId=null;stickX=stickY=0;};
  function damagePlayer(amount){
    hp=Math.max(0,hp-amount);damage=1;audio.effect('damage');updateHUD();
    if(!hp)state('lose');
  }
  function showBossHealth(e){
    byId('bossStatus').hidden=!e.life;
    byId('bossHealth').max=models.butcher.life;
    byId('bossHealth').value=e.life;
  }
  function updateButcher(e,dt,dx,dz,dist){
    if(e.windup>0){
      e.windup=Math.max(0,e.windup-dt);
      if(e.windup>0)return;
      e.burst=3;e.attack=0;
    }
    if(e.burst){
      e.attack-=dt;
      if(e.attack>0)return;
      const barrel=e.burst%2?1.03:-1.03;
      const x=e.x+.84*e.aimX-barrel*e.aimZ,z=e.z+.84*e.aimZ+barrel*e.aimX,y=e.altitude+.12;
      const vx=e.targetX-x,vy=e.targetY-y,vz=e.targetZ-z;
      const speed=6.5/(Math.hypot(vx,vy,vz)||1);
      embers.push({x,y,z,vx:vx*speed,vy:vy*speed,vz:vz*speed,life:3,damage:12});
      audio.effect('volley');
      e.burst--;e.attack=e.burst?.23:2.1;
      return;
    }
    if(dist>15||!visible(e.x,e.altitude,e.z))return;
    if(!e.engaged){e.engaged=true;showBossHealth(e);}
    e.attack-=dt;
    if(e.attack>0)return;
    e.targetX=player.x;e.targetY=eyeHeight();e.targetZ=player.z;
    e.aimX=dx/(dist||1);e.aimZ=dz/(dist||1);e.windup=.9;
    audio.effect('warning');
  }
  function updateHeavy(e,dt,dx,dz,dist){
    const ram=e.type==='ram';
    if(e.rush>0){
      e.rush=Math.max(0,e.rush-dt);
      const x=e.x+e.aimX*6*dt,z=e.z+e.aimZ*6*dt;
      if(!clearAt(x,z,models.ram.width)){e.rush=0;return;}
      e.x=x;e.z=z;
      if(Math.hypot(x-player.x,z-player.z)<1.02){e.rush=0;damagePlayer(30);}
      return;
    }
    if(e.windup>0){
      e.windup=Math.max(0,e.windup-dt);
      if(e.windup>0)return;
      if(ram)e.rush=1.1;
      else embers.push({x:e.x,y:e.fireY,z:e.z,vx:e.aimX*5,vy:e.aimY*5,vz:e.aimZ*5,life:2.8,damage:23});
      e.attack=ram?2.1:2.6;
      return;
    }
    if(dist>12||!visible(e.x,droneHeight(e),e.z))return;
    e.attack-=dt;
    if(ram&&dist>6.4){
      move(e,dx/dist*dt,dz/dist*dt,models.ram.width);
      return;
    }
    if(e.attack>0)return;
    e.fireY=droneHeight(e);
    const dy=ram?0:eyeHeight()-e.fireY,length=Math.hypot(dx,dy,dz)||1;
    e.aimX=dx/length;e.aimY=dy/length;e.aimZ=dz/length;
    e.windup=ram?.8:1;
    audio.effect('warning');
  }
  function updateEmbers(dt){
    for(let i=embers.length-1;i>=0;i--){
      const p=embers[i];p.life-=dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      if(p.life<=0||p.y<0||p.y>4||blocked(p.x,p.y,p.z)){embers.splice(i,1);continue;}
      if(Math.hypot(p.x-player.x,p.z-player.z)<.38&&Math.abs(p.y-1)<.9){
        embers.splice(i,1);damagePlayer(p.damage);
        if(!hp)return;
      }
    }
  }
  function tick(dt){
    if(mode!=='play')return;
    shotDelay=Math.max(0,shotDelay-dt);recoil=Math.max(0,recoil-dt*6.4);damage=Math.max(0,damage-dt*2.7);
    if(reload){reload=Math.max(0,reload-dt);if(!reload){ammo=8;updateHUD();audio.effect('loaded');}}
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))+stickY;
    const side=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+stickX;
    const scale=3*dt/Math.max(1,Math.hypot(forward,side)),s=Math.sin(player.a),c=Math.cos(player.a);
    const oldX=player.x,oldZ=player.z;
    move(player,(c*side+s*forward)*scale,(c*forward-s*side)*scale,.23);steps+=Math.hypot(side,forward)*dt*9;
    stepDistance+=Math.hypot(player.x-oldX,player.z-oldZ);
    if(stepDistance>=1.15){stepDistance-=1.15;audio.effect('step');}
    for(const e of enemies){
      if(!e.life)continue;
      e.phase+=dt;e.hurt=Math.max(0,e.hurt-dt);
      const dx=player.x-e.x,dz=player.z-e.z,dist=Math.hypot(dx,dz);
      if(e.type==='butcher'){updateButcher(e,dt,dx,dz,dist);continue;}
      if(e.type==='ram'||e.type==='furnace'){
        updateHeavy(e,dt,dx,dz,dist);
        if(!hp)break;
        continue;
      }
      if(inStartRoom(player.x,player.z)||dist>9||dist<.001||!visible(e.x,droneHeight(e),e.z))continue;
      const scout=e.type==='scout';
      const approach=dist>1.6?(scout?1.05:.69):dist<1.1?-.7:0;
      const strafe=scout?1.55*Math.sin(e.phase*2.2)+.55*Math.sin(e.phase*4.9):0;
      move(e,(dx*approach+dz*strafe)*dt/dist,(dz*approach-dx*strafe)*dt/dist,scout?.52:.76);
      if(dist<2.1){e.attack-=dt;if(e.attack<=0){e.attack=1.4;damagePlayer(14);if(!hp)break;}}
    }
    if(hp)updateEmbers(dt);
    screenBox.style.boxShadow=damage?'inset 0 0 60px #dd4029':'none';view.style.filter=damage?'sepia(.4) saturate(1.7)':'';
  }
  function radar(){
    map.clearRect(0,0,118,74);const zoom=72/layout.length,ox=59-(layout[0].length/2-6.5)*zoom,oz=73;
    map.strokeStyle='#282c25';map.lineWidth=.5;map.beginPath();for(let x=3;x<118;x+=10){map.moveTo(x,0);map.lineTo(x,74);}for(let y=3;y<74;y+=10){map.moveTo(0,y);map.lineTo(118,y);}map.stroke();
    layout.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='.')return;map.fillStyle='#575a49';map.fillRect(ox+(i-6.5)*zoom,oz-(j+1)*zoom,zoom+.1,zoom+.1);}));
    for(const e of enemies)if(e.life){map.fillStyle=models[e.type].color;map.fillRect(ox+e.x*zoom-1,oz-e.z*zoom-1,2.4,2.4);}
    map.save();map.translate(ox+player.x*zoom,oz-player.z*zoom);map.rotate(player.a);map.fillStyle='#ffe2a1';map.beginPath();map.moveTo(0,-4);map.lineTo(2.8,3);map.lineTo(0,1.7);map.lineTo(-2.8,3);map.fill();map.restore();
  }
  function render(){
    const w=Math.min(740,Math.round(view.clientWidth*.68)),h=Math.max(1,Math.round(w*view.clientHeight/view.clientWidth));
    if(w!==view.width||h!==view.height){view.width=w;view.height=h;gl.viewport(0,0,w,h);}
    gl.clearColor(.12,.115,.1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.aspect,w/h);gl.uniform1f(u.clock,time);
    gl.uniform2f(u.rot,Math.cos(player.a),Math.sin(player.a));gl.uniform2f(u.pitch,Math.cos(player.pitch),Math.sin(player.pitch));
    gl.uniform3f(u.camera,player.x,eyeHeight(),player.z);gl.uniform1f(u.held,0);draw(world);
    for(const {geometry,texture,map} of surfaces){
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.uniform4fv(u.textureMap,map);
      draw(geometry);
    }
    gl.uniform4f(u.textureMap,-1,0,0,0);
    gl.uniform3f(u.offset,receptionist.x,0,receptionist.z);
    gl.uniform1f(u.spin,Math.PI);
    receptionist.draw();
    gl.uniform4f(u.textureMap,0,0,0,0);
    for(const e of enemies){
      if(!e.life)continue;
      gl.uniform1f(u.held,e.hurt?1:0);
      gl.uniform1f(u.warning,e.windup>0?.48+.26*Math.sin(e.phase*15):0);
      const angle=e.windup||e.rush||e.burst?Math.atan2(-e.aimX,-e.aimZ):Math.atan2(e.x-player.x,e.z-player.z);
      draw(models[e.type].mesh,e.x,droneHeight(e),e.z,angle);
    }
    gl.uniform1f(u.warning,0);
    for(const p of embers)draw(emberMesh,p.x,p.y,p.z);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform2f(u.rot,1,0);gl.uniform2f(u.pitch,1,0);gl.uniform3f(u.camera,0,0,0);gl.uniform1f(u.held,1);
    const gx=.345*Math.min(1,w/h)+.012*Math.sin(steps*.5),gy=-.335-.22*Math.sin(Math.PI*reload/1.05)+recoil*.035,gz=.72-recoil*.082;draw(gun,gx,gy,gz,-.24);if(recoil>.66)draw(flash,gx,gy,gz,-.24);
    radar();
  }
  reset();let last=0;function frame(ms){const dt=Math.min(.05,(ms-last)/1000);last=ms;time+=dt;tick(dt);render();requestAnimationFrame(frame);}requestAnimationFrame(frame);
}
