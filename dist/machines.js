/* Working harbour equipment. Model dimensions are metres. */
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const bound = n => Math.max(0, Math.min(1, Number(n) || 0));
  const line = (g,m,a,b,r=.015,n=7) => g.beam(m,a,b,r,n);

  // A rotating part has its own local origin. Transform that origin through
  // the machine installation first so an angled machine still turns on its axle.
  function mounting(s,x,y,z,ry,scale) {
    const c=Math.cos(ry), d=Math.sin(ry);
    const fixed=draw=>s.static.group({x,y,z,ry,s:scale},()=>draw(s.static));
    const moving=(pivot,change,draw)=>s.move((v,t)=>{
      const p=change(v,t);
      const lx=pivot[0]+(p.x||0), ly=pivot[1]+(p.y||0), lz=pivot[2]+(p.z||0);
      return {x:x+(c*lx+d*lz)*scale,y:y+ly*scale,z:z+(-d*lx+c*lz)*scale,
        ry,rx:p.rx||0,rz:p.rz||0,s:scale};
    },draw);
    return {fixed,moving};
  }
  function plate(g,m,x,y,z,w,h) {
    g.quad(m,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]);
  }
  function axle(g,m,x,y,z,r,depth,segments=16) {
    line(g,m,[x,y,z-depth/2],[x,y,z+depth/2],r,segments);
  }
  function tube(g,m,points,r,segments=7) {
    for(let i=1;i<points.length;i++) line(g,m,points[i-1],points[i],r,segments);
  }
  function cubic(a,b,c,d,n) {
    const points=[];
    for(let i=0;i<=n;i++){
      const t=i/n, u=1-t;
      points.push([0,1,2].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k]));
    }
    return points;
  }
  function continuousPhase(on,speed) {
    let oldTime, angle=0;
    return (v,t)=>{
      if(oldTime!==undefined) {
        const dt=Math.min(.15, Math.max(0,t-oldTime));
        angle += dt*speed*bound(on(v,t));
      }
      oldTime=t;
      return angle;
    };
  }

  // A stamped or cast part cut from a single outline in the face plane.
  function extrusion(g,mat,outline,back,front) {
    const v=[...outline.map(([x,y])=>[x,y,back]),...outline.map(([x,y])=>[x,y,front])];
    const n=outline.length,idx=[];
    for(let j=0;j<n;j++) {
      const k=(j+1)%n;
      idx.push(j,k,k+n,j,k+n,j+n);
    }
    for(let j=1;j<n-1;j++)idx.push(0,j+1,j,n,n+j,n+j+1);
    g.mesh(mat,v,idx);
  }

  // Turn a machinist's cross section about the axle, or sweep only an arc for a quadrant.
  function turned(g,mat,profile,start=0,end=tau,segments=32) {
    const v=[],idx=[];
    for(let i=0;i<=segments;i++){
      const a=start+(end-start)*i/segments,co=Math.cos(a),si=Math.sin(a);
      for(const [r,z] of profile)v.push([co*r,si*r,z]);
      if(i)for(let j=0;j+1<profile.length;j++){
        const a=(i-1)*profile.length+j,b=a+profile.length;
        idx.push(a,b,b+1,a,b+1,a+1);
      }
    }
    g.mesh(mat,v,idx);
  }

  // Castings have a draft, rounded corners, and a small highlight along the lid.
  function roundedCasting(g,mat,x,y,z,w,h,d,r) {
    const v=[],idx=[],steps=3,n=4*(steps+1),lip=Math.min(r*.34,h*.18);
    for(const [yy,edge] of [[-h/2,lip],[-h/2+lip,0],[h/2-lip,0],[h/2,lip]]){
      for(let corner=0;corner<4;corner++){
        const angle=corner*Math.PI/2;
        const cx=x+Math.sign(Math.cos(angle+.5))*(w/2-r);
        const cz=z+Math.sign(Math.sin(angle+.5))*(d/2-r);
        for(let k=0;k<=steps;k++){
          const a=angle+k*Math.PI/(2*steps);
          v.push([cx+(r-edge)*Math.cos(a),y+yy,cz+(r-edge)*Math.sin(a)]);
        }
      }
    }
    for(let ring=0;ring<3;ring++)for(let j=0;j<n;j++){
      const a=ring*n+j,b=ring*n+(j+1)%n;
      idx.push(a,a+n,b+n,a,b+n,b);
    }
    for(let j=1;j+1<n;j++)idx.push(0,j,j+1,3*n,3*n+j+1,3*n+j);
    g.mesh(mat,v,idx);
  }

  // Two circular races with true external belt tangents in the machine XY plane.
  function beltLoop(a,b,ra,rb) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dist=Math.hypot(dx,dy),heading=Math.atan2(dy,dx);
    const tangent=Math.acos((ra-rb)/dist), top=heading+tangent, lower=heading-tangent;
    const point=(c,r,theta)=>[c[0]+r*Math.cos(theta),c[1]+r*Math.sin(theta)];
    const p=[point(a,ra,top),point(b,rb,top)];
    const arc=(center,r,start,end,n)=>{
      for(let i=1;i<=n;i++)p.push(point(center,r,start+(end-start)*i/n));
    };
    arc(b,rb,top,lower,14);
    p.push(point(a,ra,lower));
    arc(a,ra,lower,top-tau,19);
    const lengths=[0];
    for(let i=1;i<p.length;i++)lengths.push(lengths[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
    const length=lengths[lengths.length-1];
    const at=distance=>{
      let n=(distance%length+length)%length, j=1;
      while(j<lengths.length-1&&lengths[j]<n)j++;
      const u=(n-lengths[j-1])/(lengths[j]-lengths[j-1]);
      const vx=p[j][0]-p[j-1][0], vy=p[j][1]-p[j-1][1];
      return {x:p[j-1][0]+u*vx,y:p[j-1][1]+u*vy,rz:Math.atan2(vy,vx)};
    };
    return {points:p,length,at};
  }
  function beltBody(g,loop,z,depth) {
    const v=[],idx=[];
    const p=loop.points;
    for(let i=0;i<p.length;i++){
      const previous=p[i===0?p.length-2:i-1], next=p[i===p.length-1?1:i+1];
      const dx=next[0]-previous[0],dy=next[1]-previous[1],len=Math.hypot(dx,dy);
      const nx=-dy/len*.0035,ny=dx/len*.0035,xx=p[i][0],yy=p[i][1];
      v.push([xx-nx,yy-ny,z-depth/2],[xx+nx,yy+ny,z-depth/2],
        [xx+nx,yy+ny,z+depth/2],[xx-nx,yy-ny,z+depth/2]);
      if(i)for(let j=0;j<4;j++){
        const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4;
        idx.push(a,b,b+4,a,b+4,a+4);
      }
    }
    g.mesh('beltLeather',v,idx);
  }
  function spokedWheel(g,r,spokes,wide,mat) {
    const fly=mat==='iron',rr=fly?r*.096:r*.081;
    if(fly){
      const rim=[[r-rr,-wide*.38],[r+.013,-wide*.38],[r+.027,-wide*.26],
        [r+.027,wide*.24],[r+.016,wide*.36],[r-rr,wide*.36],[r-rr-.005,wide*.24],
        [r-rr-.005,-wide*.25],[r-rr,-wide*.38]];
      turned(g,'castIron',rim,0,tau,36);
      // The only exposed bright ring is the narrow turned working edge.
      turned(g,'steel',[[r+.027,wide*.20],[r+.027,wide*.24],[r+.017,wide*.35]],0,tau,36);
    } else {
      g.torus(mat,0,0,0,r,rr,'z');
    }
    for(let i=0;i<spokes;i++) {
      const angle=i*tau/spokes;
      g.group({rz:angle},()=>{
        // A splayed section at the hub is cast with the slightly curved arm.
        extrusion(g,fly?'castIron':mat,[
          [.049,-r*.10],[r*.40,-r*.048],[r*.70,r*.004],[r*.965,-r*.041],
          [r*.965,r*.026],[r*.705,r*.098],[r*.405,r*.071],[.046,r*.099]
        ],-wide*.14,wide*.14);
        if(i===0)line(g,'sill',[r*.69,r*.058,wide*.16],[r*.76,r*.054,wide*.16],.009,5);
      });
    }
    axle(g,'castIron',0,0,0,fly?.093:.064,wide*.98,18);
    axle(g,'steel',0,0,wide*.56,fly?.047:.039,.033,10);
    axle(g,'dark',0,0,wide*.77,fly?.031:.026,.023,6);
    if(fly)g.ball('castIron',-.041,-r*.839,-wide*.03,.065,.041,.029,9);
  }

  function generator(s,x,y,z,ry=0,scale=1,on=v=>v.power) {
    const mount=mounting(s,x,y,z,ry,scale);
    const wheel=[-.48,.87], dynamo=[.57,.88], beltZ=.473;
    const loop=beltLoop(wheel,dynamo,.412,.187);
    const rotation=continuousPhase(on,4.5);
    mount.fixed(g=>{
      g.bevel('stone',0,.094,0,2.24,.188,1.39,.027);
      // Compression-stage cooling fins, a sight-feed lubricator and supply line.
      for(let i=0;i<8;i++){
        const h=.83+i*.061,rad=.272-(h-.83)*.053;
        g.cyl('castIron',-.46,h,-.268,rad+.012,rad+.008,.023,22);
      }
      tube(g,'copper',cubic([-.24,1.15,-.25],[.018,1.15,-.25],[.074,1.19,-.21],[.074,1.33,-.21],11),.018,9);
      g.cyl('brass',.074,1.325,-.21,.039,.054,.052,12);
      g.cyl('glass',.074,1.419,-.21,.046,.046,.146,14);
      for(const h of [1.36,1.493])g.cyl('brass',.074,h,-.21,.055,.055,.021,14);
      g.cyl('steel',.074,1.516,-.21,.024,.024,.036,6);
      for(const t of [-1,1])g.cyl('brass',.074+t*.046,1.426,-.21,.005,.005,.125,6);
      roundedCasting(g,'castIron',0,.223,.006,2.11,.095,1.27,.066);
      for(const xx of [-.71,.71]){
        roundedCasting(g,'iron',xx,.304,.014,.35,.115,1.11,.039);
        for(const zz of [-.45,.48])g.cyl('steel',xx,.381,zz,.040,.040,.037,6);
      }
      for(const xx of [-.48,.57]) {
        g.group({x:xx},()=>{
          for(const zz of [-.247,.25]){
            extrusion(g,'castIron',[[-.216,.34],[.216,.34],[.170,.419],[.102,.749],
              [.077,.832],[-.073,.832],[-.105,.751],[-.178,.421]],zz-.051,zz+.051);
            roundedCasting(g,'castIron',0,.808,zz,.294,.087,.169,.037);
            axle(g,'castIron',0,.876,zz,.096,.143,16);
            for(const side of [-1,1])g.cyl('steel',side*.108,.864,zz,.020,.020,.026,6);
          }
        });
        axle(g,'steel',xx,.87,.030,.060,.811,16);
        axle(g,'copper',xx,.87,.325,.079,.042,14);
      }
      // Vintage dynamo: finned cylinder, junction cover and vented service hatch.
      axle(g,'machinePaint',.57,.88,-.10,.396,.78,26);
      axle(g,'iron',.57,.88,-.51,.36,.088,18);
      for(let i=0;i<14;i++){
        const angle=i/14*tau,xx=.57+.398*Math.cos(angle),yy=.88+.398*Math.sin(angle);
        line(g,'slate',[xx,yy,-.43],[xx,yy,.21],.026,6);
      }
      roundedCasting(g,'machinePaint',.56,1.298,-.085,.61,.17,.46,.049);
      roundedCasting(g,'castIron',.56,1.393,-.085,.62,.033,.47,.043);
      for(const xx of [.326,.794])for(const zz of [-.24,.071])g.cyl('steel',xx,1.416,zz,.019,.018,.017,6);
      g.box('iron',.54,.83,.295,.55,.46,.10);
      plate(g,'faceGrille',.54,.83,.347,.50,.397);
      for(const xx of [.29,.79])for(const yy of [.62,1.03])axle(g,'steel',xx,yy,.346,.013,.013,6);
      // Older compression cylinder on the opposite side.
      roundedCasting(g,'castIron',-.46,.632,-.264,.448,.238,.474,.053);
      g.cyl('castIron',-.46,.753,-.268,.274,.265,.051,18);
      g.cyl('machinePaint',-.46,1.035,-.268,.27,.244,.58,18);
      g.cyl('castIron',-.46,1.348,-.268,.267,.268,.048,17);
      g.cyl('machinePaint',-.46,1.391,-.268,.256,.205,.042,18);
      for(const xx of [-.66,-.26])for(const zz of [-.41,-.13])g.cyl('dark',xx,1.378,zz,.029,.029,.068,6);
      // Short copper manifold with a flanged union, visible behind the flywheel.
      tube(g,'copper',cubic([-.46,1.38,-.27],[-.46,1.62,-.27],[-.27,1.59,-.30],[-.11,1.59,-.30],8),.058,9);
      tube(g,'copper',cubic([-.11,1.59,-.30],[.21,1.59,-.30],[.28,1.53,-.30],[.28,1.34,-.30],8),.058,9);
      line(g,'brass',[-.16,1.59,-.30],[-.10,1.59,-.30],.077,8);
      g.bevel('castIron',.81,1.50,-.20,.281,.28,.078,.018);
      g.torus('brass',.81,1.50,-.15,.113,.009,'z');
      for(const xx of [.695,.925])for(const yy of [1.388,1.613])axle(g,'steel',xx,yy,-.154,.007,.016,6);
      g.bevel('castIron',.541,1.299,.15,.41,.134,.026,.008);
      plate(g,'facePlate',.541,1.299,.165,.385,.114);
      plate(g,'faceGauge',.81,1.50,-.157,.249,.249);
      line(g,'brass',[.81,1.31,-.22],[.81,1.44,-.22],.035,7);
      // A small specimen in a bolted rack. Its real rubber hose terminates at the feed port.
      g.box('castIron',-1.086,.70,.470,.274,.061,.317);
      line(g,'castIron',[-1.09,.68,.49],[-.91,.347,.13],.028,7);
      g.group({x:-1.084,y:.735,z:.469,s:1.38},()=>window.PortProps.bottle(g));
      g.torus('steel',-1.084,.837,.469,.115,.006,'y');
      g.cyl('copper',-1.084,1.211,.469,.025,.019,.055,9);
      const bend=cubic([-1.084,1.234,.469],[-1.084,1.53,.473],[-.88,1.53,.319],[-.70,1.42,.159],10);
      const end=cubic([-.70,1.42,.159],[-.59,1.33,.060],[-.435,1.31,.039],[-.43,1.368,-.078],9);
      tube(g,'bakelite',bend,.0125,8);tube(g,'bakelite',end,.0125,8);
      line(g,'copper',[-.43,1.36,-.063],[-.43,1.378,-.095],.024,8);
      g.box('copper',-.05,.297,.606,.196,.058,.013);
      for(const px of [-.129,.029])axle(g,'dark',px,.297,.617,.006,.006,6);
      beltBody(g,loop,beltZ,.076);
    });
    mount.moving([wheel[0],wheel[1],.548],(v,t)=>({rz:rotation(v,t)}),g=>{
      spokedWheel(g,.446,7,.12,'machinePaint');
      g.torus('steel',0,0,.059,.424,.009,'z');
      for(let i=0;i<7;i++){
        const a=tau*i/7;
        axle(g,'brass',.409*Math.sin(a),.409*Math.cos(a),.064,.014,.014,6);
      }
      axle(g,'castIron',0,0,.072,.092,.035,14);
      axle(g,'steel',0,0,.102,.052,.042,6);
      turned(g,'steel',[[.350,-.120],[.404,-.120],[.407,-.112],[.409,-.075],
        [.407,-.036],[.404,-.030],[.350,-.030]],0,tau,36);
    });
    mount.moving([dynamo[0],dynamo[1],beltZ],(v,t)=>({rz:rotation(v,t)*.412/.187}),g=>{
      axle(g,'castIron',0,0,0,.151,.105,24);
      turned(g,'steel',[[.142,-.053],[.179,-.053],[.184,-.040],[.185,0],
        [.184,.040],[.179,.053],[.142,.053]],0,tau,28);
      axle(g,'steel',0,0,.066,.047,.050,8);
      for(let i=0;i<3;i++) {
        const angle=i*tau/3;
        axle(g,i?'dark':'copper',.104*Math.cos(angle),.104*Math.sin(angle),.055,.020,.009,7);
      }
    });
    // Only the belt's seams travel; the undeflected rubber loop keeps a fixed shape.
    for(const offset of [0,loop.length*.54]){
      mount.moving([0,0,beltZ],(v,t)=>loop.at(offset-rotation(v,t)*.412),g=>{
        g.box('beltLeather',0,0,0,.046,.009,.080);
        for(const zz of [-.022,0,.022])g.box('steel',0,.0044,zz,.023,.003,.0025);
      });
    }
  }

  function valve(s,x,y,z,ry=0,scale=1,turn=()=>0) {
    const mount=mounting(s,x,y,z,ry,scale), center=[0,.67,.263];
    mount.fixed(g=>{
      g.bevel('iron',0,.062,0,.50,.124,.39,.014);
      for(const y of [.168,.486])g.cyl('castIron',0,y,0,.123,.123,.039,16);
      axle(g,'brass',0,.67,.183,.092,.025,12);
      for(let i=0;i<7;i++)axle(g,'steel',0,.67,.185+i*.009,.053,.004,12);
      for(const xx of [-.16,.16])for(const zz of [-.125,.125])g.cyl('dark',xx,.135,zz,.029,.029,.028,6);
      g.cyl('iron',0,.349,0,.106,.078,.435,10);
      g.cyl('castIron',0,.548,0,.111,.111,.045,12);
      g.ball('iron',0,.656,.027,.127,.129,.128,11);
      axle(g,'steel',0,.67,.156,.048,.155,12);
      axle(g,'dark',0,.67,.240,.065,.069,8);
    });
    mount.moving(center,(v,t)=>({rz:-bound(turn(v,t))*tau*1.36}),g=>{
      spokedWheel(g,.294,5,.07,'red');
      // The cranked handle sticks out towards the camera.
      axle(g,'steel',.224,.176,.055,.019,.119,8);
      axle(g,'brass',.224,.176,.10,.035,.023,12);
      axle(g,'bakelite',.224,.176,.162,.033,.115,14);
      g.ball('bakelite',.224,.176,.211,.035,.035,.032,12);
      for(let i=0;i<6;i++)axle(g,'dark',.224,.176,.123+i*.013,.035,.005,14);
    });
  }

  function selector(s,x,y,z,ry=0,scale=1,amount=v=>v.selector) {
    const mount=mounting(s,x,y,z,ry,scale),pivot=[0,.66,.09],stop=.61;
    mount.fixed(g=>{
      // Three flanged ports meet in a plug-valve body bolted to a baseplate.
      roundedCasting(g,'castIron',0,.042,0,.66,.084,.43,.060);
      for(const xx of [-.245,.245])for(const zz of [-.145,.145]){
        g.cyl('dark',xx,.088,zz,.028,.028,.010,10);
        g.cyl('steel',xx,.101,zz,.023,.022,.022,6);
      }
      g.cyl('castIron',0,.21,-.026,.147,.165,.25,16);
      g.ball('machinePaint',0,.330,-.026,.222,.169,.162,16);
      for(const side of [-1,1]){
        line(g,'castIron',[side*.110,.317,-.026],[side*.357,.317,-.026],.092,14);
        line(g,'iron',[side*.293,.317,-.026],[side*.334,.317,-.026],.137,16);
        line(g,'dark',[side*.354,.317,-.026],[side*.365,.317,-.026],.083,14);
        for(let j=0;j<4;j++){
          const a=(j+.5)*Math.PI/2,yy=.317+Math.cos(a)*.109,zz=-.026+Math.sin(a)*.109;
          line(g,'steel',[side*.329,yy,zz],[side*.345,yy,zz],.013,6);
        }
      }
      axle(g,'castIron',0,.315,-.192,.092,.145,16);
      axle(g,'iron',0,.315,-.250,.133,.033,16);
      // The lower coupling drives a spindle inside its housing; cheeks take the lever load.
      g.cyl('iron',0,.438,-.030,.152,.112,.119,16);
      extrusion(g,'castIron',[[-.167,.401],[.167,.401],[.127,.663],[.076,.736],[-.079,.736],[-.129,.665]],-.107,.014);
      axle(g,'steel',0,pivot[1],.018,.079,.102,16);
      axle(g,'copper',0,pivot[1],.066,.066,.024,16);
      const left=Math.PI/2-stop-.075,right=Math.PI/2+stop+.075;
      g.group({y:pivot[1]},()=>{
        // Notches for the spring catch and an engraved brass arc.
        turned(g,'brass',[[.313,.147],[.363,.147],[.363,.151],[.313,.151],[.313,.147]],left,right,32);
        for(let i=-8;i<=8;i++){
          g.group({rz:stop*i/8},()=>{
            const major=i%4===0;
            g.box('dark',0,.345,.152,major?.007:.004,major?.034:.016,.003);
            g.bevel('steel',0,.377,.139,.013,.018,.017,.002);
          });
        }
        // A pair of quadrant guides has real space between its cheeks for the forged lever.
        for(const zz of [.044,.137]){
          const arc=[[.292,zz-.010],[.370,zz-.010],[.375,zz-.005],
            [.375,zz+.005],[.370,zz+.010],[.292,zz+.010],[.292,zz-.010]];
          turned(g,'machinePaint',arc,left,right,22);
        }
        for(const side of [-1,1]){
          const a=Math.PI/2+side*(stop+.067);
          const xx=Math.cos(a)*.331,yy=Math.sin(a)*.331;
          axle(g,'steel',xx,yy,.093,.021,.135,8);
          axle(g,'dark',xx,yy,.158,.023,.017,6);
          line(g,'castIron',[side*.083,-.017,-.035],[xx,yy,.044],.032,8);
        }
      });
      // Raised outlet markings can still be read across the room when the paint fades.
      for(const side of [-1,1]){
        const xx=side*.251,yy=.956;
        g.box('castIron',xx,yy,.147,.145,.089,.013);
        g.box('porcelain',xx,yy,.159,.128,.074,.012);
        const marks=side<0?[0]:[-.013,.013];
        for(const dx of marks)g.box('dark',xx+dx,yy,.167,.008,.047,.003);
        for(const dx of [-.050,.050])axle(g,'steel',xx+dx,yy,.167,.005,.005,6);
      }
    });
    mount.moving(pivot,(v,t)=>({rz:stop*(1-2*bound(amount(v,t)))}),g=>{
      extrusion(g,'steel',[[-.048,-.034],[.048,-.034],[.042,.115],[.030,.447],
        [.021,.555],[-.021,.555],[-.032,.443],[-.040,.132]],-.020,.020);
      axle(g,'castIron',0,0,.002,.071,.064,16);
      axle(g,'steel',0,0,.048,.039,.034,6);
      // Finger latch and a wood grip polished by use. Its narrow retaining ferrule is functional.
      tube(g,'steel',[[.013,.20,.022],[.052,.399,.020],[.055,.539,.024],[.023,.558,.026]],.009,6);
      g.bevel('brass',.056,.476,.022,.018,.119,.026,.005);
      g.cyl('brass',0,.51,.005,.034,.042,.046,14);
      const grip=[[.53,.042],[.548,.05],[.565,.045],[.604,.041],[.647,.048],[.669,.048],[.694,.034]];
      for(let j=1;j<grip.length;j++){
        const [a,r]=grip[j-1],[b,t]=grip[j];
        g.cyl('oak',0,(a+b)*.5,.005,r,t,b-a,18);
      }
      for(const h of [.549,.658])g.torus('brass',0,h,.005,.048,.003,'y');
      g.cyl('brass',0,.697,.005,.034,.029,.011,16);
      g.ball('bakelite',0,.706,.005,.026,.018,.026,12);
      // Readable even from the far side of the tank.
      g.bevel('red',0,.252,.029,.049,.135,.012,.004);
      extrusion(g,'porcelain',[[-.025,.294],[.025,.294],[0,.352]],.066,.072);
      axle(g,'steel',0,.298,.047,.009,.044,6);
    });
  }

  function teletype(s,x,y,z,ry=0,scale=1,print=v=>v.hallPower) {
    const mount=mounting(s,x,y,z,ry,scale);
    // Cap the travel speed even if the story delivers an entire letter at once.
    let current,previous;
    const progress=(v,t)=>{
      const requested=Math.max(0, Number(print(v,t))||0);
      if(current===undefined) current=requested;
      else {
        const dt=Math.min(.15,Math.max(0,t-previous)),gap=requested-current;
        current += Math.sign(gap)*Math.min(Math.abs(gap),dt*.54);
      }
      previous=t;
      return current;
    };
    // Three keys have live mechanical plungers. The other caps share one static batch.
    const liveKeys=[];
    function cap(g){
      g.cyl('steel',0,-.003,0,.020,.022,.004,12);
      g.cyl('bakelite',0,.001,0,.022,.020,.006,14);
      g.box('paper',0,.005,0,.007,.0015,.0023);
    }
    mount.fixed(g=>{
      for(const xx of [-.28,.28])for(const zz of [-.24,.24])
        g.cyl('bakelite',xx,.018,zz,.036,.038,.036,10);
      roundedCasting(g,'castIron',0,.062,0,.739,.065,.670,.055);
      roundedCasting(g,'iron',0,.128,-.023,.706,.101,.640,.057);
      roundedCasting(g,'machinePaint',0,.229,-.222,.676,.215,.277,.048);
      g.box('dark',0,.329,-.148,.61,.017,.087);
      for(const side of [-1,1]){
        roundedCasting(g,'castIron',side*.314,.264,-.112,.064,.224,.263,.023);
        roundedCasting(g,'bakelite',side*.330,.146,.095,.042,.100,.393,.017);
        // Ribbon spools and a narrow dark cloth ribbon passing through the type guide.
        line(g,'castIron',[side*.260,.301,-.016],[side*.260,.333,-.016],.063,14);
        g.cyl('bakelite',side*.260,.331,-.016,.059,.059,.009,14);
        g.cyl('steel',side*.260,.339,-.016,.016,.013,.008,7);
        line(g,'cloth',[side*.211,.321,-.014],[side*.026,.324,-.089],.006,5);
      }
      g.group({y:.181,z:.112,rx:.25},()=>roundedCasting(g,'castIron',0,0,0,.658,.050,.353,.026));
      g.box('bakelite',0,.181,.294,.519,.024,.030);
      // The legends are protected under dark keytops; only thin steel rims are exposed.
      for(let row=0;row<3;row++){
        const count=[10,9,8][row];
        for(let i=0;i<count;i++){
          const xx=(i-(count-1)/2)*.057,zz=.039+row*.073,yy=.238-row*.016;
          g.cyl('steel',xx,yy-.014,zz,.009,.010,.023,7);
          if(i===[2,6,3][row])liveKeys.push([xx,yy,zz]);
          else g.group({x:xx,y:yy,z:zz},()=>cap(g));
        }
      }
      roundedCasting(g,'bakelite',0,.190,.260,.306,.019,.031,.010);
      line(g,'steel',[-.316,.352,-.092],[.316,.352,-.092],.010,9);
      line(g,'bakelite',[-.283,.319,-.141],[.283,.319,-.141],.042,16);
      line(g,'steel',[-.35,.368,-.257],[.35,.368,-.257],.012,9);
      line(g,'paper',[-.264,.370,-.257],[.264,.370,-.257],.071,20);
      for(const xx of [-.282,.282]){
        line(g,'bakelite',[xx-.011,.370,-.257],[xx+.011,.370,-.257],.071,14);
        line(g,'steel',[xx-.014,.370,-.257],[xx+.014,.370,-.257],.017,10);
      }
      // Return lever sits outside the type basket so the paper can feed behind it.
      tube(g,'steel',[[-.327,.337,-.146],[-.369,.361,-.124],[-.399,.393,.018],[-.395,.387,.074]],.011,6);
      g.ball('bakelite',-.395,.389,.082,.019,.015,.033,9);
      for(const xx of [-.239,.239]){
        line(g,'steel',[xx,.348,-.13],[xx,.505,-.27],.006,5);
        line(g,'steel',[xx,.501,-.27],[xx,.49,-.323],.006,5);
      }
      g.box('copper',-.238,.287,-.015,.100,.036,.009);
      for(const xx of [-.273,-.203])axle(g,'steel',xx,.286,-.007,.004,.004,6);
      for(let i=0;i<7;i++)g.box('dark',.120+i*.022,.292,-.014,.006,.025,.004);
    });
    liveKeys.forEach((key,index)=>mount.moving(key,(v,t)=>{
      const p=progress(v,t),writing=Math.abs(p-Math.round(p))>.003;
      const tap=Math.max(0,Math.sin(p*tau*(6+index)+index*1.7));
      return {y:writing?-.008*tap*tap:0};
    },cap));
    // Output sheet emerges in front of the paper guide; the housing hides its lower edge.
    mount.moving([0,.337,-.158],(v,t)=>{
      const p=Math.min(2,progress(v,t));
      return {y:p*.089,z:-p*.022,rx:-.23};
    },g=>{
      g.box('paper',0,-.029,0,.491,.262,.006);
      const random=(()=>{let n=71;return ()=>((n=Math.imul(n,16807)>>>0)/4294967296);})();
      for(let j=0;j<8;j++) {
        const yy=.075-j*.022;
        let xx=-.191;
        for(let i=0;i<(j===0?2:j===7?3:6);i++){
          const w=.015+random()*.034;
          plate(g,'cloth',xx+w/2,yy,.0042,w,.0026);
          // Broken ribbon strokes show through the thinnest parts of each line.
          plate(g,'cloth',xx+w*.30,yy+.0015,.0043,w*.43,.0012);
          xx+=w+.008;
        }
        for(const xx of [-.226,.226])g.box('dark',xx,yy,.0046,.0041,.0041,.0012);
      }
    });
    mount.moving([0,.345,-.084],(v,t)=>{
      const p=progress(v,t), travel=(p*5)%1;
      const fraction=travel<.80?travel/.80:(1-travel)/.20;
      return {x:-.181+.362*fraction};
    },g=>{
      roundedCasting(g,'steel',0,0,0,.072,.043,.060,.010);
      g.box('dark',0,.019,-.012,.046,.032,.029);
      for(const xx of [-.039,.039])g.box('iron',xx,-.022,.004,.015,.032,.049);
    });
  }

  function impeller(g) {
    for(let i=0;i<6;i++){
      // Twisted and swept, each blade exposes an edge and a broad metallic face.
      // Arc angles change along the radius; the leading edge tips towards the room.
      const a=i*tau/6, rows=[
        [.125,-.185,.20,.028,.074],[.27,-.05,.42,-.02,.086],
        [.45,.061,.58,-.057,.074],[.604,.22,.63,-.064,.035],[.649,.34,.59,-.044,.008]
      ];
      const verts=[],idx=[];
      for(const [r,lead,trail,za,zb] of rows) {
        for(let j=0;j<3;j++) {
          const t=j*.5,q=a+lead+(trail-lead)*t;
          verts.push([r*Math.cos(q),r*Math.sin(q),za+(zb-za)*t+Math.sin(t*Math.PI)*.018]);
        }
      }
      for(let k=0;k<rows.length-1;k++)for(let j=0;j<2;j++){
        const n=k*3+j;
        idx.push(n,n+3,n+4,n,n+4,n+1);
      }
      g.mesh(i===1?'copper':'slate',verts,idx);
      const leading=verts.filter((_,j)=>j%3===0);
      tube(g,i===1?'steel':'iron',leading,.006,5);
    }
    axle(g,'iron',0,0,.034,.153,.17,16);
    g.ball('iron',0,0,.103,.128,.128,.065,11);
    axle(g,'brass',0,0,.162,.040,.039,7);
  }
  function fan(s,x,y,z,ry=0,scale=1,on=v=>v.fan) {
    const mount=mounting(s,x,y,z,ry,scale), angle=continuousPhase(on,10);
    const aperture=(v,t)=>Math.max(bound(v.vent),bound(on(v,t)));
    mount.fixed(g=>{
      // A square-to-round duct collar; the aperture stays genuinely see-through.
      const vert=[],idx=[],n=40;
      for(let i=0;i<=n;i++){
        const a=i/n*tau,co=Math.cos(a),sn=Math.sin(a),edge=.783/Math.max(Math.abs(co),Math.abs(sn));
        vert.push([co*edge,sn*edge,.147],[co*.698,sn*.698,.147],[co*.682,sn*.682,-.43]);
        if(i){const k=(i-1)*3;idx.push(k,k+3,k+4,k,k+4,k+1,k+1,k+4,k+5,k+1,k+5,k+2);}
      }
      g.mesh('iron',vert,idx);
      g.torus('steel',0,0,.154,.704,.008,'z');
      g.torus('iron',0,0,-.427,.688,.026,'z');
      for(const side of [-1,1]){
        g.box('iron',0,side*.779,-.16,1.58,.054,.64);
        g.box('iron',side*.779,0,-.16,.054,1.59,.64);
        for(const other of [-1,1])axle(g,'steel',side*.722,other*.721,.171,.024,.024,6);
      }
      // Stationary protective hoops and radial stays, visibly in front of the moving rotor.
      for(const r of [.26,.45,.64])g.torus('dark',0,0,.218,r,.010,'z');
      for(let i=0;i<4;i++) {
        const a=Math.PI*.25+i*Math.PI*.5;
        line(g,'dark',[.118*Math.cos(a),.118*Math.sin(a),.22],[.684*Math.cos(a),.684*Math.sin(a),.20],.014,6);
      }
      axle(g,'dark',0,0,.213,.105,.021,12);
      for(let i=0;i<3;i++){
        const a=i*tau/3+.16;
        line(g,'iron',[0,0,-.20],[.683*Math.cos(a),.683*Math.sin(a),-.258],.029,7);
      }
      axle(g,'dark',0,0,-.158,.146,.234,12);
    });
    mount.moving([0,0,0],(v,t)=>({rz:-angle(v,t)}),impeller);
    // Back-draft louvers are closed when idle and pivot around their upper edges.
    // The opening remains latched when the auxiliary circuit is switched back.
    for(let j=0;j<5;j++){
      const yy=-.53+j*.248, length=2*Math.sqrt(Math.max(.06,.70*.70-yy*yy));
      mount.moving([0,yy+.101,-.365],(v,t)=>({rx:aperture(v,t)*1.27}),g=>{
        g.box('iron',0,-.123,0,length,.255,.027);
        line(g,'steel',[-length*.49,0,.010],[length*.49,0,.010],.006,6);
      });
    }
  }

  function shards(s,x,y,z,w,h,variant=0) {
    // Retain chips in the putty all the way around the frame, leaving the centre open.
    const staticG=s.static||s;
    const pane=s.static?(s.panes||(s.panes=new window.V3.Geometry())):staticG;
    const flipX=(variant&1)!==0,flipY=(variant&2)!==0;
    const uv=p=>[flipX?1-p[0]:p[0],flipY?1-p[1]:p[1]];
    const point=p=>{const q=uv(p);return [x+(q[0]-.5)*w,y+q[1]*h,z];};
    const sectors=[
      [[0,0],[.37,0],[.267,.091],[.215,.057],[.171,.222],[.113,.169],[.052,.265],[0,.43]],
      [[1,0],[1,.24],[.90,.145],[.858,.192],[.847,.086],[.72,.022],[.66,0]],
      [[1,1],[.59,1],[.686,.91],[.672,.849],[.766,.890],[.817,.594],[.884,.799],[1,.681]],
      [[0,1],[0,.82],[.075,.868],[.107,.792],[.145,.914],[.29,.973],[.36,1]]
    ];
    const radius=Math.max(.003,Math.min(w,h)*.0035);
    for(const [sectorIndex,poly] of sectors.entries()){
      for(let i=1;i+1<poly.length;i++){
        const p0=point(poly[0]),p1=point(poly[i]),p2=point(poly[i+1]);
        pane.quad('glass',p0,p1,p2,p2,[uv(poly[0]),uv(poly[i]),uv(poly[i+1]),uv(poly[i+1])]);
      }
      for(let j=2;j<poly.length;j++){
        const a=point(poly[j-1]),b=point(poly[j]);
        a[2]+=.003;b[2]+=.003;
        line(staticG,(j+sectorIndex)%3===0?'chalk':'glass',a,b,radius*(j%2?.73:1.0),5);
      }
    }
    // Hairline fissures terminate at the missing edge. No geometry spans the open centre.
    for(const fracture of [
      [[.003,.073],[.075,.101],[.094,.124],[.153,.123],[.171,.222]],
      [[.973,.955],[.910,.908],[.894,.845],[.850,.828],[.817,.594]],
      [[.047,.996],[.069,.944],[.099,.922],[.107,.792]]
    ]){
      tube(staticG,'glass',fracture.map(p=>{const a=point(p);a[2]+=.005;return a;}),radius*.48,4);
    }
  }

  window.InletMachines=Object.freeze({generator,valve,selector,teletype,fan,shards});
})();
