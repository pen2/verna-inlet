/* Verna Island. Assembly hall, harbour landing and police quarter, in metres. */
(() => {
  "use strict";
  const pi = Math.PI, tau = pi * 2;
  const areas = window.VernaAreas || (window.VernaAreas = {});
  const at = (g, x, y, z, ry, draw) => g.group({x, y, z, ry}, draw);
  const strip = (g, mat, vertices) => g.mesh(mat, vertices,
    Array.from({length: vertices.length - 2}, (_, i) => [0, i + 1, i + 2]).flat());
  function random(seed) {
    return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  }
  function sign(g, mat, x, y, z, w, h, frame = "timber") {
    // Inset the backing well behind the printed face, even at distant 16-bit depths.
    g.box(frame,x,y,z-.039,w+.10,h+.10,.040);
    for(const sy of [-1,1])g.box(frame,x,y+sy*(h/2+.022),z+.025,w+.10,.050,.105);
    for(const sx of [-1,1])g.box(frame,x+sx*(w/2+.022),y,z+.025,.050,h,.105);
    g.quad(mat, [x-w/2,y-h/2,z+.071], [x+w/2,y-h/2,z+.071],
      [x+w/2,y+h/2,z+.071], [x-w/2,y+h/2,z+.071]);
  }
  function placard(g, mat, x, y, z, w, d, turn = 0) {
    at(g,x,y,z,turn,()=>{
      g.box("paper",0,.005,0,w,.016,d);
      g.quad(mat,[-w/2,.015,d/2],[w/2,.015,d/2],[w/2,.015,-d/2],[-w/2,.015,-d/2]);
    });
  }
  function newspaper(g,x,y,z) {
    at(g,x,y,z,.12,()=>{
      g.box("paper",-.035,.004,.018,.54,.022,.64);
      g.box("paper",0,.021,0,.545,.020,.63);
      g.box("dark",-.04,.033,-.202,.38,.003,.033);
      g.box("dark",0,.033,-.15,.48,.003,.006);
      for(let c=0;c<3;c++)for(let j=0;j<14;j++) {
        const len=.134-.008*((j+c*3)%4);
        g.box("cloth",-.159+c*.161,.034,-.114+.0235*j,len,.003,.006);
      }
    });
  }
  function readingLamp(s,x,y,z) {
    const g=s.static;
    at(g,x,y,z,0,()=>{
      g.cyl("dark",0,.026,0,.14,.13,.052,12);
      g.cyl("brass",0,.10,0,.085,.032,.105,12);
      g.beam("brass",[0,.135,0],[0,.40,-.017],.021,8);
      g.beam("brass",[0,.40,-.017],[0,.48,.105],.022,8);
      g.beam("brass",[-.16,.48,.105],[.16,.48,.105],.015,7);
      const arc=[],indices=[];
      for(let i=0;i<=14;i++){
        const a=pi*i/14;
        for(const end of [-1,1])arc.push([end*.21,.435+.091*Math.sin(a),.10+.094*Math.cos(a)]);
        if(i){const k=i*2;indices.push(k-2,k-1,k+1,k-2,k+1,k);}
      }
      g.mesh("iron",arc,indices);
      g.box("porcelain",0,.439,.10,.36,.024,.14);
      g.beam("brass",[.16,.45,.15],[.16,.26,.15],.007,5);
      g.ball("brass",.16,.25,.15,.014,.018,.014,6);
    });
    s.move(v=>({x,y:y+.442-.020*v.hallPower,z:z+.10}),m=>m.box("glow",0,0,0,.34,.009,.118));
  }
  // Case bindings are narrow edge-on volumes; the three readable works each have a different silhouette.
  function boundRow(g,a,b,y,z,seed) {
    const r=random(seed),bindings=["tar","cloth","red","boathull","iron","timber","dark"];
    let x=a,index=0;
    while(x+.06<b){
      const w=Math.min(.056+.054*r(),b-x-.005),h=.22+.135*r(),d=.16+.045*r();
      const mat=bindings[Math.floor(r()*bindings.length)],tilt=(r()-.5)*.056;
      g.group({x:x+w/2,y,z:z+(r()-.5)*.042,rz:tilt},()=>{
        g.box("paper",0,h*.50,0,w-.014,h-.021,d-.024);
        g.box(mat,0,h*.50,d*.49,w,h,.027);
        for(const k of [-1,1])g.box(mat,k*(w-.010)*.50,h*.50,0,.011,h,d+.012);
        for(const t of [.14,.83])g.box(index%4?"rope":"brass",0,h*t,d*.49+.015,w-.011,.010,.007);
        if(index%3===0)g.box("paper",0,h*.60,d*.49+.015,w*.64,.048,.008);
      });
      x+=w+.009;index++;
    }
  }
  function displayFolio(g,x,y,z,turn,w,h,material,title) {
    at(g,x,y,z,turn,()=>g.group({rx:-.115},()=>{
      g.box("paper",0,h*.5,0,w-.015,h-.016,.053);
      for(const k of [-1,1])g.box(material,0,h*.5,k*.034,w,h,.013);
      g.box(material,-w*.49,h*.5,0,.022,h,.079);
      for(const k of [-1,1]) {
        g.box("brass",k*w*.426,h*.50,.044,.006,h*.86,.006);
        g.box("brass",0,h*(.5+k*.427),.044,w*.86,.006,.006);
      }
      const hw=w*.414,bottom=h*.45,top=h*.747;
      g.quad(title,[-hw,bottom,.052],[hw,bottom,.052],[hw,top,.052],[-hw,top,.052]);
      g.torus("brass",0,h*.285,.046,.029,.0038,"z");
    }));
  }
  function readingRoom(s,floor) {
    const g=s.static,P=window.PortProps,K=window.InletKit;
    const cx=-4.12,cz=.81;
    // Low cabinets, a moulded cornice and three bays backed by the old board screen.
    at(g,cx,floor,cz,0,()=>{
      g.box("timber",0,1.30,-.19,3.54,2.54,.14);
      g.box("tar",0,1.55,-.109,3.24,1.75,.035);
      g.box("timber",0,.37,.015,3.57,.68,.48);
      for(const xx of [-1.14,0,1.14]){
        g.box("timber",xx,.38,.266,1.08,.54,.06);
        g.box("tar",xx,.35,.301,.70,.040,.014);
        g.box("brass",xx,.47,.324,.13,.032,.034);
      }
      for(const xx of [-1.75,-.55,.59,1.75])g.box("timber",xx,1.52,.015,.102,1.90,.51);
      for(const y of [.70,1.22,1.76,2.29]){
        g.box("timber",0,y-.033,.015,3.58,.066,.50);
        g.box("timber",0,y-.061,.282,3.58,.060,.059);
      }
      for(const [j,y] of [[0,.705],[1,1.765]]){
        boundRow(g,-1.65,-.637,y,.13,231+j);
        boundRow(g,-.46,.50,y,.14,453+j);
        boundRow(g,.67,1.66,y,.13,673+j);
      }
      boundRow(g,-1.62,-1.22,1.225,.115,952);
      boundRow(g,-.44,-.23,1.225,.13,473);
      boundRow(g,1.22,1.63,1.225,.12,683);
      displayFolio(g,-.94,1.232,.171,-.06,.267,.363,"cloth","folioLore");
      displayFolio(g,.17,1.232,.184,.065,.319,.426,"iron","folioTides");
      displayFolio(g,.89,1.232,.170,-.045,.29,.410,"red","folioMinutes");
      g.box("timber",0,2.40,-.005,3.67,.14,.62);
      g.box("timber",0,2.52,-.018,3.80,.102,.69);
      for(const x of [-1.73,1.73]){
        g.box("brass",x,2.32,.255,.12,.10,.087);
        g.ball("timber",x,2.63,-.01,.065,.106,.065,9);
      }
    });
    // A reading ledge and its inclined lectern face the open aisle.
    K.put(g,P.desk,-5.03,floor,1.72,.10,1.10);
    at(g,-5.11,2.058,1.72,-.03,()=>g.group({rx:.19},()=>{
      g.box("timber",0,.097,.04,.91,.079,.66);
      g.box("brass",0,.139,.355,.90,.033,.025);
      at(g,0,.139,.04,0,()=>P.book(g));
    }));
    readingLamp(s,-5.65,2.055,1.71);
    K.put(g,P.chair,-5.37,floor,2.75,-.44,.95);
    // Newspaper stand lies on the lobby side of the reading bay.
    K.put(g,P.desk,-2.55,floor,3.20,-.08,.96);
    newspaper(g,-2.44,1.935,3.22);
    g.box("cloth",-4.11,floor+.012,2.72,3.65,.021,2.66);
    for(const z of [1.46,3.98])g.box("rope",-4.11,floor+.026,z,3.52,.010,.036);
    for(const x of [-5.88,-2.34])g.box("rope",x,floor+.026,2.72,.036,.010,2.48);
  }
  function groundIsland(g,x,z,rx,rz,top,seed,cap="mud") {
    const rings = [[1.13,-1.23],[1.0,-.60],[.88,top-.26],[.73,top]];
    const n=42, r=random(seed), outline=[];
    for(let i=0;i<n;i++) {
      const a=i*tau/n, k=1+.043*Math.sin(3*a+seed)+.038*Math.sin(5*a)+.044*(r()-.5);
      outline.push([Math.cos(a)*rx*k,Math.sin(a)*rz*k,r()-.5]);
    }
    for(let layer=1;layer<rings.length;layer++) {
      const pts=[], idx=[];
      for(const [scale,level] of [rings[layer-1],rings[layer]]) {
        outline.forEach(([dx,dz,v])=>pts.push([x+dx*scale,level+(scale<.76?0:v*.19),z+dz*scale]));
      }
      for(let i=0;i<n;i++) {const j=(i+1)%n;idx.push(i,n+j,j,i,n+i,n+j);}
      g.mesh(layer===1?"stone":cap,pts,idx);
    }
    const pts=[[x,top,z],...outline.map(([dx,dz])=>[x+dx*.73,top,z+dz*.73])];
    const idx=[];for(let i=0;i<n;i++) idx.push(0,1+(i+1)%n,1+i);
    g.mesh(cap,pts,idx);
  }
  function shoreDress(g,x,z,rx,rz,seed,count,top) {
    const r=random(seed);
    for(let i=0;i<count;i++) {
      const a=tau*i/count+(r()-.5)*.18, k=.82+r()*.17;
      const bx=x+Math.cos(a)*rx*k, bz=z+Math.sin(a)*rz*k;
      const sz=.06+r()*.29, y=top-(k-.78)*3.2;
      g.ball("stone",bx,y,bz,sz*1.6,.10+sz*.37,sz,6);
      if(i%3) continue;
      for(let j=0;j<4;j++) {
        const dx=(r()-.5)*.48,dz=(r()-.5)*.43,h=.38+r()*.5;
        g.beam("fern",[bx+dx,y,bz+dz],[bx+dx+.12,y+h,bz+dz+.07],.019,4,.004);
      }
    }
  }
  function footway(g,a,b,width,railing=0) {
    const {rail}=window.InletKit;
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dz);
    const yaw=Math.atan2(dx,dz),n=Math.max(2,Math.ceil(len/.42));
    const lx=dz/len,lz=-dx/len;
    for(let i=0;i<n;i++) {
      const t=(i+.5)/n;
      at(g,a[0]+dx*t,a[1]+dy*t,a[2]+dz*t,yaw,
        ()=>window.InletKit.splitBoard(g,0,-.073,0,width,.146,len/n-.011,i+172));
    }
    for(const side of [-1,1]) {
      const offset=(width/2-.11)*side;
      const p=[a[0]+lx*offset,a[1],a[2]+lz*offset],q=[b[0]+lx*offset,b[1],b[2]+lz*offset];
      g.beam("timber",[p[0],p[1]-.20,p[2]],[q[0],q[1]-.20,q[2]],.13,5);
      if(railing===2||railing===side)rail(g,p,q,.80);
    }
  }
  // One wall with real openings. Door locations and camera routes share the same coordinates.
  function wall(g,length,height,openings,mat="plaster",depth=.24) {
    let start=-length/2;
    for(const [cx,w,bottom,top] of openings) {
      const left=cx-w/2,right=cx+w/2;
      if(left>start+.005)g.box(mat,(start+left)/2,height/2,0,left-start,height,depth);
      if(bottom>.005)g.box(mat,cx,bottom/2,0,w,bottom,depth);
      if(top<height-.005)g.box(mat,cx,(top+height)/2,0,w,height-top,depth);
      start=right;
    }
    if(start<length/2-.005)g.box(mat,(start+length/2)/2,height/2,0,length/2-start,height,depth);
  }
  function doorframe(g,w,h) {
    for(const side of [-1,1]) {
      g.box("timber",side*(w/2+.035),h/2,.003,.12,h,.32);
      g.box("stone",side*(w/2+.037),.12,.007,.17,.24,.39);
    }
    g.box("timber",0,h+.052,0,w+.20,.15,.34);
    g.box("stone",0,.012,.027,w+.14,.082,.41);
  }
  function openDoor(g,w,h,angle) {
    g.group({x:-w/2+.045,z:.024,ry:angle},()=>{
      g.box("timber",w/2,h/2,0,w-.055,h-.045,.089);
      for(const y of [.32,.57,.82])g.box("timber",w/2,h*y,.058,w-.18,.076,.055);
      for(const x of [.16,.86])g.box("timber",w*x,h/2,.052,.065,h-.17,.042);
      for(const x of [.26,.50,.74])g.box("tar",w*x,h/2,-.049,.013,h-.16,.012);
      g.box("brass",w-.18,h*.48,.072,.065,.18,.045);
      g.box("brass",w-.20,h*.50,.114,.13,.035,.067);
    });
  }
  function coatStand(g,x,y,z) {
    at(g,x,y,z,0,()=>{
      g.cyl("timber",0,.87,0,.053,.038,1.67,9);
      g.ball("brass",0,1.75,0,.074,.078,.074,8);
      for(let i=0;i<4;i++) {
        const a=i*pi/2,dx=Math.cos(a),dz=Math.sin(a);
        g.beam("timber",[0,.32,0],[.29*dx,.045,.29*dz],.040,6);
        g.beam("brass",[0,1.47,0],[.23*dx,1.53,.23*dz],.020,6);
        g.beam("brass",[.23*dx,1.53,.23*dz],[.25*dx,1.64,.25*dz],.018,6);
      }
    });
  }
  function chandelier(s,g,x,z,y) {
    const pose=window.InletKit.pendulum(s,z>0?0:1,x,6.86,z,6.86-y,.052);
    s.move(pose,g=>g.group({x:-x,y:-6.86,z:-z},()=>{
    g.beam("iron",[x,6.86,z],[x,y+.38,z],.018,6);
    g.cyl("brass",x,y+.21,z,.095,.054,.30,9);
    g.torus("brass",x,y+.05,z,.39,.032,"y");
    for(let i=0;i<5;i++) {
      const a=tau*i/5,dx=Math.cos(a),dz=Math.sin(a);
      g.beam("brass",[x,y+.08,z],[x+dx*.42,y-.10,z+dz*.42],.032,6);
      g.beam("brass",[x+dx*.42,y-.10,z+dz*.42],[x+dx*.56,y+.05,z+dz*.56],.025,6);
      g.cyl("brass",x+dx*.56,y+.07,z+dz*.56,.055,.086,.065,9);
      g.ball("porcelain",x+dx*.56,y+.16,z+dz*.56,.068,.106,.068,8);
    }
    }));
    s.move((v,t)=>v.hallPower>.014?pose(v,t):{y:-70},m=>{
      for(let i=0;i<5;i++) {
        const a=tau*i/5;
        m.ball("glow",Math.cos(a)*.56,y+.16-6.86,Math.sin(a)*.56,.072,.109,.072,8);
      }
    });
  }
  function bench(g,width) {
    const supports=[-width*.39,width*.39];
    for(const x of supports){
      g.bevel("castIron",x,.399,0,.072,.063,.461,.009);
      for(const side of [-1,1]){
        g.beam("castIron",[x,.044,side*.201],[x,.394,side*.117],.025,7,.041);
        g.box("iron",x,.022,side*.201,.092,.043,.081);
      }
      g.beam("iron",[x,.386,.175],[x,.897,.295],.028,8);
      g.beam("iron",[x,.369,-.049],[x,.518,.206],.016,7);
    }
    for(let i=0;i<4;i++){
      const z=(i-1.5)*.114,y=.456+.004*(i-1.5)**2;
      g.bevel("oak",0,y,z,width,.052,.107,.008);
      for(const x of supports)g.cyl("brass",x,y+.027,z,.008,.007,.004,6);
    }
    g.group({y:.74,z:.223,rx:.226},()=>{
      for(const y of [-.104,0,.104]){
        g.bevel("oak",0,y,0,width,.097,.048,.009);
        for(const x of supports)g.beam("iron",[x,y,-.022],[x,y,-.029],.010,6);
      }
    });
  }
  function curtains(g) {
    for(const side of [-1,1]) {
      const pts=[],idx=[],rows=20,cols=25;
      for(let j=0;j<=rows;j++) {
        const t=j/rows, cinch=Math.exp(-Math.pow((t-.39)/.18,2));
        const inner=3.3-.98*t+.83*cinch, outer=4.76-.23*cinch;
        for(let i=0;i<=cols;i++) {
          const u=i/cols, angle=u*pi*11.8+.52*Math.sin(t*4.8);
          pts.push([side*(inner+(outer-inner)*u),1.87+t*4.16+(1-t)*.048*Math.sin(angle),
            -4.40+(.11+.055*(1-cinch))*Math.sin(angle)-.045*Math.cos(t*6)]);
          if(i&&j) {const k=pts.length-1;idx.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);}
        }
      }
      g.mesh("red",pts,idx);
      const x=side*4.29;
      for(const y of [3.46,3.51])g.beam("brass",[x-.34,y,-4.25],[x+.34,y+.015,-4.24],.024,6);
      g.beam("rope",[x,3.49,-4.22],[x+side*.19,2.91,-4.18],.025,6);
      g.cyl("brass",x+side*.19,2.86,-4.18,.047,.027,.12,8);
    }
    // Sagging scalloped valance above the bare stage.
    const pts=[],idx=[];
    for(let i=0;i<=78;i++) {
      const u=i/78,x=-4.82+9.64*u,fold=Math.sin(u*tau*31);
      pts.push([x,6.25,-4.38+fold*.047],[x,5.74-.26*Math.abs(Math.sin(u*3*pi)),-4.31+fold*.075]);
      if(i) {const a=i*2;idx.push(a-2,a-1,a,a,a-1,a+1);}
    }
    g.mesh("red",pts,idx);
  }
  function backdrop(s,g,variant) {
    const {put,treeCard}=window.InletKit,B=window.PortBuildings;
    const r=random(variant);
    const islets=variant===37?[[-18,-36,15,8,1.0],[20,-43,19,8,.88],[-28,14,9,7,.7]]
      :[[27,-31,16,8,.86],[-25,-34,12,7,.80],[30,22,13,6,.65]];
    for(const [x,z,rx,rz,h] of islets) {
      groundIsland(g,x,z,rx,rz,h,Math.floor(r()*92));
      for(let j=0;j<9;j++) {
        const xx=x+(r()-.5)*rx*1.5,zz=z+(r()-.5)*rz;
        treeCard(g,xx,h-.07,zz,3.6+r()*5.8,j%3?"treePine":"treeBirch",r()*pi);
      }
    }
    if(variant===37) {
      put(g,B.cottage,-15.5,1.0-.45,-34.9,-.41,.89);
      put(g,B.cottage,16.8,.87-.37,-40.7,.17,.83);
      put(g,B.tower,-24.1,.55,-34.9,.20,.66);
    } else {
      put(g,B.cottage,24,.79-.34,-28.5,.32,.82);
      put(g,B.cottage,-26.8,.71-.32,-31.6,.44,.73);
    }
    s.strand=-.76;s.ocean(0,0,236,236,-.76);
    s.breakers=variant===37
      ?[-1.67,1.91].flatMap(x=>[-11.86,-19.28].map(z=>[x,-.76,z-.34,0,1,.76]))
      :[-6.34,-5.03].map(z=>[4.45,-.76,z-.18,0,1,.68]);
  }
  function hall() {
    const K=window.InletKit,{put,rail,piling,floorBoard,pipe,windowFrame,treeCard}=K;
    const P=window.PortProps,B=window.PortBuildings,M=window.InletMachines;
    const s=K.base(),g=s.static;
    s.horizon="reach";s.ambient=.34;s.fog=.0105;
    s.mist=[.47,.51,.50];s.panes=new V3.Geometry();
    backdrop(s,g,37);
    groundIsland(g,0,4.25,11.8,13.7,.67,17);
    shoreDress(g,0,4.25,11.8,13.7,117,40,.67);
    groundIsland(g,.9,-30.5,8.7,7.6,.70,43);
    put(g,B.cottage,4.9,.24,-30.1,-.51,1.00);
    treeCard(g,-2.82,.67,-29.55,9.30,"treeBirch",.34);
    treeCard(g,6.55,.46,-31.71,6.20,"treePine",-.26);
    treeCard(g,-8.68,.57,2.88,8.6,"treeBirch",.19);
    treeCard(g,8.90,.49,-.89,7.05,"treeBirch",.32);
    treeCard(g,8.21,.52,9.9,9.4,"treePine",-.27);
    put(g,B.cottage,-8.92,.40,10.12,.52,.69);
    const floor=1.13, front=-8.08, rear=8.57, side=6.22;
    // The long front-to-back aisle links the old entrance, stage and waterside door.
    floorBoard(g,0,floor,.31,12.48,16.76);
    g.box("cloth",0,floor+.008,1.611,1.73,.017,9.47);
    for(const x of [-1.04,1.04])g.box("brass",x,floor+.003,.37,.025,.012,16.40);
    for(const x of [-.79,.79])g.box("red",x,floor+.020,1.61,.076,.009,9.46);
    for(let j=0;j<17;j++)for(const x of [-.72,.72])g.group({x,y:floor+.024,z:-2.79+j*.54,ry:pi/4},
      ()=>g.box("rope",0,0,0,.066,.009,.066));
    for(const x of [-5.98,5.98])g.box("stone",x,.85,.2,.72,.59,17.30);
    for(const x of [-1,1]) {
      const sign=x;
      at(g,side*sign,floor,.27,-sign*pi/2,()=>{
        const wins=[[-5.42,1.63,1.77,4.40],[-2.58,1.68,1.77,4.40],[.31,1.68,1.77,4.40],
          [3.15,1.68,1.77,4.40],[5.97,1.48,1.77,4.40]];
        wall(g,16.69,5.63,wins,"plaster",.37);
        for(const [cx,w,lo,hi] of wins) {
          windowFrame(g,cx,lo,.04,w,hi-lo);
          g.box("timber",cx,hi+.10,.12,w+.28,.13,.23);
          for(const u of [-.33,.33])g.box("iron",cx+u*w,(lo+hi)/2,.105,.040,hi-lo,.055);
          for(const yy of [2.34,3.75])g.box("timber",cx,yy,.103,w,.047,.064);
          // A surviving pane alternates with broken, unobstructed openings.
        }
        g.box("timber",0,.52,.22,16.68,1.04,.15);
        g.box("timber",0,1.11,.24,16.73,.12,.25);
        g.box("brass",0,1.153,.382,16.64,.022,.019);
        for(let j=-7;j<=7;j++)g.box("timber",j, .50,.31,.062,.90,.072);
        for(const c of [-6.91,-4.0,-1.15,1.74,4.56,7.42]){
          g.box("sill",c,3.16,.21,.19,3.84,.21);
          g.box("sill",c,4.96,.24,.35,.16,.32);
        }
      });
      for(const zz of [-4.1,1.61,6.82]) {
        s.panes.group({x:side*sign,z:zz,ry:-sign*pi/2},()=>{
          s.panes.quad("glass",[-.32,3.0,0],[.29,3.0,0],[.29,4.53,0],[-.32,4.53,0]);
        });
      }
    }
    // Entry vestibule is open back to the bath causeway.
    at(g,0,floor,rear,0,()=>{wall(g,12.51,5.62,[[.08,1.74,0,2.53]],"plaster",.40);
      at(g,.08,0,0,0,()=>{doorframe(g,1.74,2.53);openDoor(g,1.64,2.38,1.43);});});
    for(const x of [-1.47,1.47]){
      g.box("timber",x,1.59,7.40,.16,.91,2.20);
      g.box("timber",x,2.11,7.40,.18,.093,2.22);
      for(const z of [6.35,7.42,8.47])g.box("timber",x,2.91,z,.16,1.57,.104);
      for(const z of [6.89,7.95])s.panes.group({x,z,ry:pi/2},()=>{
        s.panes.quad("glass",[-.45,2.16,0],[.45,2.16,0],[.45,3.67,0],[-.45,3.67,0]);
      });
    }
    g.box("plaster",0,3.95,7.39,3.05,.24,2.32);
    g.box("timber",0,3.99,6.26,3.20,.18,.22);
    g.box("timber",-4.07,3.07,8.35,2.86,.21,.13);
    for(let i=0;i<6;i++)g.beam("brass",[-5.14+i*.41,3.04,8.28],[-5.14+i*.41,3.13,8.07],.024,6);
    at(g,4.26,0,8.31,pi,()=>sign(g,"musicBill",0,3.12,0,.78,1.02));
    footway(g,[.08,floor,8.46],[.08,1.05,15.80],2.02,1);
    at(g,.10,.30,17.83,pi,()=>{
      wall(g,4.32,3.52,[[0,1.70,0,2.41]],"brick",.65);
      doorframe(g,1.70,2.41);K.arch(g,0,2.39,0,.89,.71,"sill");
      g.box("slate",0,3.57,0,4.79,.17,1.17);
      sign(g,"facePlate",1.56,1.79,.36,.36,.51,"iron");
    });
    // Tall windows and structural trusses remain visible when the player turns around.
    for(const z of [-6.63,-3.61,-.61,2.39,5.40,8.22]) {
      g.box("timber",0,6.69,z,12.76,.28,.25);
      for(const q of [-1,1]){
        g.beam("timber",[q*6.12,5.94,z],[q*4.33,6.73,z],.09,6);
        g.beam("timber",[q*6.38,6.74,z],[0,8.23,z],.094,6);
      }
      g.beam("iron",[0,6.77,z],[0,8.13,z],.033,7);
    }
    for(const q of [-1,1]){
      strip(g,"plaster",[[q*6.57,6.75,-8.43],[q*6.57,6.75,8.92],[0,8.26,8.92],[0,8.26,-8.43]]);
      g.beam("iron",[q*6.48,6.77,-8.49],[q*6.48,6.77,8.90],.080,8);
    }
    for(const z of [front,rear])strip(g,"plaster",[[-6.23,6.68,z],[6.23,6.68,z],[0,8.21,z]]);
    chandelier(s,g,0,2.12,4.81);chandelier(s,g,0,-2.64,4.69);
    for(const z of [-2.91,-1.53,-.08])for(const side of [-1,1]){
      if(z===-.08&&side===1)continue;
      at(g,side*3.27,floor,z,(side===-1&&z===-.08)?.10:0,()=>bench(g,3.05));
    }
    // Civic stage: worn square proscenium, valance, pulpit and side curtains.
    floorBoard(g,0,1.75,-6.26,12.24,3.95);
    for(let j=0;j<4;j++) {
      const h=.155*(j+1);
      g.box("timber",0,floor+h/2,-3.36-j*.28,2.32,h,.295);
      g.box("brass",0,floor+h+.006,-3.22-j*.28,2.32,.015,.035);
    }
    for(const xx of [-5.27,5.27]){
      g.box("plaster",xx,3.98,-4.45,1.55,4.68,.46);
      g.box("timber",xx,1.87,-4.40,1.65,.28,.56);
      g.box("sill",xx,5.93,-4.38,1.87,.27,.61);
    }
    g.box("timber",0,6.24,-4.48,11.08,.24,.48);
    curtains(g);
    at(g,0,1.75,front,0,()=>{wall(g,12.53,4.99,[[.12,4.98,0,3.18]],"brick",.43);
      for(const q of [-1,1])g.box("timber",.12+q*2.54,1.64,0,.20,3.30,.56);
      g.box("timber",.12,3.28,0,5.33,.25,.64);
      sign(g,"hallSign",.12,3.83,.27,2.13,.46,"brass");
    });
    put(g,P.chair,-3.83,1.75,-6.75,.15);
    g.box("timber",-3.82,2.26,-6.15,.73,.98,.53);
    g.group({x:-3.82,y:2.81,z:-6.12,rx:-.14},()=>g.box("timber",0,0,0,.92,.076,.76));
    readingRoom(s,floor);
    coatStand(g,-5.38,floor,6.59);
    put(g,P.desk,2.51,floor,2.47,-.11,1.50);
    M.teletype(s,2.42,2.371,2.48,-.13,1.22,v=>v.hallPower);
    readingLamp(s,1.70,2.375,2.37);
    g.box("iron",3.25,2.64,2.54,.37,.53,.29);
    g.box("sill",3.25,2.67,2.70,.30,.42,.046);
    g.beam("brass",[3.26,2.57,2.75],[3.26,2.73,2.83],.043,7);
    g.ball("dark",3.26,2.74,2.85,.061,.060,.060,8);
    pipe(g,[[3.25,2.51,2.44],[3.91,2.51,2.44],[3.91,1.38,2.44],[5.93,1.38,2.44],[5.93,1.38,-8.85],[5.93,.21,-8.85]],.043,"copper");
    for(const u of [-1,1]){
      const x=u*5.06,z=-4.16;
      g.box("iron",x,4.48,z,.184,.28,.114);
      g.beam("brass",[x,4.57,z],[x,4.58,z+.23],.032,7);
      g.cyl("iron",x,4.49,z+.23,.164,.065,.13,10);
      g.ball("porcelain",x,4.35,z+.23,.105,.12,.105,9);
      s.move(v=>({x,y:v.hallPower>.014?4.35:-70,z:z+.23,s:.7+.34*v.hallPower}),
        m=>m.ball("glow",0,0,0,.108,.117,.108,9));
    }
    footway(g,[.12,1.75,-8.01],[.12,1.75,-11.78],3.64,0);
    for(const x of [-1.64,1.88]){rail(g,[x,1.75,-8.62],[x,1.75,-11.75],.83);piling(g,x,-1.1,-11.65,3.02);}
    M.valve(s,-.97,1.75,-10.58,.18,1.37,v=>v.bridge);
    pipe(g,[[-.99,1.89,-10.58],[-1.51,1.89,-10.61],[-1.51,1.89,-11.58],[-1.51,-.7,-12.83]],.107,"copper");
    // A lifting pocket between four surviving stone abutments. The vessel is not a gate.
    for(const x of [-1.67,1.91]){
      for(const z of [-11.86,-19.28]){
        g.cyl("stone",x,.09,z,.32,.26,2.52,10);
        g.cyl("iron",x,1.42,z,.18,.18,.28,10);
      }
    }
    const ringPts=[],ringIdx=[];
    for(let i=0;i<32;i++){
      const a=tau*i/32;
      ringPts.push([.12+2.24*Math.cos(a),0,-15.53+5.08*Math.sin(a)]);
      if(i>=2)ringIdx.push(0,i,i-1);
    }
    s.move(v=>({y:-1.26+2.78*v.bridge}),m=>m.mesh("water",ringPts,ringIdx),true);
    // The water has exposed sides where the old harbour piles leave gaps.
    s.move(v=>({x:.12,y:-.80,z:-15.53,sy:Math.max(.004,2.34*v.bridge)}),m=>{
      const pts=[],inds=[];
      for(let i=0;i<=36;i++){
        const a=tau*i/36;
        pts.push([2.24*Math.cos(a),1,5.08*Math.sin(a)],[2.62*Math.cos(a),0,5.42*Math.sin(a)]);
        if(i){const j=i*2;inds.push(j-2,j-1,j,j,j-1,j+1);}
      }m.mesh("cascade",pts,inds);
    },true);
    s.move((v,t)=>({x:.12,y:-1.16+2.76*v.bridge+.013*Math.sin(t*.75),z:-15.53}),m=>{
      footway(m,[0,.15,-3.73],[0,.15,3.73],2.10,0);
      for(const x of [-.74,.74])m.beam("tar",[x,-.16,-3.58],[x,-.16,3.58],.23,10);
      for(const sz of [-1,1])for(const xx of [-.85,.85]) {
        m.cyl("iron",xx,.24,sz*3.46,.079,.059,.19,9);
        m.torus("rope",xx,.24,sz*3.46,.086,.021,"y");
      }
    });
    footway(g,[.12,1.75,-19.28],[.12,1.04,-26.69],2.73,1);
    for(const x of [-1.22,1.46])for(const z of [-19.55,-23.36])piling(g,x,-1.05,z,2.63);
    K.gauge(g,1.88,-.76,-11.61,2.56);
    s.shaft([5.78,5.29,-2.25],[.14,1.18,1.03],.56,1.75);
    s.shaft([5.82,5.34,3.03],[1.23,1.22,5.23],.41,1.22);
    s.motes(0,1.3,.4,11,5.14,13.74,188);
    s.lamps=[0,4.81,2.12,0,4.69,-2.64,-5.65,2.49,1.81,1.70,2.80,2.47,5.06,4.35,-3.93];
    const tungsten=[2.10,1.21,.57,1.87,1.04,.46,1.55,1.06,.52,1.29,.87,.43,1.07,.60,.29];
    s.lampColors=tungsten.map(()=>0);
    s.practicalShadow={index:0,at:[-1.20,1.37,-.16],fov:96};
    s.lighting=v=>{
      const level=Math.max(0,Math.min(1,v.hallPower));
      // Incandescent filaments warm up over the same physical time as the feed relay.
      const warm=level*level*(3-2*level);
      return {ambient:.26+.135*warm,direct:.67,lamps:s.lamps,
        lampColors:tungsten.map((value,i)=>{
          // Cool spill from the windows on the two sides of the reading desks.
          const skylight=[0,0,0,0,0,0,.115,.156,.204,.093,.127,.174,.06,.092,.138];
          return value*warm*.84+skylight[i]*(1-.76*warm);
        }),dust:.70+.30*warm,shaft:.89+.11*warm};
    };
    s.windLanes=[
      {from:[5.99,4.61,3.33],to:[-4.84,2.32,4.08],radius:.82,active:()=>.74},
      {from:[.10,2.42,-8.42],to:[-.89,2.52,-3.03],radius:.86,active:v=>.57+.21*v.bridge}
    ];
    s.mirror=()=>-.76;
    return s;
  }

  // Both masses share a volume profile. Their rim lies freely on the ground or sea.
  // Radii are eccentric, and the surface curves over the edge into a thin apron.
  const moundProfile=[[0,1],[.23,1],[.43,.986],[.57,.966],[.67,.908],[.75,.822],
    [.81,.684],[.86,.490],[.90,.306],[.94,.153],[.976,.044],[1.014,.008],[1.055,0]];
  const fore={x:-1.69,z:-1.34,rx:4.40,rz:5.54,base:.458,height:2.19,phase:1.81};
  const harbour={x:6.55,z:-.76,rx:3.84,rz:5.97,base:-.75,height:3.38,phase:.74};
  function rimShape(a,phase) {
    return 1+.032*Math.sin(a*3+phase)+.026*Math.sin(a*5-phase*.36)+.016*Math.cos(a*8+phase*.4);
  }
  function unitHeight(r) {
    for(let i=1;i<moundProfile.length;i++) {
      const [rb,hb]=moundProfile[i];
      if(r<=rb){const [ra,ha]=moundProfile[i-1],f=(r-ra)/(rb-ra);return ha+(hb-ha)*f;}
    }
    return 0;
  }
  function surfaceAt(def,x,z,fraction) {
    const dx=(x-def.x)/def.rx,dz=(z-def.z)/def.rz;
    const r=Math.hypot(dx,dz)/rimShape(Math.atan2(dz,dx),def.phase);
    return def.base+unitHeight(r)*(.018+def.height*fraction);
  }
  function waterMass(s,def,progress) {
    const n=96;
    function point(a,r,h) {
      const width=rimShape(a,def.phase);
      return [Math.cos(a)*r*width*def.rx,h,Math.sin(a)*r*width*def.rz];
    }
    s.move(v=>({x:def.x,y:def.base,z:def.z,sy:.018+def.height*progress(v)}),g=>{
      const pts=[[0,1,0]],idx=[];
      for(let j=1;j<moundProfile.length;j++) {
        const [r,h]=moundProfile[j],start=pts.length;
        for(let i=0;i<n;i++){
          const a=tau*i/n;pts.push(point(a,r,h));
          const next=(i+1)%n;
          if(j===1)idx.push(0,start+next,start+i);
          else idx.push(start-n+i,start-n+next,start+next,start-n+i,start+next,start+i);
        }
      }
      g.mesh("water",pts,idx);
      // Narrow, irregular tongues flow down the curved perimeter at the spill front.
      for(const angle of [.59,1.04,1.38,1.72,2.1,2.73,-.36,-1.06,-1.95]){
        const verts=[],tri=[];
        const samples=moundProfile.slice(5);
        for(let j=0;j<samples.length;j++){
          const [r,h]=samples[j],t=j/(samples.length-1);
          const a=angle+Math.sin(t*4.5+angle)*.047*t, w=.005+.020*t+.004*Math.cos(angle*7);
          verts.push(point(a-w,r+.0009,h+.0025),point(a+w,r+.0009,h+.0025));
          if(j){const k=j*2;tri.push(k-2,k-1,k+1,k-2,k+1,k);}
        }
        g.mesh("cascade",verts,tri);
      }
    },true);
  }
  function skiff(g) {
    const sections=[[-1.60,.13],[-1.40,.40],[-.99,.59],[-.43,.695],[.27,.72],[.91,.61],[1.34,.38],[1.65,.025]];
    const sidePoint=(z,w,sign,layer)=>{
      const sheer=.095*Math.pow(Math.abs(z)/1.65,2.1);
      return layer===0?[sign*(.020+w*.13),-.24,z]:
        layer===1?[sign*w*.78,-.055,z]:layer===2?[sign*w*.957,.21+sheer,z]:
          [sign*w,.325+sheer,z];
    };
    for(const sign of [-1,1]){
      for(let k=0;k<3;k++){
        const pts=[],idx=[];
        sections.forEach(([z,w],i)=>{
          pts.push(sidePoint(z,w,sign,k),sidePoint(z,w,sign,k+1));
          if(i){const j=i*2;idx.push(j-2,j-1,j+1,j-2,j+1,j);}
        });
        g.mesh(k===0?"tar":k===1?"boathull":"timber",pts,idx);
      }
      for(let i=1;i<sections.length;i++){
        const [a,b]=[sections[i-1],sections[i]];
        g.beam("boathull",sidePoint(...a,sign,3),sidePoint(...b,sign,3),.034,7);
        g.beam("iron",sidePoint(...a,sign,2),sidePoint(...b,sign,2),.019,6);
      }
    }
    g.box("timber",0,-.062,0,.61,.058,2.54);
    for(const [z,w] of [[-.92,.97],[.03,1.23],[.91,.94]])g.box("timber",0,.21,z,w,.076,.25);
    for(const x of [-.16,.13]){
      g.beam("timber",[x-.21,.32,-1.20],[x+.16,.29,.93],.024,7);
      g.group({x:x+.15,y:.29,z:.78,ry:.15},()=>g.box("boathull",0,0,0,.15,.036,.57));
    }
    g.beam("brass",[-.58,.364,0],[-.58,.475,0],.031,8);
    g.beam("brass",[-.58,.48,-.093],[-.58,.48,.093],.028,7);
    g.beam("iron",[-.45,.35,-1.17],[-.26,.39,-1.01],.024,6);
    g.beam("tar",[0,-.25,-1.45],[0,-.25,1.45],.062,6);
  }
  function skiffPose(v,t=0) {
    const p=v.chain*v.street;
    const x=5.22+(6.53-5.22)*p,z=-5.56+(-.74+5.56)*p;
    return {x,z,y:surfaceAt(harbour,x,z,v.street)+.012*Math.sin(t*.74),ry:-.035-.065*p};
  }
  function mooring(s,g) {
    const x=4.42,y=.655,z=-5.53;
    g.box("iron",x,y+.055,z,.23,.11,.37);
    g.beam("brass",[x,y+.09,z-.090],[x,y+.22,z-.090],.041,8);
    g.beam("brass",[x,y+.09,z+.090],[x,y+.22,z+.090],.041,8);
    g.beam("brass",[x,y+.215,z-.260],[x,y+.215,z+.260],.043,8);
    for(let i=0;i<3;i++)g.torus("rope",x,y+.105+i*.035,z,.112,.021,"y");
    const ropeEnd=(v,t)=>{
      const b=skiffPose(v,t),a=v.chain;
      const tip=[b.x-.58*Math.cos(b.ry),b.y+.465,b.z+.58*Math.sin(b.ry)];
      return tip.map((n,i)=>n*(1-a)+[x-.16,y+.04,z+.44][i]*a);
    };
    const point=(v,t,f)=>{
      const end=ropeEnd(v,t),start=[x,y+.20,z+.07];
      return start.map((v,i)=>v*(1-f)+end[i]*f-(i===1?.090*Math.sin(f*pi):0));
    };
    for(let i=0;i<5;i++)s.move((v,t)=>{
      const a=point(v,t,i/5),b=point(v,t,(i+1)/5),d=b.map((val,k)=>val-a[k]),l=Math.hypot(...d);
      return {x:a[0],y:a[1],z:a[2],sx:1,sy:1,sz:Math.max(.002,l),ry:Math.atan2(d[0],d[2]),rx:-Math.asin(d[1]/Math.max(.002,l))};
    },m=>m.beam("rope",[0,0,0],[0,0,1],.026,7));
  }
  function civicRoof(g,x,z,w,d,eave,peak) {
    const hw=w/2,hd=d/2;
    strip(g,"slate",[[x-hw,eave,z+hd],[x+hw,eave,z+hd],[x+hw,peak,z],[x-hw,peak,z]]);
    strip(g,"slate",[[x+hw,eave,z-hd],[x-hw,eave,z-hd],[x-hw,peak,z],[x+hw,peak,z]]);
    for(const sign of [-1,1]){
      const xx=x+sign*(hw-.23);
      strip(g,"plaster",[[xx,eave,z+hd-.23],[xx,eave,z-hd+.23],[xx,peak-.08,z]]);
      g.box("timber",x,eave-.035,z+sign*hd,w,.15,.11);
      for(let i=1;i<12;i++){
        const xx=x-hw+i*w/12;
        g.beam("iron",[xx,eave+.006,z+sign*hd],[xx,peak+.009,z],.024,5);
      }
      g.beam("timber",[x+sign*hw,eave,z+hd],[x+sign*hw,peak,z],.060,6);
      g.beam("timber",[x+sign*hw,eave,z-hd],[x+sign*hw,peak,z],.060,6);
    }
    g.beam("iron",[x-hw,peak,z],[x+hw,peak,z],.077,8);
  }
  function archive(s,g) {
    const K=window.InletKit,P=window.PortProps;
    const cx=-4.83,cz=-11.60,ledge=1.47,shutterZ=-10.53;
    // A former deed safe is recessed into an unlit masonry outshot at the back of the room.
    // Its deep lining and overhanging cornice break the light from the office doorway.
    g.box("tar",cx,1.79,cz-.25,2.10,2.25,.14);
    g.box("timber",cx,1.061,cz+.02,2.13,.80,.81);
    for(const x of [cx-1.01,cx+1.01])g.box("timber",x,1.90,cz+.055,.13,1.92,.84);
    for(const y of [ledge,2.19,2.76]){
      g.box("timber",cx,y-.049,cz+.04,2.14,.094,.85);
      g.box("tar",cx,y-.11,cz+.398,2.03,.065,.077);
    }
    g.box("timber",cx,2.85,cz+.09,2.28,.14,1.00);
    for(const [i,x] of [-.48,-.15,.24,.67].entries()){
      const bx=cx+x,bz=cz+[-.06,-.10,-.017,-.12][i],body=i===2?.36:.40,br=i===1?.086:.104;
      g.cyl("blackglass",bx,ledge+.029,bz,br*.96,br,.058,14);
      // Clear shoulders and top rims show which vessels have been emptied.
      s.panes.cyl("glass",bx,ledge+body*.52+.014,bz,br,br*.97,body,14);
      s.panes.cyl("glass",bx,ledge+body+.058,bz,br*.97,.044,.105,14);
      s.panes.cyl("glass",bx,ledge+body+.134,bz,.044,.043,.060,12);
      g.torus("blackglass",bx,ledge+body+.171,bz,.045,.008,"y");
      if(i===3)g.cyl("timber",bx,ledge+body+.19,bz,.043,.039,.063,10);
      const level=[.016,.023,.13,.37][i];
      g.cyl("oil",bx,ledge+.040+level/2,bz,br*.95,br*.95,level,14);
      // The names are on the glass itself, legible on inspection after the shutter is lifted.
      K.stamped(g,"specimen"+i,bx,ledge+.135,bz+br+.009,.154,.083);
    }
    // The tambour runs in the room-side frame. The setback behind it leaves the jars in shadow.
    for(const x of [cx-.997,cx+.997]){
      g.box("timber",x,1.85,(cz+.42+shutterZ)/2,.10,2.19,shutterZ-cz-.38);
      g.box("iron",x,1.60,shutterZ+.004,.075,1.72,.095);
      g.box("brass",x,1.60,shutterZ+.058,.027,1.65,.020);
    }
    g.box("timber",cx,2.217,(cz+.42+shutterZ)/2,2.05,.083,shutterZ-cz-.37);
    g.box("timber",cx,2.783,shutterZ,2.14,.100,.154);
    g.box("tar",cx,.78,shutterZ-.040,1.99,.28,.115);
    s.move(v=>({x:cx,y:1.432-.71*v.drawer,z:shutterZ}),m=>{
      m.box("timber",0,.355,0,1.94,.718,.06);
      for(let j=0;j<8;j++)m.box("tar",0,.065+j*.084,.038,1.90,.010,.009);
      m.box("brass",.68,.555,.060,.23,.062,.053);
      m.beam("brass",[.58,.55,.08],[.58,.48,.12],.018,6);
      m.beam("brass",[.58,.48,.12],[.78,.48,.12],.018,6);
      m.beam("brass",[.78,.48,.12],[.78,.55,.08],.018,6);
    });
    for(const z of [-9.72,-9.20,-8.07])K.put(g,P.crate,-5.91,.66,z,.13,.72);
    sign(g,"archiveSign",-4.74,3.21,-10.57,.79,.219,"iron");
    // The lit threshold, idle radiator and unlit tin shade draw the eye into the room first.
    at(g,-3.41,.65,-8.86,-pi/2,()=>{
      for(let i=0;i<9;i++)g.box("iron",-.45+i*.10,.56,0,.064,.77,.20);
      g.beam("iron",[-.54,.22,0],[.46,.22,0],.056,8);
      g.beam("iron",[-.54,.88,0],[.46,.88,0],.047,8);
    });
    g.beam("rope",[-4.89,3.69,-8.9],[-4.89,3.14,-8.9],.011,5);
    g.cyl("tar",-4.89,3.05,-8.9,.165,.035,.16,10);
    for(let i=0;i<2;i++){
      g.group({x:-5.90,y:1.090+.125*i,z:-8.07,ry:.16*i},()=>{
        g.box("cloth",0,.02,0,.38,.041,.27);
        g.box("paper",.009,.070,-.005,.36,.068,.25);
        g.box("timber",0,.118,-.004,.38,.019,.273);
      });
    }
  }
  function officeBuilding(s,g) {
    const K=window.InletKit,{put,windowFrame}=K,P=window.PortProps;
    const floor=.65,front=-4.51,rear=-10.75,mid=(front+rear)/2;
    const left=-6.25,right=2.73,part=-3.23,width=right-left,center=(left+right)/2,height=3.08;
    g.box("stone",center,.02,mid,width+.25,1.21,6.38);
    K.floorBoard(g,center,floor,mid,width,6.21,"timber");
    // Public station front: the threshold is level with the house doors around the square.
    at(g,center,floor,front,0,()=>wall(g,width,height,[
      [-3.38,1.04,1.15,2.39],[.85,1.34,0,2.39],[3.12,1.01,1.02,2.36]],"plaster",.27));
    at(g,-.91,floor,front,0,()=>{doorframe(g,1.34,2.39);openDoor(g,1.23,2.26,1.30);});
    for(const [x,w,low,high] of [[center-3.38,1.04,1.15,2.39],[center+3.12,1.01,1.02,2.36]]){
      windowFrame(g,x,floor+low,front,w,high-low);
      for(const d of [-.25,.25])g.box("timber",x+d*w,floor+(low+high)/2,front+.025,.036,high-low,.055);
      s.panes.quad("glass",[x-w/2,floor+low,front],[x+w/2,floor+low,front],[x+w/2,floor+high,front],[x-w/2,floor+high,front]);
    }
    sign(g,"policeSign",-.91,3.39,front+.17,1.98,.41,"iron");
    put(g,P.lamp,.04,2.67,front+.15,0,.95);
    g.box("brass",-2.00,1.97,front+.15,.23,.34,.065);
    g.box("brass",-2.00,2.23,front+.17,.27,.08,.07);
    g.box("timber",center,3.78,front,width+.16,.15,.40);
    // Archive door is a real opening in the dividing wall.
    at(g,part,floor,mid,pi/2,()=>{
      wall(g,6.24,height,[[-.20,1.22,0,2.24]],"plaster",.18);
      at(g,-.20,0,0,0,()=>{doorframe(g,1.22,2.24);openDoor(g,1.12,2.12,1.31);});
    });
    at(g,right,floor,mid,pi/2,()=>{
      wall(g,6.24,height,[[-1.95,1.22,0,2.23],[1.02,1.43,1.01,2.36]],"plaster",.24);
      at(g,-1.95,0,0,0,()=>{doorframe(g,1.22,2.23);});
      windowFrame(g,1.02,1.01,0,1.43,1.35);
      g.box("stone",-1.95,-.015,.28,1.45,.15,.5);
    });
    at(g,left,floor,mid,-pi/2,()=>{wall(g,6.24,height,[[.02,1.11,1.18,2.4]],"plaster",.24);windowFrame(g,.02,1.18,0,1.11,1.22);});
    g.box("plaster",(part+right)/2,floor+height/2,rear,right-part,height,.27);
    at(g,(left+part)/2,floor,rear,0,()=>wall(g,part-left,height,[[-.06,2.02,0,2.24]],"brick",.30));
    const outshotEnd=-12.24,outshotMid=(rear+outshotEnd)/2;
    K.floorBoard(g,(left+part)/2,floor,outshotMid,part-left,rear-outshotEnd,"stone");
    g.box("stone",(left+part)/2,.09,outshotMid,part-left+.12,1.06,rear-outshotEnd+.09);
    g.box("brick",(left+part)/2,1.95,outshotEnd,part-left,2.62,.25);
    for(const x of [left,part])g.box("brick",x,2.04,outshotMid,.21,2.79,rear-outshotEnd);
    strip(g,"tar",[[left-.16,3.62,rear+.06],[part+.16,3.62,rear+.06],[part+.16,3.22,outshotEnd-.21],[left-.16,3.22,outshotEnd-.21]]);
    for(let i=0;i<3;i++)g.box("timber",left+.19+i*1.30,2.08,outshotEnd+.15,.075,2.66,.071);
    // A pair of closed lower shutters limits stray light where the evidence cabinet stands.
    for(const z of [-7.95,-7.48])g.box("timber",left+.12,2.40,z,.09,.89,.40);
    for(const [x,z] of [[left,front],[right,front],[left,rear],[right,rear]]){
      g.box("timber",x,floor+height/2,z,.16,height,.16);
      g.box("stone",x,.91,z,.24,.50,.23);
    }
    civicRoof(g,center,mid,width+.74,7.07,3.90,5.14);
    g.box("brick",-5.35,4.43,-8.23,.54,2.05,.53);
    g.box("stone",-5.35,5.47,-8.23,.69,.13,.66);
    g.box("tar",-5.35,5.557,-8.23,.37,.045,.34);
    g.box("timber",center,3.79,mid,width+.09,.13,6.30);
    // Writing desk, signed incident register, rear pigeonholes, wall notice and coat.
    put(g,P.desk,.09,floor,-8.68,-.035,1.32);
    put(g,P.chair,.18,floor,-9.62,pi-.11,1.08);
    const py=1.758;
    at(g,.08,py,-8.37,-.043,()=>{
      g.box("dark",0,0,0,.88,.049,.55);
      placard(g,"faceForm",-.209,.031,0,.390,.490);
      placard(g,"faceForm",.205,.035,.01,.380,.477);
      g.beam("brass",[0,.061,-.23],[0,.064,.23],.012,6);
    });
    for(let i=0;i<4;i++){
      const bx=1.35+i*.25;
      g.box(i%2?"iron":"timber",bx,1.75,-10.49,.20,1.57,.35);
      g.box("paper",bx,1.82,-10.30,.104,.18,.022);
    }
    g.box("timber",1.72,.91,-10.47,1.40,.135,.48);
    placeWallClock(g,-2.15,2.93,-10.55);
    sign(g,"faceForm",-.71,2.44,-10.54,.68,.81);
    put(g,P.lamp,-1.05,2.93,-10.51,0,1.06);
    coatStand(g,2.11,floor,-7.36);
    put(g,P.chair,-2.46,floor,-9.32,.63,.91);
    archive(s,g);
    s.shaft([2.60,2.96,-8.69],[-.18,.77,-7.39],.23,.99);
  }
  function placeWallClock(g,x,y,z) {
    g.box("timber",x,y,z,.64,.77,.13);
    g.torus("brass",x,y+.073,z+.087,.219,.024,"z");
    for(let i=0;i<12;i++) {
      const a=tau*i/12;
      g.ball("brass",x+Math.sin(a)*.18,y+.073+Math.cos(a)*.18,z+.108,.014,.014,.008,6);
    }
    g.beam("porcelain",[x,y+.073,z+.13],[x-.11,y+.18,z+.13],.012,6);
    g.beam("brass",[x,y+.073,z+.14],[x+.11,y+.11,z+.14],.016,6);
  }
  function village() {
    const K=window.InletKit,{put,rail,piling,floorBoard,pipe,treeCard}=K;
    const P=window.PortProps,B=window.PortBuildings,M=window.InletMachines;
    const s=K.base(),g=s.static;
    s.horizon="reach";s.ambient=.38;s.mist=[.49,.55,.53];s.fog=.0115;s.panes=new V3.Geometry();
    backdrop(s,g,73);
    groundIsland(g,-3.40,-.31,9.6,15.09,.46,23);
    groundIsland(g,1.36,10.25,7.9,4.79,1.51,61);
    groundIsland(g,11.38,-13.92,7.3,9.86,2.36,66);
    shoreDress(g,-3.40,-.31,9.6,15.09,124,57,.46);
    shoreDress(g,11.38,-13.92,7.3,9.86,69,26,2.36);
    // Pavement is an old open street laid straight up to the police threshold.
    // The irregular water lens rises clear of it without containing masonry.
    g.box("stone",-1.13,.419,-.69,2.66,.17,7.89);
    const rng=random(822);
    for(let j=0;j<19;j++)for(let i=0;i<4;i++){
      const bx=-2.14+i*.66+(j%2)*.14;
      g.box("stone",bx,.516+rng()*.019,-4.12+j*.408,.619+rng()*.037,.057,.371+rng()*.025);
    }
    for(let i=0;i<8;i++){
      const z=3.38+i*.368,y=.60+i*.132;
      g.box("stone",-.73,(y+.25)/2,z,2.73,y-.25,.39);
    }
    floorBoard(g,-.06,1.60,7.46,4.08,2.76,"stone");
    g.box("stone",-.06,1.032,7.46,4.06,1.07,2.75);
    floorBoard(g,-.06,1.555,11.06,1.93,4.50,"stone");
    for(const x of [-1.98,1.86]){g.cyl("stone",x,1.33,8.55,.32,.235,.73,8);g.cyl("iron",x,1.84,8.55,.09,.09,.39,8);}
    for(const [x,z,scale,angle] of [[-8.27,.15,1.01,1.42],[-7.71,6.64,.88,1.77],[-7.87,-10.39,.86,.60]]){
      put(g,B.cottage,x,.65-.45*scale,z,angle,scale);
    }
    treeCard(g,-8.70,.47,-4.34,8.33,"treeBirch",.32);
    treeCard(g,-9.02,.47,4.36,6.24,"treePine",.53);
    treeCard(g,-6.87,.47,10.62,7.1,"treeBirch",-.33);
    treeCard(g,6.48,1.11,11.59,10.3,"treeBirch",.12);
    put(g,B.cottage,-2.54,.21,-13.97,.43,.92);
    for(const [x,y,z,h] of [[-10.20,.16,-9.48,7.72],[3.99,.12,-13.74,7.18],[12.06,2.36,-8.91,7.9],[15.15,1.66,-15.29,11.1]])treeCard(g,x,y,z,h,"treeBirch",.49);
    put(g,P.birch,10.03,1.65,-7.92,-.16,.87);
    g.beam("bark",[10.0,3.38,-7.86],[8.59,4.17,-7.17],.105,7,.042);
    g.beam("bark",[9.49,3.72,-7.58],[9.04,4.01,-6.75],.079,6,.035);
    put(g,P.deer,9.01,3.86,-7.18,1.14,.82);
    // Openings and paths can be inspected from within or from the surrounding street.
    officeBuilding(s,g);
    footway(g,[2.72,.65,-5.69],[4.57,.65,-5.69],1.47,0);
    for(const z of [-6.34,-5.03])piling(g,4.45,-.76,z,1.59);
    // Distribution manifold at the approach watches both water bodies at once.
    g.box("stone",-1.58,1.20,5.89,.95,.82,.95);
    M.valve(s,-1.58,1.62,5.89,.13,1.38,v=>v.street);
    pipe(g,[[-1.58,1.72,5.89],[-2.31,1.72,5.89],[-2.31,.68,5.89],[-3.08,.68,4.78],[-3.08,.57,1.42]],.125);
    pipe(g,[[-1.52,1.74,5.78],[-1.52,.80,5.78],[1.88,.80,5.78],[1.88,.21,5.80],[5.09,.21,4.04],[5.91,-.72,2.55]],.110,"copper");
    for(const [x,z,y] of [[-3.13,1.73,.50],[1.03,-2.94,.50],[5.09,2.11,-.60],[8.01,-4.0,-.59]]){
      g.cyl("blackglass",x,y+.068,z,.25,.165,.156,9);g.torus("iron",x,y+.014,z,.278,.041,"y");
    }
    waterMass(s,fore,v=>1-v.street);waterMass(s,harbour,v=>v.street);
    K.gauge(g,-3.68,.51,-3.50,2.82);
    g.box("timber",-3.68,1.89,-3.56,.26,2.78,.13);
    // West slip touches the skiff's near gunwale at its raised position. The raised
    // east pier is still a hull-width away, so boarding the skiff closes the gap.
    footway(g,[1.40,1.60,7.22],[5.40,2.98,.10],1.36,-1);
    footway(g,[7.92,3.00,-.37],[8.30,3.00,-5.18],1.42,-1);
    rail(g,[7.57,3.01,-2.24],[7.72,3.01,-5.05],.78);
    footway(g,[8.30,3.00,-5.18],[10.86,2.76,-10.34],1.42,1);
    for(const [x,z,h] of [[3.43,3.61,3.32],[5.09,.53,3.78],[7.87,-.47,3.91],[8.16,-4.43,3.91],[9.43,-7.34,3.54]])piling(g,x,-.80,z,h);
    // An angled stop line catches the bow at the crest without obstructing boarding.
    for(const [x,z] of [[5.47,.92],[7.93,.55]]){
      g.beam("iron",[x,2.83,z],[x,3.28,z],.059,8);
      g.torus("rope",x,3.18,z,.069,.019,"y");
    }
    g.beam("rope",[5.47,3.19,.92],[6.68,3.02,.75],.024,7);
    g.beam("rope",[6.68,3.02,.75],[7.93,3.19,.55],.024,7);
    put(g,B.pump,11.14,2.13,-18.31,-.35,.80);
    at(g,10.31,3.00,-6.43,-.35,()=>{g.box("timber",0,.78,0,.095,1.56,.095);sign(g,"worksSign",0,1.40,.063,1.14,.31,"iron");});
    s.move(skiffPose,skiff);mooring(s,g);
    // A key, a municipal lamp and garden gates make the rear views part of the village.
    for(const [x,z] of [[-4.55,-2.61],[-4.55,3.13],[-5.84,5.51]]){
      g.box("stone",x,.70,z,.26,.68,.28);g.box("timber",x,1.15,z,.15,.65,.15);
    }
    for(const x of [-4.1,3.65]){
      g.beam("iron",[x,.45,4.88],[x,3.99,4.88],.062,10);
      g.beam("iron",[x,3.98,4.88],[x+.48,3.98,4.88],.042,7);
      put(g,P.lamp,x+.44,3.57,4.68,0,.77);
    }
    K.line(g,[-4.1,3.73,4.88],[3.65,3.73,4.88],.38,.16,.016);
    K.line(g,[3.65,3.89,4.88],[2.58,3.85,-4.48],.58,.22,.017);
    K.line(g,[-4.1,3.89,4.88],[-6.14,3.85,-4.48],.72,.24,.017);
    s.motes(-1.52,.89,-7.28,8.0,3.1,6.2,139);
    s.practicalShadow={index:0,at:[-.62,.75,-5.41],fov:107};
    s.lamps=[-.09,2.95,-4.12,-1.01,2.99,-10.19,-3.32,2.64,-6.85];
    s.lampColors=[.88,.55,.28,1.21,.78,.40,.31,.23,.14];
    s.windLanes=[
      {from:[1.43,4.16,5.75],to:[-4.27,2.55,-2.92],radius:1.56,active:()=>.85},
      {from:[2.75,2.39,-5.71],to:[-.99,1.91,-6.91],radius:.62,active:v=>.40+.13*v.street}
    ];
    s.mirror=v=>v.street>0.52?surfaceAt(harbour,6.53,-.74,v.street):surfaceAt(fore,-1.69,-1.34,1-v.street);
    return s;
  }
  areas[2]={
    build:hall,
    views:{
      lobby:[[.06,2.81,6.03],[.01,2.55,-3.71]],
      reading:[[-3.74,2.79,3.16],[-4.23,2.55,1.09]],
      stage:[[.36,3.41,-9.17],[.00,1.55,-15.54]]
    },
    spots:{
      lobby:{toShelf:[-4.13,2.67,1.09],news:[-2.44,1.98,3.22],hallPower:[3.26,2.75,2.89],
        letter:[2.42,2.92,2.46],toStage:[.03,1.79,-4.38],back:[.09,2.05,8.61]},
      reading:{lore:[-5.06,2.58,1.007],tidebook:[-3.95,2.66,1.002],minutes:[-3.23,2.65,1.005],
        back:[-.64,1.72,5.30]},
      stage:{bridge:[-.90,2.67,-10.20],lane:v=>[.12,-.98+2.76*v.bridge,-14.69],back:[.16,2.58,-7.59]}
    },
    paths:{
      'lobby>reading':[[-1.05,2.79,5.38],[-2.79,2.79,4.64],[-3.62,2.79,4.04]],
      'lobby>stage':[[.02,2.79,4.13],[.03,2.79,-2.71],[.04,2.80,-3.16],[.05,2.96,-3.36],
        [.06,3.11,-3.65],[.08,3.26,-3.93],[.10,3.41,-4.23],[.12,3.41,-6.96],[.17,3.41,-8.27]],
      'stage>canal':[[.17,3.41,-10.75],[.12,3.41,-11.77],[.12,3.40,-13.06],[.12,3.40,-16.17],
        [.12,3.41,-19.34],[.12,3.18,-21.82],[.12,2.95,-24.35],[.12,2.76,-26.47]],
      'lobby>grating':[[.075,2.80,7.05],[.085,2.80,8.74],[.085,2.76,12.37],[.10,2.70,15.51]]
    },
    sea:node=>node==="stage"?.72:.22
  };
  areas[3]={
    build:village,
    views:{
      canal:[[-.18,3.27,7.98],[-.72,1.64,-3.78]],
      office:[[-.98,2.28,-6.36],[.01,1.78,-8.54]],
      cleat:[[3.60,2.26,-5.66],[4.76,.91,-5.55]],
      store:[[-4.69,2.25,-6.58],[-4.99,1.97,-10.99]],
      cabinet:[[-4.18,2.23,-9.62],[-4.79,1.78,-11.50]],
      ferry:[[6.53,4.43,-.43],[8.14,3.37,-3.03]]
    },
    spots:{
      canal:{courts:[-1.56,2.55,6.24],officeDoor:[-.91,1.53,-4.39],
        ferry:v=>{const b=skiffPose(v);return[b.x,b.y+.41,b.z+.04];},back:[-.19,2.22,9.77]},
      office:{missing:[.07,1.83,-8.38],toCleat:[2.74,1.57,-5.68],sideDoor:[-3.22,1.56,-7.43],up:[-.91,1.52,-4.42]},
      cleat:{chain:[4.42,.88,-5.51],back:[2.74,1.59,-5.68]},
      store:{toCabinet:[-4.55,1.99,-10.43],back:[-3.23,1.59,-7.43]},
      cabinet:{drawer:v=>[-4.15,1.98-.71*v.drawer,-10.40],bottles:[-4.59,1.67,-11.50],back:[-4.58,1.60,-7.55]},
      ferry:{toWorks:[7.90,3.15,-1.63],back:[5.36,3.09,.21]}
    },
    paths:{
      'canal>stage':[[-.11,3.26,8.70],[-.08,3.21,10.57],[-.02,3.21,13.19]],
      'canal>office':[[-.51,3.23,6.36],[-.67,3.07,5.71],[-.72,2.65,4.58],[-.75,2.27,3.34],
        [-.88,2.19,1.22],[-.91,2.19,-3.68],[-.91,2.29,-4.93]],
      'office>cleat':[[.62,2.28,-5.96],[1.98,2.28,-5.72],[2.90,2.28,-5.68]],
      'office>store':[[-1.56,2.28,-6.93],[-2.54,2.28,-7.44],[-3.34,2.28,-7.46],
        [-4.09,2.28,-7.57],[-4.76,2.28,-7.55]],
      'store>cabinet':[[-4.73,2.25,-7.61],[-4.58,2.25,-8.49],[-4.33,2.24,-9.23]],
      'canal>ferry':[[.80,3.26,7.56],[1.69,3.36,6.73],[3.49,3.97,3.52],[5.36,4.56,.14],
        [5.77,4.53,-.10],[6.16,4.47,-.28]],
      'ferry>works':[[7.11,4.55,-.60],[7.94,4.63,-.86],[8.16,4.64,-4.17],[8.42,4.63,-5.46],
        [9.70,4.50,-8.05],[10.85,4.39,-10.29],[11.04,4.30,-12.89]]
    },
    sea:node=>node==="cabinet"?.10:node==="store"?.14:node==="office"?.28:node==="canal"?.61:.76
  };
})();
