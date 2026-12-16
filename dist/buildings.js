/* Verna Inlet. Local model coordinates use metres, Y up, facade facing +Z. */
window.PortBuildings = (() => {
  "use strict";
  const pi = Math.PI;
  const tau = pi * 2;

  function place(g, x, y, z, angle, draw) {
    g.group({x, y, z, ry: angle}, draw);
  }

  function face(g, material, vertices) {
    const indices = [];
    for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
    g.mesh(material, vertices, indices);
  }

  function footing(g, w, d, height = 0.48) {
    g.box("stone", 0, height / 2, 0, w + 0.28, height, d + 0.28);
    g.box("stone", 0, height - 0.04, 0, w + 0.4, 0.12, d + 0.4);
  }

  // Long ridge runs along X, with two separately lit sloping roof planes.
  function gableRoof(g, w, d, eaves, ridge, wall, roof, seams) {
    const x = w / 2, z = d / 2;
    face(g, roof, [[-x,eaves,z],[x,eaves,z],[x,ridge,0],[-x,ridge,0]]);
    face(g, roof, [[x,eaves,-z],[-x,eaves,-z],[-x,ridge,0],[x,ridge,0]]);
    for (const side of [-1, 1]) {
      const ex = (x - 0.24) * side;
      const triangle = [[ex,eaves,z-0.24],[ex,eaves,-z+0.24],[ex,ridge-0.12,0]];
      face(g, wall, side > 0 ? triangle : triangle.reverse());
      for (const end of [-1, 1]) {
        g.beam("timber", [x*side,eaves,z*end], [x*side,ridge,0], 0.075, 5);
      }
    }
    for (const end of [-1,1]) {
      g.box("timber",0,eaves-.059,z*end,w,.136,.13);
      g.beam("copper",[-x,eaves-.093,(z+.091)*end],[x,eaves-.093,(z+.091)*end],.067,10);
      for(let i=0;i<seams;i++){
        const u=-x+(i+.5)*w/seams;
        g.beam("timber",[u,eaves-.18,(z-.13)*end],[u,eaves-.088,(z+.064)*end],.054,4);
        g.beam("iron",[u-.019,eaves-.093,(z+.091)*end],[u+.019,eaves-.093,(z+.091)*end],.078,8);
      }
      for (let i = 1; i < seams; i++) {
        const rx = -x + i * w / seams;
        g.beam("iron", [rx,eaves+0.018,z*end],[rx,ridge+0.02,0],0.022,5);
      }
    }
    g.beam("iron", [-x-0.04,ridge,0],[x+0.04,ridge,0],0.085,7);
  }

  function door(g, w, h, boards = 4) {
    g.box("dark", 0,h/2,0.02,w+0.12,h+0.08,0.11);
    const span=.94*w/boards;
    for(let j=0;j<boards;j++){
      const u=span*(j-(boards-1)/2);
      g.bevel("timber",u,h/2,.096,span-.004,h-.047,.074,.008);
    }
    for(const sign of [-1,1])g.bevel("timber",sign*w*.508,h*.5,.136,.082,h,.146,.009);
    g.bevel("sill",0,h+.068,.11,w+.28,.14,.33,.015);
    g.bevel("stone",0,.035,.167,w+.17,.067,.32,.012);
    for (const y of [h*.22,h*.77]) {
      g.bevel("castIron",-w*.28,y,.154,w*.407,.069,.035,.008,"steel");
      g.cyl("iron",-w*.482,y,.174,.032,.032,.143,9);
      for(const t of [.16,.32,.419])g.beam("steel",[-w*t,y,.17],[-w*t,y,.187],.014,6);
    }
    g.bevel("brass",w*.32,h*.49,.151,.081,.21,.038,.007);
    g.beam("brass",[w*.32,h*.51,.163],[w*.32,h*.51,.248],.026,12);
    g.beam("brass",[w*.32,h*.51,.249],[w*.32-.14,h*.51,.249],.022,10,.016);
    g.ball("dark",w*.32,h*.466,.172,.012,.021,.005,8);
  }

  function light(g, x, y, z) {
    g.box("iron",x,y+0.14,z+0.1,0.18,0.29,0.19);
    g.box("iron",x,y+0.27,z+0.27,0.085,0.085,0.32);
    g.cyl("iron",x,y+0.18,z+0.4,0.21,0.08,0.15,10);
    g.cyl("amber",x,y-0.005,z+0.4,0.10,0.12,0.22,8);
    g.cyl("iron",x,y-0.14,z+0.4,0.11,0.125,0.055,9);
    for (const dx of [-0.10,0.10]) g.box("dark",x+dx,y,z+0.44,0.023,0.21,0.025);
  }

  function downpipe(g, x, y, z, height) {
    const low = [x+0.19,y+0.22,z+0.16];
    const high = [x+0.19,y+height-0.35,z+0.16];
    g.beam("iron", low,high,0.074,9);
    g.beam("iron", high,[x,y+height-0.15,z+0.34],0.083,9);
    g.beam("iron", [x,y+height-0.15,z+0.34],[x,y+height+0.03,z+0.34],0.084,9);
    g.beam("iron", low,[x+0.19,y+0.10,z+0.43],0.083,9);
    for (const t of [0.2,0.52,0.84]) {
      g.cyl("brass",x+0.19,y+height*t,z+0.16,0.09,0.09,0.07,9);
    }
  }

  // Flat inset, masonry return, voussoirs and individual radial glazing bars.
  function arch(g, radius, spring, baseMaterial, containsDoor, boarded) {
    const panes = [[-radius,0,0.055],[radius,0,0.055],[radius,spring,0.055]];
    for (let i=1; i<=16; i++) {
      const a=i*pi/16;
      panes.push([radius*Math.cos(a),spring+radius*Math.sin(a),0.055]);
    }
    face(g, baseMaterial, panes);
    const band = 0.19;
    for (const sign of [-1,1]) {
      g.box("stone",sign*(radius+band/2),spring/2,0.105,band,spring,0.22);
      g.box("stone",sign*(radius+band/2),spring-0.05,0.14,band+0.12,0.13,0.26);
    }
    for (let i=0; i<11; i++) {
      const a=(i+0.017)*pi/11, b=(i+0.983)*pi/11;
      const key = i === 5;
      const outer = radius + band + (key ? 0.12 : 0);
      const inner = radius - (key ? 0.04 : 0);
      const front = key ? 0.239 : 0.206;
      const point = (angle,r,depth) => [Math.cos(angle)*r,spring+Math.sin(angle)*r,depth];
      const p=point(a,inner,front), q=point(a,outer,front), r=point(b,outer,front), s=point(b,inner,front);
      face(g,"stone",[p,q,r,s]);
      face(g,"stone",[point(a,outer,0.01),point(b,outer,0.01),r,q]);
      face(g,"brick",[point(b,inner,0.01),point(a,inner,0.01),p,s]);
    }
    g.box("iron",0,spring,0.095,radius*2,0.095,0.08);
    for (const a of [pi/4,pi/2,3*pi/4]) {
      g.beam("iron",[0,spring,0.11],[Math.cos(a)*radius,spring+Math.sin(a)*radius,0.11],0.026,6);
    }
    if (containsDoor) {
      door(g,radius*1.98,spring,7);
      g.box("iron",0,spring/2,0.16,0.054,spring,0.06);
    } else {
      for (const t of [-0.46,0,0.46]) g.box("iron",radius*t,spring/2,0.12,0.055,spring,0.055);
      for (const t of [0.36,0.7]) g.box("iron",0,spring*t,0.119,radius*2,0.057,0.058);
      g.box("stone",0,-0.045,0.13,radius*2+0.55,0.16,0.34);
      if (boarded) {
        g.group({y:spring*0.36,z:0.16,rz:0.13},()=>g.box("timber",0,0,0,radius*1.98,0.19,0.09));
        g.group({y:spring*0.68,z:0.17,rz:-0.21},()=>g.box("timber",0,0,0,radius*1.77,0.15,0.085));
      }
    }
  }

  function sash(g, w, h, shutters = 0, bright = false) {
    g.box("timber",0,h/2,0.05,w+0.19,h+0.18,0.12);
    g.box(bright ? "amber" : "glass",0,h/2,0.125,w-0.05,h-0.055,0.035);
    g.box("timber",0,h/2,0.155,0.065,h,0.07);
    g.box("timber",0,h*0.59,0.16,w,0.072,0.07);
    for(const s of [-1,1]){
      g.bevel("timber",s*(w*.5-.012),h*.5,.165,.066,h,.105,.006);
      g.box("sill",s*(w*.5-.057),h*.5,.153,.018,h,.033);
      g.box("timber",s*w*.246,h*.295,.157,.027,h*.59,.052);
      g.box("stone",s*w*.361,-.142,.138,.14,.151,.22);
    }
    g.bevel("stone",0,-.055,.132,w+.32,.12,.354,.017);
    g.box("sill",0,-.029,.295,w+.345,.045,.056);
    g.box("timber",0,h+0.085,0.13,w+0.3,0.1,0.24);
    for (const sign of [-1,1]) {
      if ((shutters === 1 && sign < 0) || shutters === 2) {
        const cx = sign*(w*0.76+0.06);
        g.box("iron",cx,h/2,0.07,w*0.45,h+0.04,0.12);
        for (let row=1; row<=6; row++) {
          g.box("timber",cx,h*row/7,0.142,w*0.38,0.035,0.02);
        }
        for (const y of [h*0.18,h*0.82]) g.box("dark",cx-sign*w*0.09,y,0.17,w*0.22,0.05,0.019);
      }
    }
  }

  function steps(g, width, count, riser, tread) {
    for (let i=0; i<count; i++) {
      const h = (count-i)*riser;
      g.box("stone",0,h/2,(i+0.5)*tread,width+(i*0.08),h,tread+0.018);
    }
  }

  function pump(g) {
    const front = 3.5;
    footing(g,10,7,0.66);
    g.box("brick",0,2.86,0,10,4.4,7);
    g.box("brick",0,5.06,0,10.19,0.24,7.19);
    g.box("stone",0,5.22,0,10.33,0.11,7.27);
    gableRoof(g,10.88,7.75,5.31,7.08,"brick","iron",16);
    for (const x of [-4.7,-1.45,1.45,4.7]) {
      g.box("brick",x,2.94,front+0.065,0.37,4.48,0.21);
      g.box("stone",x,0.89,front+0.115,0.48,0.35,0.25);
      g.box("brick",x,4.85,front+0.10,0.48,0.25,0.3);
    }
    for (const x of [-3.16,3.16]) {
      place(g,x,1.36,front+0.012,0,()=>arch(g,0.95,1.85,"glass",false,x<0));
    }
    place(g,0,0.64,front+0.012,0,()=>arch(g,0.94,2.36,"dark",true,false));
    place(g,0,0,front+0.14,0,()=>steps(g,2.3,4,0.16,0.29));
    for (const sign of [-1,1]) {
      for (const z of [-1.69,1.28]) {
        place(g,sign*5.005,1.2,z,sign*pi/2,()=>arch(g,0.8,1.83,"glass",false,z<0));
      }
    }
    // A surviving survey crest and its two bronze rivets above the central door.
    g.box("stone",0,4.64,3.57,1.31,0.38,0.23);
    g.torus("brass",0,4.64,3.71,0.13,0.022,"z");
    for (const dx of [-0.51,0.51]) g.ball("brass",dx,4.64,3.703,0.029,0.029,0.019,6);
    light(g,1.56,3.56,front);
    downpipe(g,-4.97,0.15,front+0.02,5.1);
    g.box("iron",-2.98,0.87,-3.68,1.42,0.59,0.42);
    for (let i=0;i<7;i++) g.box("dark",-3.56+i*0.17,0.88,-3.906,0.075,0.4,0.032);
    place(g,3.72,0,-2.72,0,()=>{
      g.cyl("stone",0,0.57,0,0.92,0.8,1.14,14);
      g.cyl("brick",0,4.12,0,0.73,0.44,7.2,14);
      g.cyl("brick",0,7.54,0,0.53,0.53,0.27,14);
      g.cyl("stone",0,7.74,0,0.63,0.61,0.19,14);
      g.cyl("tar",0,7.843,0,0.45,0.45,0.026,14);
      for (const y of [4.3,5.74,6.95]) {
        const r = 0.73-0.29*(y-0.52)/7.2;
        g.cyl("iron",0,y,0,r+0.033,r+0.033,0.071,14);
      }
    });
  }

  // A hipped, broken-pitch roof, giving the inn an unmistakable turn-of-century profile.
  function innRoof(g) {
    const rings = [[5.43,3.32,5.40],[4.89,2.49,6.63],[3.99,0.038,7.70]];
    const ring = (xs,zs,y) => [[-xs,y,zs],[xs,y,zs],[xs,y,-zs],[-xs,y,-zs]];
    const levels = rings.map(r => ring(...r));
    for (let k=0;k<2;k++) {
      for (let i=0;i<4;i++) {
        const j=(i+1)%4;
        face(g,"slate",[levels[k][i],levels[k][j],levels[k+1][j],levels[k+1][i]]);
        g.beam("iron",levels[k][i],levels[k+1][i],0.055,5);
      }
    }
    for (let i=0;i<4;i++) g.beam("iron",levels[1][i],levels[1][(i+1)%4],0.044,5);
    g.beam("iron",[-4.04,7.70,0],[4.04,7.70,0],0.096,8);
  }

  function dormer(g) {
    g.box("timber",0,0.46,0,1.34,0.94,1.05);
    place(g,0,0.13,0.531,0,()=>sash(g,0.77,0.69,0,false));
    g.group({ry:pi/2},()=>gableRoof(g,1.35,1.62,0.93,1.43,"plaster","slate",2));
    face(g,"plaster",[[-0.57,0.98,0.546],[0.57,0.98,0.546],[0,1.33,0.546]]);
    g.box("timber",0,1.11,0.56,0.06,0.27,0.06);
  }

  function hotel(g) {
    const front=3;
    footing(g,10.1,6,0.53);
    g.box("plaster",0,2.90,0,10.1,4.74,6);
    for (const y of [0.64,3.02,5.23]) {
      g.box(y === 0.64 ? "stone" : "timber",0,y,0,10.35,0.17,6.22);
    }
    g.box("timber",0,5.37,0,10.66,0.15,6.53);
    for (const x of [-4.93,4.93]) {
      g.box("timber",x,2.95,3.06,0.16,4.71,0.15);
      g.box("timber",x,2.95,-3.06,0.16,4.71,0.15);
    }
    innRoof(g);
    for (const x of [-2.91,0.19,3.13]) place(g,x,5.49,2.37,0,()=>dormer(g));
    for (const x of [-3.54,2.55]) place(g,x,5.5,-2.36,pi,()=>dormer(g));
    // Handcut porch brackets carry the gallery and cast small pools of shadow.
    g.box("stone",0,0.32,3.72,7.87,0.60,1.44);
    g.box("timber",0,0.641,3.75,7.96,0.12,1.55);
    g.box("timber",0,2.90,3.73,8.02,0.25,1.56);
    g.box("timber",0,3.044,3.79,8.18,0.095,1.63);
    for (const x of [-3.72,-1.29,1.29,3.72]) {
      g.box("timber",x,1.73,4.28,0.17,2.07,0.17);
      g.box("stone",x,0.78,4.28,0.27,0.23,0.27);
      g.box("timber",x,2.66,4.28,0.28,0.23,0.25);
      if (x > -3.72) g.beam("timber",[x,2.15,4.28],[x-0.52,2.76,4.28],0.073,5);
      if (x < 3.72) g.beam("timber",[x,2.15,4.28],[x+0.52,2.76,4.28],0.073,5);
    }
    for (const y of [3.22,3.89]) {
      g.box("timber",0,y,4.41,7.87,0.091,0.10);
      for (const s of [-1,1]) g.box("timber",s*3.87,y,3.73,0.10,0.091,1.4);
    }
    for (let i=0;i<=20;i++) {
      const x=-3.86+i*7.72/20;
      if (i===4 || i===15) continue;
      g.box("timber",x,3.55,4.41,0.084,0.60,0.079);
      if (i%2===0) {
        g.cyl("timber",x,3.43,4.41,0.041,0.076,0.18,6);
        g.cyl("timber",x,3.58,4.41,0.076,0.033,0.14,6);
      }
    }
    place(g,0,0,4.46,0,()=>steps(g,2.40,4,0.16,0.28));
    place(g,0,0.66,front+0.003,0,()=>door(g,1.17,1.94,4));
    place(g,0,3.08,front+0.006,0,()=>sash(g,1.30,1.76,0,false));
    for (const x of [-3.38,2.76]) {
      place(g,x,1.11,front+0.006,0,()=>sash(g,1.17,1.43,1,false));
      place(g,x,3.41,front+0.006,0,()=>sash(g,1.16,1.40,2,false));
    }
    for (const s of [-1,1]) {
      for (const z of [-1.24,1.25]) {
        place(g,s*5.057,1.07,z,s*pi/2,()=>sash(g,0.95,1.48,0,false));
        place(g,s*5.057,3.41,z,s*pi/2,()=>sash(g,0.95,1.43,1,false));
      }
    }
    for (const x of [-3.49,0.1,3.34]) {
      place(g,x,1.09,-3.007,pi,()=>sash(g,1.02,1.45,0,false));
      place(g,x,3.45,-3.007,pi,()=>sash(g,1.02,1.38,0,false));
    }
    light(g,-0.94,2.19,front);
    downpipe(g,4.62,0.13,3.02,5.22);
    g.box("brick",-3.51,6.55,-0.76,0.79,2.71,0.56);
    g.box("stone",-3.51,7.9,-0.76,0.95,0.16,0.70);
    for (const x of [-3.72,-3.31]) {
      g.cyl("brick",x,8.12,-0.76,0.15,0.12,0.38,9);
      g.cyl("dark",x,8.32,-0.76,0.094,0.095,0.025,9);
    }
  }

  function cottage(g) {
    footing(g,4.86,3.85,0.45);
    g.box("plaster",0,1.52,0,4.86,2.16,3.85);
    g.box("timber",0,2.65,0,4.98,0.16,4.03);
    g.group({ry:pi/2},()=>gableRoof(g,4.5,5.43,2.77,4.52,"timber","slate",8));
    // Front gable has a small hatch as well as an external pulley support.
    g.box("dark",0,3.18,2.046,0.62,0.77,0.09);
    g.box("timber",0.034,3.12,2.11,0.49,0.73,0.055);
    g.box("dark",0.05,3.13,2.146,0.36,0.055,0.04);
    g.beam("timber",[0,4.02,1.81],[0,4.02,2.49],0.085,5);
    for (const x of [-2.32,2.32]) g.box("timber",x,1.55,1.965,0.12,2.15,0.13);
    place(g,-0.99,0.45,1.928,0,()=>door(g,0.83,1.78));
    place(g,1.01,0.98,1.93,0,()=>sash(g,0.95,1.17,2,false));
    place(g,-2.439,1.0,-0.45,-pi/2,()=>sash(g,0.85,1.02,1,false));
    place(g,2.439,0.97,0.27,pi/2,()=>sash(g,1.08,1.08,1,false));
    place(g,0.55,1.02,-1.931,pi,()=>sash(g,0.82,1.02,0,false));
    place(g,-1,0,1.985,0,()=>steps(g,1.20,3,0.15,0.25));
    g.group({x:-1.01,y:2.42,z:2.18,rx:0.16},()=>g.box("iron",0,0,0,1.67,0.071,0.90));
    for (const x of [-1.65,-0.40]) g.beam("timber",[x,2.10,1.98],[x,2.34,2.52],0.039,5);
    g.box("brick",-1.18,3.14,-1.05,0.49,2.14,0.54);
    g.box("stone",-1.18,4.23,-1.05,0.64,0.14,0.68);
    g.box("tar",-1.18,4.307,-1.05,0.33,0.027,0.40);
  }

  function tower(g) {
    g.cyl("stone",0,0.24,0,1.72,1.65,0.48,12);
    g.cyl("stone",0,0.76,0,1.47,1.43,0.58,12);
    g.cyl("plaster",0,4.30,0,1.40,1.02,6.61,12);
    g.cyl("brick",0,2.90,0,1.315,1.276,0.49,12);
    g.cyl("brick",0,6.23,0,1.121,1.099,0.40,12);
    g.cyl("stone",0,7.55,0,1.06,1.34,0.32,12);
    g.cyl("iron",0,7.77,0,1.58,1.58,0.17,16);
    place(g,0,0.45,1.363,0,()=>door(g,0.73,1.61));
    place(g,0,0,1.50,0,()=>steps(g,0.98,3,0.15,0.23));
    for (const [a,y] of [[-0.48,3.53],[0.96,5.12],[2.53,6.6]]) {
      const radius=1.40-(y-1.0)*0.38/6.61;
      place(g,Math.sin(a)*radius,y,Math.cos(a)*radius,a,()=>sash(g,0.36,0.62,0,false));
    }
    // Lantern glazing is open on the front sectors, so the lens is visible in silhouette.
    g.cyl("iron",0,8.03,0,1.05,1.05,0.34,12);
    g.cyl("brass",0,8.32,0,0.26,0.11,0.29,10);
    g.ball("glow",0,8.66,0,0.27,0.38,0.27,10);
    for (const y of [8.42,8.59,8.80,8.94]) g.torus("brass",0,y,0,0.25,0.021,"y");
    for (let i=0;i<8;i++) {
      const a=tau*i/8, b=tau*(i+1)/8;
      const x=Math.sin(a), z=Math.cos(a), nx=Math.sin(b), nz=Math.cos(b);
      g.beam("iron",[x*0.99,8.18,z*0.99],[x*0.99,9.39,z*0.99],0.049,6);
      g.beam("iron",[x*1.46,7.84,z*1.46],[x*1.46,8.55,z*1.46],0.036,6);
      for (const y of [8.15,8.54]) g.beam("iron",[x*1.46,y,z*1.46],[nx*1.46,y,nz*1.46],0.032,6);
      if (z+nz < -0.02) {
        face(g,"glass",[[x*0.966,8.19,z*0.966],[nx*0.966,8.19,nz*0.966],[nx*0.966,9.37,nz*0.966],[x*0.966,9.37,z*0.966]]);
      }
    }
    g.cyl("iron",0,9.40,0,1.14,1.23,0.17,12);
    g.cyl("slate",0,9.85,0,1.30,0.27,0.77,12);
    g.ball("brass",0,10.22,0,0.25,0.26,0.25,10);
    g.beam("iron",[0,10.39,0],[0,11.05,0],0.028,8);
    face(g,"iron",[[0,10.76,0],[0.59,10.86,0],[0.50,10.58,0]]);
  }

  function gantry(g) {
    // Two rear legs and a single raking jib, with a blocked wheel on the quay.
    for (const side of [-1,1]) {
      const foot=[side*1.37,0.30,-1.03];
      const head=[side*0.22,4.08,-0.31];
      g.box("stone",foot[0],0.17,foot[2],0.83,0.35,0.82);
      g.beam("timber",foot,head,0.19,6);
      g.beam("iron",[side*1.3,0.53,1.04],head,0.078,6);
      g.box("iron",side*1.3,0.22,1.0,0.42,0.38,0.60);
      g.beam("iron",[side*1.30,0.48,1.0],[side*1.36,0.55,-1.02],0.065,5);
    }
    g.beam("timber",[-0.31,4.00,-0.30],[0.31,4.00,-0.30],0.29,6);
    const joint=[0,3.66,-0.43], end=[0.03,5.27,2.90];
    g.beam("timber",joint,end,0.18,6);
    g.beam("iron",[0.02,4.36,-0.61],end,0.049,6);
    g.beam("iron",[0,4.34,-0.61],[0,3.64,-0.44],0.09,6);
    for (const s of [-1,1]) g.beam("rope",[0.01,5.13,2.64],[s*1.36,0.47,-1.0],0.024,6);
    g.beam("iron",[-0.76,1.27,-0.65],[0.76,1.27,-0.65],0.098,8);
    g.beam("rope",[-0.49,1.27,-0.65],[0.49,1.27,-0.65],0.25,12);
    for (const side of [-1,1]) {
      g.torus("iron",side*0.53,1.27,-0.65,0.36,0.051,"x");
      for (let i=0;i<4;i++) {
        const a=i*pi/2;
        g.beam("iron",[side*0.53,1.27,-0.65],[side*0.53,1.27+0.34*Math.cos(a),-0.65+0.34*Math.sin(a)],0.030,6);
      }
    }
    const points = [[0,1.44,-0.76],[0,3.84,-0.52],[-0.055,4.44,1.1],[0.01,5.25,2.88]];
    for (let i=1;i<points.length;i++) g.beam("rope",points[i-1],points[i],0.031,6);
    g.torus("iron",0.02,5.23,2.89,0.20,0.061,"x");
    g.beam("rope",[0.02,5.23,3.07],[0.02,1.71,3.07],0.036,6);
    g.box("iron",0.02,1.52,3.07,0.21,0.28,0.17);
    g.torus("iron",0.02,1.26,3.07,0.14,0.036,"z");
  }

  let treeSerial=0;
  function pine(g) {
    let seed=(++treeSerial)*1097+31415;
    function rand() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    const lean=(rand()-0.3)*0.50;
    const height=7.4+rand()*0.72;
    g.beam("bark",[0,0,0],[lean*0.25,height*0.53,0.05],0.142,7);
    g.beam("bark",[lean*0.25,height*0.52,0.05],[lean,height-0.11,0.12],0.072,6);
    for (let i=0; i<3; i++) {
      const angle=rand()*tau, y=0.92+rand()*1.45;
      g.beam("bark",[0,y,0],[Math.cos(angle)*0.77,y-0.09,Math.sin(angle)*0.77],0.039,5);
    }
    const verts=[], inds=[];
    for (let level=0;level<7;level++) {
      const t=level/7, upper=2.03+t*(height-1.66);
      const arms=level<3?6:5;
      const az=rand()*tau;
      for (let i=0;i<arms;i++) {
        const a=az+tau*i/arms+(rand()-0.5)*0.24;
        const fx=Math.cos(a), fz=Math.sin(a);
        const reach=(1.90*(1-t)+0.13)*(0.8+rand()*0.43);
        const wide=0.59*(1-t)+0.13, drop=0.55*(1-t)+0.1;
        const lift=(rand()-0.48)*0.3, trunkX=lean*(0.25+t*0.72);
        const world=(f,h,r)=>[trunkX+reach*f*fx-wide*r*fz,upper+h+lift,0.07+reach*f*fz+wide*r*fx];
        const b=verts.length;
        verts.push(world(0.39,0.27+0.13*(1-t),0));
        const outline=[
          [-0.10,0.15,0], [0.23,-drop*0.41,0.56], [0.57,-drop*1.01,1.02],
          [0.55,-drop*0.60,0.43], [0.86,-drop*1.24,0.53], [0.80,-drop*0.80,0.16],
          [1.08,-drop*1.37,0], [0.69,-drop*0.79,-0.26], [0.73,-drop*1.3,-0.66],
          [0.40,-drop*0.75,-0.65], [0.21,-drop*0.6,-0.76]
        ];
        for(const v of outline) verts.push(world(...v));
        for (let j=0;j<outline.length;j++) inds.push(b,b+1+j,b+1+(j+1)%outline.length);
      }
    }
    // Small jagged whorl at the leader closes the silhouette against the pale sky.
    const base=verts.length;
    verts.push([lean,height+0.11,0.12]);
    for (let i=0;i<6;i++) {
      const a=tau*i/6;
      verts.push([lean+0.26*Math.cos(a),height-0.58-rand()*0.19,0.12+0.26*Math.sin(a)]);
    }
    for (let i=0;i<6;i++) inds.push(base,base+1+(i+1)%6,base+1+i);
    g.mesh("leaf",verts,inds);
  }

  return {pump,hotel,cottage,tower,gantry,pine};
})();
