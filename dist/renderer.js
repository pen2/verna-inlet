(() => {
  "use strict";
  const {id,mm,placement,unit,cross,mul,view,perspective,orthographic}=V3;
  // tint, base map, repetitions/metre, metal, emission
  const finishes={
    // roughness, fine relief, ageing pattern, moisture capacity
    oak:[.46,.25,3,.08],iron:[.55,.29,1,.24],castIron:[.58,.35,1,.18],machinePaint:[.38,.22,1,.14],
    copper:[.34,.23,2,.22],brass:[.29,.14,2,.08],steel:[.25,.12,1,.08],red:[.47,.27,1,.12],
    timber:[.67,.36,3,.23],endgrain:[.76,.45,3,.11],boathull:[.58,.31,3,.50],rope:[.84,.36,3,.18],
    stone:[.83,.49,4,.68],granite:[.80,.57,4,.48],wetrock:[.59,.42,4,.94],
    plaster:[.87,.32,4,.10],brick:[.85,.44,4,.25],sill:[.77,.3,4,.39],
    slate:[.61,.27,4,.63],mud:[.77,.5,4,.97],tile:[.41,.09,4,.53],porcelain:[.28,.06,0,.13],
    glass:[.14,.04,0,0],blackglass:[.17,.065,0,0],oil:[.16,.03,0,0],bakelite:[.26,.06,0,.04],
    cloth:[.90,.36,0,0],beltLeather:[.68,.25,0,0],dark:[.43,.11,0,.04],
    paper:[.83,.025,5,0],bookLeaf:[.88,0,5,0],labJournal:[.81,0,5,0],faceForm:[.85,0,5,0]
  };
  const untreated=[.81,0,0,0];
  const weathering={timber:.86,oak:.45,boathull:.74,stone:.87,granite:1,wetrock:.86,plaster:.36,brick:.43,sill:.81,slate:.6,tile:.16};
  const pictures={fracture:'assets/mat/fracture.png',capillary:'assets/mat/capillary.png',workshop:'assets/mat/workshop.png',wear:'assets/mat/weather.png',cove:'assets/land/cove.webp',reach:'assets/land/reach.webp',sea:'assets/land/outer-sea.webp',birchCard:'assets/birch-card.webp',pineCard:'assets/pine-card.webp',dialFace:'assets/detail/gauge.jpg',namePlate:'assets/detail/plate.jpg',grille:'assets/detail/grille.jpg',fileForm:'assets/detail/register.jpg'};
  const surfaces={
    brick:[[1.05,1.00,.95],'brick',.47],stone:[[.99,1.01,.96],'stone',.49],plaster:[[1.12,1.13,1.06],'plaster',.41],
    timber:[[.94,.90,.81],'timber',.55],iron:[[1.05,1.05,.90],'iron',.72,.49],mud:[[.84,.86,.76],'mud',.56,.12],
    tile:[[.99,1.08,1.03],'tile',.61,.18],slate:[[.41,.47,.47],'iron',1.0,.27],tar:[[.16,.19,.19],'plaster',1],
    oak:[[.86,.59,.363],'workshop',.87,.11],brass:[[.94,.73,.33],'workshop',1.81,.68],dark:[[.12,.15,.15],'plain',1,.32],rope:[[.51,.44,.32],'timber',2],
    porcelain:[[.77,.79,.69],'plain',1,.20],red:[[.52,.22,.12],'iron',.8,.32],glass:[[.32,.48,.48],'plain',1,.88,.07],
    paper:[[.85,.79,.62],'plain',1],leaf:[[.45,.44,.225],'plaster',.7],bark:[[1.05,1.02,.86],'plaster',1.7],
    blackglass:[[.15,.12,.18],'plain',1,1,.025],oil:[[.105,.084,.066],'plain',1,.95],glow:[[1.,.82,.48],'plain',1,.12,.91],
    amber:[[.82,.48,.19],'plain',1,.55,.38],skin:[[.51,.40,.28],'plain',1],cloth:[[.24,.28,.27],'plain',1],
    boathull:[[.99,.91,.73],'timber',.75,.1],cloud:[[.71,.74,.71],'plain',1],gauge:[[.90,.87,.71],'plain',1],
    treeBirch:[[1.02,1.00,.96],'birchCard',1],treePine:[[.90,.96,.92],'pineCard',1],faceGauge:[[.94,.91,.81],'dialFace',1,.12],facePlate:[[.90,.94,.86],'namePlate',1,.21],faceGrille:[[.83,.88,.85],'grille',1,.16],faceForm:[[.94,.92,.81],'fileForm',1],sill:[[.74,.73,.61],'plaster',.9],chalk:[[.92,.90,.72],'plain',1],fern:[[.30,.36,.23],'plaster',1],copper:[[.54,.59,.42],'iron',.72,.50]
  };
  Object.assign(surfaces,{
    granite:[[1.16,1.14,1.16],'granite',.56,.10],wetrock:[[.91,.99,1.02],'wetrock',.84,.43],endgrain:[[1,.93,.83],'endgrain',2.35,.05],machinePaint:[[.90,.93,.89],'machinePaint',1.43,.42],
    flex:[[.14,.13,.125],'plain',1,.18],reed:[[.37,.40,.22],'plain',1],rush:[[.41,.27,.13],'plain',1],
    kelp:[[.44,.39,.18],'mud',1.12,.28],moss:[[.57,.63,.36],'mud',.84],surf:[[.74,.81,.77],'plaster',1.40,.12]
  });
  Object.assign(pictures,{labJournal:'assets/detail/lab-register.jpg',wetrock:'assets/mat/wetrock.jpg',endgrain:'assets/mat/endgrain.jpg',machinePaint:'assets/mat/machine-paint.jpg'});
  Object.assign(surfaces,{
    castIron:[[.65,.69,.68],'iron',1.45,.34],steel:[[.74,.795,.81],'workshop',1.63,.69],
    beltLeather:[[.40,.27,.19],'plaster',2.7,.16],bakelite:[[.125,.102,.085],'plain',1,.32],
    bookLeaf:[[1,.99,.94],'bookLeaf',1],labJournal:[[1,.98,.92],'labJournal',1]
  });
  const reliefScale={workshop:1.44,brick:3.4,stone:4.2,granite:3.7,wetrock:3.1,timber:2.8,endgrain:2.0,mud:2.65,plaster:1.7,iron:1.6,machinePaint:1.75,tile:2.35};
  const plaques={
    folioLore:['VERNA','MÍSTNÍ POVĚSTI'],folioTides:['VODY ZÁTOKY','MĚŘENÍ HLADINY'],folioMinutes:['ZÁPISY OBCE','SCHŮZE RADY'],
    hallSign:['NÁRODNÍ DŮM','VEŘEJNÝ SÁL · VERNA'],policeSign:['ČETNICKÁ STANICE','OKRSEK VERNA'],
    musicBill:['KOMORNÍ VEČER','V SOBOTU   •   19.30'],archiveSign:['SPISOVNA','OBECNÍ ARCHIV'],
    waterMark:['ÚROVEŇ','VODNÍ HLADINA'],bathSign:['LÁZNĚ','VERNA   ·   1904'],worksSign:['ČERPACÍ STANICE','VERNA   ·   1908']
  };
  function signTexture(gl,key,lines){
    const paper=key==='musicBill',folio=key.startsWith('folio'),c=document.createElement('canvas');c.width=512;c.height=256;
    const ctx=c.getContext('2d');ctx.fillStyle=folio?({folioLore:'#392c24',folioTides:'#2e3a36',folioMinutes:'#42332e'}[key]):paper?'#cfbc8c':'#384e4b';ctx.fillRect(0,0,512,256);
    let seed=231;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<1900;i++){const x=random()*512,y=random()*256;ctx.fillStyle=random()>.5?'#b6a78f29':'#201d1526';ctx.fillRect(x,y,1+random()*3,1+random()*5);}
    const ink=folio?'#b49a62':paper?'#4f3e2c':'#dbd1b6';ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(12,12,488,232);ctx.lineWidth=1;ctx.strokeRect(18,18,476,220);
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='bold 52px Georgia';ctx.fillText(lines[0],256,127,453);
    ctx.fillRect(174,150,164,2);ctx.font='23px Georgia';ctx.fillText(lines[1],256,194,426);
    const tex=colorTexture(gl,[90,95,81]);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return tex;
  }
  const residents=['E. MAREK','I. RADA','M. BERG','J. HORN'];
  function specimenTexture(gl,name,index){
    const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');
    ctx.fillStyle='#d9caaa';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#847151';ctx.strokeRect(7,7,242,114);
    ctx.textAlign='center';ctx.fillStyle='#3a3329';ctx.font='bold 29px Georgia';ctx.fillText(name,128,58);
    ctx.font='20px monospace';ctx.fillText(['02','09','17','26'][index]+'. X. 1949',128,94);
    const tex=colorTexture(gl,[215,204,173]);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return tex;
  }
  function colorTexture(gl,color){
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([...color,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return t;
  }
  function program(gl,vertex,fragment) {
    const shaders=[];
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));shaders.push(s);
    }
    const p=gl.createProgram();shaders.forEach(s=>gl.attachShader(p,s));gl.bindAttribLocation(p,0,'position');gl.bindAttribLocation(p,1,'normal');gl.bindAttribLocation(p,2,'uv');gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));shaders.forEach(s=>gl.deleteShader(s));
    const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n.replace('[0]','')]=gl.getUniformLocation(p,n);}
    return {p,u};
  }
  class InletRenderer {
    constructor(canvas) {
      const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})||canvas.getContext('experimental-webgl',{alpha:false});
      if(!gl)throw Error('WebGLを初期化できません。');
      this.gl=gl;this.canvas=canvas;this.objects=[];this.textures={};this.elapsed=0;this.shadowDirty=true;
      const S=VernaShaders;
      const relief=gl.getExtension('OES_standard_derivatives')?'#extension GL_OES_standard_derivatives : enable\n#define HAS_RELIEF\n':'';
      this.solid=program(gl,S.vert,relief+S.solid);this.shadow=program(gl,S.shadowVert,S.shadowFrag);this.water=program(gl,S.waterVert,S.water);
      if(gl.getExtension('WEBGL_depth_texture')){
        try{this.finish=program(gl,S.skyVert,S.finishFrag);}
        catch(e){console.warn('Contact shadows unavailable',e);}
      }
      this.glazing=program(gl,S.vert,S.glazing);
      this.spray=program(gl,S.sprayVert,S.sprayFrag);
      this.transmission=colorTexture(gl,[21,45,48]);
      for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
      this.plume=program(gl,S.plumeVert,S.plumeFrag);this.plumeAge=0;
      this.ray=program(gl,S.rayVert,S.rayFrag);this.sky=program(gl,S.skyVert,S.skyFrag);this.fx=program(gl,S.fxVert,S.fxFrag);
      this.buffers=[];this.quad=this.buffer([-1,-1,3,-1,-1,3],false);
      for(const [name,color] of Object.entries({plain:[255,255,255],granite:[76,79,71],brick:[121,85,69],stone:[131,130,111],plaster:[153,154,131],iron:[108,125,114],timber:[130,111,82],mud:[94,89,72],tile:[153,165,147],}))this.textures[name]=colorTexture(gl,color);
      for(const n of Object.keys(pictures))this.textures[n]=colorTexture(gl,[151,151,130]);
      this.ready=Promise.all(Object.keys(this.textures).filter(n=>n!=='plain').map(n=>this.loadImage(n,pictures[n]?pictures[n]:'assets/mat/'+n+'.jpg')));
      for(const [key,lines] of Object.entries(plaques)){this.textures[key]=signTexture(gl,key,lines);surfaces[key]=[[1,.99,.92],key,1,.12];}
      residents.forEach((name,i)=>{const key='specimen'+i;this.textures[key]=specimenTexture(gl,name,i);surfaces[key]=[[1,.98,.91],key,1];});
      if(window.PortProps?.bookTexture){
        const leaf=colorTexture(gl,[170,158,123]);gl.bindTexture(gl.TEXTURE_2D,leaf);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,PortProps.bookTexture());
        gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);this.textures.bookLeaf=leaf;
      }else this.textures.bookLeaf=this.textures.plain;
      this.lampAt=new Float32Array(15);this.lampPower=new Float32Array(15);
      this.laneFrom=new Float32Array(9);this.laneTo=new Float32Array(9);this.laneWeight=new Float32Array(6);
      this.localMap=this.target(512,512,false);this.localVP=id();this.localShadowKey='';
      this.touch=matchMedia("(pointer:coarse)").matches;
      this.shadowSize=Math.min(this.touch?1536:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));this.shadowMap=this.target(this.shadowSize,this.shadowSize,false);
      this.reflection=this.target(this.touch?512:896,this.touch?352:560,true);this.refVP=id();this.vp=id();this.eye=[0,2,5];this.yaw=0;this.pitch=0;this.fov=63*Math.PI/180;
      gl.disable(gl.CULL_FACE);gl.clearDepth(1);this.needsMirror=true;
    }
    buffer(a,own=true){const gl=this.gl,b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);if(own)this.buffers.push(b);return b;}
    loadImage(name,path){return new Promise(resolve=>{const gl=this.gl,img=new Image();img.onload=()=>{try{
      gl.bindTexture(gl.TEXTURE_2D,this.textures[name]);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      const pot=v=>(v&(v-1))===0;
      if(pot(img.width)&&pot(img.height)){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        const ext=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}
      else {gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
      this.needsMirror=true;}catch(error){console.warn('テクスチャを準備できませんでした。',name,error.name);}resolve();};img.onerror=()=>resolve();img.src=(window.VernaAssets||{})[path]||path;});}
    prepareFrame(w,h){
      if(!this.finish || (this.frame?.w===w && this.frame?.h===h))return;
      const gl=this.gl,old=this.frame;
      if(old){gl.deleteFramebuffer(old.f);gl.deleteTexture(old.t);gl.deleteTexture(old.depth);}
      const frame=this.target(w,h,true),depth=gl.createTexture();
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame.f);gl.bindTexture(gl.TEXTURE_2D,depth);
      for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
      for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
      gl.deleteRenderbuffer(frame.d);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE){
        this.frame={...frame,depth};
      }else{
        gl.deleteFramebuffer(frame.f);gl.deleteTexture(frame.t);gl.deleteTexture(depth);
        this.finish=null;this.frame=null;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    finishFrame(){
      const gl=this.gl,{p,u}=this.finish,{t,depth,w,h}=this.frame;
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(p);gl.disable(gl.DEPTH_TEST);
      this.attr(this.quad,'sky');this.texunit(t,0,u.frame);this.texunit(depth,1,u.depthMap);
      gl.uniform2f(u.pixel,1/w,1/h);gl.uniform1f(u.scale,.5*h/Math.tan(this.fov*.5));
      gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
    }
    target(w,h,linear){
      const gl=this.gl,f=gl.createFramebuffer(),t=colorTexture(gl,[255,255,255]),d=gl.createRenderbuffer();
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      for(const q of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,q,linear?gl.LINEAR:gl.NEAREST);
      for(const q of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,q,gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {f,t,d,w,h};
    }
    smoothWater(g) {
      // Average geometric normals at shared positions, even across adjoining skirt and cap materials.
      const ids=new Map(), tagged=[];
      for(const arr of g.faces.values()){
        const keys=[];
        for(let i=0;i<arr.length;i+=8){
          const key=Math.round(arr[i]*2000)+','+Math.round(arr[i+1]*2000)+','+Math.round(arr[i+2]*2000);
          let n=ids.get(key);if(!n){n=[0,0,0];ids.set(key,n);}
          for(let j=0;j<3;j++)n[j]+=arr[i+3+j];keys.push(n);
        }
        tagged.push([arr,keys]);
      }
      for(const [arr,keys] of tagged)for(let i=0;i<keys.length;i++){
        const n=keys[i],length=Math.hypot(...n);if(length<.0001)continue;
        for(let j=0;j<3;j++)arr[i*8+3+j]=n[j]/length;
      }
    }
    upload(g,motion=null,water=false){
      if(water&&g.faces.has('cascade'))this.smoothWater(g);
      const pieces=[];for(const [mat,a] of g.faces){if(!a.length)continue;pieces.push({mat,buf:this.buffer(a),count:a.length/8});}
      this.objects.push({pieces,motion,water,model:id()});
    }
    scene(sc,levels){
      const gl=this.gl;this.buffers.forEach(b=>gl.deleteBuffer(b));this.buffers=[];this.objects=[];this.sc=sc;this.horizon=this.textures[sc.horizon]||this.textures.cove;
      this.sun=unit(sc.sun||[.74,.64,-.48]);
      this.lightVP=mm(orthographic(29,.1,140),view(mul(this.sun,63),mul(this.sun,-1)));
      this.upload(sc.static);
      for(const item of sc.moving)this.upload(item.g,item.fn,item.water);
      const rays=[];
      for(const {a,b,width,endWidth} of sc.shafts){
        const pts=[[a[0]-width,...a.slice(1)],[a[0]+width,...a.slice(1)],[b[0]+endWidth,...b.slice(1)],[b[0]-endWidth,...b.slice(1)]];
        const uv=[[0,0],[1,0],[1,1],[0,1]];
        for(const i of [0,1,2,0,2,3])rays.push(...pts[i],0,0,1,...uv[i]);
      }
      this.rayBuffer=this.buffer(rays);this.rayCount=rays.length/8;
      const drops=[],roll=InletKit.seed(71836);
      const spray=([x,y,z,dx,dz,power],count)=>{
        for(let i=0;i<count;i++){
          const spread=(roll()-.5)*(power<0?.19:.58);
          drops.push(x+spread*dz,y,z-spread*dx,dx,dz,power,roll(),roll());
        }
      };
      for(const origin of sc.breakers||[])spray(origin,this.touch?38:76);
      if(sc.boatWake)for(const sign of [-1,1]){
        for(const [x,z] of [[.70,1.84],[.92,1.50],[1.02,1.04],[.84,-2.52]]){
          spray([sign*x,sc.mirror(levels),z,sign*.88,-.57,-.95],this.touch?34:68);
        }
      }
      this.drops=this.buffer(drops);this.dropCount=drops.length/8;
      const smoke=[];for(let i=0;i<60;i++)smoke.push(i/60,Math.sin(i*59.12),Math.cos(i*39.14));
      this.plumePoints=this.buffer(smoke);this.plumeAge=0;
      const panes=sc.panes?.faces.get('glass')||[];this.panes=this.buffer(panes);this.paneCount=panes.length/8;
      this.particles=this.buffer(sc.dust||[]);this.particleCount=(sc.dust||[]).length/3;
      this.windShadow=this.objects.some(o=>o.pieces.some(a=>a.mat==='flex'||a.mat==='reed'||a.mat==='treeBirch'||a.mat==='treePine'))||sc.hangers.length>0;
      this.localShadowKey='';this.setMotion(levels,0);this.shadowDirty=true;this.needsMirror=true;
    }
    setMotion(levels,t){for(const o of this.objects)if(o.motion)o.model=placement(o.motion(levels,t));}
    setCamera(eye,yaw,pitch){this.eye=eye;this.yaw=yaw;this.pitch=pitch;if(this.sc)this.sc.eye=eye;}
    lighting(levels){
      const sc=this.sc,art=sc.lighting?.(levels,this.elapsed)||{};
      const coords=art.lamps||sc.lamps||[],power=art.lampColors||sc.lampColors||[];
      this.lampAt.fill(0);this.lampPower.fill(0);
      this.lampAt.set(coords.slice(0,15));this.lampPower.set(power.slice(0,15));
      this.shadowLamp=sc.shadowForEye?.(this.eye)||sc.practicalShadow;
      if(this.shadowLamp){
        const i=this.shadowLamp.index*3;
        // Skip the local pass when the fixture is unpowered or well out of range.
        if(Math.hypot(...power.slice(i,i+3))<.008||Math.hypot(...V3.sub(this.eye,coords.slice(i,i+3)))>14)this.shadowLamp=null;
      }
      sc.hangers.forEach(({anchor,pose},i)=>{
        const offset=V3.sub(coords.slice(i*3,i*3+3),anchor);
        this.lampAt.set(V3.transform(placement(pose(levels,this.elapsed)),offset),i*3);
      });
      this.ambient=(art.ambient??(sc.ambient??.5)*.78)*.58;
      this.direct=art.direct??sc.direct??.94;this.dust=art.dust??.72;this.shaft=art.shaft??.84;
      this.laneWeight.fill(0);const lanes=sc.windLanes||[];
      for(let i=0;i<Math.min(3,lanes.length);i++){
        const lane=lanes[i],active=typeof lane.active==='function'?lane.active(levels):lane.active??1;
        this.laneFrom.set(lane.from,i*3);this.laneTo.set(lane.to,i*3);
        this.laneWeight[i*2]=lane.radius;this.laneWeight[i*2+1]=Math.max(0,Math.min(1,active));
      }
    }
    airUniforms(u,value){
      const gl=this.gl;gl.uniform1f(u.density,value);
      gl.uniform3fv(u.laneFrom,this.laneFrom);gl.uniform3fv(u.laneTo,this.laneTo);gl.uniform2fv(u.laneWeight,this.laneWeight);
    }
    texunit(t,i,u){const gl=this.gl;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,i);}
    attr(buf,type){
      const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,type==='sky'?2:3,gl.FLOAT,false,type==='mesh'?32:0,0);
      if(type==='mesh'){gl.enableVertexAttribArray(1);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(1,3,gl.FLOAT,false,32,12);gl.vertexAttribPointer(2,2,gl.FLOAT,false,32,24);}
      else{gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(2);}
    }
    drawSky(dir,aspect){
      const gl=this.gl,{p,u}=this.sky;gl.useProgram(p);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);this.attr(this.quad,'sky');
      gl.uniform1f(u.skyTurn,this.sc.skyTurn||0);gl.uniform3fv(u.forward,dir);const right=unit(cross(dir,[0,1,0]));gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,cross(right,dir));gl.uniform1f(u.spread,Math.tan(this.fov/2));gl.uniform1f(u.aspect,aspect);this.texunit(this.horizon,0,u.panorama);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
    }
    // Copy once, before drawing any water. The copy is never an attachment
    // of the active framebuffer. Older GPUs still get waves and reflections.
    captureBottom(w,h){
      if(!this.frame)return;
      const gl=this.gl;
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.transmission);
      if(this.bottomW!==w||this.bottomH!==h){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        this.bottomW=w;this.bottomH=h;
      }
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
    }
    seaUniforms(u){
      const gl=this.gl,w=this.wake;
      gl.uniform4f(u.boat,w[0],w[1],w[2],w[3]);gl.uniform1f(u.speed,w[4]);gl.uniform1f(u.time,this.elapsed);
    }
    drawObjects(prog,vp,eye,pass,clip=-200) {
      const gl=this.gl,{p,u}=prog,sc=this.sc;gl.useProgram(p);gl.uniformMatrix4fv(u.vp,false,vp);
      if(u.windTime)gl.uniform1f(u.windTime,this.elapsed);
      if(pass!=='shadow'){
        gl.uniform1f(u.skyTurn,sc.skyTurn||0);
        if(u.lightVP)gl.uniformMatrix4fv(u.lightVP,false,this.lightVP);gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.sun,this.sun);gl.uniform3fv(u.mist,sc.mist||[.43,.47,.44]);gl.uniform1f(u.fog,sc.fog||.014);
        gl.uniform1f(u.ambient,this.ambient);gl.uniform1f(u.direct,this.direct);gl.uniform3fv(u.lamps,this.lampAt);gl.uniform3fv(u.lampColors,this.lampPower);
        if(pass==='water'){
          this.seaUniforms(u);gl.uniform1f(u.shadowPixel,1/this.shadowSize);
          gl.uniformMatrix4fv(u.reflVP,false,this.refVP);gl.uniform1f(u.reflY,this.reflY);
          this.texunit(this.horizon,0,u.panorama);this.texunit(this.reflection.t,1,u.reflection);this.texunit(this.shadowMap.t,2,u.shadowMap);
          this.texunit(this.transmission,3,u.transmission);this.texunit(this.textures.capillary,4,u.capillary);
          gl.uniform1f(u.hasBottom,this.frame?1:0);gl.uniform2f(u.screenPixel,1/this.canvas.width,1/this.canvas.height);
        }
        else{
          gl.uniform1f(u.clipY,clip);gl.uniform1f(u.shadowPixel,1/this.shadowSize);
          gl.uniform1f(u.strand,sc.strand??-100.);
          gl.uniform1f(u.localIndex,this.shadowLamp?.index??-2);
          gl.uniformMatrix4fv(u.localVP,false,this.localVP);
          this.texunit(this.shadowMap.t,1,u.shadowMap);this.texunit(this.horizon,2,u.skyProbe);this.texunit(this.localMap.t,3,u.localDepth);this.texunit(this.textures.wear,4,u.wearMap);this.texunit(this.textures.workshop,5,u.workshop);this.texunit(this.textures.fracture,6,u.fracture);
        }
      }
      for(const ob of this.objects){
        if(ob.water!==(pass==='water'))continue;gl.uniformMatrix4fv(u.model,false,ob.model);
        for(const a of ob.pieces){this.attr(a.buf,'mesh');
          if(u.flexType)gl.uniform1f(u.flexType,a.mat==='flex'?1:a.mat==='treeBirch'||a.mat==='treePine'?2:a.mat==='reed'||a.mat==='rush'?3:0);
          if(pass==='water'){
            const veil=a.mat==='cascade';gl.uniform1f(u.waveMode,a.mat==='ocean'?1:0);gl.uniform1f(u.spill,veil?1:0);
            if(veil){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}else gl.disable(gl.BLEND);
          }
          if(pass==='shadow'){const cut=a.mat==='treeBirch'||a.mat==='treePine';gl.uniform1f(u.cutout,cut?1:0);if(cut)this.texunit(this.textures[surfaces[a.mat][1]],0,u.cutTex);}
          if(pass==='solid'){const [col,tex,s,m=0,e=0]=surfaces[a.mat]||surfaces.iron;gl.uniform1f(u.kind,a.mat==='treeBirch'||a.mat==='treePine'?4:a.mat==='blackglass'||a.mat==='oil'?3:a.mat==='glass'?2:m>.2?1:0);gl.uniform1f(u.wearAmount,weathering[a.mat]||0);gl.uniform4fv(u.finish,finishes[a.mat]||untreated);gl.uniform1f(u.channel,tex==='workshop'?(a.mat==='oak'?1:2):0);gl.uniform3fv(u.tint,col);gl.uniform1f(u.uvScale,s);gl.uniform1f(u.detail,reliefScale[tex]||0);gl.uniform1f(u.metal,m);gl.uniform1f(u.emissive,e);this.texunit(this.textures[tex],0,u.tex);}
          gl.drawArrays(gl.TRIANGLES,0,a.count);
        }
      }
    }
    render(dt,levels,animate=false){
      const gl=this.gl,c=this.canvas;if(!this.sc)return;
      this.elapsed+=dt;const dpr=Math.min(window.devicePixelRatio||1,1.55,(this.touch?1216:1792)/Math.max(1,c.clientWidth,c.clientHeight)),w=Math.max(1,Math.round(c.clientWidth*dpr)),h=Math.max(1,Math.round(c.clientHeight*dpr));
      if(c.width!==w||c.height!==h){c.width=w;c.height=h;this.needsMirror=true;}
      const aspect=w/h;this.fov=Math.min(92*Math.PI/180,Math.max(63*Math.PI/180,2*Math.atan(Math.tan(49*Math.PI/360)/aspect)));const proj=perspective(this.fov,aspect,.075,220);
      const dir=[Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch)];
      this.vp=mm(proj,view(this.eye,dir));this.lighting(levels);this.setMotion(levels,this.elapsed);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
      const changing=animate||levels.power||levels.pumpA||levels.fan||levels.finalFill;
      if(this.shadowDirty||((changing||this.windShadow)&&this.elapsed-(this.lastShadow||0)>(this.touch?.22:.12))){
        gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowMap.f);gl.viewport(0,0,this.shadowSize,this.shadowSize);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.drawObjects(this.shadow,this.lightVP,this.eye,'shadow');this.shadowDirty=false;this.lastShadow=this.elapsed;
      }
      const lamp=this.shadowLamp;
      if(lamp){
        const i=lamp.index*3,at=Array.from(this.lampAt.slice(i,i+3)),key=at.join(',');
        const swinging=this.sc.hangers[lamp.index],age=this.elapsed-(this.lastLamp||0);
        if(!this.localShadowKey||this.lastLampIndex!==lamp.index||(key!==this.localShadowKey&&(!swinging||age>(this.touch?.079:.043)))||(changing&&age>.20)){
          this.lastLampIndex=lamp.index;this.lastLamp=this.elapsed;
          this.localVP=mm(perspective((lamp.fov||94)*Math.PI/180,1,.14,29),view(at,unit(V3.sub(lamp.at,at))));
          gl.bindFramebuffer(gl.FRAMEBUFFER,this.localMap.f);gl.viewport(0,0,512,512);
          gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          this.drawObjects(this.shadow,this.localVP,at,'shadow');this.localShadowKey=key;
        }
      }
      const waters=this.objects.filter(o=>o.water);
      if(waters.length&&(this.needsMirror||this.elapsed-(this.lastMirror||0)>(animate?.075:.14))){
        const y=this.sc.mirror?this.sc.mirror(levels):waters[0].model[13];this.reflY=y;
        const eye=[this.eye[0],2*y-this.eye[1],this.eye[2]],rd=[dir[0],-dir[1],dir[2]];this.refVP=mm(proj,view(eye,rd));
        gl.bindFramebuffer(gl.FRAMEBUFFER,this.reflection.f);gl.viewport(0,0,this.reflection.w,this.reflection.h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.drawSky(rd,aspect);this.drawObjects(this.solid,this.refVP,eye,'solid',y-.03);this.lastMirror=this.elapsed;this.needsMirror=false;
      }
      this.prepareFrame(w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,this.frame?.f||null);gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.drawSky(dir,aspect);
      this.drawObjects(this.solid,this.vp,this.eye,'solid');
      if(waters.length){
        this.wake=this.sc.boatWake?.(levels)||[0,0,0,1,0];
        this.captureBottom(w,h);this.drawObjects(this.water,this.vp,this.eye,'water');
        if(this.dropCount){
          const {p,u}=this.spray;gl.useProgram(p);gl.uniformMatrix4fv(u.vp,false,this.vp);
          this.seaUniforms(u);gl.uniform1f(u.pixels,h*.5/Math.tan(this.fov*.5));
          this.attr(this.drops,'mesh');gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);gl.drawArrays(gl.POINTS,0,this.dropCount);gl.depthMask(true);
        }
      }
      gl.disable(gl.BLEND);
      if(this.paneCount){
        const {p,u}=this.glazing;gl.useProgram(p);gl.uniform1f(u.skyTurn,this.sc.skyTurn||0);gl.uniformMatrix4fv(u.vp,false,this.vp);gl.uniformMatrix4fv(u.model,false,id());gl.uniform3fv(u.eye,this.eye);
        this.texunit(this.horizon,0,u.panorama);gl.uniform1f(u.flexType,0);this.attr(this.panes,'mesh');gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLES,0,this.paneCount);gl.depthMask(true);gl.disable(gl.BLEND);
      }
      if(this.sc.exhaust && this.plumeAge>0){
        const {p,u}=this.plume;gl.useProgram(p);gl.uniformMatrix4fv(u.vp,false,this.vp);
        gl.uniform3fv(u.origin,this.sc.exhaust);gl.uniform3fv(u.drift,this.sc.drift?this.sc.drift(levels):[1.4,3.25,-1.53]);
        gl.uniform1f(u.time,this.elapsed);gl.uniform1f(u.pixels,h*.68);gl.uniform1f(u.amount,Math.min(1,this.plumeAge*.65));this.attr(this.plumePoints,'points');
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.POINTS,0,60);gl.depthMask(true);gl.disable(gl.BLEND);this.plumeAge-=dt;
      }
      if(this.rayCount&&this.shaft>.005){
        const {p,u}=this.ray;gl.useProgram(p);this.airUniforms(u,this.shaft);gl.uniformMatrix4fv(u.vp,false,this.vp);gl.uniform1f(u.time,this.elapsed);this.attr(this.rayBuffer,'mesh');gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,this.rayCount);gl.depthMask(true);gl.disable(gl.BLEND);
      }
      if(this.particleCount&&this.dust>.005){
        const {p,u}=this.fx;gl.useProgram(p);this.airUniforms(u,this.dust);gl.uniformMatrix4fv(u.vp,false,this.vp);gl.uniform1f(u.time,this.elapsed);gl.uniform1f(u.dpr,dpr);this.attr(this.particles,'points');
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);gl.drawArrays(gl.POINTS,0,this.particleCount);gl.depthMask(true);gl.disable(gl.BLEND);
      }
      if(this.frame)this.finishFrame();
    }
    project(pt){const m=this.vp,[x,y,z]=pt;const w=m[3]*x+m[7]*y+m[11]*z+m[15];return {x:(.5+.5*(m[0]*x+m[4]*y+m[8]*z+m[12])/w)*this.canvas.clientWidth,y:(.5-.5*(m[1]*x+m[5]*y+m[9]*z+m[13])/w)*this.canvas.clientHeight,w};}
  }
  window.InletRenderer=InletRenderer;
})();
