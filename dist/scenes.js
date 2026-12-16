/* Shared construction tools and the stepped pump works. Dimensions in metres. */
(() => {
  "use strict";
  const {Geometry}=V3,P=PortProps,B=PortBuildings,pi=Math.PI;
  function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  const put=(g,fn,x,y,z,ry=0,s=1)=>g.group({x,y,z,ry,s},()=>fn(g));
  function panel(g,x,y,z,w,h,mat='plaster'){g.box(mat,x,y+h/2,z,w,h,.4);}
  function pipe(g,points,r=.11,mat='iron'){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];g.beam(mat,a,b,r,12);
      const d=V3.sub(b,a),len=Math.hypot(...d),count=Math.ceil(len/2.8);
      const axis=V3.unit(d),u=V3.unit(V3.cross(axis,Math.abs(axis[1])>.8?[1,0,0]:[0,1,0])),v=V3.cross(axis,u);
      for(let k=1;k<count;k++){
        const p=V3.add(a,V3.mul(d,k/count)),along=t=>V3.add(p,V3.mul(axis,t*r));
        g.beam('dark',along(-.33),along(.33),r*1.28,12);
        for(const side of [-1,1])g.beam('castIron',along(.052*side),along(.36*side),r*1.52,14);
        for(let j=0;j<6;j++){
          const t=j*pi/3,radial=V3.add(V3.mul(u,r*1.27*Math.cos(t)),V3.mul(v,r*1.27*Math.sin(t)));
          g.beam('steel',V3.add(along(-.49),radial),V3.add(along(.49),radial),r*.119,6);
        }
      }
    }
    for(const p of points.slice(1,-1))g.ball(mat,...p,r*1.01,r*1.01,r*1.01,10);
  }
  function rail(g,a,b,h=1.0){
    const d=V3.sub(b,a),n=Math.max(1,Math.ceil(Math.hypot(...d)/1.85));
    for(let i=0;i<=n;i++){const p=V3.add(a,V3.mul(d,i/n));g.beam('iron',p,[p[0],p[1]+h,p[2]],.035,7);}
    for(const u of [.48,1])g.beam('iron',[a[0],a[1]+h*u,a[2]],[b[0],b[1]+h*u,b[2]],.029,7);
  }
  function ladder(g,x,y,z,h,w=.60){
    for(const a of [-1,1])g.beam('iron',[x+a*w*.5,y,z],[x+a*w*.5,y+h+.35,z],.045,8);
    for(let i=0;i<h;i+=.32)g.beam('brass',[x-w*.5,y+i,z],[x+w*.5,y+i,z],.032,8);
  }
  function gauge(g,x,y,z,h=2.4){
    g.box('paper',x,y+h*.5,z,.22,h,.032);
    for(let i=0;i<=12;i++)g.box(i%4===0?'red':'dark',x-.046+(i%2)*.023,y+h*i/12,z+.025,i%2?.10:.155,.016,.018);
  }
  function windowFrame(g,x,y,z,w,h,glass=false){
    for(const xx of [-.5,0,.5])g.box('iron',x+w*xx,y+h/2,z,.078,h,.13);
    for(const yy of [0,.48,1])g.box('iron',x,y+h*yy,z,w,.085,.13);
    g.bevel('stone',x,y-.08,z,w+.42,.17,.51,.021);
    for(const side of [-1,1]){
      g.box('sill',x,y-.042,z+side*.253,w+.47,.058,.056);
      g.box('iron',x+side*w*.25,y+h*.5,z,.031,h,.071);
      g.bevel('timber',x+side*(w*.5+.067),y+h*.5,z,.113,h,.25,.01);
    }
    if(glass)g.box('glass',x,y+h/2,z-.075,w-.13,h-.10,.035);
  }
  function wallWithWindows(g,width,z,floor,base,top,material='brick'){
    const count=Math.round(width/3.3),span=width/count;
    g.box(material,0,floor+base/2,z,width,base,.55);
    g.box(material,0,floor+top-.38,z,width,.76,.58);
    for(let i=0;i<=count;i++)g.box(material,-width/2+i*span,floor+(base+top)/2,z,.52,top-base,.64);
    for(let i=0;i<count;i++){const x=-width/2+(i+.5)*span;windowFrame(g,x,floor+base,z,span-.5,top-base-.72);}
  }
  // A small missing wedge at a sawn end continues through the thickness.
  // Position-dependent UV offsets keep successive planks from sharing a knot.
  function splitBoard(g,x,y,z,w,h,d,key){
    const r=seed(Math.imul(key+53,347731)),a=w*.5,b=h*.5,c=d*.5,side=r()>.5?1:-1;
    const notch=d*(r()*.42-.21),mouth=.006+.017*r(),depth=w*(.042+.10*r());
    const outline=[[-a+.009,-c],[a-.014,-c],[a,-c+.009],[a-.004,notch-mouth],
      [a-depth*.41,notch-mouth*.52],[a-depth,notch-.002],[a-depth*.26,notch+mouth*.55],[a,notch+mouth],
      [a-.002,c-.011],[a-.048*r()-.012,c],[-a+.011,c],[-a,c-.014],[-a,-c+.014]];
    const u=9*r(),v=9*r();
    const bottom=[],lip=[],top=[];
    for(const [i,[xx,zz]] of outline.entries()){
      const chip=i===8||i===9?.014+r()*.016:.002+r()**3*.008;
      bottom.push([x+side*xx,y-b,z+zz]);
      lip.push([x+side*xx,y+b-chip,z+zz]);
      top.push([x+side*xx*(1-chip/a),y+b-.002*r(),z+zz*(1-chip/c)]);
    }
    const skin=(mat,polygon)=>{
      const uv=polygon.map(([px,py,pz])=>[pz+py*.37+v,px+u]);
      g.mesh(mat,polygon,polygon.length===4?[0,1,2,0,2,3]:[0,1,2],null,uv);
    };
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length;
      const m=i>=3&&i<7?'endgrain':'timber';
      g.mesh(m,[bottom[i],bottom[j],lip[j],lip[i]],[0,1,2,0,2,3]);
      skin(m,[lip[i],lip[j],top[j],top[i]]);
    }
    // Triangulate from both banks of the cut, leaving its opening empty.
    const idx=[0,1,2,0,2,3,0,3,4,0,4,5,0,5,12,12,5,11,11,5,10,10,5,6,10,6,7,10,7,8,10,8,9];
    for(const row of [top,bottom])g.mesh('timber',row,idx,null,row.map(([px,,pz])=>[pz+v,px+u]));
    for(const end of [-1,1])for(const edge of [-1,1]){
      const px=x+end*(a-.105-.021*r()),pz=z+edge*c*.61;
      g.cyl('castIron',px,y+b,pz,.009,.007,.003,7);
    }
  }
  function floorBoard(g,x,y,z,w,d,mat='timber'){
    if(mat!=='timber'){g.box(mat,x,y-.14,z,w,.28,d);return;}
    g.box('tar',x,y-.164,z,w,.232,d);
    const rows=Math.ceil(d/.203),pitch=d/rows,rng=seed(171);
    for(let j=0;j<rows;j++){
      const vz=z-d*.5+(j+.5)*pitch;
      for(let start=0;start<w;){
        let end=Math.min(w,start+(start===0?1.1+(j%3)*.93:2.65+rng()*.52));
        if(w-end<.38)end=w;
        const cx=x-w*.5+(start+end)*.5;
        g.group({x:cx,y:y-.024-rng()*.0017,z:vz,ry:j%2?pi:0},()=>{
          if((j+Math.round(start*4))%7===2){
            splitBoard(g,0,0,0,end-start-.004,.048,pitch-.004,j+Math.floor(83*start));return;
          }
          g.bevel('timber',0,0,0,end-start-.004,.048,pitch-.004,.004);
          for(const t of [-1,1])g.cyl('castIron',t*((end-start)*.5-.039),.024,t*.042,.006,.006,.002,6);
        });
        start=end;
      }
    }
  }
  function tankEdge(g,x,z,w,d,base,h,mat='stone'){
    g.box(mat,x,base+h/2,z-d/2,w,h,.22);g.box(mat,x,base+h/2,z+d/2,w,h,.22);
    g.box(mat,x-w/2,base+h/2,z,.22,h,d);g.box(mat,x+w/2,base+h/2,z,.22,h,d);
    g.box(mat,x,base-.07,z,w,.14,d);
    for(const side of [-1,1]){
      g.box('sill',x+side*w/2,base+h,z,.31,.14,d+.22);g.box('sill',x,base+h,z+side*d/2,w+.25,.14,.32);
    }
  }
  function arch(g,x,y,z,r,wide,mat='stone'){
    for(let i=0;i<13;i++){const t=pi*(i+.5)/13;
      g.group({x:x+Math.cos(t)*r,y:y+Math.sin(t)*r,z,rz:t-pi/2},()=>g.box(mat,0,0,0,r*.26,.29,wide));}
  }
  function dirt(g,x,z,w,d,y,material='mud',variation=.1){
    const pts=[],idx=[],nx=16,nz=16,r=seed(45);
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      pts.push([x+w*(i/nx-.5),y+(r()-.5)*variation,z+d*(j/nz-.5)]);
      if(i&&j){const k=pts.length-1;idx.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1);}
    }g.mesh(material,pts,idx);
  }
  function piling(g,x,y,z,h){
    g.cyl('timber',x,y+h*.5,z,.15,.128,h,9);g.cyl('dark',x,y+h-.19,z,.155,.148,.11,10);
    g.torus('rope',x,y+h-.32,z,.156,.032,'y');
  }
  function setDress(g,kind='shore'){
    const r=seed(kind==='shore'?63:14);
    for(let i=0;i<94;i++){const x=r()*19-9.5,z=r()*14-8;if(Math.abs(x)<1.15)continue;const a=.04+r()*.10;g.ball('stone',x,.035,z,a*1.65,a*.40,a,5);}
    for(let k=0;k<17;k++){const x=r()*19-9,z=r()*12-9;for(let j=0;j<6;j++){const xx=x+r()*.48,zz=z+r()*.48;g.beam('fern',[xx,.02,zz],[xx+.16*(r()-.5),.25+r()*.46,zz+.12],.018,4,.003);}}
  }
  function stamped(g,mat,x,y,z,w,h){
    g.quad(mat,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]);
  }
  function treeCard(g,x,y,z,h,mat='treeBirch',turn=0){
    const w=h*(mat==='treePine'?.79:.81);
    for(const a of [turn,turn+pi*.5])g.group({x,y,z,ry:a},()=>{
      g.quad(mat,[-w/2,0,0],[w/2,0,0],[w/2,h,0],[-w/2,h,0]);
    });
  }
  // Small-angle pendulum about the actual ceiling eye. The gust envelope
  // follows the same front as the wind in the vertex shader.
  function pendulum(s,index,x,y,z,length,exposure){
    const phase=.33*x-.21*z,frequency=Math.sqrt(9.81/length);
    const pose=(v,t)=>{
      const gust=.68+.23*Math.sin(.81*t-phase)+.09*Math.sin(1.39*t+.42*phase);
      const strength=(typeof exposure==='function'?exposure(v):exposure)*gust;
      return {x,y,z,rz:strength*(.76*Math.sin(t*frequency+phase)+.28*Math.sin(1.28*t-phase)),
        rx:strength*(.38*Math.sin(t*frequency*.94+phase+1.2)+.18*Math.cos(1.66*t+phase))};
    };
    if(index>=0)s.hangers[index]={anchor:[x,y,z],pose};
    s.static.cyl('castIron',x,y,z,.075,.095,.044,10);
    return pose;
  }
  function line(g,a,b,sag,amplitude,radius=.014){
    const axis=V3.sub(b,a),steps=Math.max(16,Math.ceil(Math.hypot(...axis)*3));
    const side=V3.unit(V3.cross(axis,[0,1,0])),rows=[],uv=[],indices=[];
    // The rings all share a displacement. Weight falls to zero at each insulator.
    for(let i=0;i<=steps;i++){
      const u=i/steps,weight=4*u*(1-u),p=V3.add(a,V3.mul(axis,u));
      p[1]-=sag*weight;
      for(let j=0;j<6;j++){
        const angle=j*pi/3,q=V3.add(p,V3.mul(side,radius*Math.sin(angle)));
        q[1]+=radius*Math.cos(angle);rows.push(q);
        uv.push([amplitude*weight,u*pi]);
        if(i){
          const k=6*i+j,l=6*i+(j+1)%6;
          indices.push(k-6,l-6,k,l-6,l,k);
        }
      }
    }
    g.mesh('flex',rows,indices,null,uv);
  }
  function base(){
    const sc={static:new Geometry(),moving:[],hangers:[],dust:[],shafts:[],mist:[.47,.50,.46],ambient:.52,fog:.011};
    sc.move=(fn,draw,water=false)=>{const g=new Geometry();draw(g);sc.moving.push({fn,g,water});};
    sc.water=(x,z,w,d,fn)=>{sc.move((v,t)=>({y:fn(v,t)}),g=>g.mesh('water',[[x-w/2,0,z-d/2],[x-w/2,0,z+d/2],[x+w/2,0,z+d/2],[x+w/2,0,z-d/2]],[0,1,2,0,2,3]),true);};
    sc.ocean=(x,z,w,d,height)=>{
      // Put the vertices where the player can discern wave silhouettes.
      // Continuous axes keep the outer region stitched to the dense inner grid.
      function ticks(start,end){
        const axis=[start];
        while(axis.at(-1)<end-.001){
          const q=axis.at(-1),step=.47+Math.max(0,Math.abs(q)-14)*.097;
          axis.push(Math.min(end,q+Math.min(6,step)));
        }
        return axis;
      }
      const xx=ticks(x-w/2,x+w/2),zz=ticks(z-d/2,z+d/2),nx=xx.length;
      sc.move((v,t)=>({y:typeof height==='function'?height(v,t):height}),g=>{
        const pts=[],tri=[];
        for(let j=0;j<zz.length;j++)for(let i=0;i<nx;i++){
          pts.push([xx[i],0,zz[j]]);
          const a=j*nx+i;
          if(i+1<nx&&j+1<zz.length)tri.push(a,a+nx,a+1,a+1,a+nx,a+nx+1);
        }
        g.mesh('ocean',pts,tri);
      },true);
    };
    sc.shaft=(a,b,width,endWidth)=>sc.shafts.push({a,b,width,endWidth});
    sc.motes=(x,y,z,w,h,d,n=120)=>{const r=seed(613+n);for(let i=0;i<n;i++)sc.dust.push(x+(r()-.5)*w,y+r()*h,z+(r()-.5)*d);};
    return sc;
  }
  const upper=2.40, landing=.08, bottom=-2.36;
  const passageDoor={x:.36,z:-6.73,width:1.22,height:2.24};
  const labDoor={x:5.42,z:6.52,width:1.22,height:2.16};
  const wetWidth=6.50,wetDepth=10.18,drawdowns=[2.32,2.38];
  const dryDoorAngle=v=>Math.max(0,Math.min(1,Number(v.supply)||0))*1.52;
  const waterHeight=v=>2.13-drawdowns[0]*(v.pumpA||0)-drawdowns[1]*(v.pumpB||0);

  // The left jamb is the origin of the leaf. The handle and its interaction marker use the same pivot.
  function handleAt(door,floor,angle){
    // An inside pull beside the hinge stays in reach when the open door rests against the passage wall.
    const usingPull=angle>.72,u=usingPull?.30:door.width-.22,depth=usingPull?.177:.158;
    return [door.x-door.width/2+Math.cos(angle)*u+Math.sin(angle)*depth,
      floor+(usingPull?1.16:1.02),door.z+.10-Math.sin(angle)*u+Math.cos(angle)*depth];
  }
  function frameDoor(g,door,floor,material){
    const {x,z,width:w,height:h}=door;
    for(const side of [-1,1]){
      g.box(material,x+side*(w/2+.040),floor+h*.50,z,.092,h+.04,.28);
      g.box('dark',x+side*(w/2+.010),floor+h*.50,z+.033,.024,h,.074);
    }
    g.box(material,x,floor+h+.064,z,w+.23,.14,.31);
    g.box('stone',x,floor+.017,z,w+.18,.046,.38);
  }
  function doorLeaf(g,w,h,material){
    const steel=material==='iron';
    g.box(material,w*.50,h*.50,.0,w-.038,h-.042,.078);
    if(steel){
      for(const yy of [.23,1.90])g.box('slate',w*.50,yy,.048,w-.14,.086,.035);
      for(const xx of [.12,w-.12])for(const yy of [.23,1.90])
        g.ball('dark',xx,yy,.074,.020,.020,.011,7);
      for(const yy of [.50,1.68]){
        g.box('dark',.116,yy,.055,.22,.071,.04);
        g.cyl('brass',.015,yy,.089,.029,.029,.14,8);
      }
      for(const u of [.19,.41])g.beam('iron',[u,1.16,.043],[u,1.16,.177],.024,8);
      g.beam('brass',[.19,1.16,.177],[.41,1.16,.177],.023,8);
    }else{
      for(const yy of [.52,1.42]){
        g.box('timber',w*.50,yy,.055,w*.71,.46,.040);
        g.box('timber',w*.50,yy,-.056,w*.71,.46,.034);
      }
    }
    for(const side of [-1,1]){
      g.box('brass',w-.19,1.0,side*.051,.075,.196,.030);
      g.beam('brass',[w-.19,1.04,side*.06],[w-.19,1.04,side*.147],.022,8);
      g.beam('brass',[w-.19,1.04,side*.147],[w-.32,1.04,side*.147],.021,8);
    }
  }

  function shedWindow(g,x,sill,z,w,h){
    for(let i=0;i<=3;i++)g.box('slate',x-w/2+i*w/3,sill+h*.5,z,.045,h+.07,.12);
    for(let j=0;j<=2;j++)g.box('iron',x,sill+h*j/2,z,w,.062,.12);
    g.box('sill',x,sill-.072,z,w+.27,.14,.37);
    g.box('brick',x,sill+h+.072,z,w+.32,.15,.38);
  }
  function fenestratedWall(s,placement,width,count,phase){
    const g=s.static,head=7.25,sill=4.54,h=1.97,span=width/count;
    const opening=span-.84;
    g.group(placement,()=>{
      // The part below the gallery is already closed by the masonry tank walls.
      g.box('brick',0,(upper+sill)/2,0,width,sill-upper,.45);
      g.box('brick',0,(head+sill+h)/2,0,width,head-sill-h,.45);
      for(let i=0;i<=count;i++){
        const x=-width/2+i*span;
        g.box('brick',x,sill+h/2,0,.84,h,.45);
        g.box('sill',x,upper+.30,.23,.38,.60,.10);
      }
      for(let i=0;i<count;i++){
        const x=-width/2+(i+.5)*span;
        shedWindow(g,x,sill,.01,opening,h);
        // Original iron ties, a drip groove and the shutter catches leave each reveal distinct.
        if((i+phase)%3===0){
          g.beam('dark',[x-opening*.42,sill+.11,.105],[x+opening*.39,sill+h-.14,.105],.019,6);
          g.box('iron',x+opening*.32,sill+.14,.11,.13,.032,.076);
        }
      }
    });
    s.panes.group(placement,()=>{
      for(let i=0;i<count;i++)for(let col=0;col<3;col++)for(let row=0;row<2;row++){
        const key=i*17+col*7+row*5+phase;
        if(key%6===1)continue;
        const x=-width/2+(i+.5)*span-opening/2+col*opening/3+.027;
        const x2=x+opening/3-.054,y=sill+row*h/2+.035,y2=y+h/2-.070;
        if(key%7===2){
          s.panes.quad('glass',[x,y,.004],[x2,y,.004],[x2,y2-.28,.004],[x+.11,y+.19,.004]);
        }else s.panes.quad('glass',[x,y,.004],[x2,y,.004],[x2,y2,.004],[x,y2,.004]);
      }
    });
  }
  function hangingLight(g,x,y,z,ceiling,scale=1){
    g.beam('dark',[x,ceiling,z],[x,y+.15*scale,z],.014,6);
    g.cyl('brass',x,y+.16*scale,z,.07*scale,.05*scale,.12*scale,9);
    g.cyl('iron',x,y+.061*scale,z,.26*scale,.072*scale,.16*scale,13);
    g.cyl('porcelain',x,y-.02*scale,z,.222*scale,.18*scale,.023*scale,12);
    g.ball('glow',x,y-.104*scale,z,.066*scale,.10*scale,.066*scale,10);
    for(const a of [-1,1])g.beam('iron',[x+a*.091*scale,y-.006*scale,z],
      [x+a*.044*scale,y-.208*scale,z],.008*scale,6);
  }
  function shed(s){
    const g=s.static,R=seed(724);
    // A grove, an outdoor approach and outcrops fill the view through the rear entrance as well.
    dirt(g,0,1,80,70,-2.90,'wetrock',.90);
    for(let i=0;i<72;i++){
      const theta=(i+.34*R())*pi*2/72,dist=17+13*R();
      const x=dist*Math.cos(theta),z=dist*Math.sin(theta)+1.5;
      treeCard(g,x,-2.56,z,6.4+9.7*R(),i%4?'treeBirch':'treePine',Math.PI*R());
    }
    for(let i=0;i<18;i++){
      const a=R()*2*pi,d=15+R()*8;
      g.ball(i%3?'granite':'wetrock',Math.cos(a)*d,-2.1,Math.sin(a)*d,1+R()*2,.7+R()*1.4,1+R()*1.8,8);
    }
    fenestratedWall(s,{x:0,z:-9.52},21.3,6,1);
    fenestratedWall(s,{x:-10.65,z:.87,ry:pi/2},21.0,6,3);
    fenestratedWall(s,{x:10.65,z:.87,ry:-pi/2},21.0,6,6);
    const frontZ=11.32,doorW=2.12;
    for(const side of [-1,1]){
      const w=(21.30-doorW)*.50;
      g.box('brick',side*(doorW/2+w/2),4.66,frontZ,w,4.55,.46);
      g.box('stone',side*(doorW/2+.07),upper+1.21,frontZ-.035,.17,2.45,.56);
      g.group({x:side*(doorW/2-.06),y:upper,z:frontZ+.03,ry:side*1.27},()=>{
        g.box('timber',side*.50,1.17,0,1.02,2.34,.07);
        for(const y of [.42,1.91])g.box('iron',side*.45,y,-.053,.77,.050,.034);
        g.beam('timber',[side*.85,.32,-.061],[side*.16,1.92,-.061],.032,6);
      });
    }
    g.box('brick',0,6.0,frontZ,doorW,2.34,.46);
    g.box('sill',0,4.84,frontZ,2.40,.20,.58);
    g.box('slate',0,7.13,frontZ,21.55,.24,.58);
    floorBoard(g,0,upper,15.78,3.10,9.1,'stone');
    for(const side of [-1,1]){
      rail(g,[side*1.45,upper,11.62],[side*1.45,upper,19.68],.94);
      for(const z of [12.60,15.24,18.06])piling(g,side*1.20,-2.61,z,upper+2.61);
    }
    put(g,P.lamp,-1.42,4.21,frontZ-.26,pi);
    put(g,P.cabinet,-7.72,upper,10.53,pi-.08,.96);
    for(const [x,z,rot] of [[7.36,10.54,.11],[8.47,10.62,-.05],[8.34,9.64,.12]])
      put(g,P.crate,x,upper,z,rot,.90);
    const roofY=x=>7.05+(1-Math.abs(x)/10.80)*1.25;
    for(const side of [-1,1]){
      const x=side*5.42,a=-side*Math.atan(1.25/10.8);
      g.group({x,y:roofY(x),z:.90,rz:a},()=>g.box('slate',0,0,0,10.93,.14,21.7));
    }
    for(const z of [-9.52,frontZ]){
      g.mesh('brick',[[-10.64,7.02,z],[0,8.27,z],[10.64,7.02,z]],[0,1,2,2,1,0]);
      g.box('iron',0,7.48,z,.94,.37,.47);
      for(let i=0;i<4;i++)g.box('slate',0,7.35+i*.074,z+.24,.79,.026,.052);
    }
    for(const z of [-8.48,-4.77,-.91,2.93,6.80,10.42]){
      g.box('iron',0,6.89,z,21.18,.16,.135);
      for(const side of [-1,1])for(let i=0;i<5;i++){
        const x1=side*i*2.11,x2=side*(i+1)*2.11;
        g.beam('dark',[x1,roofY(x1)-.17,z],[x2,roofY(x2)-.17,z],.064,7);
        g.beam('iron',[x1,6.96,z],[x2,roofY(x2)-.19,z],.037,7);
        g.beam('iron',[x1,6.96,z],[x1,roofY(x1)-.17,z],.029,6);
      }
      for(const side of [-1,1])g.beam('iron',[side*10.40,6.02,z],[side*8.88,6.90,z],.071,7);
    }
    for(const x of [-8.1,-5.22,-2.65,0,2.65,5.22,8.1])
      g.box('timber',x,roofY(x)-.12,.9,.087,.14,21.4);
    for(const x of [-8.45,-5.40,4.88,8.54]){
      g.box('sill',x,4.10,frontZ-.24,.28,3.40,.17);
      if(x<0)for(const z of [frontZ-.31,frontZ-.42])g.torus('rope',x+.48,3.81,z,.21,.022,'z');
    }
    pipe(g,[[-10.19,3.51,6.66],[-10.19,5.47,6.66],[-10.19,5.47,10.75],[4.42,5.47,10.75]],.069,'copper');
  }
  function linedCell(s,center,i){
    const g=s.static,w=i?4.56:4.45,d=9.38,z=-2.46,low=-1.71,coping=2.44;
    tankEdge(g,center,z,w,d,low,coping-low,'brick');
    const rise=wetWidth*wetDepth*drawdowns[i]/((w-.21)*(d-.21));
    const delivery=v=>(i?v.pumpB:v.pumpA)||0,level=v=>low+.065+rise*delivery(v);
    s.water(center,z,w-.21,d-.21,level);
    // The outlet is four metres above the empty cell. The visible stream shortens as it fills.
    s.move((v,t)=>{
      const amount=delivery(v);
      if(amount<.002||amount>.996)return {x:center,y:low-2,z:z-.12};
      const width=Math.max(.03,Math.pow(Math.sin(Math.PI*amount),.52));
      return {x:center,y:2.515,z:z-.12,sx:width,sy:2.515-level(v),sz:width,ry:t*1.23};
    },d=>{
      const pts=[],indices=[],count=9;
      for(let row=0;row<=8;row++)for(let col=0;col<=count;col++){
        const q=row/8,a=2*pi*col/count+.90*q,r=(.109-.037*q)*(1+.089*Math.sin(a*3+q*8));
        pts.push([.023*Math.sin(q*5)+r*Math.cos(a),-q,r*Math.sin(a)+.013*Math.sin(q*8)]);
        if(row&&col){const n=pts.length-1;indices.push(n-count-2,n-1,n,n-count-2,n,n-count-1);}
      }
      d.mesh('cascade',pts,indices);
    },true);
    // I / II are built into one iron plate over each receiving basin.
    g.box('iron',center,3.05,z-d/2+.11,1.04,.86,.12);
    for(let j=0;j<=i;j++){
      const xx=center+(j-i*.5)*.23;
      g.box('chalk',xx,3.08,z-d/2+.19,.054,.42,.025);
      for(const y of [2.87,3.29])g.box('chalk',xx,y,z-d/2+.19,.13,.035,.028);
    }
    for(const xx of [center-.40,center+.40])
      g.box('iron',xx,2.61,z-d/2+.10,.05,.70,.08);
    gauge(g,center+w/2-.43,low+.13,z-d/2+.12,3.55);
    for(const side of [-1,1]){
      rail(g,[center+side*w/2,coping,z-d/2],[center+side*w/2,coping,z+d/2],.84);
    }
    rail(g,[center-w/2,coping,z+d/2],[center+w/2,coping,z+d/2],.84);
  }
  function labCabin(s){
    const g=s.static,west=4.43,east=9.82,far=2.56,near=labDoor.z,w=east-west;
    const mid=(west+east)/2,top=5.69,h=top-upper;
    const left=labDoor.x-labDoor.width/2-.062,right=labDoor.x+labDoor.width/2+.062;
    floorBoard(g,mid,upper+.008,(near+far)/2,w,near-far,'timber');
    g.box('plaster',(west+left)/2,upper+h/2,near,left-west,h,.20);
    // A wired interior window lets the desk lamp show through the dry measuring room.
    const winL=5.63,winR=8.94,winS=3.49,winT=4.82;
    g.box('plaster',(right+winL)/2,upper+h/2,near,winL-right,h,.20);
    g.box('plaster',(east+winR)/2,upper+h/2,near,east-winR,h,.20);
    g.box('plaster',(winL+winR)/2,(winS+upper)/2,near,winR-winL,winS-upper,.20);
    g.box('plaster',(winL+winR)/2,(winT+top)/2,near,winR-winL,top-winT,.20);
    g.box('plaster',labDoor.x,(upper+labDoor.height+.11+top)/2,near,right-left,top-upper-labDoor.height-.11,.20);
    shedWindow(g,(winL+winR)/2,winS,near,winR-winL,winT-winS);
    s.panes.quad('glass',[winL,winS,near-.02],[winR,winS,near-.02],[winR,winT,near-.02],[winL,winT,near-.02]);
    g.box('plaster',east,upper+h/2,(near+far)/2,.19,h,near-far);
    const sideL=3.03,sideR=5.99,sideS=3.49,sideT=4.84,sideMid=(sideL+sideR)/2;
    for(const [z1,z2] of [[far,sideL],[sideR,near]])g.box('plaster',west,upper+h/2,(z1+z2)/2,.19,h,z2-z1);
    g.box('plaster',west,(upper+sideS)/2,sideMid,.19,sideS-upper,sideR-sideL);
    g.box('plaster',west,(sideT+top)/2,sideMid,.19,top-sideT,sideR-sideL);
    const sideView={x:west,y:0,z:sideMid,ry:-pi/2};
    g.group(sideView,()=>shedWindow(g,0,sideS,0,sideR-sideL,sideT-sideS));
    s.panes.group(sideView,()=>s.panes.quad('glass',[-1.47,sideS,.011],[1.47,sideS,.011],[1.47,sideT,.011],[-1.47,sideT,.011]));
    g.box('plaster',mid,upper+h/2,far,w,h,.20);
    g.box('timber',mid,top,(near+far)/2,w+.29,.15,near-far+.29);
    for(const x of [west+.16,mid,east-.16])g.box('timber',x,top-.101,(near+far)/2,.088,.17,near-far);
    for(const side of [-1,1])g.box('timber',side<0?west+.10:east-.10,upper+.15,(near+far)/2,.07,.22,near-far-.09);
    g.box('timber',mid,upper+.145,far+.11,w,.22,.08);
    frameDoor(g,labDoor,upper,'timber');
    g.group({x:labDoor.x-labDoor.width/2,y:upper,z:near+.10,ry:1.36},()=>doorLeaf(g,labDoor.width,labDoor.height,'timber'));
    g.box('brass',labDoor.x,4.92,near+.13,.54,.18,.028);
    stamped(g,'facePlate',labDoor.x,4.85,near+.150,.47,.14);
    for(const x of [west+.10,right+.09,east-.10])g.box('timber',x,upper+h/2,near+.108,.088,h,.045);

    const dx=6.09,dz=3.46,bookY=upper+.831;
    put(g,P.desk,dx,upper+.018,dz,0,1);
    put(g,P.chair,7.21,upper+.018,4.34,-.84,.98);
    put(g,P.cabinet,8.62,upper+.018,far+.47,0,.93);
    for(const [cx,yy,zz] of [[8.27,.49,.10],[8.59,.49,.08],[8.91,.86,.14]])
      put(g,P.bottle,cx,upper+yy+.022,far+.47+zz,0,.86);
    // Raised paper edges and dark cloth spine make the journal a distinct, human-sized book.
    g.group({x:dx+.11,y:bookY+.034,z:dz+.19,ry:-.16},()=>{
      g.box('cloth',0,0,0,.55,.039,.34);
      for(const side of [-1,1])g.group({x:side*.135,y:.028,rz:-side*.055},()=>{
        g.box('paper',0,0,0,.255,.029,.311);
        const left=side<0?0:.5,right=left+.5;
        g.quad('labJournal',[-.1275,.016,.1555],[.1275,.016,.1555],
          [.1275,.016,-.1555],[-.1275,.016,-.1555],[[left,0],[right,0],[right,1],[left,1]]);
      });
      g.box('timber',0,.031,0,.016,.026,.318);
    });
    g.torus('dark',dx+.67,upper+.019,dz+.46,.057,.009,'y');
    // A pressure chart, rolled tracing paper and the pen tray survive above the flood line.
    g.box('timber',6.37,4.36,far+.128,1.42,.92,.07);
    g.box('paper',6.37,4.36,far+.171,1.31,.83,.018);
    for(let i=0;i<9;i++)g.box('sill',5.81+i*.138,4.36,far+.189,.006,.70,.003);
    for(let j=0;j<6;j++)g.box('sill',6.37,4.02+j*.133,far+.189,1.17,.006,.003);
    for(const d of [0,.17])for(let i=0;i<12;i++){
      const p=t=>[5.83+t*.085,4.19+d+.25*t/12+.050*Math.sin(t*.72+d*6),far+.196];
      g.beam(d?'dark':'red',p(i),p(i+1),.006,4);
    }
    for(const x of [7.92,8.17,8.84]){
      const y=upper+.89;
      g.beam('paper',[x,y,far+.40],[x+.045,y+.008,far+.73],.033,8);
    }
    put(g,P.lamp,west+.095,3.41,sideR+.19,pi/2,.75);
    const anchor=top-.11;
    s.move(pendulum(s,1,5.91,anchor,3.79,anchor-4.53,.091),m=>hangingLight(m,0,4.61-anchor,0,0,.76));
  }

  function operatorDesk(s){
    const g=s.static,origin={x:-6.45,y:upper,z:5.24,ry:.81};
    // A separate low switch stand puts the grip within one step of the camera and leaves the dynamo visible.
    g.group(origin,()=>{
      g.box('castIron',0,.014,.85,1.05,.028,1.31);
      for(let j=0;j<8;j++)g.box('steel',0,.032,.32+j*.145,.92,.009,.016);
      g.box('stone',0,.084,0,.72,.17,.58);
      g.box('iron',0,.25,0,.49,.20,.44);
      g.bevel('machinePaint',0,.73,-.01,.36,.98,.30,.021,'castIron');
      for(const xx of [-.145,.145])g.bevel('castIron',xx,.60,.145,.038,.64,.024,.005);
      g.bevel('steel',0,.396,.15,.217,.127,.019,.006);
      stamped(g,'facePlate',0,.345,.161,.202,.101);
      for(let i=0;i<5;i++)g.box('castIron',0,.555+i*.05,.146,.168,.015,.017);
      g.bevel('castIron',0,1.12,.065,.62,.46,.28,.027,'steel');
      g.bevel('machinePaint',0,1.12,.210,.58,.42,.026,.01);
      for(const side of [-1,1]){
        stamped(g,'faceGauge',side*.144,1.13,.231,.169,.168);
        g.torus('brass',side*.144,1.214,.235,.079,.006);
        for(const y of [.938,1.304])g.beam('steel',[side*.264,y,.223],[side*.264,y,.236],.012,6);
      }
      g.box('brass',-.077,.985,.232,.22,.074,.025);
      g.beam('iron',[-.073,.99,.232],[-.073,1.00,.329],.041,10);
      for(const xx of [-.215,.215])for(const zz of [-.15,.15])
        g.cyl('brass',xx,.182,zz,.024,.024,.028,6);
    });
    const mat=V3.placement(origin),pivot=V3.transform(mat,[-.073,1.0,.328]);
    s.move(v=>({x:pivot[0],y:pivot[1],z:pivot[2],ry:origin.ry,rx:v.pumpA?-.80*v.pumpA:0}),d=>{
      d.beam('brass',[0,0,0],[0,.065,.197],.024,8);
      d.beam('bakelite',[-.076,.061,.205],[.076,.061,.205],.033,14);
      for(const t of [-1,1]){
        d.beam('brass',[t*.059,.061,.205],[t*.068,.061,.205],.034,14);
        d.ball('bakelite',t*.076,.061,.205,.015,.033,.033,10);
      }
    });
    const selected=v=>v.selector;
    for(const [i,mark] of [[0,[-.206,.996,.230]],[1,[.19,.996,.230]]]){
      const loc=V3.transform(mat,mark);
      s.move(v=>({x:loc[0],y:loc[1],z:loc[2],ry:origin.ry,s:(i?selected(v):1-selected(v))>.5?1:.04}),d=>{
        d.ball('amber',0,.007,0,.024,.024,.016,8);
      });
    }
    pipe(g,[[-6.55,upper+.17,5.06],[-6.80,upper+.17,4.90],[-8.93,upper+.17,4.90],[-9.11,upper+.47,4.65]],.048,'tar');
    InletMachines.generator(s,-9.54,upper,4.53,pi/2,.90,v=>v.pumpA);
    pipe(g,[[-9.74,upper+.88,4.47],[-10.03,upper+.88,4.47],[-10.16,upper+1.16,4.47],
      [-10.16,upper+1.16,-2.58],[-5.75,upper+1.16,-2.58],[-5.75,3.13,-2.58]],.104,'iron');
    for(const zz of [4.1,1.3,-1.7])
      g.box('iron',-10.34,upper+1.14,zz,.43,.096,.16);
    s.move(pendulum(s,0,-7.61,7.03,5.08,2.23,.071),m=>hangingLight(m,0,-2.14,0,0,.89));
    line(g,[-10.4,6.63,4.19],[-7.61,7.03,5.08],.52,.081);
    line(g,[-7.61,7.03,5.08],[-.08,7.08,4.84],.87,.12);
  }
  function midGrating(g){
    const x0=-3.24,x1=-.48,z0=-.73,z1=3.60;
    // Raised ribs run the short span between continuous side girders.
    for(let z=z0+.055;z<=z1;z+=.113)
      g.box('iron',(x0+x1)/2,landing-.031,z,x1-x0,.062,.061);
    for(const x of [x0+.05,(x0+x1)/2,x1-.045])
      g.box('slate',x,landing-.112,(z0+z1)/2,.086,.149,z1-z0);
    for(const z of [z0,1.12,z1-.06]){
      g.box('slate',(x0+x1)/2,landing-.133,z,x1-x0+.06,.19,.103);
      g.beam('iron',[x0+.03,landing-.98,z],[x1-.18,landing-.19,z],.070,8);
      g.box('iron',x0+.04,landing-.76,z,.14,.73,.21);
    }
    rail(g,[x1,landing,z0],[x1,landing,.14],.91);
    rail(g,[x1,landing,1.40],[x1,landing,3.38],.91);
    rail(g,[x0+.05,landing,z0],[x1,landing,z0],.91);
  }
  function fittedLadder(g,position,low,high){
    g.group(position,()=>{
      const z=0,w=.67;
      ladder(g,0,low,z,high-low+.30,w);
      for(const side of [-1,1]){
        const x=side*w/2;
        g.beam('iron',[x,high+.61,0],[x,high+.61,.17],.042,8);
        g.beam('iron',[x,high+.61,.17],[x,high+.49,.29],.041,8);
        g.beam('iron',[x,high+.49,.29],[x,high+.02,.31],.041,8);
        for(let y=low+.24;y<=high-.11;y+=.82){
          g.beam('iron',[x,y,.022],[x,y,.31],.034,7);
          g.box('iron',x,y,.305,.10,.14,.055);
        }
      }
    });
  }
  function belowGallery(s){
    const g=s.static,wall=2.39,zFront=3.70,zBack=passageDoor.z;
    const h=wall-bottom,cy=(wall+bottom)/2;
    floorBoard(g,0,bottom,-1.49,6.64,10.50,'stone');
    // Drain covers form a walkable ribbon from the lower ladder to the bulkhead.
    for(let i=0;i<9;i++){
      const z=.17-i*.75;
      g.box('castIron',.17,bottom+.011,z,.95,.022,.72);
      for(let k=0;k<6;k++)g.box('dark',.17,bottom+.023,z-.25+k*.10,.72,.004,.027);
      for(const x of [-.237,.577])g.cyl('steel',x,bottom+.026,z+.25,.017,.017,.009,6);
    }
    for(const side of [-1,1]){
      const x=side*3.39;
      g.box('brick',x,cy,(zFront+zBack)/2,.30,h,zFront-zBack+.19);
      g.box('sill',x,wall,(zFront+zBack)/2,.39,.15,zFront-zBack+.24);
      for(const z of [-5.62,-3.94,-2.24,-.52,1.13,2.71]){
        g.box('wetrock',x-side*.155,bottom+.35,z,.018,.65,1.45);
      }
    }
    g.box('brick',0,cy,zFront,6.68,h,.30);
    const left=passageDoor.x-passageDoor.width/2-.070,right=passageDoor.x+passageDoor.width/2+.075;
    g.box('brick',(-3.36+left)/2,cy,zBack,left+3.36,h,.31);
    g.box('brick',(3.36+right)/2,cy,zBack,3.36-right,h,.31);
    const lintelY=bottom+passageDoor.height+.12;
    g.box('brick',passageDoor.x,(lintelY+wall)/2,zBack,right-left,wall-lintelY,.31);
    frameDoor(g,passageDoor,bottom,'iron');
    s.move(v=>({x:passageDoor.x-passageDoor.width/2,y:bottom,z:zBack+.10,ry:dryDoorAngle(v)}),
      d=>doorLeaf(d,passageDoor.width,passageDoor.height,'iron'));
    // Behind the threshold is a separate dry corridor with a ceiling, its own level floor, pipes and a bend.
    const tunnelMid=-10.48,tunnelWidth=2.46,tunnelLength=7.68;
    floorBoard(g,0,bottom+.018,tunnelMid,tunnelWidth,tunnelLength,'stone');
    for(const side of [-1,1])g.box('brick',side*tunnelWidth/2,bottom+1.36,tunnelMid,.25,2.73,tunnelLength);
    g.box('stone',0,bottom+2.80,tunnelMid,tunnelWidth+.21,.22,tunnelLength);
    for(const z of [-7.76,-10.03,-12.28]){
      g.box('iron',0,bottom+2.62,z,tunnelWidth-.18,.095,.16);
      g.box('slate',-1.06,bottom+2.28,z,.22,.075,.11);
    }
    // The far end turns right into the dock machinery block. It does not open onto the sky.
    g.box('brick',-.84,bottom+1.34,-14.28,.76,2.70,.25);
    floorBoard(g,.63,bottom+.020,-14.86,1.93,1.46,'stone');
    g.box('brick',.68,bottom+1.35,-15.54,2.02,2.71,.24);
    g.box('brick',-.44,bottom+1.34,-14.87,.20,2.69,1.40);
    g.box('stone',.66,bottom+2.77,-14.86,2.04,.18,1.48);
    pipe(g,[[-1.04,bottom+1.97,-6.97],[-1.04,bottom+1.97,-12.26],[-.83,bottom+2.17,-12.43],
      [-.83,bottom+2.17,-14.06]],.097);
    put(g,P.lamp,-1.10,bottom+1.59,-10.41,pi/2,.86);
    put(g,P.lamp,1.42,bottom+1.60,zBack+.183,0,.83);
    g.box('iron',1.44,bottom+1.34,zBack+.175,.32,.196,.035);
    stamped(g,'facePlate',1.44,bottom+1.28,zBack+.197,.26,.12);

    midGrating(g);
    fittedLadder(g,{x:-1.75,z:3.23},landing,upper);
    fittedLadder(g,{x:-.22,z:.77,ry:-pi/2},bottom,landing);
    // Ship's ladder below the grating is secured to a vertical I-section, itself bolted into the pit floor.
    g.box('iron',-.53,(landing+bottom)/2,.77,.10,landing-bottom,.90);
    g.box('slate',-.54,bottom+.067,.77,.44,.133,1.04);
    for(const z of [.38,1.14])g.cyl('brass',-.43,bottom+.145,z,.036,.036,.040,6);
    gauge(g,2.70,bottom+.10,zBack+.19,h-.29);
    for(const side of [-1,1]){
      rail(g,[side*3.38,upper,zBack-.02],[side*3.38,upper,zFront-.02]);
    }
    rail(g,[-3.32,upper,zFront],[-2.35,upper,zFront]);
    rail(g,[-1.12,upper,zFront],[3.32,upper,zFront]);
    rail(g,[-3.31,upper,zBack], [3.31,upper,zBack]);
    // The valve body's spindle meets a tee in a real cast-iron manifold at the edge of the landing.
    const valveX=-2.26,valveZ=.40,plinth=landing+.32,pipeY=plinth+.65;
    g.box('stone',valveX,landing+.151,valveZ,.65,.30,.51);
    InletMachines.valve(s,valveX,plinth,valveZ,0,.98,v=>v.selector);
    const indicatorY=pipeY+.48;
    for(const side of [-1,1])g.beam('iron',[valveX+side*.18,pipeY-.02,valveZ-.07],
      [valveX+side*.18,indicatorY+.01,valveZ-.07],.023,7);
    g.box('slate',valveX,indicatorY,valveZ-.06,.64,.25,.071);
    for(const x of [-.23,.19,.25])g.box('chalk',valveX+x,indicatorY+.008,valveZ-.016,.018,.11,.009);
    s.move(v=>({x:valveX,y:indicatorY-.035,z:valveZ+.005,rz:.97-1.94*v.selector}),d=>{
      d.mesh('brass',[[-.012,0,0],[.012,0,0],[0,.170,0]],[0,1,2,2,1,0]);
    });
    put(g,P.lamp,-3.23,1.57,1.60,pi/2,.82);
    pipe(g,[[valveX,pipeY,valveZ],[valveX,pipeY,-.42],[valveX,pipeY,-1.71]],.125);
    pipe(g,[[-6.71,2.52,-2.58],[-6.71,3.13,-2.58],[-5.75,3.13,-2.58],
      [-5.75,pipeY,-2.58],[-5.75,pipeY,-1.71],[valveX,pipeY,-1.71],[5.75,pipeY,-1.71],
      [5.75,pipeY,-2.58],[5.75,3.13,-2.58],[6.71,3.13,-2.58],[6.71,2.52,-2.58]],.137);
    pipe(g,[[valveX,pipeY,-1.71],[valveX,bottom+.36,-1.71],[valveX,bottom+.36,-4.37],
      [valveX,bottom+.13,-4.64]],.15);
    for(const z of [-.03,-.55,-1.12]){
      g.beam('brass',[valveX,pipeY,z-.032],[valveX,pipeY,z+.032],.158,12);
    }
    for(const x of [-2.9,-1.25,.16,1.51,2.92]){
      g.beam('brass',[x-.029,pipeY,-1.71],[x+.029,pipeY,-1.71],.165,11);
      if(x===-2.9||x===2.92)g.beam('iron',[x,pipeY-.15,-1.71],[x<0?-3.20:3.20,pipeY-.50,-1.71],.044,8);
    }
    for(const [x,z] of [[-2.63,-4.76],[2.56,2.80],[2.74,-5.65]]){
      g.box('slate',x,bottom+.018,z,.44,.033,.42);
      for(let j=0;j<5;j++)g.box('dark',x-.152+j*.078,bottom+.038,z,.035,.009,.32);
    }
    // A captive float rides a guide on the wet side of the rail; the float bottoms out on the last transfer.
    g.beam('steel',[2.77,bottom+.02,1.70],[2.77,upper+.53,1.70],.021,8);
    for(const y of [bottom+.20,upper+.42]){
      g.beam('iron',[2.77,y,1.70],[3.21,y,1.70],.039,7);
      g.box('iron',3.21,y,1.70,.059,.17,.17);
    }
    s.move((v,t)=>({x:2.77,y:Math.max(bottom+.13,waterHeight(v)+.066+.011*Math.sin(t*1.42)),z:1.70}),f=>{
      f.cyl('red',0,0,0,.195,.173,.14,14);
      f.cyl('porcelain',0,.056,0,.172,.165,.045,14);
      f.cyl('brass',0,.102,0,.079,.051,.052,11);
    });
    s.water(0,(zFront+zBack)/2,wetWidth,wetDepth,waterHeight);
  }

  function pump(){
    const s=base(),g=s.static;
    s.panes=new Geometry();s.horizon='reach';s.ambient=.40;s.fog=.010;s.mist=[.37,.416,.394];
    shed(s);
    // The three dry deck strips form a continuous gallery around the central wet well.
    floorBoard(g,0,upper,7.52,21.18,7.68,'stone');
    for(const side of [-1,1]){
      floorBoard(g,side*3.97,upper,-1.605,1.13,10.63,'stone');
      floorBoard(g,side*9.68,upper,-2.72,1.87,12.79,'stone');
      floorBoard(g,side*6.73,upper,2.984,4.50,1.50,'stone');
      floorBoard(g,side*6.73,upper,-7.27,4.50,.58,'stone');
      linedCell(s,side*6.71,side<0?0:1);
    }
    floorBoard(g,0,upper,-8.29,21.18,2.56,'stone');
    // The back walk meets the coping without concealing the access door far below.
    floorBoard(g,0,upper,-6.95,6.83,.33,'stone');
    for(const seam of [4.98,7.88,9.88])for(const x of [-6.70,-3.72,.18,2.60]){
      g.box('slate',x,upper+.002,seam,.026,.012,.27);
    }
    belowGallery(s);
    labCabin(s);
    operatorDesk(s);
    s.shaft([-5.08,5.91,-9.22],[-1.84,.76,.79],.47,1.30);
    s.shaft([10.30,5.94,-4.95],[2.02,-1.48,-3.02],.48,1.34);
    s.shaft([-10.40,5.74,5.26],[-6.39,2.47,5.18],.37,.74);
    s.motes(0,-.50,.57,17.4,6.54,16.6,205);
    s.motes(6.36,upper+.36,4.15,4.77,2.26,2.54,68);
    s.exhaust=[-9.70,upper+1.30,4.55];
    s.lamps=[-7.61,4.65,5.08, 5.89,4.44,3.79, 1.41,bottom+1.78,-6.30,
      -2.90,1.89,1.57, -.86,bottom+1.83,-10.41];
    const colors=v=>[
      1.28+.19*v.pumpA,.89+.10*v.pumpA,.54,  .76,.56,.36,
      .24+1.07*v.pumpB,.19+.70*v.pumpB,.13+.39*v.pumpB,
      .27+1.02*v.pumpA,.18+.65*v.pumpA,.12+.33*v.pumpA,
      .83,.56,.33
    ];
    s.lampColors=colors({pumpA:0,pumpB:0});
    s.lighting=v=>({ambient:.40+.023*v.pumpA,direct:.72,lamps:s.lamps,lampColors:colors(v),dust:.79,shaft:.82});
    s.practicalShadow={index:0,at:[-6.36,2.71,4.94],fov:112};
    s.shadowForEye=eye=>eye[0]>3.64&&eye[1]>2.45?{index:1,at:[6.18,3.17,3.38],fov:103}:s.practicalShadow;
    s.drift=()=>[-1.9,2.48,.66];
    s.windLanes=[{from:[-7.48,3.53,4.28],to:[-10.64,5.66,5.09],radius:2.8,active:()=>1},{from:[1.1,bottom+1.12,-6.29],to:[.38,bottom+1.69,-12.3],radius:1.05,
      active:v=>(v.aux||0)*(v.fan||0)*(v.supply||0)*.42}];
    s.mirror=waterHeight;
    return s;
  }

  window.InletKit={base,seed,line,pendulum,splitBoard,put,panel,rail,ladder,pipe,windowFrame,tankEdge,arch,floorBoard,treeCard,gauge,dirt,piling,stamped,wallWithWindows,setDress};
  window.VernaAreas=[];
  window.VernaAreas[4]={build:pump,sea:node=>({works:.11,motor:.059,middle:.034,lower:0,lab:.019})[node]||0,
    views:{
      works:[[.32,4.02,10.59],[-.91,2.24,-1.7]],
      motor:[[-4.18,4.02,7.39],[-6.04,2.82,2.39]],
      middle:[[-1.76,1.70,1.472],[-2.24,1.04,-.90]],
      lower:[[.10,-.74,-4.18],[.38,-1.08,-7.91]],
      lab:[[5.94,4.03,4.68],[6.13,3.44,3.35]]
    },
    paths:{
      'works>motor':[[-2.43,4.02,7.87]],
      'works>lab':[[2.51,4.02,8.62],[5.29,4.02,7.18],[5.42,4.02,6.48],
        [5.47,4.03,5.62],[5.70,4.03,5.20]],
      'motor>middle':[[-3.18,4.02,5.53],[-1.75,4.02,4.04],[-1.75,3.95,3.36],[-1.75,3.58,2.89],[-1.75,1.79,2.89],[-1.75,1.70,2.31]],
      'works>middle':[[-1.16,4.02,6.15],[-1.75,4.02,4.04],[-1.75,3.95,3.36],
        [-1.75,3.58,2.89],[-1.75,1.79,2.89],[-1.75,1.70,2.31]],
      'middle>lower':[[-1.13,1.70,1.32],[-.77,1.70,.77],[-.39,1.67,.77],
        [.11,1.41,.77],[.11,-.64,.77],[.12,-.74,.22],[.14,-.74,-2.83]],
      'lower>engine':[[.35,-.74,-6.14],[.38,-.72,-6.84],[.40,-.72,-7.77],[.35,-.72,-9.87],
        [.36,-.72,-12.04],[.47,-.72,-14.71],[1.51,-.72,-14.83]],
      'works>ferry':[[.12,4.02,11.04],[.01,4.02,11.34],[.02,4.02,12.92],[.03,4.02,15.44]]
    },
    spots:{
      works:{toMotor:[-5.71,2.91,6.18],descend:[-1.75,2.67,3.28],labDoor:[5.42,3.53,6.48],back:[.02,3.42,11.82]},
      motor:{directDown:[-1.75,2.67,3.28],runPump:[-6.18,3.46,5.61],back:[-2.82,2.99,7.62]},
      middle:{selector:[-2.26,1.06,.68],up:[-1.75,2.59,3.19],lower:[-.18,.35,.77]},
      lower:{supply:v=>handleAt(passageDoor,bottom,dryDoorAngle(v)),up:[.05,-.79,.78],toEngine:[.23,-.80,-8.40]},
      lab:{gas:[6.20,3.30,3.67],back:[5.44,3.44,6.57]}
    }
  };
})();
