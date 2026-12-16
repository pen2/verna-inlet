/* Original harbour models. Local coordinates are in metres; +Z is the front. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const halves = [-1, 1];
  const at = (g, transform, draw) => g.group(transform, draw);
  const rod = (g, mat, a, b, r = .018, n = 7) => g.beam(mat, a, b, r, n);

  // Rows trace the profile, proceeding from stern to bow or bottom to top.
  function shell(g, material, rows, reverse = false, closed = true) {
    const vertices = rows.flat(), indices = [], n = rows[0].length;
    for (let i = 0; i < rows.length - 1; ++i) {
      for (let j = 0; j < (closed ? n : n - 1); ++j) {
        const a = i * n + j, b = i * n + (j + 1) % n;
        indices.push(a, b, b + n, a, b + n, a + n);
      }
    }
    if (reverse) indices.reverse();
    g.mesh(material, vertices, indices);
  }
  function face(g, mat, pts, flip = false) {
    const indices = [];
    for (let k = 1; k + 1 < pts.length; ++k)
      indices.push(0, flip ? k + 1 : k, flip ? k : k + 1);
    g.mesh(mat, pts, indices);
  }
  function disc(g, material, x, y, z, radius, depth, axis = 'z', n = 16) {
    const t = {x,y,z};
    if (axis === 'z') t.rx = Math.PI / 2;
    if (axis === 'x') t.rz = Math.PI / 2;
    at(g, t, () => g.cyl(material, 0,0,0,radius,radius,depth,n));
  }
  function chain(g, mat, points, thickness = .02, resolution = 6) {
    for (let i=1; i<points.length; ++i)
      rod(g,mat,points[i-1],points[i],thickness,resolution);
  }
  function seeded(seed) {
    return () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; };
  }
  function gauge(g, x, y, z, r, needle=.47,unit='bar') {
    if(unit==='bar'){
      g.box('castIron',x,y,z,r*1.96,r*1.96,r*.28);
      const k=r*.96,front=z+r*.17;
      g.quad('faceGauge',[x-k,y-k,front],[x+k,y-k,front],[x+k,y+k,front],[x-k,y+k,front]);
      return;
    }
    // Period switchboard ammeter/voltmeter. The lower pivot and graduated arc
    // distinguish these electrical meters from the circular fluid-pressure gauge.
    g.box('castIron',x,y,z,r*2.10,r*1.93,r*.32);
    g.box('bakelite',x,y,z+r*.16,r*1.91,r*1.71,r*.105);
    const face=z+r*.237,base=y-r*.39;
    g.box('paper',x,y,face,r*1.71,r*1.49,r*.045);
    const ink=face+r*.038;
    for(let tick=-4;tick<=4;tick++){
      const a=tick*.206,inner=tick%2?.89:.80,outer=.98;
      rod(g,'dark',[x+r*inner*Math.sin(a),base+r*inner*Math.cos(a),ink],
        [x+r*outer*Math.sin(a),base+r*outer*Math.cos(a),ink],r*.011,4);
    }
    rod(g,'dark',[x,base,ink+r*.013],[x+r*.84*Math.sin(needle),base+r*.84*Math.cos(needle),ink+r*.013],r*.015,5);
    disc(g,'dark',x,base,ink+r*.020,r*.057,r*.022, 'z',8);
    const pts=unit==='A'?[[-.102,-.56],[0,-.36],[.102,-.56]]:[[-.102,-.36],[0,-.56],[.102,-.36]];
    chain(g,'dark',pts.map(([xx,yy])=>[x+r*(xx-.46),y+r*yy,ink]),r*.013,4);
    if(unit==='A')rod(g,'dark',[x-r*.51,y-r*.49,ink],[x-r*.41,y-r*.49,ink],r*.010,4);
  }

  function boat(g) {
    // Five-chine clinker hull with a round-chested bow and a raised heel.
    const stations = [
      [-3.02,.69,.30,1.00],[-2.80,.92,.15,1.02],[-2.17,1.10,.060,.99],
      [-1.32,1.23,.025,.95],[-.35,1.29,.018,.93],[.62,1.24,.055,.95],
      [1.40,1.08,.11,1.01],[2.04,.82,.21,1.09],[2.55,.48,.40,1.17],
      [2.89,.20,.64,1.23],[3.08,.037,.91,1.28]
    ];
    const strakes = [
      [0,.02], [.10,.29], [.23,.54], [.39,.73], [.54,.84], [.69,.92], [.84,.97], [1,1]
    ];
    const pt = (s, side, point, outset = 0) =>
      [side * (s[1] * point[1] + outset), s[2] + (s[3]-s[2])*point[0], s[0]];
    for (let k=0; k<strakes.length-1; ++k) {
      const m = k <= 2 ? 'tar' : k === 3 ? 'red' : 'boathull';
      for (const side of halves) {
        const rows = stations.map(s => [pt(s,side,strakes[k+1]),pt(s,side,strakes[k])]);
        shell(g,m,rows,side===1,false);
        if(k===4 || k===6) {
          chain(g,k===6?'timber':'iron', stations.map(s=>pt(s,side,strakes[k+1],.005)),k===6?.032:.013,5);
        }
      }
    }
    for (const i of [0,stations.length-1]) {
      const s = stations[i], profile = [...strakes].reverse().map(p=>pt(s,-1,p)).concat(strakes.map(p=>pt(s,1,p)));
      face(g,i===0?'boathull':'tar',profile,i===0);
    }
    for (let k=1; k<stations.length; ++k) {
      const a=stations[k-1], b=stations[k];
      face(g,'timber',[[a[1],a[3]-.015,a[0]],[-a[1],a[3]-.015,a[0]],
                       [-b[1],b[3]-.015,b[0]],[b[1],b[3]-.015,b[0]]]);
    }
    // Wheelhouse: cambered roof, curved brow and slightly raked windshield.
    const roofRing = (w, z0, z1, y) => [
      [-w+.14,y,z0],[-w,y,z0+.15],[-w,y,z1-.21],[-w+.18,y,z1],
      [w-.18,y,z1],[w,y,z1-.21],[w,y,z0+.15],[w-.14,y,z0]
    ];
    const base=roofRing(.86,-1.02,1.01,1.02), sill=roofRing(.84,-1.02,.94,1.48);
    shell(g,'boathull',[base,sill]);
    face(g,'timber',sill);
    const glass0=roofRing(.79,-1.00,.90,1.50), glass1=roofRing(.72,-.90,.77,2.08);
    shell(g,'glass',[glass0,glass1]);
    // Glazing beads, caulk and retaining clips on the wheelhouse.
    for(const loop of [glass0,glass1]){
      for(let i=0;i<loop.length;i++)rod(g,'oak',loop[i],loop[(i+1)%loop.length],.034,8);
    }
    for(const side of halves){
      for(const z of [-.65,-.32,.31,.55]){
        rod(g,'steel',[side*.803,1.509,z],[side*.723,2.067,z+.024],.011,8);
      }
      for(const z of [-.6,.38])for(let j=0;j<8;j++){
        const a=Math.PI*j*.25;
        g.ball('steel',side*.871,1.25+.090*Math.cos(a),z+.090*Math.sin(a),.006,.006,.006,6);
      }
      for(const y of [1.064,1.18,1.301,1.425])
        g.box('oak',side*(.868-(y-1.064)*.045),y,-.087,.024,.014,1.52);
    }
    for(const z of [-.969,.857])for(const xx of [-.29,.29])
      rod(g,'oak',[xx,1.5,z<0?-1:.9],[xx,2.08,z<0?-.90:.77],.018,8);
    for(let i=0;i<glass0.length;++i) rod(g,'timber',glass0[i],glass1[i],.032,6);
    for (const side of halves) {
      rod(g,'timber',[side*.79,1.5,-.32],[side*.72,2.08,-.31],.035);
      rod(g,'timber',[side*.79,1.5,.31],[side*.72,2.08,.29],.033);
      chain(g,'timber',[[side*.85,1.45,-.85],[side*.85,1.45,.55],[side*.75,1.46,.87]],.018);
      for(const z of [-.6,.38]) at(g,{x:side*.85,y:1.25,z,ry:Math.PI/2*side},()=>{
        disc(g,'brass',0,0,0,.102,.035);
        disc(g,'glass',0,0,.023,.076,.012);
      });
      // Survey registration number painted on the flank.
      at(g,{x:side*1.083,y:.80,z:1.35,ry:Math.PI/2*side},()=>{
        const strokes=[
          [[-.17,-.045],[-.17,.045],[-.13,-.005],[-.09,.045],[-.09,-.045]],
          [[-.056,.004],[-.021,.004]],[[.005,.021],[.034,.044],[.034,-.047]],
          [[.066,.041],[.131,.041],[.091,-.047]]
        ];
        for(const line of strokes) chain(g,'paper',line.map(([x,y])=>[x,y,.017]),.005,4);
      });
    }
    rod(g,'timber',[0,1.48,.92],[0,2.09,.79],.040);
    rod(g,'dark',[.41,1.53,.895],[.18,1.77,.851],.009,5);
    const eave=roofRing(.87,-1.03,.90,2.075), rim=roofRing(.87,-1.03,.90,2.15);
    shell(g,'timber',[eave,rim]);
    const roof=roofRing(.70,-.90,.75,2.24);
    shell(g,'boathull',[rim,roof]); face(g,'boathull',roof);
    g.bevel('castIron',0,2.245,-.2,.63,.045,.68,.014);
    for(const t of [-1,1]){
      g.beam('steel',[t*.54,2.242,-.78],[t*.54,2.242,.59],.014,8);
      for(const z of [-.75,.54])g.cyl('brass',t*.54,2.22,z,.021,.016,.064,8);
      g.bevel('castIron',t*.168,2.305,-.486,.127,.012,.061,.004);
    }
    for(let i=0;i<5;i++)g.bevel('oak',.108*(i-2),2.282,-.20,.105,.037,.60,.004);
    rod(g,'brass',[-.49,2.17,-.41],[-.45,2.17,.54],.017,6);
    rod(g,'brass',[.49,2.17,-.41],[.45,2.17,.54],.017,6);
    // Funnel, aerial and lens on a short brass mast.
    g.cyl('tar',.53,2.42,-.50,.13,.12,.53,12);
    g.cyl('brass',.53,2.69,-.50,.155,.155,.055,12);
    g.cyl('dark',.53,2.72,-.50,.10,.10,.023,12);
    rod(g,'timber',[0,2.18,.47],[0,3.23,.43],.040,8);
    rod(g,'brass',[-.27,2.93,.45],[.27,2.93,.45],.023,8);
    g.cyl('glow',0,3.245,.43,.066,.065,.14,8);
    g.cyl('dark',0,3.33,.43,.086,.031,.05,8);
    for(const side of halves) {
      rod(g,'rope',[0,3.13,.44],[side*.83,1.42,.45],.008,4);
      const guard = [[side*.92,.99,1.29],[side*.73,1.09,1.85],[side*.44,1.16,2.45],[side*.12,1.25,2.83]];
      for(const p of guard) rod(g,'steel',p,[p[0],p[1]+.40,p[2]],.016);
      chain(g,'steel',guard.map(p=>[p[0],p[1]+.40,p[2]]),.015);
      for(const z of [-2.31,1.56]){
        const x=side*(z<0?.85:.83), h=z<0?1:1.05;
        g.box('dark',x,h+.02,z,.18,.04,.13);
        rod(g,'brass',[x,h+.05,z-.13],[x,h+.05,z+.13],.029,8);
      }
      // Two hanging fenders and their lashings.
      for(const z of [-1.57,.1]) {
        const xx=side*(z<0?1.23:1.31);
        rod(g,'rope',[xx-side*.07,.99,z+.07],[xx,.79,z],.012,5);
        g.ball('rope',xx,.655,z,.075,.18,.085,8);
      }
    }
    g.box('dark',0,.992,-1.90,1.05,.095,.92);
    for(let i=0;i<6;++i) g.box('timber',-.46+i*.18,1.054,-1.90,.164,.055,.88);
    rod(g,'brass',[-.18,1.10,-1.70],[.18,1.10,-1.70],.018);
    const coil=[];
    for(let i=0;i<=45;++i){
      const a=i/45*TAU*2.8, r=.085+.13*i/45;
      coil.push([-.47+Math.cos(a)*r,1.036+.01*i/45,-2.56+Math.sin(a)*r*.78]);
    }
    chain(g,'rope',coil,.014,5);
    // Rudder and stern flag post.
    g.box('iron',0,.28,-2.98,.08,.52,.32);
    rod(g,'timber',[.48,1.0,-2.68],[.48,1.95,-2.83],.023);
  }

  function generator(g) {
    g.box('stone',0,.105,0,2.12,.21,1.42);
    g.box('dark',0,.26,0,1.98,.12,1.26);
    for (const side of halves) {
      g.box('iron',side*.76,.36,0,.28,.16,1.14);
      for(const z of [-.46,.46]) g.cyl('steel',side*.78,.38,z,.038,.036,.044,6);
    }
    // Cast machine with a laminated frame, ribs and a brass serial plate.
    disc(g,'machinePaint',.27,.87,-.04,.425,.83,'x',24);
    for (let i=0;i<10;i++)
      disc(g,'dark',-.15+i*.096,.87,-.04,.443,.024,'x',20);
    for(const side of halves)
      disc(g,'iron',.27+side*.49,.87,-.04,.39,.14,'x',18);
    g.box('iron',.38,1.30,-.105,.62,.21,.51);
    g.box('castIron',.37,1.42,-.105,.54,.029,.43);
    g.box('iron',-.53,.65,.13,.20,.58,.29);
    rod(g,'dark',[-.43,.88,-.13],[-.43,.88,.53],.105,12);
    // The open wheel offers a distinctive silhouette even from across a room.
    g.torus('iron',-.48,.90,.49,.46,.066,'z');
    g.torus('steel',-.48,.90,.55,.467,.009,'z');
    for(let i=0;i<8;i++){
      const a=i/8*TAU;
      const bend=[-.48+.28*Math.cos(a+.12),.90+.28*Math.sin(a+.12),.49];
      chain(g,'iron',[[-.48+.075*Math.cos(a),.90+.075*Math.sin(a),.49],bend,
        [-.48+.44*Math.cos(a+.06),.90+.44*Math.sin(a+.06),.49]],.031,6);
    }
    disc(g,'steel',-.48,.90,.51,.084,.146);
    disc(g,'dark',-.48,.90,.616,.056,.045);
    chain(g,'copper',[[.69,.46,.38],[.79,.46,.40],[.86,.53,.40],[.86,1.11,.4],[.78,1.22,.4],[.61,1.22,.38]],.035,8);
    g.box('brass',.30,.78,.4,.25,.11,.025);
    g.quad('faceGrille',[.10,.64,.418],[.68,.64,.418],[.68,1.09,.418],[.10,1.09,.418]);
    for (const x of [.212,.381]) disc(g,'dark',x,.78,.42,.012,.01,'z',6);
    rod(g,'brass',[.45,1.36,-.13],[.45,1.56,-.13],.034,8);
    gauge(g,.45,1.61,-.12,.13,-.44);
    // Drip oiler and glass reservoir at the back of the machine.
    g.cyl('brass',-.56,1.07,-.34,.115,.115,.075,10);
    g.cyl('oil',-.56,1.19,-.34,.087,.086,.18,10);
    g.cyl('brass',-.56,1.305,-.34,.105,.074,.05,10);
  }

  function switchboard(g) {
    g.box('dark',0,.83,0,.90,1.63,.30);
    g.box('machinePaint',0,.85,.16,.83,1.47,.055);
    g.box('copper',0,1.49,.197,.258,.061,.013);
    for(const xx of [-.108,.108])disc(g,'steel',xx,1.49,.207,.006,.006,'z',6);
    for(const [x,w] of [[-.066,.033],[-.021,.029],[.028,.040],[.07,.023]])
      g.box('dark',x,1.488,.206,w,.004,.003);
    for(const yy of [.44,1.13])g.cyl('castIron',-.402,yy,.180,.019,.019,.138,9);
    g.box('bakelite',.394,.824,.202,.031,.107,.027);
    gauge(g,-.205,1.27,.207,.135,-.66,'A');
    gauge(g,.205,1.27,.207,.135,.59,'V');
    // Three individually protected porcelain fuses.
    for(let i=-1;i<=1;i++){
      const x=i*.215;
      g.box('dark',x,.91,.21,.155,.28,.06);
      g.cyl('porcelain',x,.91,.249,.041,.041,.18,9);
      for(const y of [.81,1.01]) g.cyl('brass',x,y,.249,.052,.052,.035,9);
    }
    g.box('bakelite',-.15,.55,.22,.18,.19,.050);
    disc(g,'iron',-.15,.56,.26,.06,.07);
    rod(g,'steel',[-.15,.56,.29],[-.14,.40,.42],.019);
    g.ball('dark',-.14,.39,.425,.049,.043,.050,8);
    for(const [y,m] of [[.60,'amber'],[.45,'glass']]) {
      disc(g,'bakelite',.22,y,.22,.045,.032);
      g.ball(m,.22,y,.25,.034,.034,.021,8);
    }
    for(const x of [-.33,.33]) for(const y of [.25,1.43]) disc(g,'steel',x,y,.20,.013,.012,'z',6);
    for(let i=-1;i<=1;i++) g.box('dark',i*.19,.19,.201,.14,.03,.018);
  }

  function valve(g) {
    g.box('dark',0,.065,0,.52,.13,.40);
    g.cyl('iron',0,.35,0,.086,.065,.51,9);
    disc(g,'iron',0,.64,.037,.12,.18);
    rod(g,'brass',[0,.65,.05],[0,.65,.265],.051,10);
    g.torus('red',0,.65,.26,.305,.033,'z');
    for(let i=0;i<6;i++){
      const a=i/6*TAU;
      rod(g,'red',[0,.65,.255],[Math.cos(a)*.287,.65+Math.sin(a)*.287,.255],.023);
    }
    disc(g,'brass',0,.65,.27,.065,.074);
    rod(g,'brass',[.256,.79,.27],[.256,.79,.353],.020);
    g.ball('dark',.256,.79,.37,.034,.04,.03,8);
  }

  function lamp(g) {
    g.box('iron',0,.30,-.044,.21,.28,.085);
    chain(g,'iron',[[0,.33,.005],[0,.45,.09],[0,.45,.185],[0,.38,.22]],.033,8);
    g.cyl('iron',0,.34,.22,.161,.069,.088,12);
    g.ball('glow',0,.226,.22,.089,.117,.089,10);
    g.torus('dark',0,.18,.22,.107,.011,'y');
    for(let i=0;i<5;i++){
      const a=i/5*TAU;
      chain(g,'dark',[[Math.sin(a)*.124,.315,.22+Math.cos(a)*.124],
        [Math.sin(a)*.105,.148,.22+Math.cos(a)*.105],
        [Math.sin(a)*.04,.105,.22+Math.cos(a)*.04]],.009,5);
    }
    g.cyl('brass',0,.103,.22,.047,.04,.025,10);
  }

  function bottle(g,fill=.72) {
    // Blown dispensing flask: heavy kick-up, slightly irregular body, rolled lip.
    const level=.027+.189*Math.max(0,Math.min(1,Number(fill)||0)),n=24;
    const profile=[[0,.056],[.005,.066],[.011,.072],[.020,.075],[.035,.078],
      [.080,.079],[.130,.079],[.170,.0785],[.189,.0777],[.206,.0758],[.220,.069],
      [.233,.055],[.242,.041],[.249,.032],[.260,.029],[.281,.029],
      [.287,.031],[.289,.035],[.294,.036],[.302,.035],[.305,.032]];
    const radiusAt=y=>{
      const i=profile.findIndex(q=>q[0]>=y);
      if(i<1)return profile[0][1];
      const [a,ra]=profile[i-1],[b,rb]=profile[i];return ra+(rb-ra)*(y-a)/(b-a);
    };
    const point=(r,y,a)=>{
      const uneven=1+.007*Math.sin(3*a+.28)+.004*Math.cos(5*a-y*5);
      return [r*uneven*Math.sin(a),y,r*uneven*Math.cos(a)];
    };
    const levels=profile.map(q=>q[0]);
    if(!levels.some(y=>Math.abs(y-level)<.0001))levels.push(level);
    levels.sort((a,b)=>a-b);
    for(let j=1;j<levels.length;j++){
      const lo=levels[j-1],hi=levels[j];
      const rows=[lo,hi].map(y=>Array.from({length:n},(_,i)=>point(radiusAt(y),y,i/n*TAU)));
      const mat=lo<.020?'blackglass':hi<=level?'oil':lo>.250?'blackglass':'glass';
      shell(g,mat,rows);
    }
    // Contact line is only the thickness of a meniscus, not a painted metal band.
    g.torus('blackglass',0,level,0,radiusAt(level)-.001,.0017,'y');
    g.cyl('timber',0,.319,0,.024,.026,.049,13);
    g.cyl('beltLeather',0,.343,0,.026,.024,.005,13);
    // One mould seam and two short embossed gradations catch glancing light.
    const seam=[.024,.11,.19,.215,.236,.249,.276].map(y=>point(radiusAt(y)+.0004,y,1.86));
    chain(g,'blackglass',seam,.00085,4);
    for(const y of [.133,.158,.181]){
      const a=point(radiusAt(y)+.0011,y,-1.65),b=point(radiusAt(y)+.0011,y,-1.35);
      rod(g,'glass',a,b,.0009,4);
    }
    const label=[[],[]],count=8;
    for(let i=0;i<=count;i++) {
      const angle=(i/count-.5)*1.81;
      for(const j of [0,1]){
        const y=.092+.083*j+.0023*Math.sin(i*.71)+.0007*i;
        label[j].push(point(radiusAt(y)+.0016,y,angle));
      }
    }
    shell(g,'paper',label,false,false);
    // Printing follows the curved paper instead of floating on a flat pane.
    for(const [y,span,offset] of [[.151,.47,-.10],[.138,.58,.02],[.123,.30,-.06]]){
      for(let j=0;j<3;j++){
        const a=-span+.50*span*j+offset,b=a+.34*span;
        const y0=y+.0022*a,y1=y+.0022*b,raise=.0026;
        rod(g,'cloth',point(radiusAt(y0)+raise,y0,a),point(radiusAt(y1)+raise,y1,b),.00095,4);
      }
    }
  }

  function crate(g) {
    const w=.823,d=.604,thickness=.034;
    // The slats are individual boards. End faces show the cross-grain at the cuts.
    for(const side of halves) {
      const zz=side*(d/2-thickness/2);
      for(let j=0;j<4;j++){
        const y=.079+j*.129,h=.126+(j%2)*.001;
        g.box('timber',0,y,zz,w,h,thickness);
        for(const sx of halves){
          const xx=sx*(w/2+.0008);
          g.quad('endgrain',[xx,y-h/2,zz-.016],[xx,y-h/2,zz+.016],
            [xx,y+h/2,zz+.016],[xx,y+h/2,zz-.016],[[0,0],[.09,0],[.09,.33],[0,.33]]);
        }
      }
      const xx=side*(w/2-thickness/2);
      for(let j=0;j<4;j++)
        g.box('timber',xx,.079+j*.129,0,thickness,.125,d-2*thickness);
      for(const x of [-.327,.327]){
        g.box('timber',x,.278,side*.316,.094,.534,.036);
        for(const y of [.079,.463])disc(g,'castIron',x,y,side*.336,.008,.003,'z',6);
      }
    }
    for(let i=0;i<5;i++){
      const x=-.328+i*.164,z=i%2?.002:0;
      g.box('timber',x,.549,z,.159,.030,.605);
      for(const side of halves){
        const zz=z+side*.3035;
        g.quad('endgrain',[x-.079,.535,zz],[x+.079,.535,zz],[x+.079,.564,zz],[x-.079,.564,zz],
          [[0,0],[.42,0],[.42,.075],[0,.075]]);
      }
    }
    for(const x of [-.327,.327]) {
      g.box('timber',x,.580,0,.094,.038,.658);
      for(const zz of [-.267,.267])g.cyl('castIron',x,.599,zz,.008,.007,.003,6);
    }
    // Thin tinned corner straps are held by square drive nails.
    for(const x of [-.374,.374])for(const z of [-.30,.30]){
      g.box('steel',x,.176,z,.068,.020,.010);
      g.box('steel',Math.sign(x)*.410,.176,z*.90,.008,.020,.065);
    }
    g.box('paper',.101,.310,.305,.179,.093,.003);
    for(const [dx,h] of [[-.049,.039],[-.031,.044],[-.010,.035],[.018,.044]])
      g.box('cloth',.101+dx,.312,.307,.003,h,.001);
  }

  function chair(g) {
    // Turned front legs, raked back posts and a bowed splat.
    for(const s of [-1,1]){
      const x=.187*s;
      for(const t of [-1,1]){
        const z=t*.165;
        g.beam('oak',[x*1.12,.025,z*1.12],[x,.414,z],.020,10,.036);
        g.cyl('brass',x*1.12,.021,z*1.12,.024,.021,.032,10);
        g.ball('oak',x*1.02,.34,z*1.02,.038,.057,.037,10);
      }
      g.beam('oak',[x,.39,-.16],[x,.905,-.243],.028,10,.021);
      g.ball('oak',x,.912,-.243,.027,.024,.027,10);
      g.beam('oak',[x*1.07,.166,-.18],[x*1.07,.166,.18],.015);
      g.bevel('oak',x,.404,.002,.049,.078,.40);
    }
    g.beam('oak',[-.199,.164,.021],[.199,.164,.021],.014);
    g.bevel('oak',0,.453,0,.462,.054,.443,.013);
    g.bevel('cloth',0,.484,.008,.412,.052,.375,.021);
    for(let i=-3;i<=3;i++){
      const x=i*.051;
      g.beam('oak',[x,.48,-.17],[x*.95,.819,-.243+.68*x*x],.011,9,.016);
      g.ball('brass',x,.472,.202,.006,.005,.005,6);
    }
    for(let i=-3;i<=3;i++){
      const x=.056*i;
      at(g,{x,y:.845,z:-.245+.68*x*x,ry:-x*1.35,rx:-.14},()=>g.box('oak',0,0,0,.058,.082+.62*x*x,.037));
    }
  }

  function desk(g) {
    // A writing table with a recessed leather inset and two brass bail pulls.
    g.bevel('oak',0,.788,0,1.53,.078,.801,.014);
    g.bevel('oak',0,.733,0,1.46,.04,.754,.009);
    g.bevel('beltLeather',.015,.827,-.02,.933,.004,.531,.001);
    for(const t of [-1,1]){
      g.box('brass',.015,.8295,-.02+t*.248,.894,.001,.003);
      g.box('brass',.015+t*.446,.8295,-.02,.003,.001,.498);
    }
    g.box('oak',0,.652,-.013,1.397,.148,.686);
    for(const x of [-.606,.606])for(const z of [-.285,.285]){
      const profile=[[.005,.035],[.044,.046],[.069,.031],[.38,.047],[.40,.057],[.43,.045],[.5,.068],[.55,.047],[.586,.063]];
      for(let i=1;i<profile.length;i++){
        const [a,r]=profile[i-1],[b,t]=profile[i];
        g.cyl(i===1?'brass':'oak',x,(a+b)/2,z,r,t,b-a,12);
      }
      g.torus('oak',x,.421,z,.049,.008,'y');
    }
    for(const x of [-.34,.34]){
      g.bevel('oak',x,.651,.344,.663,.13,.048,.008);
      g.bevel('oak',x,.651,.37,.599,.091,.017,.006);
      for(const t of [-1,1]){
        const a=x+t*.069;
        g.beam('brass',[a,.659,.379],[a,.659,.397],.022,12,.014);
        g.ball('brass',a,.659,.402,.014,.014,.013,10);
      }
      for(let j=0;j<8;j++){
        const p=i=>[x-.069*Math.cos(Math.PI*i/8),.659-.043*Math.sin(Math.PI*i/8),.403+.008*Math.sin(Math.PI*i/8)];
        g.beam('brass',p(j),p(j+1),.006,8);
      }
      g.box('dark',x,.665,.379,.007,.017,.004);
    }
    at(g,{x:-.32,y:.833,z:.08,ry:-.16},()=>{
      g.box('paper',0,0,0,.315,.006,.235);
      for(let i=0;i<8;i++)g.box('dark',-.014,.0036,-.073+i*.017,.21-(i%3)*.024,.001,.002);
    });
    g.bevel('blackglass',.55,.861,-.171,.095,.065,.095,.013);
    g.cyl('brass',.55,.899,-.171,.033,.028,.018,14);
    rod(g,'oak',[.54,.896,-.17],[.48,1.09,-.21],.006,7);
  }

  function bookTexture() {
    // Typeset an original spread on a rag-paper ground. Logical units preserve the
    // physical page proportions; the uploaded square is a mipmapped texture.
    const c=document.createElement('canvas');c.width=c.height=1024;
    const ctx=c.getContext('2d'),width=1024,height=740;
    ctx.scale(1,c.height/height);
    const random=seeded(321946);
    ctx.fillStyle='#d9caa4';ctx.fillRect(0,0,width,height);
    const uneven=ctx.createLinearGradient(0,0,width,45);
    for(const [at,col] of [[0,'#b8a481'],[.07,'#e1d1ac'],[.34,'#e5d7b7'],
      [.48,'#d2c1a0'],[.50,'#bba889'],[.55,'#ded0ae'],[.83,'#e6d9b8'],[1,'#c8b794']])
      uneven.addColorStop(at,col);
    ctx.fillStyle=uneven;ctx.fillRect(0,0,width,height);
    const spots=(x,y,r,shade)=>{
      const soft=ctx.createRadialGradient(x,y,.1,x,y,r);
      soft.addColorStop(0,shade);soft.addColorStop(1,'rgba(102,65,39,0)');
      ctx.fillStyle=soft;ctx.fillRect(x-r,y-r,2*r,2*r);
    };
    spots(28,685,154,'rgba(95,66,36,.20)');
    spots(922,27,116,'rgba(102,70,43,.17)');
    for(let i=0;i<148;i++) {
      const x=random()*width,y=random()*height;
      if(x<52||x>950||y<49||y>668)spots(x,y,random()*3.5+.8,'rgba(101,67,36,.28)');
    }
    for(let i=0;i<17000;i++) {
      ctx.fillStyle=i%3?'rgba(80,62,39,.047)':'rgba(255,247,219,.24)';
      ctx.fillRect(random()*width,random()*height,random()*2+.4,random()*.88+.35);
    }
    const ink='#494337',faded='#766b57';
    function print(text,x,y,font,align='left',color=ink) {
      ctx.fillStyle=color;ctx.font=font;ctx.textAlign=align;ctx.fillText(text,x,y);
    }
    function rule(x0,x1,y,color=ink,weight=.8) {
      ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();
    }
    print('ZÁPISY Z OSTROVA',250,58,'15px Georgia','center');
    print('PŘÍRODA A POVĚSTI',774,58,'15px Georgia','center');
    rule(52,448,73,faded);rule(575,964,73,faded);
    print('K Á M E N   V D O V',249,154,'bold 29px Georgia','center');
    print('Z vyprávění rybářů v zátoce.',252,192,'italic 18px Georgia','center',faded);
    const lines=[
      'Když se černý kámen zachytí v síti,',
      'nevytahuj jej do člunu. Vrať jej na dno',
      'tam, kde se poprvé dotkl provazu.',
      'Je-li uzel příliš pevný, přesekni síť.',
      '',
      'Do domu, kam někdo přinesl tento',
      'kámen z vody, vešel zvláštní spánek.',
      'Lidé se z něho prý již neprobudili.',
      '',
      'Na tenkém lomu světlo projde skrz.',
      'Proti nebi je možno rozeznat i stín',
      'prstu, který člověk přiloží ke kameni.'
    ];
    let y=258;
    for(const l of lines){if(l)print(l,65,y,'19px Georgia');y+=24;}
    rule(103,395,606,faded,.7);
    print('Z ústního podání. Zapsáno v přístavu.',249,643,'italic 15px Georgia','center',faded);
    print('56',251,694,'16px Georgia','center');
    print('Tab. IV',775,118,'italic 20px Georgia','center');
    // Faceted copperplate engraving. Vary the hatch direction on every fracture plane.
    const facets=[
      {p:[[598,317],[615,273],[709,222],[757,262],[693,331]],shade:'#caccb0',dir:20},
      {p:[[615,273],[684,208],[741,190],[709,222]],shade:'#ded3ad',dir:-41},
      {p:[[709,222],[741,190],[829,219],[857,253],[757,262]],shade:'#c5bda0',dir:66},
      {p:[[757,262],[857,253],[901,290],[843,337],[739,368],[693,331]],shade:'#a89c7f',dir:35},
      {p:[[598,317],[693,331],[739,368],[843,337],[793,380],[688,396],[621,365]],shade:'#b9ad8d',dir:73},
      {p:[[857,253],[889,255],[916,281],[901,290]],shade:'#ded2ae',dir:-17}
    ];
    for(const {p,shade,dir} of facets) {
      ctx.save();ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
      ctx.fillStyle=shade;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=1.4;ctx.stroke();ctx.clip();
      ctx.translate(745,298);ctx.rotate(dir*Math.PI/180);ctx.strokeStyle='#5c5547';
      for(let j=-243;j<=243;){
        ctx.beginPath();ctx.lineWidth=.48+random()*.50;ctx.moveTo(-244,j);
        ctx.quadraticCurveTo(-20,j+6*random(),244,j+3*random());ctx.stroke();
        j+=2.8+random()*2.3;
      }
      ctx.restore();
    }
    rule(650,883,428,faded,.65);
    print('I.   Výbrus a čerstvý lom.',773,462,'italic 17px Georgia','center');
    // Thin section below the main study mirrors the chip held against the light.
    ctx.lineWidth=1.4;ctx.strokeStyle=ink;ctx.beginPath();ctx.moveTo(661,547);
    ctx.lineTo(715,533);ctx.lineTo(827,524);ctx.lineTo(880,529);ctx.lineTo(839,537);
    ctx.lineTo(699,551);ctx.closePath();ctx.stroke();
    for(let i=0;i<19;i++){
      const x=696+i*8.0,y=550-i*.94;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+7,y-8);ctx.stroke();
    }
    print('II.   Průsvitná hrana.',773,592,'italic 17px Georgia','center');
    print('57',777,694,'16px Georgia','center');
    return c;
  }

  function book(g) {
    const leafWidth=.362,depth=.543,halfDepth=depth/2;
    // Cloth boards lie open on the desk; a frayed ribbon emerges at the gutter.
    for(const side of halves) {
      at(g,{x:side*.190,y:.012,z:0,rz:side*.014},()=>{
        g.box('beltLeather',0,0,0,.377,.019,.584);
        g.box('cloth',0,.0105,0,.360,.005,.569);
      });
    }
    rod(g,'beltLeather',[0,.020,-.286],[0,.020,.288],.023,12);
    g.quad('beltLeather',[-.011,.024,.229],[.015,.024,.230],[.034,.001,.330],[.011,.002,.329]);
    for(const side of halves){
      const nx=10,nz=4;
      const point=(i,k,layer=1)=>{
        const u=i/nx,v=k/nz,x=side*(.003+leafWidth*u),z=-halfDepth+v*depth;
        // A cupped gutter, softly bowed gatherings and one slightly lifted outer corner.
        const arch=.023+.041*Math.sin(Math.PI*Math.pow(u,.67))+.006*(1-u);
        const curl=side>0?.020*Math.pow(u,5)*Math.pow(1-v,5):.006*Math.pow(u,3)*Math.pow(v,4);
        const yy=.023+(arch+curl+.0016*Math.sin(6*u+5*v))*layer;
        return [x,yy,z+.0020*u*Math.sin(v*4.9+(side>0?.6:1.2))];
      };
      for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){
        const coords=[[i,k+1],[i+1,k+1],[i+1,k],[i,k]];
        if(side<0)coords.reverse();
        const pts=coords.map(([j,l])=>point(j,l));
        const uv=coords.map(([j,l])=>[.5+.5*side*j/nx,1-l/nz]);
        g.quad('bookLeaf',...pts,uv);
      }
      // Distinct folded signatures create minute, irregular shadows along the fore edge.
      for(let layer=0;layer<6;layer++){
        const lo=layer/6,hi=(layer+1)/6;
        for(const edge of [0,nz])for(let i=0;i<nx;i++){
          const p=[point(i,edge,lo),point(i+1,edge,lo),point(i+1,edge,hi),point(i,edge,hi)];
          for(const q of p)q[2]+=(edge?1:-1)*.001*(layer%3);
          g.quad(layer===2?'sill':'paper',...p);
        }
        for(let k=0;k<nz;k++){
          const p=[point(nx,k,lo),point(nx,k+1,lo),point(nx,k+1,hi),point(nx,k,hi)];
          for(const q of p)q[0]+=side*.0009*(layer%3);
          g.quad(layer===2?'sill':'paper',...p);
        }
      }
    }
    for(const z of [-.18,.143])rod(g,'rope',[0,.051,z],[.001,.051,z+.017],.0013,5);
  }

  function cabinet(g) {
    g.box('oak',0,.104,0,1.49,.16,.515);
    g.box('oak',0,.982,-.19,1.37,1.72,.071);
    for(const x of [-.66,.66]) {
      g.box('oak',x,.99,0,.106,1.72,.478);
      g.box('castIron',x,.14,.16,.084,.026,.069);
    }
    for(const y of [.49,.88,1.27,1.66]) {
      g.box('oak',0,y,0,1.36,.044,.461);
      g.box('oak',0,y-.033,.225,1.37,.055,.046);
    }
    g.box('oak',0,.323,.08,1.29,.22,.30);
    for(const x of [-.322,.322]) {
      g.box('oak',x,.325,.235,.607,.17,.043);
      g.box('brass',x,.337,.263,.11,.036,.012);
      g.ball('brass',x,.31,.275,.026,.026,.021,8);
    }
    g.box('oak',0,1.835,0,1.45,.102,.535);
    g.box('oak',0,1.914,-.014,1.55,.055,.578);
    // Empty ring marks make the undisturbed shelves readable from close up.
    for(const [x,y,z] of [[-.39,.514,.032],[.27,.514,.042],[.13,.907,.07],[-.44,1.296,.035]])
      g.torus('dark',x,y,z,.065,.006,'y');
  }

  function birch(g) {
    const random=seeded(795117);
    const trunk = [[0,0,0],[-.05,1.4,.02],[.04,2.54,-.02],[.17,3.64,.07],[.20,4.56,.17],[.11,5.37,.20],[.27,6.18,.28],[.25,6.87,.35]];
    for(let i=1;i<trunk.length;i++) {
      const radii=[.145,.118,.093,.074,.057,.039,.019];
      rod(g,'bark',trunk[i-1],trunk[i],radii[i-1],8);
    }
    // Broken graphite scars wrap the silver bark on alternate sides.
    for(let i=0;i<22;i++) {
      const a=random()*TAU, y=.26+random()*3.52;
      const k=trunk.findIndex(p=>p[1]>y)-1;
      if(k<0) continue;
      const p=trunk[k],q=trunk[k+1], t=(y-p[1])/(q[1]-p[1]), radius=.142-y*.020;
      const x=p[0]+(q[0]-p[0])*t,z=p[2]+(q[2]-p[2])*t;
      const s=[a-.51,a,a+.35].map((ang,n)=>[x+Math.cos(ang)*(radius+.003),y+Math.sin(n*1.8)*.009,z+Math.sin(ang)*(radius+.003)]);
      chain(g,'dark',s,.009,4);
    }
    const leafVertices=[],leafIndices=[];
    function leaves(x,y,z,spread,count) {
      for(let n=0;n<count;n++){
        const a=random()*TAU, rad=spread*Math.sqrt(random()), xx=x+rad*Math.cos(a), zz=z+rad*Math.sin(a), yy=y+(random()-.60)*spread*.70;
        const h=.057+random()*.066,w=.035+random()*.042, rot=random()*TAU;
        const k=leafVertices.length;
        leafVertices.push([xx,yy+h,zz],[xx+Math.cos(rot)*w,yy,zz+Math.sin(rot)*w],[xx+.011,yy-h,zz+.025],[xx-Math.cos(rot)*w,yy,zz-Math.sin(rot)*w]);
        leafIndices.push(k,k+1,k+2,k,k+2,k+3,k+2,k+1,k,k+3,k+2,k);
      }
    }
    for(let i=0;i<14;i++){
      const height=2.31+i*.255, a=i*2.39996+random()*.23, span=1.43*Math.sin((height-1.38)/6.00*Math.PI)+.28;
      const root=[.10,height,.06], middle=[.1+Math.cos(a)*span*.49,height+.41,.06+Math.sin(a)*span*.49];
      const tip=[.1+Math.cos(a)*span,height+.47+random()*.22,.06+Math.sin(a)*span];
      rod(g,'bark',root,middle,.041-(i/14)*.023,6);
      rod(g,'dark',middle,tip,.020-(i/14)*.011,5);
      for(const side of halves){
        const turn=a+side*(.30+random()*.46);
        const twig=[tip[0]+Math.cos(turn)*.45,tip[1]-.20-random()*.18,tip[2]+Math.sin(turn)*.45];
        rod(g,'dark',tip,twig,.011,4);
        leaves(twig[0],twig[1]-.10,twig[2],.32,7);
      }
      leaves(middle[0],middle[1],middle[2],.45,5);
    }
    g.mesh('leaf',leafVertices,leafIndices);
  }

  function deer(g) {
    // Recumbent animal, limbs extended; no gore. Pose reads in silhouette.
    at(g,{y:.395,z:-.05,rz:-.31,rx:.08},()=>g.ball('cloth',0,0,0,.22,.28,.62,12));
    g.ball('cloth',.09,.52,.37,.20,.21,.30,9);
    rod(g,'bark',[.1,.52,.28],[.31,.48,.66],.092,8);
    g.ball('cloth',.34,.49,.69,.121,.135,.16,9);
    g.ball('bark',.36,.445,.83,.082,.087,.12,8);
    g.ball('dark',.35,.448,.924,.058,.05,.047,7);
    for(const side of halves){
      const x=.33+side*.085;
      face(g,'bark',[[x,.59,.67],[x+side*.115,.78,.57],[x+side*.025,.621,.599]]);
      chain(g,'timber',[[x,.59,.68],[x+side*.094,.75,.63],[x+side*.17,.86,.49],[x+side*.20,.94,.41]],.014,5);
      rod(g,'timber',[x+side*.107,.77,.615],[x+side*.21,.89,.61],.012,5);
      const hip=[side*.11,.39,-.39], knee=[side*.29,.18,-.59], toe=[side*.52,.042,-.22];
      rod(g,'cloth',hip,knee,.058,8); rod(g,'bark',knee,toe,.029,6);
      g.ball('dark',toe[0],toe[1],toe[2],.037,.03,.057,7);
      const shoulder=[side*.13+.04,.42,.23], joint=[side*.36,.14,.36], hoof=[side*.49,.038,.65];
      rod(g,'cloth',shoulder,joint,.045,7); rod(g,'bark',joint,hoof,.023,6);
      g.ball('dark',hoof[0],hoof[1],hoof[2],.033,.026,.053,6);
    }
  }

  function vera(g) {
    // Heavy coat, a stoop, uneven stance, and one fixed cane.
    for(const [x,z] of [[-.12,.012],[.12,-.09]]){
      g.ball('dark',x,.061,z+.075,.080,.057,.157,8);
      rod(g,'cloth',[x,.09,z],[x*1.06,.65,z-.025],.071,8);
    }
    const coatRing=(w,d,y,shift)=>Array.from({length:10},(_,i)=>{
      const a=-i/10*TAU;return [Math.cos(a)*w,y,shift+Math.sin(a)*d];
    });
    const c0=coatRing(.254,.17,.47,-.034),c1=coatRing(.19,.142,.95,-.024),c2=coatRing(.23,.16,1.29,.015);
    shell(g,'cloth',[c0,c1,c2]);
    face(g,'cloth',c2);
    g.ball('cloth',.01,1.28,.045,.206,.127,.145,9);
    rod(g,'skin',[.01,1.32,.06],[.018,1.45,.084],.067,8);
    g.ball('skin',.024,1.496,.115,.098,.137,.105,10);
    g.ball('skin',.022,1.49,.216,.03,.033,.036,7);
    g.ball('dark',.020,1.598,.085,.115,.066,.118,10);
    g.ball('dark',.019,1.566,.145,.119,.018,.112,10);
    chain(g,'cloth',[[-.197,1.26,.03],[-.28,1.01,.00],[-.331,.91,.15]],.066,8);
    chain(g,'cloth',[[.189,1.26,.03],[.252,1.04,.089],[.283,1.00,.267]],.064,8);
    g.ball('skin',.284,.99,.29,.045,.056,.05,8);
    g.ball('skin',-.329,.89,.154,.043,.063,.043,8);
    rod(g,'timber',[.305,.982,.289],[.40,.016,.333],.021,7);
    rod(g,'brass',[.247,.976,.28],[.348,.976,.294],.024,7);
    rod(g,'brass',[.396,.064,.329],[.40,.016,.333],.025,6);
    for(let i=0;i<3;i++) disc(g,'brass',.045,.97+i*.094,.129+i*.01,.014,.012,'z',6);
  }

  function buoy(g) {
    g.cyl('tar',0,.095,0,.32,.38,.19,12);
    g.cyl('red',0,.37,0,.38,.18,.36,12);
    g.cyl('porcelain',0,.60,0,.18,.15,.10,12);
    g.cyl('red',0,.695,0,.15,.077,.09,12);
    for(let i=0;i<3;i++){
      const a=i/3*TAU;
      rod(g,'iron',[Math.cos(a)*.13,.61,Math.sin(a)*.13],[Math.cos(a)*.07,1.052,Math.sin(a)*.07],.015,5);
    }
    g.cyl('dark',0,1.065,0,.10,.10,.043,10);
    g.cyl('amber',0,1.155,0,.058,.055,.14,8);
    g.cyl('dark',0,1.245,0,.078,.028,.05,9);
    g.torus('dark',0,.34,.365,.058,.012,'z');
  }

  function lift(g) {
    for(const x of [-.71,.71]) {
      at(g,{x,y:.14,z:0,rx:Math.PI/2},()=>g.cyl('tar',0,0,0,.15,.15,1.87,10));
      for(const z of [-.67,.65]) at(g,{x,y:.14,z,rx:Math.PI/2},()=>g.cyl('iron',0,0,0,.159,.159,.061,10));
    }
    for(const z of [-.67,.64]) g.box('timber',0,.29,z,1.92,.14,.15);
    for(let i=0;i<9;i++) g.box('timber',-.875+i*.219,.389,0,.202,.08,1.92);
    for(const x of [-.83,.83]) for(const z of [-.79,.79]) {
      g.box('iron',x,.435,z,.115,.019,.12);
      g.torus('steel',x,.49,z,.042,.007,'z');
    }
  }

  window.PortProps = Object.freeze({boat,generator,switchboard,valve,lamp,bottle,crate,desk,chair,cabinet,book,bookTexture,birch,deer,vera,buoy,lift});
})();
