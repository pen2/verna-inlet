/* The stranded fishing boat and the municipal salt baths. All dimensions are metres. */
(() => {
  'use strict';
  const pi=Math.PI, tau=pi*2;
  const kit=()=>window.InletKit;
  const machines=()=>window.InletMachines;
  const areas=window.VernaAreas||(window.VernaAreas={});
  const mix=(a,b,t)=>a+(b-a)*t;
  const limit=t=>Math.max(0,Math.min(1,t));
  const soften=t=>{const a=limit(t);return a*a*(3-2*a);};
  const between=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  const step=(a,b,t)=>soften((t-a)/(b-a));
  const transform=(pose,p)=>V3.transform(V3.placement(pose),p);
  function random(seed){
    return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  }
  function cord(g,mat,points,thickness,segments=6){
    for(let i=1;i<points.length;i++)g.beam(mat,points[i-1],points[i],thickness,segments);
  }
  function strip(g,mat,a,b){
    const vertices=a.concat(b),ix=[];
    for(let i=1;i<a.length;i++)ix.push(i-1,i,i+a.length,i-1,i+a.length,i-1+a.length);
    g.mesh(mat,vertices,ix);
  }
  function domeHill(x,z,cx,cz,w,d,h){
    const f=Math.max(0,1-((x-cx)/w)**2-((z-cz)/d)**2);
    return h*f*f*(3-2*f);
  }
  function bank(x,z){
    const high=domeHill(x,z,-22,-6,14.8,21,6.6)+domeHill(x,z,-25,-25,12,16,3.5)
      +domeHill(x,z,19,-12,10,22,5.3)+domeHill(x,z,13,11,10,11,5.2)
      +domeHill(x,z,-3,21,17,13,7.2)+domeHill(x,z,-24,20,15,15,6.2)
      +domeHill(x,z,30,16,15,19,8.0);
    const strand=z+8.0-1.02*Math.sin(x*.32)-.56*Math.cos(x*.77);
    const flat=.020+.044*Math.sin(x*1.17+z*.42)+.037*Math.sin(z*.82-x*.49)
      +.040*Math.sin(z*.31+x*.38)+.012*Math.min(8,strand)
      +Math.min(0,strand)*.34+high*(1+.064*Math.sin(x*.67+z*.41)+.033*Math.cos(z*.89));
    const chute=domeHill(x,z,-.78,-7.17,4.67,4.15,2.95);
    const headland=domeHill(x,z,29.25,-22,13.22,12.0,1);
    return Math.max(flat-chute,-5.62+9.92*headland);
  }
  function mudflat(g,windowOnly=false){
    const pts=[],ix=[],nx=windowOnly?51:126,nz=windowOnly?43:138,end=windowOnly?8.02:44;
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const curve=u=>.5+.5*(.55*u+.45*u*u*u);
      const x=86*curve(2*i/nx-1)-43,z=mix(-42,end,curve(2*j/nz-1));
      pts.push([x,bank(x,z),z]);
      if(i&&j){const k=pts.length-1;ix.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1);}
    }
    const normals=pts.map(([x,y,z])=>V3.unit([bank(x-.16,z)-bank(x+.16,z),.32,bank(x,z-.16)-bank(x,z+.16)]));
    g.mesh('mud',pts,ix,normals,pts.map(([x,y,z])=>[x+.29*y,z-.47*y]));
  }
  // Average only part of each face normal. Rounded shoulders catch a soft band of
  // light while the broken undersides and the parting in the rock keep their relief.
  function wornSurface(g,vertices,faces){
    const world=vertices.map(point=>V3.transform(g.matrix,point)),normals=world.map(()=>[0,0,0]);
    for(const [a,b,c] of faces){
      const normal=V3.cross(V3.sub(world[b],world[a]),V3.sub(world[c],world[a]));
      for(const idx of [a,b,c])for(let k=0;k<3;k++)normals[idx][k]+=normal[k];
    }
    const mean=normals.map(V3.unit);
    for(const [a,b,c,mat,smooth] of faces){
      if(!g.faces.has(mat))g.faces.set(mat,[]);
      const packed=g.faces.get(mat),flat=V3.unit(V3.cross(V3.sub(world[b],world[a]),V3.sub(world[c],world[a])));
      const local=V3.unit(V3.cross(V3.sub(vertices[b],vertices[a]),V3.sub(vertices[c],vertices[a])));
      const axis=Math.abs(local[1])>.60?1:Math.abs(local[0])>Math.abs(local[2])?0:2;
      for(const index of [a,b,c]){
        const n=V3.unit(between(flat,mean[index],smooth)),p=vertices[index];
        packed.push(...world[index],...n,axis===0?p[2]:p[0],axis===1?p[2]:p[1]);
      }
    }
  }
  function rock(g,x,y,z,w,h,d,seed,mat='granite'){
    const r=random(seed),n=w+d>2.0?18:12,shape=[],rows=[],faces=[];
    const angle=r()*1.18,tiltX=(r()-.5)*.24,tiltZ=(r()-.5)*.20;
    const ca=Math.cos(angle),sa=Math.sin(angle);
    for(let i=0;i<n;i++){
      const a=tau*(i+(r()-.5)*.25)/n;
      const rad=.91+.072*Math.cos(3*a+.7)+.052*Math.sin(5*a-.38)+.063*(r()-.5);
      shape.push([Math.cos(a)*rad,Math.sin(a)*rad,(r()-.5)*.10]);
    }
    // Erosion along a weak stratum, with a steeper cleaved face above it.
    const cleft=Math.floor(r()*n),ledge=2+Math.floor(r()*3);
    const section=[[.77,-.23],[.97,.035],[1,.18],[.966,.39],[.875,.60],[.735,.77],[.55,.90],[.29,.987]];
    for(const [j,[radius,high]] of section.entries()){
      rows.push(shape.map(([u,v,noise],i)=>{
        const cut=(i-cleft+n)%n,broken=cut<3&&j>=ledge&&j<=ledge+2;
        const gouge=broken?.075+r()*.121:j===ledge?.028*r():0;
        const f=(radius-gouge)*(1+.023*Math.sin(i*1.87+j*.97)+.019*Math.cos(i*2.62-j*.56));
        const xx=u*w*f,zz=v*d*f;
        return [x+xx*ca-zz*sa,y+h*(high+noise*.24+tiltX*u+tiltZ*v+.029*Math.sin(i*1.28+j*.63)),z+xx*sa+zz*ca];
      }));
    }
    const vertices=rows.flat(),top=vertices.length;vertices.push([x+w*.046,y+h*1.007,z-d*.071]);
    for(let i=0;i<n;i++){
      const ii=(i+1)%n;
      for(let j=0;j<rows.length-1;j++){
        const a=j*n+i,b=(j+1)*n+i,c=(j+1)*n+ii,dIdx=j*n+ii,m=j<2?'wetrock':mat;
        const smooth=j===ledge||j===ledge-1?.19:j===3?.47:j<2?.32:.69;
        faces.push([a,b,c,m,smooth],[a,c,dIdx,m,smooth]);
      }
      faces.push([top,(rows.length-1)*n+ii,(rows.length-1)*n+i,mat,.82]);
    }
    wornSurface(g,vertices,faces);
    if(w+d<1.83)return;
    // Dark mineral-filled seams only run part of the way around an exposed face.
    for(let j=0;j<(w>1.42?2:1);j++){
      const left=[],right=[],start=Math.floor(r()*n),count=3+Math.floor(r()*4),layer=2+Math.floor(r()*3);
      for(let k=0;k<=count;k++){
        const i=(start+k)%n,a=rows[layer][i],b=rows[layer+1][i],part=.28+.38*r();
        const v=between(a,b,part);v[0]=x+(v[0]-x)*1.007;v[2]=z+(v[2]-z)*1.007;
        const width=.005*h+Math.sin(pi*k/count)*.018*h;
        left.push([v[0],v[1]-width,v[2]]);right.push([v[0],v[1]+width*.55,v[2]]);
      }
      strip(g,'wetrock',left,right);
    }
  }
  function coastalTrees(g){
    const r=random(16584),{treeCard}=kit();
    const woods=[[-19,-9,9.3,14,35],[-26,-22,9.1,12,32],[20,-12,7.4,17,41],
      [-11,16,15,10,44],[13,19,16,12,48],[-29,13,11,9,23]];
    for(const [cx,cz,w,d,count] of woods)for(let i=0;i<count;i++){
      const a=r()*tau,b=Math.sqrt(r()),x=cx+w*b*Math.cos(a),z=cz+d*b*Math.sin(a);
      const y=bank(x,z);
      const facingHouse=x>5&&x<34&&z<4.5-.52*x&&z>-33+.32*x;
      if(y<.48||facingHouse||(x>-15.9&&x<-5.8&&z>-12&&z<-.7))continue;
      const h=3.6+r()*7.25;
      treeCard(g,x,y-.08,z,h,r()<.71?'treePine':'treeBirch',r()*pi);
    }
  }
  function creekReeds(g,x,z,radius,seed,count){
    const r=random(seed);
    for(let i=0;i<count;i++){
      const a=r()*tau,d=radius*Math.sqrt(r()),xx=x+d*Math.cos(a),zz=z+d*.64*Math.sin(a),y=bank(xx,zz);
      if(y<-.39 || y>.60)continue;
      for(let j=0;j<4;j++){
        const bx=xx+(r()-.5)*.12,bz=zz+(r()-.5)*.12,h=.18+r()*.72,l=.07+r()*.15;
        const tip=j===0&&r()>.49;
        const blade=[],st=[],ids=[];
        for(let k=0;k<=4;k++){
          const u=k/4,taper=(1-u*.96)*.015;
          for(const sign of [-1,1]){
            blade.push([bx+sign*taper+l*u*u,y+h*u,bz+l*u*.25]);
            st.push([h*u*u,0]);
          }
          if(k){const n=k*2;ids.push(n-2,n-1,n,n-1,n,n+1);}
        }
        g.mesh('reed',blade,ids,null,st);
        if(tip)g.mesh('rush',[[bx+l-.026,y+h,bz+l*.25],[bx+l+.026,y+h,bz+l*.25],[bx+l+.048,y+h+.11,bz+l*.25],[bx+l+.012,y+h+.11,bz+l*.25]],
          [0,1,2,0,2,3],null,[[h,0],[h,0],[h*1.22,0],[h*1.22,0]]);
      }
    }
  }
  function weeds(g,x,z,radius,seed,count){
    const r=random(seed);
    for(let i=0;i<count;i++){
      const a=r()*tau,d=radius*Math.sqrt(r()),bx=x+Math.cos(a)*d,bz=z+Math.sin(a)*d*.45;
      if(bank(bx,bz)<-.39)continue;
      for(let j=0;j<3;j++){
        const t=a+(r()-.5)*2.3,len=.15+r()*.47,width=.018+r()*.041,aa=[],bb=[];
        for(let k=0;k<=4;k++){
          const f=k/4,dx=Math.cos(t),dz=Math.sin(t),c=.061*Math.sin(f*6.0+a);
          const xx=bx+dx*len*f-dz*c,zz=bz+dz*len*f+dx*c;
          const ww=width*Math.sin(.18+f*2.9),y=bank(xx,zz)+.022+.027*Math.sin(f*3.14);
          aa.push([xx-dz*ww,y,zz+dx*ww]);bb.push([xx+dz*ww,y+.005,zz-dx*ww]);
        }
        strip(g,j%2?'kelp':'fern',aa,bb);
      }
    }
  }
  function puddle(s,x,z,w,d,y,seed){
    const r=random(seed),shape=[],ix=[],n=27;
    for(let i=0;i<n;i++){
      const a=tau*i/n,rad=.80+.11*Math.sin(3*a+.24)+.10*r();
      shape.push([x+w*rad*Math.cos(a),0,z+d*rad*Math.sin(a)]);
      ix.push(0,1+(i+1)%n,1+i);
    }
    s.move(()=>({y}),g=>g.mesh('water',[[x,0,z],...shape],ix),true);
  }
  function coastDress(s){
    const g=s.static,r=random(1412);
    for(const [cx,cz,w,d,count,size] of [[-10,-13,5.2,4.2,29,1.28],[14,-14,6.5,7.3,34,1.48],
      [13,5,5.6,8.1,23,.91],[-12,4,5.1,4.8,21,1.10],[-4,11,7,5,16,1.16],[-23,-32,9,5,17,1.70]]){
      for(let i=0;i<count;i++){
        const t=tau*r(),n=Math.sqrt(r()),x=cx+w*n*Math.cos(t),z=cz+d*n*Math.sin(t),y=bank(x,z);
        const a=(.54+r()*.96)*size;
        rock(g,x,y-.07,z,a,.24+a*(.34+r()*.55),a*(.6+r()*.42),r()*1e7);
      }
    }
    for(const [x,z,a,b,c] of [[-1.86,-3.80,.64,.44,.42],[.26,-4.74,.74,.30,.37],
      [5.68,1.78,.78,.54,.68],[-.3,-7.9,1.03,.46,.68],[1.77,-4.50,.38,.29,.51],
      [-3.12,-7.4,.62,.39,.40],[-2.71,.71,.47,.29,.62],[4.46,-6.88,.70,.37,.59]]){
      rock(g,x,bank(x,z)-.06,z,a,b,c,r()*1e7,'wetrock');
    }
    for(const [cx,cz,w,d] of [[-.43,-4.13,2.65,1.17],[5.1,-2.65,3,.66],[-2,2,3.3,.72],[-7.37,-1.20,3.4,1.22],[2.7,-7.7,5.1,.92]]){
      for(let i=0;i<66;i++){
        const a=tau*r(),n=Math.sqrt(r()),x=cx+Math.cos(a)*n*w,z=cz+Math.sin(a)*n*d,rr=.025+r()**2*.115;
        g.ball(i%8===0?'sill':i%3?'wetrock':'granite',x,bank(x,z)+.003,z,rr*1.34,rr*.42,rr,5);
      }
      weeds(g,cx,cz,w*.57,19+Math.floor(r()*1e5),19);
    }
    for(const [x,z,radius,num] of [[-7.9,1.4,2.4,29],[5.65,-4.0,1.4,23],[8.8,5.8,3,40],
      [-9.6,-.1,2.3,37],[-4.8,8.6,2.7,22],[8.9,-7.1,1.8,16]])creekReeds(g,x,z,radius,r()*1e7,num);
    const pools=[[.93,-6.50,1.6,.54,.039],[-1.79,-1.53,1.02,.49,.045],
      [5.52,-5.34,2.50,.62,.060],[-3.54,2.56,1.39,.46,.067],[6.8,5.33,1.33,.41,.115],[-7.0,-.51,1.18,.39,.078]];
    pools.forEach(([x,z,w,d,y],i)=>puddle(s,x,z,w,d,y,84+i));
    // The lower tide reveals fans of angular flakes shed from the bluff.
    const scree=random(6119);
    for(const [x,z] of [[-6.03,-4.12],[5.94,1.65],[8.53,3.59],[4.66,-6.57]]){
      for(let i=0;i<34;i++){
        const dx=x+(scree()-.5)*1.74,dz=z+(scree()-.5)*.84;
        const a=.021+.134*scree()**2;
        g.group({x:dx,y:bank(dx,dz)-.02*a,z:dz,s:a,ry:scree()*tau},()=>{
          g.mesh(i%4?'granite':'sill',[[-1,-.19,-.37],[.48,-.26,-.66],[1,0,.04],[.42,-.18,.53],[-.62,-.13,.26],[-.59,.41,-.28],[.55,.22,.10]],
            [0,1,5,1,2,6,1,6,5,2,3,6,3,4,6,4,5,6,4,0,5]);
        });
      }
    }
    // Wet kelp follows a scalloped strandline instead of a uniform scatter.
    for(let k=0;k<16;k++){
      const xx=-8.0+k*.98,zz=-6.55+.86*Math.sin(xx*.39)+.28*Math.cos(xx*.77);
      weeds(g,xx,zz,.64,345+k,5);
    }
    coastalTrees(g);
  }
  const boatPose={x:1.14,y:.055,z:3.2,ry:-2.72};
  function boatPoint(x,y,z){
    const c=Math.cos(boatPose.ry),a=Math.sin(boatPose.ry);
    return [boatPose.x+c*x+a*z,boatPose.y+y,boatPose.z-a*x+c*z];
  }
  function fishingBoat(g,grounded){
      PortProps.boat(g);
      // The former fisher still has his gill net on the foredeck. Its cork line
      // and the wooden capstan frame the first view from beside the wheelhouse.
      for(const side of [-1,1]){
        g.bevel('castIron',side*.28,1.20,1.66,.093,.36,.23);
        g.bevel('iron',side*.28,1.033,1.66,.155,.058,.40);
        for(const z of [1.51,1.81])g.cyl('steel',side*.28,1.073,z,.018,.018,.027,6);
        g.beam('castIron',[side*.239,1.38,1.66],[side*.264,1.38,1.66],.196,24);
        g.torus('brass',side*.251,1.38,1.66,.191,.011,'x');
        for(let i=0;i<10;i++){
          const a=i*pi*.2,yy=1.38+.129*Math.cos(a),zz=1.66+.129*Math.sin(a);
          g.beam('steel',[side*.26,yy,zz],[side*.274,yy,zz],.013,6);
        }
        g.beam('brass',[side*.28,1.38,1.66],[side*.37,1.38,1.66],.082,10);
      }
      g.beam('timber',[-.32,1.37,1.66],[.32,1.37,1.66],.134,12);
      for(let i=0;i<11;i++)g.torus('rope',-.22+.044*i,1.38,1.66,.143,.020,'x');
      g.beam('iron',[.36,1.37,1.66],[.36,1.51,1.81],.030,7);
      g.beam('timber',[.36,1.51,1.81],[.49,1.51,1.81],.032,7);
      for(let i=0;i<8;i++){
        const x=.29+.052*i;
        cord(g,'rope',[[x,.99,1.33],[x-.13,1.086,1.63],[x-.01,1.05,1.86],[x-.18,1.11,2.29]],.010,5);
        for(let j=0;j<7;j++){
          const z=1.32+j*.13;g.beam('rope',[x-.08,1.074,z],[x+.03,1.075,z+.10],.008,4);
        }
      }
      for(let i=0;i<6;i++){
        const u=i/5;g.ball('rope',.53-.18*u,1.135,1.38+.86*u,.053,.040,.067,8);
      }
      // Creels, float corks and a wooden fish box left on the working afterdeck.
      const bx=.30,bz=-2.31;
      for(const z of [-.24,.24])g.box('timber',bx,1.23,bz+z,.80,.31,.048);
      for(const x of [-.38,.38])g.box('timber',bx+x,1.23,bz,.048,.31,.48);
      for(let i=0;i<5;i++)g.ball('rope',bx-.24+i*.115,1.19+.015*(i%2),bz,.078,.066,.073,7);
      for(const z of [-1.55,-2.03]){
        g.torus('rope',-.52,1.22,z,.19,.019);
        for(let i=0;i<8;i++){
          const a=i*tau/8;
          g.beam('rope',[-.52+.19*Math.cos(a),1.22+.19*Math.sin(a),z],
            [-.52+.14*Math.cos(a+.30),1.22+.14*Math.sin(a+.30),z+.28],.012,5);
        }
      }
      if(!grounded)return;
      for(const offset of [-.24,.24]){
        cord(g,'rope',[[-.77,1.47,1.78+offset],[-.96,1.01,1.83+offset],[-1.44,.50,2.04+offset],[-1.97,.04,2.23+offset]],.025);
      }
      for(let j=0;j<5;j++){
        const f=(j+.24)/5,x=mix(-.93,-1.96,f),y=mix(1.02,.04,f),z=mix(1.82,2.23,f);
        g.beam('timber',[x,y,z-.27],[x,y,z+.27],.052,7);
      }
  }
  function basaltLanding(g){
    const outline=[[-6.56,-5.03],[-6.65,-6.94],[-7.40,-8.25],[-8.86,-9.71],[-10.62,-10.43],[-12.76,-9.53],
      [-14.10,-7.63],[-14.26,-5.50],[-13.43,-3.66],[-11.49,-3.04],[-9.37,-3.22],[-7.68,-3.87]];
    const ring=[],rows=[],cx=-10.28,cz=-6.71,r=random(143911);
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length],n=3+(i%2);
      for(let j=0;j<n;j++){
        const f=j/n,x=mix(a[0],b[0],f),z=mix(a[1],b[1],f),shift=j===0?0:(r()-.49)*.26;
        const len=Math.hypot(x-cx,z-cz);
        ring.push([x+shift*(x-cx)/len,z+shift*(z-cz)/len]);
      }
    }
    const layers=[[-.23,1.14],[.31,1.11],[.54,1.048],[.70,1.074],[.91,1.045],[1.24,1.025],[1.37,1.043],[1.58,1.011],[1.83,.974]];
    for(const [row,[y,k]] of layers.entries()){
      rows.push(ring.map(([x,z],i)=>{
        const loss=(row===3||row===6)&&i%5<3?.016+.041*r():0;
        const j=k-loss+.015*Math.sin(i*2.27+row*.89)+.014*Math.cos(i*.96-row*.35);
        const undulation=.115*Math.sin(i*.37)+.052*Math.sin(i*.93+.72*row);
        return [cx+(x-cx)*j,y+undulation,cz+(z-cz)*j];
      }));
    }
    const top=rows.at(-1),inner=[.69,.36].map(f=>top.map(([x,y,z],i)=>[
      mix(cx,x,f),mix(1.91,y,f)+.022*Math.sin(i*.79+f),mix(cz,z,f)]));
    const stack=[...rows,...inner],n=ring.length,vertices=stack.flat(),faces=[],cap=vertices.length;
    vertices.push([cx,1.91,cz]);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      for(let k=0;k<stack.length-1;k++){
        const mat=k<2?'wetrock':k===5&&i%13===1?'moss':'granite';
        const smooth=k===2||k===5?.16:k>=7?.68:.49,a=k*n+i,b=k*n+j,c=(k+1)*n+j,d=(k+1)*n+i;
        faces.push([a,b,c,mat,smooth],[a,c,d,mat,smooth]);
      }
      faces.push([cap,(stack.length-1)*n+i,(stack.length-1)*n+j,'granite',.84]);
    }
    wornSurface(g,vertices,faces);
    for(let run=0;run<15;run++){
      const curve=[],other=[],start=Math.floor(r()*n),len=2+Math.floor(r()*6),base=2+Math.floor(r()*5);
      for(let k=0;k<=len;k++){
        const idx=(start+k)%n,m=Math.min(7,base+(k>len*.68&&run%3===0?1:0));
        const p=between(rows[m][idx],rows[m+1][idx],.29+.24*r());
        const x=cx+(p[0]-cx)*1.005,z=cz+(p[2]-cz)*1.005,width=.003+.012*Math.sin(pi*k/len);
        curve.push([x,p[1]-width,z]);other.push([x,p[1]+width,z]);
      }
      strip(g,'wetrock',curve,other);
    }
    for(const [x,z] of [[-9.0,-3.50],[-8.37,-4.09],[-11.3,-3.16],[-11.62,-9.61],[-13.1,-6.45]]){
      rock(g,x,1.77,z,.52,.19,.62,2017-x*60,'moss');
    }
    for(const [x,y,z,w,h,d] of [[-7.03,.04,-4.36,1.19,.94,.72],[-7.32,.62,-4.21,1.10,.71,.57],
      [-8.45,.13,-3.35,1.32,.74,.73],[-6.98,.10,-7.65,.91,.71,.78],[-8.53,.31,-8.94,1.27,.98,.95],
      [-10.24,1.75,-4.20,1.06,.30,.87],[-8.95,1.77,-7.35,.50,.22,.55]]){
      rock(g,x,y,z,w,h*.81,d,56+Math.floor(-x*817));
    }
    for(const [x,y,z,w,h,d] of [[-6.84,.27,-7.33,.60,.20,.48],[-6.83,.78,-6.95,.53,.27,.38],
      [-7.28,1.15,-7.76,.69,.29,.43],[-7.96,.80,-3.83,.83,.23,.58],[-8.67,1.14,-3.54,.65,.29,.45],
      [-9.51,.25,-3.02,.91,.25,.59],[-9.00,.13,-2.74,.46,.12,.38]])
      rock(g,x,y,z,w,h,d,129+Math.floor(-x*950));
    for(let i=0;i<63;i++){
      const idx=6+Math.floor(r()*(ring.length-10)),p=rows.at(-1)[idx],f=.70+r()*.26;
      const x=mix(cx,p[0],f),z=mix(cz,p[2],f),yy=mix(1.91,p[1],f);
      if(x>-9.36&&Math.abs(z+5.97)<.74)continue;
      for(let j=0;j<5;j++){
        const dx=(r()-.5)*.084,dz=(r()-.5)*.074;
        g.mesh(j===0?'rope':'fern',[[x+dx-.012,yy,z+dz],[x+dx+.012,yy,z+dz],[x+dx+.06*r(),yy+.082+r()*.23,z+dz+.05]],[0,1,2]);
      }
    }
  }
  function bathEntrance(g,s=null){
    // The service porch is tucked into the rock and faces the waterfront sideways.
    g.group({x:-9.32,y:3.985,z:-6.09,ry:1.46},()=>{
      g.box('stone',0,-.07,.28,3.75,.17,1.32);
      g.box('brick',-1.38,1.49,-.21,1.10,2.98,.53);
      g.box('brick',1.40,1.49,-.21,1.15,2.98,.53);
      g.box('brick',0,2.74,-.21,1.68,.49,.55);g.box('sill',0,2.99,-.20,4.13,.18,.78);
      g.box('tar',0,1.24,-3.41,3.48,2.54,.16);
      g.box('stone',0,-.062,-1.87,3.46,.14,3.54);
      g.box('tile',0,1.25,-3.29,3.41,2.5,.062);
      g.box('iron',.6,.782,-3.16,1.8,.046,.119);
      for(const x of [-.97,-.63,-.29,.05,.39,.73,1.07]){
        g.beam('iron',[x,.089,-3.096],[x,2.06,-3.096],.026,9);
      }
      g.box('timber',0,.94,-3.05,2.77,.072,.24);
      for(const x of [-.80,.80])g.box('sill',x,1.25,-.13,.15,2.50,.68);
      g.bevel('timber',0,2.46,-.01,1.65,.18,.53,.017);
      g.bevel('castIron',0,2.73,.112,1.41,.35,.094,.018);
      g.quad('bathSign',[-.664,2.585,.161],[.664,2.585,.161],[.664,2.875,.161],[-.664,2.875,.161]);
      for(const t of [-1,1]){
        for(let i=0;i<8;i++)g.bevel('sill',.839*t,.154+i*.305,.173,i%2?.227:.184,.297,.112,.007);
        for(const y of [2.605,2.855])g.ball('brass',t*.64,y,.166,.014,.014,.009,7);
        g.beam('iron',[1.80*t,2.36,.079],[1.80*t,2.94,.63],.023,8);
      }
      g.group({x:-.77,z:-.13,ry:-1.23},()=>{
        for(let i=0;i<6;i++)g.box('timber',.12+i*.23,1.17,0,.215,2.30,.08);
        for(const y of [.37,1.91]){
          g.bevel('iron',.61,y,.059,1.17,.065,.033,.006);
          g.cyl('castIron',.016,y,.066,.04,.04,.21,12);
          for(let i=0;i<5;i++)g.beam('steel',[.11+i*.249,y,.072],[.11+i*.249,y,.086],.014,6);
        }
        g.bevel('brass',1.22,1.04,.057,.096,.28,.044,.008);
        g.beam('brass',[1.22,1.096,.074],[1.22,1.096,.18],.024,10);
        g.beam('bakelite',[1.22,1.096,.18],[1.051,1.096,.18],.022,10,.029);
      });
      g.box('brick',-1.85,1.52,-2.51,.39,3.13,4.9);g.box('brick',1.84,1.45,-2.32,.39,2.92,4.56);
      g.group({z:-2.07,y:3.21,rx:.10},()=>g.box('slate',0,0,0,4.28,.16,5.58));
      for(const x of [-2.02,-1.08,-.13,.86,1.86])g.beam('iron',[x,3.52,-4.70],[x,2.98,.73],.023,6);
      g.beam('copper',[-2.05,3.01,.69],[2.05,3.01,.69],.10,9);
      kit().pipe(g,[[1.81,2.97,.68],[1.81,2.67,.28],[1.81,.21,.28],[2.04,.12,.55]],.063,'copper');
      g.box('slate',1.33,1.75,.091,.53,.31,.057);
      for(let i=0;i<3;i++)g.box('sill',1.33,1.82-i*.065,.124,.32-.05*i,.012,.013);
      const socket=[-.99,2.93,.56];
      g.beam('iron',[-.99,2.93,.12],socket,.033,8);
      const lantern=m=>{
        m.cyl('dark',0,-.179,0,.015,.015,.358,7);
        m.cyl('brass',0,-.37,0,.058,.044,.072,12);
        m.cyl('castIron',0,-.432,0,.18,.058,.094,16);
        m.cyl('porcelain',0,-.48,0,.151,.151,.013,16);
        m.ball('glow',0,-.561,0,.076,.101,.076,12);
        m.torus('brass',0,-.566,0,.105,.007,'y');
        for(let j=0;j<6;j++){
          const x=.105*Math.cos(tau*j/6),z=.105*Math.sin(tau*j/6);
          m.beam('iron',[x,-.477,z],[x,-.625,z],.006,5);
          m.beam('iron',[x,-.625,z],[0,-.682,0],.006,5);
        }
      };
      if(s){
        const a=V3.transform(g.matrix,socket);
        s.porch=[a[0],a[1]-.62,a[2]];
        s.move(kit().pendulum(s,0,...a,.56,.18),lantern);
      }else g.group({x:socket[0],y:socket[1],z:socket[2]},()=>lantern(g));
      for(const x of [-1.52,-.81,.04,.77,1.61])g.box('slate',x,3.03,.66,.85,.08,.21);
      g.box('stone',0,.07,.78,2.13,.14,.42);
    });
  }
  const lowRaft=[3.70,-6.10],highRaft=[-5.14,-5.83];
  const raftRise=3.66;
  const drySea=-.56,fullSea=2.88;
  const raftAt=q=>[mix(lowRaft[0],highRaft[0],q),.15+raftRise*soften(q),mix(lowRaft[1],highRaft[1],q)+.38*Math.sin(pi*q)];
  const raftEye=q=>{const a=raftAt(q);return [a[0],a[1]+1.81,a[2]+.08];};
  const shoreEye=[1.96,1.65,.41],quayEye=[-7.29,5.59,-5.86];
  function raftRide(from,to,p){
    if(!(((from==='shore'||from==='raft')&&to==='landing')||(from==='landing'&&to==='shore')))return null;
    const q=to==='shore'?1-limit(p):from==='raft'?.39+.61*limit(p):limit(p),amount=step(.39,.84,q);
    const lower=raftEye(0),upper=raftEye(1);
    const frames=[[0,shoreEye],[.11,[3.20,1.64,-1.52]],[.23,[3.89,1.64,-3.54]],
      [.32,[3.74,1.79,-4.89]],[.39,lower],[.84,upper],[.924,[-6.34,5.65,-5.80]],[1,quayEye]];
    let eye;
    if(q>=.39&&q<=.84)eye=raftEye(amount);
    else{
      let i=1;while(i<frames.length-1&&q>frames[i][0])i++;
      eye=between(frames[i-1][1],frames[i][1],limit((q-frames[i-1][0])/(frames[i][0]-frames[i-1][0])));
    }
    return {eye,amount};
  }
  function liftedWater(s,returned){
    const g=s.static,contour=[[1.0,.0],[.90,.10],[.76,.39],[.65,.77],[.55,.98],[.43,1.0],[0,1]];
    const ride=v=>returned?1:limit(v.raftRide||0);
    const tide=v=>returned?1:limit(v.tide||0);
    if(!returned){
      // A visible stream climbs toward the high shelf behind the raft. The separate
      // travelling swell under its timbers is broad enough to keep the raft level.
      s.move(v=>({y:mix(drySea-.31,.075,step(0,.21,tide(v))),sy:.018+.982*tide(v)}),gg=>{
        const pts=[],ix=[],across=[-1,-.83,-.54,-.24,0,.25,.52,.85,1],n=52;
        for(let i=0;i<=n;i++){
          const f=i/n,q=limit((f-.04)/.90),pos=raftAt(q),end=.32+.68*step(0,.14,f)*(1-step(.86,1,f));
          for(const u of across){
            const x=mix(4.50,-7.52,f)+.22*u*Math.cos(f*8.4),z=pos[2]-1.80+.29*Math.sin(f*9.1)+(1.05+.29*Math.sin(f*7.5))*u*end;
            const rise=(pos[1]-.075)*(.48+.52*end),k=Math.max(0,1-Math.abs(u)**2.15);
            pts.push([x,rise*k+.023*Math.sin(f*23+u*5)*k,z]);
          }
          for(let j=1;i&&j<across.length;j++){
            const b=i*across.length+j;
            ix.push(b-across.length-1,b,b-1,b-across.length-1,b-across.length,b);
          }
        }
        gg.mesh('cascade',pts,ix);
      },true);
    }
    s.move(v=>{
      const pos=raftAt(ride(v)),spread=mix(.62,1,step(0,.73,tide(v)));
      return {x:pos[0],y:.065,z:pos[2],sx:spread,sz:spread,sy:(pos[1]-.065)*(.02+.98*tide(v))};
    },gg=>{
      const n=48;
      for(let j=0;j<contour.length-1;j++){
        const pts=[],ix=[];
        for(let i=0;i<=n;i++){
          const a=tau*i/n,b=.82+.18*Math.cos(a-.10);
          for(const [r,h] of [contour[j],contour[j+1]]){
            const x=3.32*r*(1+.076*Math.cos(a*3+.79))*Math.cos(a),z=2.63*r*(1+.064*Math.sin(a*4.0))*Math.sin(a);
            pts.push([x-.17*r*r,h+(1-h)*.065*b*Math.sin(pi*r),z+.21*r*r]);
          }
          if(i){const k=i*2;ix.push(k-2,k-1,k+1,k-2,k+1,k);}
        }
        gg.mesh(j<4?'cascade':'water',pts,ix);
      }
    },true);
    s.move((v,t)=>{
      const pos=raftAt(ride(v));
      return {x:pos[0],y:pos[1]-.05+.009*Math.sin(t*.57),z:pos[2],rz:.004*Math.sin(t*.61)};
    },gg=>{
      for(let i=0;i<8;i++){
        const x=-1.12+i*.32,z=1.25-(i%3)*.055;
        gg.beam('timber',[x,.02,-1.18],[x,.02,z],.151,9,.134);
        gg.beam('endgrain',[x,.02,z],[x,.02,z+.018],.132,9);
        gg.beam('endgrain',[x,.02,-1.192],[x,.02,-1.18],.149,9);
      }
      for(const z of [-.80,.79]){
        gg.box('timber',0,.17,z,2.63,.15,.16);
        for(const x of [-1.03,.88])for(const a of [-.038,.038])gg.torus('rope',x+a,.092,z,.161,.020,'x');
      }
      for(let i=0;i<10;i++)kit().splitBoard(gg,0,.205,-1.02+i*.22,2.63-(i%3)*.05,.074,.204,384+i);
      for(const x of [-.98,.96]){
        gg.beam('timber',[x,.24,-1.00],[x,.94,-1.00],.042,8);
        gg.torus('rope',x,.83,-1,.055,.015,'y');
      }
      gg.beam('rope',[-.98,.85,-1],[.96,.85,-1],.019,6);
    });
    // Mooring loop slips off the shore bollard as the raft leaves.
    s.move(v=>({x:4.05,y:.22,z:-4.55,sy:Math.max(.015,1-ride(v)*9),sz:Math.max(.02,1-ride(v)*9)}),gg=>{
      gg.torus('rope',0,.025,0,.092,.019,'y');
      cord(gg,'rope',[[0,.025,0],[.09,-.034,-.25],[.16,.08,-.62],[.17,.10,-.80]],.024,7);
    });
    // The loading footboard is low, fixed and only 75 cm long. Nothing joins it to
    // the upper quay over eight metres away after the raft casts off.
    for(const x of [3.37,4.05]){
      g.beam('timber',[x,-.15,-4.51],[x,.20,-4.51],.059,7);
      g.beam('timber',[x,.15,-4.27],[x,.17,-5.03],.048,7);
    }
    for(let j=0;j<4;j++)g.box('timber',3.70,.19,-4.38-j*.174,.85,.065,.155);
  }
  function blackFragments(s){
    const g=s.static;
    const r=random(7731);
    weeds(g,8.72,3.08,.76,1751,12);
    rock(g,9.34,bank(9.34,3.48)-.06,3.48,.61,.43,.53,819,'wetrock');
    for(const [dx,dz,w,h,d] of [[-.36,-4.06,.24,.245,.14],[.01,-4.23,.16,.189,.12],
      [-.72,-4.22,.11,.124,.10],[-.15,-3.82,.085,.084,.073],[.31,-3.98,.059,.055,.07]]){
      const x=dx+8.92,z=dz+7.08,y=bank(x,z)-.015;
      const pts=[[x-w,y,z+d*.30],[x-w*.64,y,z-d],[x+w*.20,y,z-d*.92],[x+w,y,z+d*.2],[x+w*.38,y,z+d],
        [x-w*.53,y+h*.80,z-d*.12],[x+w*.26,y+h,z+d*.1],[x+w*.63,y+h*.50,z+d*.54]];
      g.mesh('blackglass',pts,[0,1,5,1,2,6,1,6,5,2,3,6,3,7,6,3,4,7,4,5,7,4,0,5,5,6,7]);
      g.beam('glass',pts[5],pts[6],.0038,4);
      // A chipped lip is thin enough to see the sand behind it in transmitted light.
      const lip=[[x+w*.22,y+h*.98,z+d*.105],[x+w*.65,y+h*.75,z+d*.01],
        [x+w*.82,y+h*.53,z+d*.54],[x+w*.63,y+h*.50,z+d*.54]];
      s.panes.quad('glass',...lip);g.beam('blackglass',lip[1],lip[2],.0032,4);
      const xx=x+.05,zz=z+.004;g.ball('oil',xx,bank(xx,zz)+.009,zz,w*1.13,.015,d*1.02,9);
      for(let j=0;j<3;j++){
        const px=x+.10+r()*.32,pz=z-.08+r()*.18;g.ball('oil',px,bank(px,pz)+.013,pz,.023+r()*.051,.009,.016+r()*.035,7);
      }
    }
  }
  const pierLevel=3.36;
  const housePose={x:29.25,y:4.25,z:-21.75,ry:-.88};
  const veraHead=transform(housePose,[.34,4.64,1.91]);
  const bollardLocal=[1.57,pierLevel+.33,-1.70];
  const bollard=boatPoint(...bollardLocal);
  function berth(g,windowOnly=false){
    // The long timber pier is also present above the mud in the first scene.
    g.group({x:boatPose.x,z:boatPose.z,ry:boatPose.ry},()=>{
      const first=windowOnly?-3.42:-14.49;
      for(const zz of [-14.22,-11.72,-8.92,-6.05,-3.56,-1.13,.81].filter(z=>z>=first-.2)){
        for(const xx of [1.67,3.06]){
          const top=pierLevel+.02+((xx>2&&zz>-4)?.25:0);
          kit().piling(g,xx,-.26,zz,top+.26);
          g.cyl('endgrain',xx,top+.010,zz,.124,.124,.017,9);
          g.beam('iron',[xx,-.04,zz-.32],[xx,pierLevel-.25,zz+.44],.043,7);
        }
        g.box('timber',2.37,pierLevel-.29,zz,1.86,.29,.25);
      }
      for(const x of [1.70,2.36,3.03])g.box('tar',x,pierLevel-.15,(1.26+first)*.5,.15,.21,1.26-first);
      for(let j=0;j<76;j++){const zz=-14.49+j*.206;if(zz>=first)kit().splitBoard(g,2.36,pierLevel-.045,zz,1.73,.095,.193,j);}
      for(const zz of [-13.9,-11.26,-8.64,-6.0,-3.47,.81].filter(z=>z>=first-.07))g.beam('timber',[3.15,pierLevel,zz],[3.15,pierLevel+.83,zz],.060,7);
      const posts=[-13.9,-11.26,-8.64,-6.0,-3.47,.81].filter(z=>z>=first-.07);
      for(let i=1;i<posts.length;i++)kit().line(g,[3.15,pierLevel+.74,posts[i-1]],[3.15,pierLevel+.74,posts[i]],.16,.088,.026);
      for(const [yy,rr] of [[pierLevel+.145,.088],[pierLevel+.292,.116]])
        g.cyl('iron',bollardLocal[0],yy,bollardLocal[2],rr,rr,.13,11);
      if(!windowOnly)g.box('sill',2.41,pierLevel-.26,-15.2,2.09,.52,1.75);
      const x=2.95,z=-.97;
      g.box('iron',x,pierLevel+.54,z,.15,1.08,.15);
      g.cyl('iron',x,pierLevel+1.15,z,.124,.111,.21,11);
      g.cyl('amber',x,pierLevel+1.33,z,.080,.080,.14,11);
      g.cyl('slate',x,pierLevel+1.43,z,.14,.050,.08,11);
    });
  }
  function shorelineHouse(s,returned){
    const g=s.static,h=6.04,w=7.30,depth=5.45,front=depth/2;
    g.group(housePose,()=>{
      g.box('stone',0,-1.09,0,w+.48,2.63,depth+.47);
      for(const [x,z,sx,d] of [[-3.59,2.87,1.70,1.27],[-2.35,3.91,1.64,1.13],
        [.25,4.39,2.02,1.44],[2.79,3.31,1.68,1.52],[4.09,.61,1.65,1.46],[-4.07,-1.28,1.61,1.05]])
        rock(g,x,-2.13,z,sx,1.79,d,Math.round(1277+x*69),'granite');
      for(const side of [-1,1]){
        g.box('plaster',side*w*.50,h*.5,0,.39,h,depth);
        g.box('sill',side*(w*.5+.06),2.91,0,.25,.13,depth+.08);
        for(const zz of [-1.40,1.02]){
          g.group({x:side*(w*.5+.20),z:zz,ry:side*pi/2},()=>{
            for(const y of [1.06,3.97]){
              g.box('timber',0,y+.65,0,1.0,1.43,.078);
              g.box('glass',0,y+.65,.041,.86,1.30,.03);
              for(const yy of [y,y+.74,y+1.30])g.box('timber',0,yy,.071,.96,.060,.068);
              g.box('timber',0,y+.65,.07,.056,1.30,.070);
            }
          });
        }
      }
      g.box('brick',0,h*.50,-front,w,h,.39);
      function faceRow(base,high,holes,mat){
        let left=-w/2;
        for(const [x,wide,bot,top] of holes){
          const a=x-wide*.5,b=x+wide*.5;
          if(a>left)g.box(mat,(a+left)/2,(high+base)/2,front,a-left,high-base,.38);
          if(bot>base)g.box(mat,x,(bot+base)/2,front,wide,bot-base,.38);
          if(top<high)g.box(mat,x,(top+high)/2,front,wide,high-top,.38);
          left=b;
        }
        if(left<w/2)g.box(mat,(left+w/2)/2,(high+base)/2,front,w/2-left,high-base,.38);
      }
      const sideX=[-2.36,2.40],lower=[[-2.36,1.14,.93,2.35],[.02,1.20,.18,2.41],[2.40,1.14,.93,2.35]];
      faceRow(0,3.02,lower,'plaster');
      faceRow(3.02,h,[[sideX[0],1.02,4.0,5.32],[.13,1.65,4.08,5.50],[sideX[1],1.03,4.00,5.32]],'plaster');
      for(const x of sideX)for(const [y,ww,hh] of [[.93,1.1,1.40],[4.0,1.0,1.31]]){
        kit().windowFrame(g,x,y,front+.01,ww,hh,true);
        for(const sx of [-1,1])g.box('timber',x+sx*(ww*.50+.183),y+hh*.5,front+.16,.32,hh+.08,.077);
      }
      g.box('timber',.02,1.23,front-.046,1.15,2.10,.13);
      for(const yy of [.74,1.65])g.box('boathull',.02,yy,front+.050,.89,.67,.067);
      for(const yy of [.31,3.03,5.79])g.box('sill',0,yy,front+.106,w+.18,.117,.27);
      // A real upstairs room: floor, chest-height masonry sill, two jambs, an
      // open casement and a rear wall more than two metres behind the glass.
      g.box('timber',.13,3.055,1.02,2.44,.15,3.15);
      g.box(returned?'amber':'plaster',.13,4.40,.04,2.44,2.66,.12);
      g.box('timber',.13,5.74,1.29,2.46,.12,2.62);
      for(const sx of [-1,1]){
        const xx=.13+sx*1.15;g.box('plaster',xx,4.41,1.25,.13,2.6,2.67);
        g.box('timber',.13+sx*.805,4.80,front+.008,.089,1.46,.20);
      }
      g.box('sill',.13,4.075,front+.065,1.92,.145,.48);
      g.box('timber',.13,5.48,front+.045,1.77,.11,.22);
      g.box('timber',.13,5.23,front+.05,1.65,.068,.12);
      g.box('timber',-.535,4.78,front+.05,.052,1.33,.11);
      g.group({x:-.665,y:4.15,z:front+.10,ry:-1.03},()=>{
        for(const xx of [0,.64])g.box('timber',xx,.52,0,.047,1.07,.047);
        for(const yy of [0,.51,1.04])g.box('timber',.32,yy,0,.67,.045,.047);
      });
      if(returned)g.group({x:.33,y:3.15,z:2.00,ry:-.10,rx:.075},()=>PortProps.vera(g));
      const rw=w/2+.27,rd=front+.29,top=h+2.04;
      g.mesh('slate',[[-rw,h,-rd],[rw,h,-rd],[rw,top,0],[-rw,top,0],[-rw,h,rd],[rw,h,rd]],[0,1,2,0,2,3,3,2,5,3,5,4]);
      for(const x of [-w*.5,w*.5])g.mesh('plaster',[[x,h,-front],[x,top,0],[x,h,front]],[0,1,2]);
      g.box('timber',0,h,rd,w+.63,.15,.16);
      g.box('brick',1.85,top-.23,-.84,.48,2.06,.53);g.box('sill',1.85,top+.81,-.84,.69,.14,.71);
      kit().pipe(g,[[-3.59,5.93,front+.31],[-3.56,5.74,front+.27],[-3.56,.58,front+.27],[-3.63,.33,front+.57]],.061,'copper');
    });
  }
  function launchPose(q){
    const a=soften(q||0);
    return {x:boatPose.x-10.4*a+2.05*a*a,y:fullSea-.49+.036*Math.sin(a*11.3),
      z:boatPose.z-25*a-3.2*a*a,ry:boatPose.ry-.15*a,rz:.013*Math.sin(a*11.8)};
  }
  const aboardEye=[.70,2.47,-2.40];
  function departure(q){
    const pose=launchPose(q),eye=transform(pose,aboardEye),start=V3.unit(V3.sub(transform(pose,[3.41,1.04,-.12]),eye));
    const toHome=V3.unit(V3.sub(veraHead,eye)),turn=step(.045,.48,q);
    let angle=Math.atan2(start[0],-start[2]),end=Math.atan2(toHome[0],-toHome[2]);
    const delta=Math.atan2(Math.sin(end-angle),Math.cos(end-angle));angle+=turn*delta;
    const pitch=mix(Math.asin(start[1]),Math.asin(toHome[1]),turn),c=Math.cos(pitch);
    return {eye,look:[eye[0]+8*c*Math.sin(angle),eye[1]+8*Math.sin(pitch),eye[2]-8*c*Math.cos(angle)]};
  }
  function displacedLine(s,returned){
    const b=boatPoint(1.53,pierLevel+.29,-1.7),end=returned?transform(launchPose(0),[.87,1.13,-1.86]):boatPoint(.87,1.13,-1.86);
    s.move(v=>{const cut=returned?step(0,.036,v.sail||0):0;
      return {x:b[0],y:b[1]-.48*cut,z:b[2],s:1-.999*cut};},g=>{
      const d=V3.sub(end,b);
      cord(g,'rope',[[0,0,0],[d[0]*.22,d[1]*.40-.11,d[2]*.22+.034],
        [d[0]*.68,d[1]*.82-.12,d[2]*.68+.071],d],.026,7);
    });
  }
  function raftNavigation(){
    return {
      'deck>shore':[boatPoint(-1.06,2.48,.82),boatPoint(-1.03,2.53,1.57),boatPoint(-1.44,2.02,1.99),boatPoint(-1.94,1.67,2.22)],
      'shore>rocks':[[3.56,1.66,.09],[5.37,1.64,.45],[6.75,1.69,.76],[7.55,1.77,1.85]],
      'shore>raft':[[3.20,1.64,-1.52],[3.89,1.64,-3.54],[3.74,1.79,-4.89]],
      'raft>landing':[raftEye(.35),raftEye(.75),raftEye(1),[-6.34,5.65,-5.8]],
      'shore>landing':[[3.20,1.64,-1.52],[3.89,1.64,-3.54],[3.74,1.79,-4.89],raftEye(0),raftEye(.35),raftEye(.75),raftEye(1),[-6.34,5.65,-5.8]],
      'landing>bath':[[-7.72,5.63,-5.92],[-8.38,5.74,-5.98],[-9.27,5.64,-6.04],[-9.82,5.64,-6.13]]
    };
  }
  function inlet(returned=false){
    const s=kit().base(),g=s.static,water=returned?fullSea:drySea;
    // Brightest break in the cove panorama, after the -0.33 revolution offset.
    s.sun=[-.015,.302,-.953];
    s.horizon='cove';s.skyTurn=-.33;s.panes=new V3.Geometry();s.mist=returned?[.49,.54,.51]:[.46,.51,.49];s.ambient=returned?.60:.52;s.fog=.009;
    // A pair of salt-crusted porcelain insulators each side of the inlet.
    const service=[[-8.72,6.99,-4.41],[6.28,5.38,-3.90],[7.92,5.15,5.78]];
    for(const [x,y,z] of service){
      g.beam('timber',[x,bank(x,z)-.42,z],[x,y+.16,z],.127,10,.079);
      g.box('timber',x,y-.17,z,.129,.10,1.18);
      g.cyl('iron',x,y+.144,z,.102,.095,.087,10);
      for(const dir of [-1,1]){
        g.beam('iron',[x,y-.63,z],[x,y-.21,z+dir*.46],.022,7);
        for(let j=0;j<3;j++)g.cyl('porcelain',x,y-.082+.044*j,z+dir*.45,.069,.041,.049,10);
      }
    }
    for(let i=1;i<service.length;i++)for(const sign of [-1,1]){
      const at=([x,y,z])=>[x,y,z+sign*.45];
      kit().line(g,at(service[i-1]),at(service[i]),(i===1?1.42:.78)+.08*sign,.23+sign*.045,.018);
    }
    mudflat(g);s.ocean(0,-51,260,206,water);coastDress(s);
    g.group({sy:2.16},()=>basaltLanding(g));
    bathEntrance(g,s);shorelineHouse(s,returned);berth(g);blackFragments(s);liftedWater(s,returned);
    s.move(v=>returned?launchPose(v.sail||0):boatPose,gg=>fishingBoat(gg,!returned));displacedLine(s,returned);
    // Find the contact line of the tide on the exposed face of the bank.
    // The particle shader gates each burst by the arrival of a wave crest.
    s.breakers=[];
    for(let x=-14;x<15;x+=.82){
      let z=-21;
      while(z<1&&bank(x,z)<water)z+=.16;
      if(z>=1||z===-21||(!returned&&x>-6&&x<5.8&&z>-9))continue;
      const normal=V3.unit([bank(x+.24,z)-bank(x-.24,z),0,bank(x,z+.24)-bank(x,z-.24)]);
      s.breakers.push([x-.19*normal[0],water,z-.19*normal[2],normal[0],normal[2],.67]);
    }
    if(returned){
      s.boatWake=v=>{
        const q=limit(v.sail||0),pose=launchPose(q);
        return [pose.x,pose.z,Math.sin(pose.ry),Math.cos(pose.ry),step(.012,.22,q)*(1-.68*step(.82,1,q))];
      };
      for(const [x,z] of [[1.67,-1.13],[3.06,-1.13],[1.67,-3.56],[1.67,-6.05],[3.06,-6.05]]){
        const p=boatPoint(x,0,z);s.breakers.push([p[0],water,p[2]-.17,0,1,.59]);
      }
      for(const [x,z] of [[-6.47,-6.95],[-6.64,-7.52],[-6.96,-7.98],[-7.48,-8.53],[-8.18,-9.32]]){
        s.breakers.push([x,water,z,-.7,.71,1.09]);
      }
    }else{
      // Half-submerged ledges frame the dry channel beside the raft.
      for(const [x,z,r] of [[-4.84,-10.86,1.04],[-3.89,-11.33,.62],[5.53,-10.94,.92],[6.42,-11.68,1.22],[7.46,-12.18,.74]]){
        const y=bank(x,z)-.09;
        rock(g,x,y,z,r,Math.max(.44,water-y+.45*r),r*.73,Math.floor(7200+x*54),'wetrock');
        for(const side of [-1,1])s.breakers.push([x+side*r*.64,water,z-r*.32,.50*side,.86,1.04]);
      }
    }
    s.mirror=()=>water;
    s.strand=water;
    s.practicalShadow={index:0,at:[-9.15,4.28,-6.00],fov:116};
    s.lamps=[...s.porch,veraHead[0]+.13,veraHead[1]+.13,veraHead[2]-.35,bollard[0],pierLevel+1,bollard[2]];
    s.lampColors=[1.26,.76,.32,.58,.37,.15,.27,.18,.08];
    return s;
  }
  const rockEye=[7.57,bank(7.57,2.43)+1.50,2.43];
  areas[0]={
    build:()=>inlet(false),sea:1,ride:raftRide,paths:raftNavigation(),
    views:{
      deck:[boatPoint(-1.00,2.42,.18),boatPoint(-1.59,1.40,5.70)],
      raft:[raftEye(0),[4.03,.40,-4.82]],
      shore:[shoreEye,[3.78,1.18,-4.65]],
      rocks:[rockEye,[8.61,bank(8.61,3.0)+.19,3.0]],
      landing:[quayEye,[-8.90,5.23,-6.04]]
    },
    spots:{
      deck:{land:boatPoint(-.89,1.28,1.98)},
      raft:{untie:[4.04,.36,-4.97],back:[3.33,.45,-3.76]},
      shore:{toRocks:[6.16,.56,.95],liftDock:v=>v.tide>0&&v.tide<1?[-1.55,2.57,-7.12]:[lowRaft[0],.65,lowRaft[1]+.86],back:boatPoint(-1.51,.58,2.15)},
      rocks:{stone:[8.59,bank(8.59,2.99)+.20,2.99],back:[6.91,.72,1.56]},
      landing:{bathDoor:[-8.89,5.24,-6.04],back:[highRaft[0]-.80,4.27,highRaft[1]+.37]}
    }
  };
  const aboard0=departure(0),mooringEye=boatPoint(2.57,pierLevel+1.64,-2.70);
  const returnArea={
    build:()=>inlet(true),sea:1,departure,
    paths:{'mooring>aboard':[boatPoint(2.07,pierLevel+1.64,-2.44),boatPoint(1.64,pierLevel+1.63,-2.33),
      transform(launchPose(0),[1.04,2.47,-2.33])]},
    views:{mooring:[mooringEye,transform(launchPose(0),[.54,1.29,-1.53])],aboard:[aboard0.eye,aboard0.look]},
    spots:{mooring:{board:transform(launchPose(0),[.87,1.16,-2.02])},aboard:{sail:bollard,back:boatPoint(1.91,pierLevel+.15,-2.19)}}
  };
  function harborView(s,pose,fill=v=>v.finalFill){
    const g=s.static,scale=pose.s||1,ry=pose.ry||0;
    g.group(pose,()=>{
      mudflat(g,true);berth(g,true);g.group({sy:2.16},()=>basaltLanding(g));bathEntrance(g);
      const r=random(5349);
      for(const [cx,cz,num] of [[-14,-15,15],[16,-11,13],[-24,-22,11]]){
        for(let i=0;i<num;i++){
          const x=cx+(r()-.5)*9,z=cz+(r()-.5)*7,a=.62+r()*.93;
          rock(g,x,bank(x,z)-.07,z,a,.41+a*.46,a*.82,r()*1e7);
          if(i%3===0)kit().treeCard(g,x,bank(x,z)-.04,z,4.0+r()*3.6,i%2?'treeBirch':'treePine',r()*pi);
        }
      }
    });
    const placed=(x,y,z,angle=0)=>{const p=transform(pose,[x,y,z]);return {x:p[0],y:p[1],z:p[2],ry:ry+angle,s:scale};};
    s.move(v=>placed(boatPose.x,mix(boatPose.y,fullSea-.49,limit(fill(v)||0)),boatPose.z,boatPose.ry),gg=>fishingBoat(gg,false));
    s.move(v=>placed(0,mix(drySea,fullSea,limit(fill(v)||0)),0),gg=>{
      const pts=[],ix=[],nx=45,nz=42;
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
        pts.push([mix(-57,57,i/nx),0,mix(-78,7.94,j/nz)]);
        if(j&&i){const k=pts.length-1;ix.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1);}
      }
      gg.mesh('ocean',pts,ix);
    },true);
  }
  window.InletCove={returnArea,harborView};
  const poolBottom=-3.62,highWater=-.13,lowWater=-3.53,galleryY=2.66;
  const leftLevel=v=>mix(highWater,lowWater,v.bath);
  const rightLevel=v=>mix(lowWater,highWater,v.bath);
  function surroundOutsideBath(s){
    const g=s.static,r=random(83776);
    s.ocean(-16,-45,173,74,-2.78);
    s.ocean(-35,.12,54,16,-2.78);s.ocean(35,.12,54,16,-2.78);
    const pts=[],ix=[];
    for(let j=0;j<=11;j++)for(let i=0;i<=38;i++){
      const x=-45+i*2.5,z=-11.2+2.0*Math.sin(x*.145)+j*3.97;
      const y=-3.4+j*.39+.28*Math.sin(x*.42+j*.55)
        +domeHill(x,z,19,-4,13,21,4.2)+domeHill(x,z,-18,9,9,14,4.6)+domeHill(x,z,1,20,19,10,5.4);
      pts.push([x,y,z]);
      if(i&&j){
        const k=pts.length-1,p=[pts[k],pts[k-1],pts[k-39],pts[k-40]];
        if(p.every(a=>a[0]<-7.8)||p.every(a=>a[0]>7.8)||p.every(a=>a[2]<-6.83)||p.every(a=>a[2]>8.02))
          ix.push(k-40,k-1,k,k-40,k,k-39);
      }
    }
    g.mesh('granite',pts,ix);
    for(let i=0;i<39;i++){
      const x=-30+60*r(),z=-11.0+1.85*Math.sin(x*.145)+r()*1.6;
      rock(g,x,-2.78+r()*.26,z,.55+1.48*r(),.38+r()*.91,.71+r()*.73,r()*1e6,'wetrock');
    }
    for(const [x,z,y,n] of [[-16.8,5.2,.45,15],[14.1,-2.6,.15,13],[8.2,18.6,1.4,19],[-23,14,1.3,15]]){
      for(let i=0;i<n;i++){
        const b=r()*tau,d=Math.sqrt(r()),xx=x+Math.cos(b)*d*5.2,zz=z+Math.sin(b)*d*5.4;
        kit().treeCard(g,xx,y-1+r(),zz,3.7+r()*5.2,r()>.42?'treePine':'treeBirch',r()*pi);
      }
    }
  }
  function wallBand(g,x,y,z,w,h,material,th=.57){
    g.box(material,x,y+h*.5,z,w,h,th);
  }
  function bathWindow(s,pose,w,h,pattern){
    const g=s.static,pg=s.panes;
    // The timber reveal is deeper than the face of the remaining glass. Both are
    // transformed together so the western windows have real broken side panes.
    g.group(pose,()=>pg.group(pose,()=>{
      const left=-w*.5,right=w*.5;
      for(const xx of [left,0,right]){
        g.box('timber',xx,h*.5,0,xx===0?.076:.115,h,.17);
        g.box('iron',xx,h*.5,.096,.025,h-.02,.019);
      }
      for(const yy of [0,h*.57,h]){
        g.box('timber',0,yy,0,w+.08,.101,.173);
        g.box('sill',0,yy+.037,.089,w,.019,.022);
      }
      g.box('sill',0,-.078,.035,w+.32,.15,.57);
      for(let col=0;col<2;col++)for(let row=0;row<2;row++){
        const xx=col===0?-w*.25:w*.25,yy=row===0?.052:h*.57+.055;
        const ww=w*.5-.112,hh=(row===0?h*.57:h*.43)-.112,kind=(pattern+col*2+row*3)%6;
        if(kind===0)continue;
        if(kind<4){
          machines().shards(s,xx,yy,0,ww,hh,pattern+col+row*2);
          if(kind===2){
            // One large, recognizable shard still catches a long glint in its frame.
            const edge=[[.01,.78],[.22,.60],[.28,.71],[.43,.45],[.61,.97],[.69,1]];
            const q=edge.map(([u,v])=>[xx+(u-.5)*ww,yy+hh*v,.015]);
            const top=[xx-.49*ww,yy+hh,.015];
            for(let i=1;i<q.length;i++)pg.quad('glass',top,q[i-1],q[i],q[i]);
            cord(g,'glass',q,.010,5);
            g.beam('chalk',q[2],q[3],.006,5);
          }
        }
        else pg.quad('glass',[xx-ww*.5,yy,0],[xx+ww*.5,yy,0],[xx+ww*.5,yy+hh,0],[xx-ww*.5,yy+hh,0]);
      }
      for(const side of [-1,1])g.box('sill',side*(w*.5+.11),h*.47,.006,.135,h+.13,.40);
    }));
  }
  function heatingPipe(g,x,y,z,len,ry){
    g.group({x,y,z,ry},()=>{
      for(const yy of [.18,.68])g.beam('iron',[-len/2,yy,0],[len/2,yy,0],.068,8);
      const n=Math.ceil(len/.112);
      for(let i=0;i<n;i++){
        const xx=-len/2+.09+i*(len-.18)/(n-1);
        g.box('iron',xx,.427,0,.064,.57,.15);
        g.box('slate',xx,.42,.084,.038,.44,.034);
      }
      for(const side of [-1,1])g.box('dark',side*(len/2-.15),.09,0,.080,.18,.16);
    });
  }
  function bathNorth(s){
    const g=s.static,z=-6.72,bottom=-.31,top=4.85;
    // Raised portal at the head of the narrow service balcony. Its innermost
    // black plane is recessed into a complete corridor beyond the threshold.
    const doorX=.30,doorW=1.63,doorY=galleryY,doorH=2.14;
    const holes=[[-5.67,1.77,1.88,1.94],[-3.10,1.77,1.85,1.94],
      [doorX,doorY,doorW,doorH],[3.22,1.77,1.91,1.94],[5.75,1.77,1.88,1.94]];
    let previous=-7.78;
    for(const [x,y,w,h] of holes){
      const left=x-w*.5,right=x+w*.5;
      wallBand(g,(previous+left)*.5,bottom,z,left-previous,top-bottom,'plaster');
      wallBand(g,x,bottom,z,w,y-bottom,'brick');
      wallBand(g,x,y+h,z,w,top-y-h,'plaster');
      previous=right;
    }
    wallBand(g,(previous+7.78)*.5,bottom,z,7.78-previous,top-bottom,'plaster');
    for(const [i,[x,y,w,h]] of holes.entries())if(i!==2)bathWindow(s,{x,y,z:z+.03},w-.09,h-.07,i+1);
    for(const [a,b] of [[-7.8,-.54],[1.16,7.8]]){
      const x=(a+b)/2,w=b-a;
      g.box('tile',x,.65,z+.30,w,1.31,.087);
      g.box('copper',x,1.37,z+.35,w,.07,.07);
      g.box('sill',x,1.46,z+.322,w,.075,.094);
    }
    g.group({y:doorY-1.06},()=>{
      for(const sg of [-1,1]){
        g.box('stone',doorX+sg*(doorW*.5+.06),2.14,z+.035,.19,2.21,.74);
        g.box('sill',doorX+sg*(doorW*.5+.07),3.22,z+.048,.30,.16,.76);
        g.box('brick',doorX+sg*.95,2.27,z-1.40,.28,2.52,2.92);
      }
      g.box('stone',doorX,3.31,z+.03,1.91,.22,.66);g.box('timber',doorX,3.19,z+.13,1.62,.112,.38);
      g.box('tile',doorX,1.00,z-1.18,1.70,.17,3.22);g.box('slate',doorX,3.48,z-1.53,2,.18,3.14);
      g.box('dark',doorX,2.24,z-2.77,1.75,2.35,.14);
    });
    g.group({x:doorX-.77,y:doorY,z:z-.22,ry:-1.31},()=>{
      for(let i=0;i<8;i++)g.box('timber',.093+i*.193,1.05,0,.181,2.05,.073);
      g.box('brass',1.34,1.08,.059,.080,.26,.038);
      g.beam('brass',[1.34,1.13,.085],[1.20,1.13,.12],.024,7);
    });
    for(const x of [-6.96,-4.38,-1.80,1.86,4.54,7.04]){
      g.box('sill',x,3.05,z+.316,.18,3.54,.23);
      g.box('sill',x,1.54,z+.35,.32,.195,.28);
      g.box('sill',x,4.55,z+.31,.39,.194,.35);
    }
    for(const [xx,span] of [[-4.24,7.06],[4.49,6.54]])g.box('sill',xx,4.57,z+.32,span,.22,.24);
    kit().pipe(g,[[-7.2,.31,-6.15],[-5.87,.31,-6.15],[-5.87,.31,-6.28],[-.73,.31,-6.28]],.064,'copper');
    heatingPipe(g,-4.68,.03,-6.18,1.87,0);heatingPipe(g,5.61,.03,-6.18,1.64,0);
  }
  function sideOfBath(s,sign){
    const g=s.static,x=7.6*sign,ry=sign===1?-pi/2:pi/2;
    const windows=sign===1?[-4.46,-1.13,2.17]:[-4.58,-1.20,3.88];
    const left=-6.8,right=7.87,w=2.18,sill=1.91,head=3.80;
    let start=left;
    for(const z of windows){
      const z0=z-w/2,z1=z+w/2;
      g.box('plaster',x,2.28,(start+z0)/2,.58,5.15,z0-start);
      g.box('brick',x,(sill-.30)/2,z,.57,sill+.30,w);
      g.box('plaster',x,(head+4.86)/2,z,.58,4.86-head,w);
      bathWindow(s,{x:x-sign*.018,y:sill,z,ry},w-.08,head-sill-.07,sign>0?2+windows.indexOf(z):7+windows.indexOf(z));
      start=z1;
    }
    g.box('plaster',x,2.28,(start+right)/2,.58,5.15,right-start);
    g.box('tile',x-sign*.307,.652,.54,.08,1.31,14.58);
    for(const [y,mat,thick,d] of [[.10,'slate',.16,.12],[1.34,'copper',.062,.075],
      [1.44,'sill',.093,.13],[4.53,'sill',.18,.22]])g.box(mat,x-sign*.33,y,.54,d,thick,14.6);
    for(const z of [-6.45,-2.85,.495,3.87,7.52]){
      g.box('sill',x-sign*.302,2.98,z,.28,3.34,.22);
      g.box('sill',x-sign*.31,4.51,z,.42,.23,.37);
      g.box('sill',x-sign*.35,1.54,z,.30,.19,.30);
    }
  }
  function backOfBath(g){
    const z=7.86;
    // Entrance is a real return route to the bay behind the initial viewpoint.
    g.box('plaster',-4.84,2.25,z,5.51,5.20,.56);
    g.box('brick',3.72,2.25,z,7.79,5.20,.56);
    g.box('plaster',-1.13,3.62,z,1.99,2.46,.56);
    for(const x of [-2.12,-.17])g.box('sill',x,1.26,z,.19,2.52,.71);
    g.box('sill',-1.15,2.48,z,2.17,.22,.74);
    g.box('brick',-2.21,1.20,z+1.18,.30,2.58,2.6);
    g.box('brick',-.048,1.20,z+1.18,.30,2.58,2.6);
    g.box('dark',-1.13,1.14,z+2.34,1.92,2.44,.12);
    g.box('stone',-1.13,-.04,z+1.24,2.02,.14,2.59);
    g.group({x:-.195,z:z-.10,ry:.89},()=>{
      for(let j=0;j<8;j++)g.box('timber',-.102-j*.205,1.14,0,.19,2.24,.09);
      g.box('brass',-1.44,1.05,-.060,.092,.28,.027);
      g.beam('brass',[-1.44,1.10,-.084],[-1.31,1.10,-.12],.024,7);
    });
    for(const [cx,w] of [[-4.93,5.25],[3.76,7.50]]){
      g.box('tile',cx,.66,z-.31,w,1.32,.078);
      g.box('copper',cx,1.36,z-.35,w,.058,.064);
      g.box('sill',cx,1.43,z-.31,w,.080,.16);
    }
    g.box('sill',0,4.54,z-.31,15.4,.20,.32);
    // Cast shell over the old baths entrance and a gutter of verdigris below it.
    g.box('sill',-1.16,3.00,z-.327,1.48,.77,.13);
    g.box('slate',-1.16,3.00,z-.411,1.33,.65,.045);
    for(let j=0;j<9;j++){
      const a=.23+j*.336;
      g.beam('brass',[-1.16,2.86,z-.452],[-1.16+.35*Math.cos(a),2.91+.27*Math.sin(a),z-.452],.014,6);
    }
    for(const xx of [-1.71,-.62])g.beam('brass',[xx,3.0,z-.426],[xx,3.0,z-.452],.022,7);
    for(const x of [-6.44,-3.75,2.23,5.37]){
      g.box('sill',x,3.21,z-.312,.17,2.55,.22);
      g.box('sill',x,4.46,z-.33,.30,.16,.33);
    }
  }
  function roof(g){
    const ridge=6.44,eaves=4.68,slope=(ridge-eaves)/7.68;
    const y=x=>ridge-Math.abs(x)*slope;
    for(const z of [-6.72,-4.22,-1.64,.96,3.58,6.14,7.86]){
      g.box('timber',0,4.65,z,15.62,.28,.24);
      for(const side of [-1,1]){
        g.beam('timber',[side*7.72,4.67,z],[0,ridge,z],.12,4);
        g.beam('timber',[side*5.55,4.66,z],[side*2.45,5.84,z],.100,4);
        g.beam('iron',[side*3.20,4.68,z],[side*3.20,y(3.20),z],.026,7);
        g.box('iron',side*6.96,4.65,z,.47,.33,.273);
        for(const xx of [-.13,.13])g.beam('brass',[side*6.96+xx,4.65,z+.143],[side*6.96+xx,4.65,z+.169],.025,6);
      }
      g.beam('timber',[0,4.67,z],[0,6.39,z],.081,4);
    }
    for(let seg=0;seg<6;seg++){
      const z0=-6.86+seg*2.48,z1=z0+2.51;
      for(const side of [-1,1])for(let j=0;j<4;j++){
        const a=side*j*1.95,b=side*(j+1)*1.95;
        if((seg===1&&side===1&&j===1)||(seg===2&&side===1&&j===1)||(seg===3&&side===-1&&j===1)){
          for(const x of [a,b])g.beam('timber',[x,y(x),z0],[x,y(x),z1],.076,6);
          for(const f of [.32,.68]){
            const xx=mix(a,b,f);g.beam('iron',[xx,y(xx),z0],[xx,y(xx),z1],.025,6);
          }
          continue;
        }
        g.mesh('slate',[[a,y(a)+.09,z0],[b,y(b)+.09,z0],[b,y(b)+.09,z1],[a,y(a)+.09,z1]],[0,1,2,0,2,3]);
        g.beam('timber',[b,y(b)+.022,z0],[b,y(b)+.022,z1],.075,6);
      }
    }
    for(const z of [-6.75,7.87])g.mesh('plaster',[[-7.61,4.82,z],[0,6.41,z],[7.61,4.82,z]],[0,1,2]);
  }
  function pendant(g,x,z,drop){
    const y=4.54-drop;
    g.beam('dark',[x,4.57,z],[x,y+.07,z],.016,6);
    g.cyl('brass',x,y+.04,z,.045,.07,.135,9);
    g.cyl('iron',x,y-.08,z,.279,.088,.17,14);
    g.cyl('porcelain',x,y-.172,z,.239,.206,.022,14);
    g.ball('glow',x,y-.20,z,.077,.083,.077,9);
  }
  function washStand(g,x,z,ry){
    g.group({x,z,ry},()=>{
      g.box('tile',0,.64,-.17,1.00,1.27,.18);
      g.box('sill',0,.71,.081,.95,.13,.56);
      g.ball('porcelain',0,.71,.19,.39,.157,.291,12);
      g.ball('slate',0,.845,.19,.307,.021,.213,12);
      g.beam('copper',[0,.57,.22],[0,.23,.20],.042,7);
      kit().pipe(g,[[0,.23,.2],[0,.16,.2],[0,.16,-.07]],.042,'copper');
      kit().pipe(g,[[-.05,1.035,-.055],[-.05,1.035,.178],[-.05,.982,.196]],.026,'brass');
      for(const k of [-1,1]){
        const xx=.16*k;g.beam('brass',[xx,1.006,-.074],[xx,1.006,.063],.024,7);
        g.beam('porcelain',[xx-.044,1.047,.075],[xx+.044,1.047,.075],.011,6);
      }
      g.box('slate',0,1.79,-.115,.62,.78,.067);g.box('glass',0,1.79,-.075,.553,.706,.019);
      g.box('porcelain',.32,1.10,.016,.15,.045,.164);
    });
  }
  function bench(g,x,z,ry,length){
    g.group({x,z,ry},()=>{
      for(const side of [-1,1]){
        g.box('iron',side*(length*.5-.18),.196,0,.093,.392,.41);
        g.box('iron',side*(length*.5-.18),.036,0,.157,.067,.51);
      }
      for(const dz of [-.13,0,.13])g.box('timber',0,.434,dz,length,.080,.114);
    });
  }
  function lockers(g,x,z,ry,count){
    g.group({x,z,ry},()=>{
      for(let i=0;i<count;i++){
        const xx=i*.507,w=.484;
        g.box('slate',xx,.95,0,w,1.78,.424);
        g.group({x:xx-.220,z:.215,ry:i===count-2?-.69:0},()=>{
          g.box('iron',.220,.945,0,.44,1.68,.049);
          g.box('brass',.34,1.04,.032,.075,.18,.03);
          g.beam('dark',[.34,1.01,.050],[.34,1.095,.080],.017,6);
          for(let j=0;j<4;j++)g.box('slate',.22,1.61-j*.047,.026,.28,.013,.017);
          g.box('paper',.221,1.44,.028,.111,.044,.009);
        });
      }
    });
  }
  function changeBooths(g){
    const first=2.24,last=6.64,z=6.99;
    for(let i=0;i<=4;i++){
      const x=mix(first,last,i/4);
      for(const zz of [z-.73,z+.49])g.box('timber',x,1.035,zz,.112,2.07,.126);
      g.box('timber',x,1.26,z-.04,.078,1.48,1.44);
      for(const yy of [.54,1.98])g.box('sill',x,yy,z-.05,.095,.052,1.42);
      if(i===4)break;
      const mid=x+.55;
      g.box('timber',mid,2.04,z-.73,1.14,.103,.126);
      g.group({x:x+.044,z:z-.714,ry:[.24,1.05,-.08,.73][i]},()=>{
        for(let j=0;j<6;j++)g.box('timber',.075+j*.162,1.21,0,.152,1.51,.058);
        g.box('iron',.825,1.09,-.043,.075,.16,.018);
        g.beam('brass',[.823,1.12,-.06],[.766,1.12,-.095],.015,6);
      });
      g.box('timber',mid,.44,z+.26,.83,.077,.38);
      g.beam('brass',[x+.12,1.76,z+.31],[x+.23,1.76,z+.31],.017,6);
    }
  }
  function bathFittings(s,g){
    for(const z of [5.62,6.57])washStand(g,-7.12,z,pi/2);
    for(const z of [-3.41,-.03])heatingPipe(g,7.12,.02,z,1.55,-pi/2);
    lockers(g,-3.06,7.32,pi,8);
    changeBooths(g);bench(g,4.35,5.03,-.065,2.31);bench(g,-4.53,5.73,.14,2.04);
    for(const [x,z,ry] of [[-4.66,5.70,.19],[4.87,5.07,-.21]]){
      g.group({x,y:.486,z,ry},()=>{
        for(let i=0;i<3;i++)g.box(i===1?'cloth':'sill',0,.028+.047*i,.018*(i%2),.46-.029*i,.046,.29);
      });
    }
    g.box('timber',.93,1.79,7.45,1.49,.117,.082);
    for(const x of [.39,.75,1.12,1.47]){
      cord(g,'brass',[[x,1.78,7.40],[x,1.76,7.31],[x,1.83,7.275]],.018,6);
    }
    for(let i=0;i<4;i++){
      const zz=7.32-.021*Math.cos(i*2);
      g.mesh(i%2?'cloth':'slate',[[.75,1.79,7.30],[.65+i*.044,1.62,zz],[.61+i*.069,.93+.053*(i%2),zz],
        [.68+i*.068,.94+.067*((i+1)%2),zz-.023],[.69+i*.046,1.62,zz-.025]],[0,1,4,1,2,3,1,3,4]);
    }
    kit().pipe(g,[[7.0,.23,6.14],[7.0,.23,2.4],[7.0,2.24,2.4],[7.0,2.24,-5.94],[6.47,2.24,-6.13]],.078,'copper');
    kit().pipe(g,[[-7.04,.44,6.25],[-7.04,.44,1.68],[-7.04,2.52,1.68],[-7.04,2.52,-5.75]],.061,'copper');
    for(const z of [-5.29,-2.19,1.27])for(const side of [-1,1]){
      const xx=side*7.02,yy=side>0?2.24:2.52;
      g.box('iron',xx+side*.15,yy,z,.31,.058,.059);g.torus('brass',xx,yy,z,.086,.014);
    }
    const lights=[[-3.1,-4.22,.76],[3.9,.96,1.0],[-3.6,6.14,.93],[1.89,-4.22,.82]];
    lights.forEach(([x,z,l],i)=>{
      const pose=kit().pendulum(s,i<3?i:-1,x,4.57,z,l+.23,i===2?.132:.088);
      s.move(pose,m=>m.group({y:-4.57},()=>pendant(m,0,0,l)));
    });
    kit().line(g,[-3.1,4.57,-4.22],[1.89,4.57,-4.22],.35,.069);
    kit().line(g,[-3.60,4.57,6.14],[-7.18,3.86,5.61],.47,.078);
    for(const [x,z,ry] of [[5.67,3.49,.32],[5.09,3.92,-.16],[-5.75,-5.92,.64]]){
      g.group({x,y:.046,z,ry},()=>kit().splitBoard(g,0,0,0,1.47,.067,.16,Math.floor(x*73)));
    }
    // Two bleached enameled tubs remain wedged under the west windows.
    for(const z of [-2.61,.024])g.group({x:-6.43,y:.07,z,ry:pi/2},()=>{
      g.box('iron',0,.13,0,.88,.20,.40);
      g.box('porcelain',0,.34,0,1.42,.26,.61);
      for(const k of [-1,1]){
        g.box('porcelain',k*.741,.47,0,.079,.30,.71);
        g.box('porcelain',0,.47,k*.33,1.50,.30,.071);
      }
      g.box('slate',0,.483,0,1.33,.009,.56);
      kit().pipe(g,[[.55,.20,-.27],[.55,.82,-.27],[.55,.82,-.12]],.024,'brass');
    });
  }
  function oldBasins(g){
    const {floorBoard,tankEdge,ladder}=kit();
    floorBoard(g,0,0,5.22,15.24,5.45,'tile');
    floorBoard(g,0,0,-6.03,15.24,1.49,'tile');
    floorBoard(g,-6.44,0,-1.42,2.06,7.91,'tile');
    floorBoard(g,6.63,0,-1.42,1.81,7.91,'tile');
    floorBoard(g,0,0,-1.42,.62,7.91,'tile');
    tankEdge(g,-2.90,-1.42,5.09,7.90,poolBottom,-.02-poolBottom,'tile');
    tankEdge(g,3.055,-1.42,5.43,7.90,poolBottom,-.02-poolBottom,'tile');
    for(const [xx,w] of [[-2.90,5.09],[3.055,5.43]]){
      for(const z of [-5.28,2.43])g.box('slate',xx,-.22,z,w-.25,.099,.043);
      for(const side of [-1,1])g.box('slate',xx+side*(w*.5-.139),-.22,-1.42,.035,.097,7.56);
      for(const zz of [-4.82,.96]){
        g.box('iron',xx,poolBottom+.021,zz,.58,.052,.38);
        for(let i=0;i<8;i++)g.box('dark',xx-.23+.066*i,poolBottom+.055,zz,.025,.014,.26);
      }
    }
    // Ruined steps give a scale to the deep basin but stop three metres below the rim.
    for(let i=0;i<4;i++){
      const y=poolBottom+.13+i*.193,z=-4.63+i*.31;
      g.box('tile',-4.41,(y+poolBottom)*.50,z,1.42,y-poolBottom,.42);
      g.box('sill',-4.41,y+.012,z-.175,1.43,.060,.089);
    }
    ladder(g,-2.57,poolBottom+.09,2.27,-poolBottom-.02,.61);
    for(const x of [-2.88,-2.26])
      cord(g,'iron',[[x,.21,2.27],[x,.37,2.27],[x,.45,2.40],[x,.42,2.62],[x,.15,2.67]],.035);
    for(const side of [-1,1]){
      for(const z of [-4.32,-1.06,1.34]){
        const x=side<0?-5.29:5.59;
        g.beam('iron',[x-.028,-1.06,z],[x+.028,-1.06,z],.112,11);
        g.beam('dark',[x-.049,-1.06,z],[x+.049,-1.06,z],.074,10);
      }
    }
    kit().gauge(g,-2.60,poolBottom+.16,-5.22,-poolBottom-.1);kit().gauge(g,4.28,poolBottom+.16,-5.22,-poolBottom-.1);
    // A shallow boarding stair terminates above the low pontoon until its water rises.
    for(let k=0;k<3;k++){
      const y=-.17*k,z=2.43-.31*k;
      g.box('iron',3.54,y-.077,z,1.16,.15,.38);
      for(let j=0;j<7;j++)g.box('dark',3.08+j*.149,y+.005,z,.073,.014,.25);
    }
    for(const x of [2.89,4.18])cord(g,'iron',[[x,.04,2.70],[x,.82,2.70],[x,.82,2.47],[x,.37,1.78]],.035);
  }
  const hingeX=-.23,hingeY=galleryY+.014,hingeZ=-3.04,bridgeL=4.34,armL=4.82,stowed=.744,armBias=.296;
  const bridgeAngle=v=>stowed*(1-v.latch);
  function serviceGangway(s){
    const g=s.static,{rail}=kit(),z=hingeZ;
    // The gallery ends at the hinge. Its elevated door cannot be reached around a pool edge.
    g.group({y:galleryY-1.06},()=>{
      g.box('iron',.035,1.00,-4.83,1.08,.12,4.24);
      for(let i=0;i<24;i++)g.box('timber',.035,1.072,-6.91+i*.181,1.045,.065,.166);
      rail(g,[-.48,1.10,-6.05],[-.48,1.10,-2.83],.86);
      rail(g,[.53,1.10,-6.05],[.53,1.10,-3.74],.86);
      for(const zz of [z-.55,z+.54]){
        g.box('slate',hingeX+.015,.87,zz,.32,.32,.15);
        g.beam('brass',[hingeX,1.075,zz-.11],[hingeX,1.075,zz+.11],.125,13);
      }
    });
    for(const zz of [-6.04,-4.83,-3.60])for(const xx of [-.35,.43]){
      g.box('iron',xx,galleryY*.49,zz,.11,galleryY*.98,.12);
      g.beam('iron',[xx,.17,zz-.36],[xx,galleryY-.18,zz+.28],.048,7);
    }
    g.beam('iron',[hingeX,hingeY,z-.68],[hingeX,hingeY,z+.68],.075,12);
    s.move(v=>({x:hingeX,y:hingeY,z,rz:bridgeAngle(v)}),gg=>{
      for(const zz of [-.47,.47]){
        gg.box('iron',bridgeL*.50,-.062,zz,bridgeL+.12,.131,.106);
      }
      for(let i=0;i<21;i++){
        const ww=bridgeL/21,xx=ww*(i+.5);gg.box('timber',xx,.030,0,ww-.014,.079,1.01);
        for(const zz of [-.41,.41])gg.cyl('brass',xx,.073,zz,.013,.013,.009,6);
      }
      gg.box('brass',bridgeL-.013,.035,0,.088,.095,1.03);
      gg.group({rz:armBias},()=>{
        for(const zz of [-.47,.47])gg.box('iron',-armL*.5,-.052,zz,armL,.105,.096);
        gg.box('iron',-1.29,-.076,0,.37,.31,1.06);
        for(const zz of [-.42,.42])gg.box('slate',-1.29,-.079,zz,.383,.339,.075);
        gg.beam('iron',[-armL,-.09,-.50],[-armL,-.09,.50],.086,10);
        gg.beam('brass',[-armL,-.13,.49],[-armL,-.13,.58],.13,12);
      });
    });
    // The wet locking pin goes through the counterweight cheek in the stowed
    // position. It is at arm's length when the player stands in the emptied pool.
    const a=stowed+armBias,dx=-armL,dy=-.13;
    const pinX=hingeX+dx*Math.cos(a)-dy*Math.sin(a),pinY=hingeY+dx*Math.sin(a)+dy*Math.cos(a),pinZ=z+.58;
    g.box('iron',pinX+.027,pinY-.15,pinZ+.073,.38,.27,.16);
    g.beam('iron',[pinX+.13,pinY-.16,pinZ+.065],[pinX+.31,poolBottom+.09,pinZ+.16],.076,7);
    g.box('iron',pinX+.31,poolBottom+.055,pinZ+.16,.49,.11,.53);
    for(const zz of [pinZ-.076,pinZ+.14])g.beam('iron',[pinX,pinY,zz],[pinX,pinY,zz+.052],.131,12);
    s.move(v=>({x:pinX-.40*v.latch,y:pinY+(poolBottom+.12-pinY)*Math.pow(Math.max(0,(v.latch-.27)/.73),2),z:pinZ+.21*v.latch,rz:-1.41*v.latch,rx:1.35*v.latch}),gg=>{
      gg.beam('brass',[0,0,-.18],[0,0,.21],.056,9);
      gg.torus('brass',0,0,.237,.109,.023);
      gg.beam('red',[-.092,-.062,.235],[.061,-.092,.235],.023,7);
    });
    // Board the low end, then take three real steps to the raised gangway.
    s.move((v,t)=>({x:3.48,y:rightLevel(v)+.036+.006*Math.sin(t*.79),z:-.97}),gg=>{
      for(const xx of [-1.03,1.03]){
        gg.beam('tar',[xx,-.06,-2.37],[xx,-.06,2.16],.179,12);
        for(const zz of [-1.57,.43,1.63])gg.beam('iron',[xx,-.06,zz-.037],[xx,-.06,zz+.037],.19,11);
      }
      for(const zz of [-2.09,-.93,.27,1.66])gg.box('timber',0,.083,zz,2.62,.136,.16);
      for(let i=0;i<23;i++)gg.box('timber',0,.169,-2.234+i*.199,2.64,.099,.187);
      // Eleven 22 cm risers climb the pontoon toward the receiving gallery.
      const tread=.282,stairX=.97,first=.98;
      for(let j=0;j<11;j++){
        const y=.47+j*.223,zz=first-j*tread;
        gg.box('iron',stairX,(y+.18)*.50,zz,1.06,y-.18,tread+.013);
        gg.box('timber',stairX,y,zz,1.13,.083,tread+.038);
      }
      const summit=galleryY+.095;
      gg.box('iron',stairX,(summit+.20)*.50,-2.20,1.07,summit-.20,.90);
      for(let j=0;j<5;j++)gg.box('timber',stairX,summit,-2.61+j*.186,1.15,.082,.173);
      rail(gg,[1.51,summit+.04,-2.57],[1.51,summit+.04,-1.78],.62);
      for(const xx of [stairX-.54,stairX+.54]){
        cord(gg,'iron',[[xx,.68,first+.34],[xx,1.01,first+.08],[xx,summit+.61,-1.91]],.034,7);
        for(const j of [1,5,9])gg.beam('iron',[xx,.47+j*.223,first-j*tread],[xx,1.09+j*.223,first-j*tread],.029,6);
      }
      rail(gg,[-1.25,.22,-.28],[-1.25,.22,1.94],.61);
      rail(gg,[1.25,.22,-1.50],[1.25,.22,1.91],.61);
    });
  }
  function basins(){
    const s=kit().base(),g=s.static;
    // Brightest break in the cove panorama, after the -0.33 revolution offset.
    s.sun=[-.015,.302,-.953];
    s.horizon='cove';s.skyTurn=-.33;s.panes=new V3.Geometry();s.ambient=.54;s.fog=.012;s.mist=[.43,.46,.42];
    surroundOutsideBath(s);oldBasins(g);bathNorth(s);sideOfBath(s,-1);sideOfBath(s,1);
    backOfBath(g);roof(g);bathFittings(s,g);
    s.water(-2.90,-1.42,4.80,7.64,leftLevel);
    s.water(3.055,-1.42,5.16,7.64,rightLevel);
    serviceGangway(s);
    // A narrow service bay along the west wall leaves the entire pool hall in view.
    // Pairs of pipe runs leave the selector by its two marked outlets.
    machines().generator(s,-6.82,.024,3.81,pi/2,.83,v=>v.power);
    g.group({x:-6.01,y:1.02,z:2.69,ry:.39},()=>{
      g.box('slate',0,-.38,-.05,.16,.98,.15);g.box('iron',0,-.82,-.04,.39,.14,.35);
      g.bevel('machinePaint',0,0,0,.286,.41,.095,.018,'steel');
      g.bevel('bakelite',0,0,.051,.224,.326,.021,.009);
      for(const xx of [-.117,.117])for(const yy of [-.176,.176])g.beam('steel',[xx,yy,.047],[xx,yy,.055],.01,6);
      for(const xx of [-.064,.064])for(const yy of [-.105,.09])g.box('brass',xx,yy,.064,.043,.067,.055);
    });
    s.move(v=>({x:-5.987,y:.939,z:2.75,ry:.39,rx:.12+.74*(1-v.power)}),gg=>{
      for(const xx of [-.059,.059])gg.box('brass',xx,.095,.033,.020,.190,.024);
      gg.beam('bakelite',[-.105,.192,.042],[.105,.192,.042],.032,14);
      for(const t of [-1,1])gg.beam('brass',[.088*t,.192,.042],[.098*t,.192,.042],.034,12);
    });
    machines().selector(s,-5.36,.024,2.92,.14,.95,v=>v.bath);
    kit().pipe(g,[[-6.83,.34,3.70],[-6.92,.34,3.20],[-6.68,.34,2.68],[-6.01,.34,2.68]],.045,'tar');
    kit().pipe(g,[[-6.82,.23,3.40],[-6.82,.23,2.42],[-5.43,.23,2.42],[-5.43,.23,2.79]],.098,'copper');
    kit().pipe(g,[[-5.65,.33,2.82],[-5.88,.33,2.73],[-5.88,.33,1.74],[-5.18,.33,1.74],[-5.18,-2.81,1.74]],.099,'copper');
    kit().pipe(g,[[-5.07,.32,2.87],[-4.79,.32,2.82],[-4.79,.32,2.59],[1.81,.32,2.59],[1.81,-2.81,2.33]],.102,'copper');
    for(const [x,z] of [[-1.94,4.62],[6.04,1.13],[-4.86,4.18],[2.35,-5.82]]){
      // A skim on individual tiles picks up the window light underfoot.
      puddle(s,x,z,.53,.18,.011,273+x*37);
    }
    s.shaft([3.54,5.63,-2.62],[.23,-1.12,.16],.51,1.41);
    s.shaft([-4.65,3.46,-6.59],[-1.88,-.83,-1.83],.38,1.34);
    s.shaft([7.41,3.18,-1.49],[3.30,.10,2.12],.45,1.55);
    s.motes(4.73,.22,6.57,3.16,2.95,1.73,56);
    s.motes(-6.43,.29,6.75,1.04,2.68,1.40,30);
    s.practicalShadow={index:2,at:[-5.56,.49,3.15],fov:109};
    s.lamps=[-3.1,3.47,-4.22,3.90,3.22,.96,-3.60,3.28,6.14];
    s.lampColors=[1.23,.79,.43,1.22,.81,.44,.88,.59,.39];s.exhaust=[-6.87,1.33,3.51];s.mirror=leftLevel;
    s.lighting=(v,t)=>{
      const on=limit(v.power||0),warm=on*(.98+.02*Math.sin(t*5.7));
      return {ambient:.33+.19*on,direct:.73+.10*on,lamps:s.lamps,
        lampColors:s.lampColors.map(value=>value*(.20+.91*warm)),dust:.28+.61*on,shaft:.65+.26*on};
    };
    s.drift=()=>[-2.7,2.15,.48];
    s.windLanes=[{from:[-5.30,1.18,3.3],to:[-7.55,3.34,3.91],radius:2.7,active:()=>1},{from:[7.39,3.09,-1.31],to:[2.80,1.18,2.22],radius:1.25,active:()=>1},
      {from:[-4.63,3.12,-6.46],to:[-1.77,-.40,-1.01],radius:1.08,active:()=>1}];
    return s;
  }
  areas[1]={
    build:basins,sea:node=>node==='pit'?.12:.24,
    paths:{
      'bath>pit':[[-5.35,1.63,3.98],[-3.43,1.63,3.31],[-2.58,1.61,2.72],[-2.57,1.51,2.14],[-2.57,-1.96,1.95],[-2.92,-1.98,.43]],
      'bath>grating':[[-5.35,1.63,3.98],[-2.17,1.63,3.50],[1.19,1.63,3.47],[3.47,1.63,2.72],[3.54,1.52,2.12],[3.56,1.65,1.09]],
      'bath>landing':[[-5.15,1.63,4.52],[-3.16,1.63,4.79],[-1.52,1.63,5.58],[-1.16,1.63,7.19],[-1.16,1.63,8.38]],
      'grating>lobby':[[4.44,1.89,.25],[4.45,2.56,-.87],[4.45,3.43,-1.99],[4.45,4.31,-3.03],[2.78,4.31,-3.02],[.13,4.31,-3.08],[.14,4.31,-5.13],[.31,4.31,-6.86]]
    },
    views:{
      bath:[[-4.49,1.66,5.94],[-3.64,.66,1.56]],
      pit:[[-3.70,-1.98,-.42],[-2.51,-1.98,-2.32]],
      grating:[[3.41,1.67,.41],[1.09,2.51,-3.31]]
    },
    spots:{
      bath:{starter:[-5.94,1.11,2.81],basins:[-5.31,1.15,3.07],downPit:[-2.61,.37,2.21],onGrid:[3.43,.45,1.62],back:[-1.12,1.40,7.71]},
      pit:{latch:[-2.56,-1.54,-2.26],rim:[-2.57,-1.45,2.23]},
      grating:{hotelDoor:[.32,3.54,-6.46],rim:[3.53,.41,1.58]}
    }
  };
})();
