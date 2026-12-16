/* One connected dock building. Local units are metres. The air-treatment annex
   shares the west wall of the engine room; the specimen room shares its east wall. */
(() => {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;
  const P = window.PortProps;
  const K = () => window.InletKit;
  const M = () => window.InletMachines;
  const series = (count, draw) => { for (let i = 0; i < count; i++) draw(i); };
  const put = (g, draw, x, y, z, ry = 0, size = 1) => K().put(g, draw, x, y, z, ry, size);
  const clamp = n => Math.max(0, Math.min(n, 1));
  function ease(a, b, n) { const v = clamp((n - a) / (b - a)); return v * v * (3 - 2 * v); }

  const WEST = -4.175, EAST = 4.175, ANNEX = WEST - 2.72, PACKING = EAST + 2.825;
  const sharedDoorZ = {west:.76, east:1.18};
  const motor = v => clamp((v.aux || 0) * (v.fan || 0));
  const aperture = v => clamp(v.vent || v.fan || 0);

  function room() {
    const s = K().base();
    s.panes = new V3.Geometry();
    s.horizon = 'cove';
    s.skyTurn = -.33;
    return s;
  }

  // Coursed wall with actual reveals, used for intact windows, doors and loading bays.
  function masonry(g, width, height, voids, material = 'brick', thickness = .36) {
    let edge = -width / 2;
    for (const [x, w, bottom, top] of voids) {
      const left = x - w / 2;
      if (left > edge) g.box(material, (left + edge) / 2, height / 2, 0, left - edge, height, thickness);
      if (bottom > 0) g.box(material, x, bottom / 2, 0, w, bottom, thickness);
      if (top < height) g.box(material, x, (height + top) / 2, 0, w, height - top, thickness);
      edge = x + w / 2;
    }
    if (edge < width / 2) g.box(material, (edge + width / 2) / 2, height / 2, 0, width / 2 - edge, height, thickness);
  }

  function windowPane(s, x, y, z, width, height) {
    K().windowFrame(s.static, x, y, z, width, height);
    s.panes.quad('glass', [x-width/2,y,z], [x+width/2,y,z],
      [x+width/2,y+height,z], [x-width/2,y+height,z]);
  }

  function door(g, x, z, ry, width = 1.16, height = 2.21, steel = true) {
    const mat = steel ? 'iron' : 'timber';
    g.group({x, z, ry}, () => {
      g.box('tar', 0, height/2, -.09, width + .04, height, .16);
      g.box(mat, -.005, height/2, .007, width-.08, height-.065, .09);
      for (const side of [-1,1]) {
        g.box(steel ? 'iron' : 'timber', side*(width/2+.055), height/2, .05, .095, height+.12, .21);
      }
      g.box('sill', 0, height+.06, .025, width+.27, .15, .29);
      g.box('stone', 0, .028, .11, width+.18, .07, .32);
      if (steel) {
        for (const side of [-1,1]) g.box(mat, side*(width*.40), height*.50, .069, .026, height*.85, .016);
        for (const h of [.30,.76]) {
          g.box('dark', -width*.42, height*h, .08, .19, .062, .048);
          g.cyl('iron', -width*.465, height*h, .119, .027, .027, .11, 7);
        }
      } else {
        for (const h of [.26,.73]) g.box('timber', 0, height*h, .083, width*.77, height*.30, .062);
      }
      g.box('dark', width*.34, height*.47, .095, .058, .16, .031);
      g.beam('brass', [width*.34,height*.49,.115], [width*.34,height*.49,.177], .025, 8);
      g.beam('brass', [width*.34,height*.49,.177], [width*.19,height*.49,.177], .023, 7);
    });
  }

  function steelTruss(g, width, top, z) {
    g.box('iron', 0, top, z, width, .13, .26);
    g.box('iron', 0, top+.12, z, width, .050, .32);
    g.box('iron', 0, top-.55, z, width-.2, .069, .17);
    const n=Math.max(4,Math.round(width/1.1));
    for(let i=0;i<n;i++){
      const a=-width*.5+.12+i*(width-.24)/n, b=a+(width-.24)/n;
      g.beam('iron', [a,top-(i%2?.50:.08),z], [b,top-(i%2?.08:.50),z], .036, 6);
    }
    for(const side of [-1,1]) {
      g.box('iron', side*(width/2-.27), top-.18, z, .49, .38, .14);
      for (const y of [top-.29, top-.08]) g.ball('dark',side*(width/2-.25),y,z+.09,.035,.035,.018,6);
    }
  }

  function pendant(g, x, y, z, drop, size = 1) {
    g.beam('dark', [x,y,z], [x,y-drop,z], .015, 6);
    g.group({x,y:y-drop,z,s:size}, () => {
      g.cyl('dark',0,.10,0,.079,.057,.18,10);
      g.cyl('iron',0,-.03,0,.26,.075,.18,16);
      g.cyl('porcelain',0,-.130,0,.24,.24,.014,16);
      g.ball('glow',0,-.161,0,.076,.075,.076,10);
    });
  }

  function cableCleats(g, y, z, span) {
    for (const offset of [0,.065]) K().pipe(g,[[-span/2,y+offset,z],[span/2,y+offset,z]],.018,'dark');
    for(let x = -span/2+.24; x < span/2; x += 1.05) {
      g.box('porcelain',x,y+.03,z-.018,.069,.163,.062);
      g.box('iron',x,y+.03,z+.021,.078,.024,.065);
    }
  }

  function waterManifold(g,x,z,scale=1) {
    g.group({x,z,s:scale}, () => {
      g.box('stone',0,.077,0,.97,.15,1.48);
      const barrel=(y, r, d, material) => g.beam(material,[0,y,-d/2],[0,y,d/2],r,18);
      barrel(.60,.36,1.04,'iron');
      for(const zz of [-.53,.38]){
        g.beam('dark',[0,.60,zz],[0,.60,zz+.092],.416,18);
        series(8,k=>{
          const a=TAU*k/8;
          g.beam('brass',[.36*Math.cos(a),.60+.36*Math.sin(a),zz+.085],
            [.36*Math.cos(a),.60+.36*Math.sin(a),zz+.123],.031,6);
        });
      }
      g.cyl('iron',0,1.07,-.12,.16,.147,.43,12);
      g.torus('brass',0,1.25,-.12,.164,.015,'y');
      g.cyl('brass',0,1.30,-.12,.153,.14,.04,12);
      for(const xx of [-.30,.30]) g.box('iron',xx,.25,0,.14,.27,.79);
    });
  }

  function section(world, x, draw) {
    // Static and animated parts use the same local origin, as do all the documents
    // on the shelves. The two doors are animated in building coordinates.
    const shift = p => [x+p[0],p[1],p[2]];
    const local = {
      static:world.static, panes:world.panes,
      move(fn, mesh, water=false) {
        world.move((v,t)=>{
          const p=fn(v,t);return {...p,x:x+(p.x||0)};
        },mesh,water);
      },
      shaft(a,b,w,e){ world.shaft(shift(a),shift(b),w,e); },
      motes(cx,y,z,w,h,d,n){ world.motes(x+cx,y,z,w,h,d,n); }
    };
    world.static.group({x},()=>world.panes.group({x},()=>draw(local)));
  }

  function hingedPassage(s,x,z,openingDirection,glazed) {
    const g=s.static,w=1.23,h=2.26,hingeZ=z+w/2;
    for(const side of [-1,1]) {
      g.box('iron',x,h*.5,z+side*(w*.5+.04),.39,h+.10,.10);
      g.box('tar',x,h*.5,z+side*(w*.5-.004),.30,h+.02,.016);
    }
    g.box('sill',x,h+.08,z,.47,.15,w+.28);
    g.box('iron',x,.025,z,.38,.05,w+.12);
    for(const y of [.35,1.12,1.89])g.cyl('iron',x,y,hingeZ,.036,.036,.14,9);
    let angle=0,previousTime;
    s.move((v,t)=>{
      const eye=s.eye;
      // The door is pushed ahead of the visitor. A closer reseats the gasket
      // after the visitor clears the doorway from either side.
      const dist=eye?Math.hypot(eye[0]-x,(eye[2]-z)*1.12):9;
      const open=eye&&eye[1]<2.42?1-ease(.91,2.05,dist):0;
      const dt=previousTime===undefined?.04:Math.min(.16,Math.max(0,t-previousTime));
      angle += (open-angle)*(1-Math.exp(-dt*(open>angle?16:3.7)));
      previousTime=t;
      return {x,y:.045,z:hingeZ,ry:PI/2+openingDirection*1.48*angle};
    },leaf=>{
      const wallMat='iron';
      if(glazed){
        leaf.box(wallMat,w/2,.505,0,w,.99,.074);
        leaf.box(wallMat,w/2,2.11,0,w,.20,.074);
        for(const xc of [.073,w-.073])leaf.box(wallMat,xc,1.49,0,.14,1.06,.079);
        leaf.box('glass',w/2,1.50,0,w-.24,1.09,.025);
        for(const xc of [.34,.62,.90])leaf.box('iron',xc,1.51,.024,.014,1.04,.016);
      } else leaf.box(wallMat,w/2,1.103,0,w,2.21,.078);
      for(const d of [-1,1]){
        if(!glazed)leaf.box('dark',w/2,1.99,d*.048,w*.82,.018,.015);
        leaf.box('iron',w/2,.30,d*.045,w*.84,.039,.020);
        leaf.box('dark',w-.14,1.09,d*.053,.095,.22,.025);
        leaf.beam('brass',[w-.14,1.10,d*.062],[w-.14,1.10,d*.133],.019,8);
        leaf.beam('brass',[w-.14,1.10,d*.133],[w-.30,1.10,d*.133],.021,8);
      }
    });
  }

  function exhaustHood(g,x,z) {
    const rings=[
      [2.27,1.22,.81], [2.36,1.22,.81],
      [3.00,.40,.33], [3.54,.40,.33]
    ];
    g.group({x,z},()=>{
      const pts=[],idx=[];
      for (const [y,hw,hd] of rings)pts.push([-hw,y,-hd],[hw,y,-hd],[hw,y,hd],[-hw,y,hd]);
      for(let i=0;i<rings.length-1;i++)for(let a=0;a<4;a++){
        const p=i*4+a,q=i*4+(a+1)%4;idx.push(p,q,q+4,p,q+4,p+4);
      }
      g.mesh('iron',pts,idx);
      for(const side of [-1,1]){
        g.box('slate',0,2.285,side*.817,2.53,.105,.058);
        g.box('slate',side*1.22,2.285,0,.061,.105,1.67);
        for(const zc of [-.57,.57]){
          g.beam('dark',[side*.94,2.56,zc],[side*.94,4.64,zc],.014,6);
          g.cyl('brass',side*.94,2.63,zc,.027,.027,.07,7);
        }
      }
      // The open underside reveals a thinned grid and the top branch of the wind pipe.
      for(let u=-.63;u<=.66;u+=.164)g.box('dark',u,2.59,0,.036,.044,1.16);
      for(const zc of [-.35,.30])g.box('dark',0,2.60,zc,1.67,.037,.036);
      g.box('slate',0,2.982,0,.875,.072,.724);
      for(const y of [3.07,3.46])g.box('iron',0,y,0,.874,.052,.727);
      for(const sx of [-1,1])for(let i=0;i<5;i++){
        const t=i/4;
        g.ball('iron',sx*(1.135*(1-t)+.33*t),2.38+t*.56,.793*(1-t)+.366*t,.024,.024,.018,6);
      }
    });
  }

  function corners(points, radius) {
    const out=[points[0]],{add,sub,mul,unit}=V3;
    for(let i=1;i<points.length-1;i++){
      const p=points[i],before=sub(points[i-1],p),after=sub(points[i+1],p);
      const r=Math.min(radius,Math.hypot(...before)*.38,Math.hypot(...after)*.38);
      const a=add(p,mul(unit(before),r)),b=add(p,mul(unit(after),r));
      for(let j=0;j<5;j++){
        const t=j/4,v=1-t;
        out.push(a.map((q,k)=>v*v*q+2*v*t*p[k]+t*t*b[k]));
      }
    }
    out.push(points[points.length-1]);return out;
  }

  function sheetDuct(g,path,width,height) {
    const {add,sub,mul,unit,cross}=V3;
    const route=corners(path,.41);
    const ring=(p,a,b)=>{
      const dir=unit(sub(b,a)),side=unit(cross(dir,[0,1,0])),up=unit(cross(side,dir));
      return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([r,h])=>add(p,add(mul(side,r*width*.5),mul(up,h*height*.5))));
    };
    const verts=[],idx=[];
    route.forEach((p,i)=>{
      verts.push(...ring(p,route[Math.max(0,i-1)],route[Math.min(route.length-1,i+1)]));
      if(i)for(let j=0;j<4;j++){
        const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4;idx.push(a,b,b+4,a,b+4,a+4);
      }
    });
    g.mesh('iron',verts,idx);
    // Flanged joints and rolled beads run across both sides of the party wall.
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],d=sub(b,a),l=Math.hypot(...d);
      if(l<.26)continue;
      const count=Math.max(1,Math.floor(l/.80));
      for(let j=0;j<count;j++){
        const p=add(a,mul(d,(j+.52)/count)),r=ring(p,a,b);
        for(let k=0;k<4;k++){
          g.beam('slate',r[k],r[(k+1)%4],.025,6);
          g.ball('iron',...r[k],.034,.034,.034,6);
        }
      }
    }
  }

  function airRibbon(s,x,y,z,width,length,phase,along=0) {
    // A surveyor's frayed thread is pinned at one end. The curled loose end
    // rises into the draw of the hood and continues fluttering after startup.
    const wind=(v,t)=>{
      const flow=motor(v),wave=Math.sin(t*8.7+phase)+.46*Math.sin(t*13.3+phase*1.61);
      return {x,y,z,ry:along,rx:flow*(-.99+.16*wave),rz:-.045+.058*flow*Math.sin(t*6.7+phase)};
    };
    s.move(wind,h=>{
      const pts=[],idx=[],segments=6;
      for(let i=0;i<=segments;i++){
        const u=i/segments, bend=Math.sin(u*4.5+phase)*u*.027;
        pts.push([-width*(1-.45*u)*.5+bend,-length*u,u*u*.057],
          [width*(1-.30*u)*.5+bend,-length*u-(i===segments?.027:0),u*u*.046]);
        if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1);}
      }h.mesh('paper',pts,idx);
    });
  }

  function extractor(s) {
    const g=s.static,x=-.84,z=-1.13;
    exhaustHood(g,x,z);
    const hoodAxis=[x,3.54,z];
    // Runs above the west service door, then turns into the fan plenum in the annex.
    const line=[hoodAxis,[-2.51,3.54,z],[-2.51,3.54,sharedDoorZ.west],
      [ANNEX+1.77,3.54,sharedDoorZ.west],[ANNEX+1.99,4.28,-.57],
      [ANNEX+1.99,4.56,-2.76],[ANNEX+1.99,4.56,-3.48],[ANNEX+1.63,4.56,-3.49]];
    sheetDuct(g,line,.74,.56);
    // A side entry into the blower housing keeps the impeller clear for inspection.
    g.box('iron',ANNEX+1.64,4.56,-3.49,.12,.68,.77);
    for(const x of [WEST+.18,WEST-.18]){
      g.box('slate',x,3.54,.76,.095,.72,.90);
      g.box('iron',x+Math.sign(x-WEST)*.055,3.54,.76,.063,.63,.79);
    }
    for(const xc of [-1.77,-3.52])for(const zz of [.39,1.13]){
      if(xc>-2&&zz>.40)continue;
      const d=xc>-2?-1.44:zz;
      g.beam('dark',[xc,3.75,d],[xc,4.65,d],.017,7);
    }
    airRibbon(s,-.46,2.27,-.332,.060,.32,.12,PI);
    airRibbon(s,-.26,2.27,-.332,.039,.24,1.9,PI+.13);
    g.cyl('brass',-.36,2.27,-.316,.027,.026,.053,9);
    // A small hinged vane just below the hood lip is visible from the starting handle.
    g.box('iron',.24,2.11,-.291,.20,.26,.080);
    s.move((v,t)=>({x:.24,y:2.12,z:-.236,rz:-.68+motor(v)*(.99+.035*Math.sin(t*5.2))}),
      h=>{h.box('porcelain',0,.050,0,.016,.10,.012);h.cyl('brass',0,0,0,.018,.018,.025,7);});
    s.exhaust=[-1.04,1.26,-1.11];
    s.drift=v=>motor(v)>.3?[.15,1.04,-.04]:[.75,.55,1.53];
  }

  function starter(s,x,z) {
    const g=s.static,ry=.12;
    g.group({x,z,ry},()=>{
      g.bevel('stone',0,.07,0,.46,.14,.4,.019);
      g.cyl('castIron',0,.48,0,.095,.071,.78,16);
      for(const h of [.173,.782])g.cyl('iron',0,h,0,.126,.121,.059,14);
      for(let i=0;i<6;i++)g.cyl('steel',.105*Math.cos(i*PI/3),.211,.105*Math.sin(i*PI/3),.011,.011,.023,6);
      g.bevel('machinePaint',0,.99,0,.396,.33,.225,.027,'castIron');
      g.bevel('brass',0,1.00,.115,.341,.263,.026,.012);
      g.bevel('bakelite',0,1.00,.13,.285,.214,.021,.009);
      for(const xx of [-.149,.149])for(const yy of [.897,1.102])
        g.beam('steel',[xx,yy,.127],[xx,yy,.136],.009,6);
      g.beam('iron',[-.065,1,.136],[-.065,1,.154],.068,16);
      g.quad('faceGauge',[-.128,.937,.156],[-.002,.937,.156],[-.002,1.063,.156],[-.128,1.063,.156]);
      g.torus('brass',-.065,1,.158,.059,.006,'z');
      g.beam('steel',[.072,1,.14],[.072,1,.177],.041,8);
      for(const h of [.921,1.079])g.box('porcelain',.072,h,.145,.042,.008,.008);
    });
    s.move(v=>({x:x+.072*Math.cos(ry)+.177*Math.sin(ry),y:1,z:z-.072*Math.sin(ry)+.177*Math.cos(ry),ry,rx:1.12*clamp(v.finalFill||0)-.55}),g=>{
      g.ball('brass',0,0,0,.031,.031,.031,12);
      g.beam('steel',[0,0,0],[0,0,.097],.014,12,.009);
      g.beam('red',[0,0,.075],[0,0,.157],.022,14,.026);
      g.ball('red',0,0,.158,.026,.026,.019,12);
    });
  }

  function engineSection(s) {
    const g=s.static,k=K(),machines=M();
    const width=EAST-WEST,top=4.86,front=-4.0,back=4.0;
    k.floorBoard(g,0,0,0,width+.33,8.27,'stone');
    g.box('slate',0,top+.075,0,width+.40,.22,8.36);
    const windows=[[-2.67,1.93,.83,3.56],[0,2.18,.83,3.56],[2.67,1.93,.83,3.56]];
    g.group({z:front},()=>masonry(g,width,top,windows));
    for(const [x,w,lo,hi] of windows) {
      windowPane(s,x,lo,front+.055,w,hi-lo);
      g.box('iron',x,lo+.15,front+.079,w+.04,.045,.09);
      g.box('sill',x,hi+.11,front+.025,w+.23,.17,.42);
    }
    // On the western shared wall the room door and high duct are vertically aligned.
    g.group({x:WEST,ry:PI/2},()=>{
      masonry(g,8.0,2.84,[[-sharedDoorZ.west,1.25,0,2.29]],'plaster');
      g.group({y:2.84},()=>masonry(g,8.0,top-2.84,[[-sharedDoorZ.west,.86,.36,1.04]],'plaster'));
    });
    g.group({x:EAST,ry:-PI/2},()=>masonry(g,8.0,top,[[sharedDoorZ.east,1.25,0,2.29]],'brick'));
    g.group({z:back,ry:PI},()=>{
      masonry(g,width,top,[[-.38,1.25,0,2.29]],'plaster');
      door(g,-.38,.04,0,1.25,2.29,true);
      cableCleats(g,3.53,.23,width-.5);
    });
    for(const x of [WEST+.22,EAST-.22])for(const z of [-3.77,3.76]){
      g.box('iron',x,2.30,z,.18,4.60,.21);g.box('stone',x,.18,z,.35,.36,.34);
    }
    for(const z of [-3.10,.02,3.13])steelTruss(g,width,4.63,z);

    machines.generator(s,-.84,.025,-1.17,.14,1.03,v=>v.finalFill||0);
    starter(s,-.16,.44);
    k.pipe(g,[[-.16,.21,.44],[-.16,.21,-.29],[-.49,.21,-.43]],.048,'copper');
    waterManifold(g,-2.46,-2.43,.88);
    k.pipe(g,[[-1.31,.78,-1.65],[-2.49,.78,-1.65],[-2.49,.59,-2.43],[-2.49,.59,-3.64]],.19);
    k.pipe(g,[[-2.48,.58,-3.53],[-3.47,.58,-3.53],[-3.47,.58,-.55],[-3.47,.24,-.20]],.135);
    for(const x of [-.04,.19])k.pipe(g,[[x,.28,-1.15],[x,.28,-3.44],[x+.65,.28,-3.44],[x+.65,2.12,-3.44]],.042,'copper');
    g.box('iron',.70,2.13,-3.57,.77,.72,.17);k.stamped(g,'faceGauge',.70,1.85,-3.466,.52,.52);
    put(g,P.desk,1.70,.0,.30,-.25,.88);
    machines.teletype(s,1.71,.735,.30,-.20,.88,v=>v.finalLetter||0);
    k.pipe(g,[[1.71,.83,.02],[2.19,1.42,.02],[2.19,3.42,.02],[3.94,3.42,.02]],.071,'copper');
    g.box('iron',2.89,.037,-2.31,1.42,.07,.63);
    for(const x of [2.34,3.36]){
      g.cyl('iron',x,.52,-2.31,.18,.16,.95,14);
      g.torus('brass',x,.81,-2.31,.166,.022,'y');
    }
    k.pipe(g,[[2.34,.93,-2.31],[2.34,1.19,-2.31],[3.36,1.19,-2.31],[3.36,.92,-2.31]],.078);
    for(const z of [1.64,2.73]){
      g.box('dark',-1.90,.014,z,1.46,.028,.32);
      for(let x=-2.5;x<-1.18;x+=.115)g.box('iron',x,.035,z,.04,.025,.30);
    }
    s.move(K().pendulum(s,0,1.01,top,-1.58,1.14,v=>.046+.083*motor(v)),m=>pendant(m,0,0,0,1.00,.88));
    K().line(g,[1.01,top,-1.58],[WEST,4.27,-1.49],.58,.066);
    put(g,P.lamp,2.70,1.66,back-.25,PI,.86);
    g.box('timber',-2.52,.42,back-.56,1.38,.13,.43);
    for(const x of [-3.04,-1.96])g.box('iron',x,.205,back-.56,.066,.41,.37);
    s.shaft([2.56,3.35,-3.84],[-.45,.13,.78],.41,1.14);
    s.motes(-1.35,.72,1.45,4.83,2.67,3.70,58);
    s.motes(-.65,2.31,-1.20,2.98,1.63,2.33,36);
  }

  function bench(g,x,z,w,d,h=.82){
    g.bevel('castIron',x,h-.092,z,w-.028,.074,d-.026,.009);
    for(let i=0;i<4;i++)g.bevel('timber',x,h-.028,z+(i-1.5)*d/4,w,.056,d/4-.005,.005);
    for(const side of [-1,1])for(const end of [-1,1]){
      const u=x+side*(w*.5-.082),v=z+end*(d*.5-.073);
      g.cyl('steel',u,h+.001,v,.011,.011,.005,6);
      g.beam('iron',[u,h-.36,v],[u-side*.23,h-.121,v],.018,6);
      g.bevel('castIron',u,.021,v,.119,.042,.115,.007);
    }
    for(const sx of [-1,1])for(const sz of [-1,1]) {
      g.box('iron',x+sx*(w*.5-.082),(h-.13)/2,z+sz*(d*.5-.073),.07,h-.13,.067);
    }
    g.box('iron',x,.26,z-d*.38,w-.19,.065,.061);
  }

  function emptySpecimen(s,x,y,z,size) {
    const g=s.static;
    // Translucent shell and open neck. The wooden stopper is lying beside the bottle.
    s.panes.group({x,y,z,s:size},()=>{
      const ring=[[.068,.01],[.079,.044],[.079,.189],[.038,.244],[.034,.293],[.040,.304]];
      const vv=[],ii=[],sides=14;
      for(let k=0;k<ring.length;k++)for(let j=0;j<sides;j++){
        const a=TAU*j/sides;vv.push([Math.sin(a)*ring[k][0],ring[k][1],Math.cos(a)*ring[k][0]]);
        if(k){const q=k*sides+j,h=k*sides+(j+1)%sides;ii.push(q-sides,h,q,h-sides,h,q-sides);}
      }
      s.panes.mesh('glass',vv,ii);
    });
    g.group({x,y,z,s:size},()=>{
      g.cyl('glass',0,.013,0,.067,.073,.022,12);
      g.torus('glass',0,.303,0,.039,.006,'y');
      g.beam('timber',[.138,.018,-.079],[.173,.035,-.045],.023,8,.026);
    });
  }

  function sampleCradle(g,x,y,z) {
    g.group({x,y,z},()=>{
      g.box('timber',0,.065,0,1.13,.13,.69);
      for(const a of [-1,1]){
        g.box('timber',a*.539,.20,0,.062,.28,.72);
        g.box('timber',0,.20,a*.329,1.08,.28,.062);
      }
      g.box('cloth',0,.141,0,.99,.044,.56);
      for(const xx of [-.325,0,.325])for(const zz of [-.143,.143]){
        g.torus('cloth',xx,.183,zz,.102,.039,'y');
        if(xx>.3&&zz>0)continue;
        put(g,P.bottle,xx,.140,zz,xx*.7,1.03);
      }
    });
  }

  function fadedCargoSlip(g) {
    // Once the kraft tie tag is turned over, the short registration number can be
    // made out in faded pencil. It is only 75 x 40 mm and never a wall sign.
    g.group({x:1.14,y:1.004,z:-1.02,rx:-1.43,ry:-.26},()=>{
      g.box('paper',0,0,0,.075,.039,.0015);
      const strokes=[[[-.027,-.009],[-.027,.009]], [[-.027,-.001],[-.019,.009]],
        [[-.025,.001],[-.018,-.009]], [[-.015,0],[-.010,0]], [[-.003,.006],[.001,.009],[.001,-.009]],
        [[.010,.009],[.022,.009],[.014,-.009]]];
      for(const line of strokes)for(let i=1;i<line.length;i++) {
        g.beam('rope',[...line[i-1],.0013],[...line[i],.0013],.00062,4);
      }
      g.torus('rope',.029,.008,.0018,.0025,.0007);
    });
  }

  function bottlingSection(s) {
    const g=s.static,k=K(),w=5.65,d=6.30,h=3.22,front=-3.15;
    k.floorBoard(g,0,0,0,w-.06,d+.25,'tile');
    g.box('plaster',0,h+.09,0,w+.2,.20,d+.37);
    g.group({z:front},()=>masonry(g,w,h,[[-.14,2.35,1.00,2.64]],'brick'));
    windowPane(s,-.14,1.00,front+.04,2.35,1.64);
    g.box('timber',-.14,.88,front+.21,2.60,.19,.49);
    // The engine room supplies the western party wall and its glass-panelled door.
    g.box('plaster',w*.5,h*.5,0,.32,h,d+.32);
    g.box('brick',0,h*.5,d*.5,w+.08,h,.29);
    for(const z of [-2.50,-.45,1.78])g.box('timber',0,h-.09,z,w,.17,.13);

    bench(g,-.76,-1.16,2.13,.83,.84);
    // Bench-scale conversion rig: a removable flask, a burette and one 200 mm vial.
    g.box('stone',-1.20,.876,-1.28,.48,.072,.41);
    g.cyl('dark',-1.20,.931,-1.31,.158,.158,.044,14);
    g.cyl('iron',-1.20,1.074,-1.31,.151,.150,.252,18);
    g.cyl('iron',-1.20,1.250,-1.31,.15,.064,.100,18);
    g.cyl('brass',-1.20,1.325,-1.31,.049,.046,.049,11);
    for(const yy of [.998,1.169])g.torus('brass',-1.20,yy,-1.31,.150,.010,'y');
    k.pipe(g,[[-1.20,1.352,-1.31],[-1.20,1.56,-1.31],[-.53,1.56,-1.31],[-.53,1.53,-1.04]],.025,'copper');
    for(const yy of [1.26,1.49])g.cyl('brass',-.53,yy,-1.04,.035,.032,.022,10);
    g.cyl('glass',-.53,1.371,-1.04,.025,.025,.212,12);
    g.beam('brass',[-.53,1.258,-1.04],[-.53,1.085,-1.04],.014,8,.008);
    g.box('iron',-.53,.856,-1.04,.177,.028,.161);
    emptySpecimen(s,-.53,.872,-1.04,.65);
    // The open laboratory register is thin, with a copper ruler laid across its spine.
    g.group({x:-.80,y:.846,z:-.86,ry:.17},()=>{
      g.box('timber',0,.010,0,.355,.020,.227);
      g.box('paper',0,.026,0,.342,.014,.215);
      g.quad('faceForm',[-.166,.034,.102],[.167,.034,.102],[.167,.034,-.102],[-.166,.034,-.102]);
      g.box('copper',-.007,.037,0,.006,.003,.209);
    });
    put(g,P.chair,-1.67,0,.08,.57,.84);
    k.pipe(g,[[-1.87,.39,-2.83],[-1.87,1.46,-2.83],[-1.87,1.46,-1.31],[-1.21,1.46,-1.31]],.050,'iron');
    // Sample shelves are on the rear wall so the route from the engine door stays clear.
    for(const y of [.95,1.43,2.00]) {
      g.box('timber',-.98,y,2.94,2.62,.055,.34);
      for(const xx of [-2.10,.13])g.beam('iron',[xx,y-.21,3.00],[xx,y-.028,2.80],.018,6);
      for(let i=0;i<6;i++){
        const x=-1.99+i*.34;
        for(let j=0;j<2;j++)g.group({x:x+.04*(j%2),y:y+.108+j*.133,z:2.88,ry:i*.93+j},()=>{
          g.ball('blackglass',0,0,0,.17+(i%2)*.024,.085,.131,5);
        });
        if(i%2===0)g.box('timber',x,y+.20,2.88,.051,.022,.28);
      }
    }
    put(g,P.crate,1.27,0,-1.46,-.06,1.05);
    sampleCradle(g,1.28,.618,-1.45);
    // Half-hidden shipping slip and cotton cord on the near packing ledge.
    g.box('timber',1.25,.954,-1.03,.82,.095,.25);
    fadedCargoSlip(g);
    g.torus('rope',1.43,1.006,-1.03,.048,.0036,'y');
    put(g,P.crate,1.85,.03,-.67,.53,.85);
    g.box('timber',1.84,.13,-2.03,.82,.22,.57);
    for(const xx of [1.78,2.22]){
      g.beam('iron',[xx,.15,.96],[xx,1.34,1.32],.032,7);
      g.ball('timber',xx,1.35,1.32,.040,.067,.041,8);
      g.torus('tar',xx,.23,.97,.15,.035,'x');
    }
    g.box('timber',2.01,.16,.91,.58,.10,.60);
    g.beam('iron',[1.78,.23,.97],[2.22,.23,.97],.032,8);

    s.shaft([.81,2.51,front],[-1.20,.44,-.24],.29,.76);
    s.motes(-1.52,.51,-.1,1.38,1.28,2.4,21);
  }

  function planBoard(g,x,y,z,ry){
    g.group({x,y,z,ry},()=>{
      g.box('timber',0,0,0,.88,.83,.058);
      g.box('paper',0,0,.034,.806,.75,.014);
      for (const [a,b] of [
        [[-.32,-.18],[-.13,-.18]], [[-.13,-.18],[-.13,.18]],
        [[-.13,.18],[.17,.18]], [[.17,.18],[.17,-.04]],
        [[.17,-.04],[.33,-.04]], [[-.32,-.25],[.32,-.25]]
      ]) g.beam('dark',[...a,.045],[...b,.045],.006,4);
      g.torus('red',-.13,-.12,.046,.035,.007);
      g.torus('dark',.17,.18,.046,.055,.007);
      for(let j=0;j<4;j++)g.box('dark',-.15,-.29-j*.015,.045,.30-j*.041,.004,.008);
      for(const sx of [-1,1])for(const sy of [-1,1])g.ball('brass',sx*.355,sy*.320,.047,.018,.018,.007,6);
    });
  }

  function ventilationSection(s) {
    const g=s.static,k=K(),w=5.44,front=-3.68,back=3.67,high=6.28,deck=3.02;
    k.floorBoard(g,0,0,0,w-.05,back-front+.25,'stone');
    // There is a dry, gravity-drained stone floor all the way to the fixed ladder.
    g.box('dark',-.39,.012,.62,3.72,.02,.154);
    for(let x=-2.2;x<1.5;x+=.14)g.box('iron',x,.031,.62,.042,.018,.139);
    const windows=[[-.66,1.89,3.81,5.30],[.94,1.41,3.83,5.32]];
    g.group({z:front},()=>masonry(g,w,high,windows,'brick'));
    g.box('brick',-w/2,high/2,0,.32,high,back-front+.15);
    g.box('plaster',0,high/2,back,w+.14,high,.30);
    // The east wall below 4.86 m is shared with the sealed machine room.
    g.box('plaster',w/2,(high+4.86)/2,0,.33,high-4.86,back-front+.15);
    g.box('slate',0,high+.08,0,w+.33,.21,back-front+.40);
    for(const z of [-2.89,.02,3.00])steelTruss(g,w,high-.20,z);

    // A wall-mounted isolator and its writing board share a small cast pedestal.
    g.box('iron',.99,.18,-.49,1.71,.35,.42);
    g.box('iron',1.58,.89,-.51,.097,1.48,.10);
    g.box('iron',1.98,.89,-.51,.097,1.48,.10);
    put(g,P.switchboard,.70,.020,-.40,.0,.94);
    planBoard(g,1.73,1.40,-.47,0);
    s.move(v=>({x:.910,y:(v.aux||0)>.45?.588:-1.7,z:-.164}),
      h=>h.ball('glow',0,0,0,.031,.031,.016,8));
    k.pipe(g,[[.68,.19,-.52],[1.99,.19,-.52],[1.99,3.82,-.52],
      [1.99,3.82,-2.99],[1.25,3.82,-2.99],[1.25,4.20,-3.44]],.035,'copper');
    put(g,P.lamp,-2.54,2.12,-.19,PI/2,.85);
    put(g,P.lamp,1.96,1.94,back-.17,PI,.74);
    g.box('timber',-2.27,.39,2.15,.53,.075,1.17);
    for(const z of [1.75,2.53])g.box('iron',-2.27,.196,z,.34,.37,.056);

    // The single full-height ladder is 3.02 m from the floor to the gallery.
    // Its top opening and route into the gallery remain unrailed for the ladder width.
    const ladderX=-.82,ladderZ=-1.42;
    k.ladder(g,ladderX,.14,ladderZ,3.05,.60);
    for(const x of [ladderX-.32,ladderX+.32]) {
      for(const yy of [.44,1.44,2.48])g.beam('iron',[x,yy,ladderZ],[x,yy,ladderZ-.23],.024,7);
      g.beam('iron',[x,0,ladderZ-.24],[x,deck+.10,ladderZ-.24],.039,7);
    }
    k.floorBoard(g,0,deck,-2.61,w-.21,2.08,'iron');
    g.box('slate',0,deck-.12,-1.57,w-.22,.194,.11);
    g.box('iron',ladderX,deck-.011,-1.53,.73,.062,.19);
    for(const [a,b] of [[-2.53,-1.31],[-.31,2.51]])k.rail(g,[a,deck,-1.59],[b,deck,-1.59],.91);
    for(const xx of [-2.30,2.26]){
      g.beam('iron',[xx,1.69,-3.56],[xx,deck-.063,-1.64],.079,8);
      g.box('iron',xx,deck-.14,-3.34,.18,.20,.48);
    }

    const louverX=-.66,shutterZ=front+.075;
    for(const xx of [louverX-.94,louverX+.94])g.box('iron',xx,4.555,shutterZ,.085,1.59,.20);
    for(const yy of [3.82,5.30])g.box('iron',louverX,yy,shutterZ,1.99,.074,.24);
    for(let n=0;n<7;n++){
      const y=3.91+n*.207;
      s.move(v=>({x:louverX,y,z:shutterZ,rx:-1.25*aperture(v)}),h=>{
        h.box('iron',0,-.029,0,1.83,.212,.037);
        h.box('slate',0,-.122,.018,1.84,.028,.037);
      });
    }
    // One robust opening handle lifts the louver linkage and closes the small
    // electrical limit switch. The fan has a single control here at the window.
    const handleX=-.04;
    g.box('iron',handleX,3.95,front+.19,.38,.43,.098);
    g.torus('brass',handleX,4.00,front+.262,.115,.012);
    s.move(v=>({x:handleX,y:4.00,z:front+.293,rz:-.89+1.64*aperture(v)}),h=>{
      h.beam('iron',[0,0,0],[.012,-.267,.062],.024,8);
      h.beam('timber',[-.087,-.273,.069],[.089,-.273,.069],.026,9);
      h.beam('brass',[0,0,-.031],[0,0,.042],.040,10);
    });
    g.box('dark',.17,4.27,front+.171,.135,.16,.079);
    g.cyl('porcelain',.172,4.392,front+.188,.029,.029,.079,8);
    k.pipe(g,[[.17,4.37,front+.17],[.17,4.48,front+.17],[.38,4.48,front+.17]],.011,'copper');
    g.box('iron',.96,3.83,front+.38,1.58,.087,.73);
    for(const x of [.40,1.55])g.beam('iron',[x,3.42,front+.14],[x,3.80,front+.59],.036,7);
    M().fan(s,.94,4.56,front+.23,0,.93,motor);
    airRibbon(s,.34,4.08,front+.32,.048,.248,1.1,PI);
    s.shaft([-.84,5.08,front],[-1.71,1.31,-.24],.20,.81);
    s.motes(-1.61,.59,1.69,1.61,2.24,2.00,18);
    s.motes(-.68,3.51,-2.71,2.0,1.62,1.20,12);
  }

  function station() {
    const s=room();
    engineSection(s);
    section(s,PACKING,bottlingSection);
    s.move(K().pendulum(s,2,PACKING-.77,3.22,-.86,.62,.067),m=>pendant(m,0,0,0,.50,.75));
    section(s,ANNEX,ventilationSection);
    extractor(s);
    hingedPassage(s,WEST,sharedDoorZ.west,1,false);
    hingedPassage(s,EAST,sharedDoorZ.east,-1,true);
    // This is the same basin, boat, quay and porch used at the start and on departure.
    window.InletCove.harborView(s,{x:-.40,y:-2.57,z:-11.25,ry:0,s:.85},v=>v.finalFill||0);
    s.mirror=v=>-3.046+2.924*(v.finalFill||0);
    s.mist=[.46,.49,.46];s.fog=.011;s.ambient=.51;
    s.practicalShadow={index:0,at:[.15,.60,.29],fov:113};
    s.shadowForEye=eye=>eye[0]>EAST?{index:2,at:[PACKING-.12,.72,-.25],fov:111}:s.practicalShadow;
    s.lamps=[1.01,3.55,-1.58,2.69,1.94,3.58,PACKING-.77,2.45,-.86,ANNEX-2.38,2.41,-.16,ANNEX+.91,4.79,-2.85];
    s.lampColors=[1.12,.85,.60,.62,.44,.31,1.16,.84,.57,.95,.72,.51,.21,.24,.21];
    s.lighting=(v,t)=>{
      const x=s.eye?s.eye[0]:0,vent=ease(.72,-.72,x-WEST),pack=ease(-.72,.72,x-EAST);
      const flow=motor(v),aux=clamp(v.aux||0),main=1-vent-pack;
      const lamp=s.lampColors.slice();
      lamp[12]+=.54*aux;lamp[13]+=.69*aux;lamp[14]+=.51*aux;
      return {ambient:.49*main+.52*pack+.47*vent,direct:.82*main+.72*pack+.64*vent,
        lamps:s.lamps,lampColors:lamp,dust:(.77-.65*flow)*main+.19*pack+(.21-.16*flow)*vent,
        shaft:(.82-.37*flow)*main+.29*pack+(.32+.30*aperture(v))*vent};
    };
    s.windLanes=[
      {from:[-.19,1.17,.78],to:[-.83,2.41,-1.10],radius:1.06,active:motor},
      {from:[-1.57,1.52,-1.13],to:[-.85,2.43,-1.12],radius:.70,active:motor},
      {from:[ANNEX+.29,4.43,-1.80],to:[ANNEX+.94,4.56,-3.62],radius:.91,active:motor}
    ];
    return s;
  }

  const views={
    engine:[[.29,1.69,3.74],[-.42,1.88,-1.37]],
    bottling:[[PACKING+.26,1.63,1.97],[PACKING-.15,1.13,-.99]],
    vent:[[ANNEX+.17,1.64,1.64],[ANNEX+.19,1.67,-.91]],
    gallery:[[ANNEX-.60,4.65,-1.93],[ANNEX+.19,4.38,-3.58]]
  };
  const spots={
    engine:{
      startFinal:[-.16,1.00,.56],finalLetter:[1.72,1.08,.44],
      toBottles:[EAST-.19,1.14,sharedDoorZ.east],toService:[WEST+.18,1.14,sharedDoorZ.west],back:[.38,1.19,3.82]
    },
    bottling:{reserve:[PACKING-1.23,1.43,2.84],
      cargo:[PACKING+1.22,1.02,-1.10],bench:[PACKING-.80,.91,-.84],
      back:[EAST+.17,1.12,sharedDoorZ.east]
    },
    vent:{
      circuit:[ANNEX+.70,1.06,-.17],plan:[ANNEX+1.73,1.42,-.42],
      ascend:[ANNEX-.82,1.72,-1.42],back:[WEST-.17,1.13,sharedDoorZ.west]
    },
    gallery:{shutter:[ANNEX-.04,3.95,-3.34],down:[ANNEX-.82,3.31,-1.43]}
  };
  // Travel along the factory aisles and through the actual openings. Camera
  // waypoints are at eye height (standing or climbing), never under the deck.
  const paths={};
  function walkway(a,b,points) {
    paths[a+'>'+b]=points;paths[b+'>'+a]=points.slice().reverse();
  }
  walkway('engine','vent',[
    [-.64,1.67,2.49],[-2.26,1.65,1.69],[WEST+.74,1.65,.83],
    [WEST-.67,1.64,.80],[ANNEX+.71,1.64,1.30]
  ]);
  walkway('engine','bottling',[
    [1.59,1.66,2.02],[2.80,1.66,1.32],[EAST-.67,1.65,1.15],
    [EAST+.73,1.65,1.15],[PACKING-.91,1.64,1.58]
  ]);
  walkway('vent','gallery',[
    [ANNEX-.41,1.64,.53],[ANNEX-.82,1.65,-.98],
    [ANNEX-.82,2.45,-1.04],[ANNEX-.82,3.61,-1.04],
    [ANNEX-.82,4.67,-1.08],[ANNEX-.82,4.70,-1.74]
  ]);
  const areas=window.VernaAreas;
  for(const [id,nodes,sea] of [[5,['engine'],.078],[6,['bottling'],.13],[7,['vent','gallery'],.058]]){
    areas[id]={world:'dock-interior',build:station,sea,paths,
      views:Object.fromEntries(nodes.map(n=>[n,views[n]])),spots:Object.fromEntries(nodes.map(n=>[n,spots[n]]))};
  }
  areas[8]=window.InletCove.returnArea;
})();
