// Packed seamless surface data, no external dependencies. R/G are signed
// tangent slopes, B is a mineral/oxidation field, A is wind-driven rain.
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
const n=512;
let seed=1951;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const ease=x=>x*x*(3-2*x),mix=(a,b,t)=>a+(b-a)*t;
function layer(w,h=w){
  const grid=Float32Array.from({length:w*h},rnd);
  return (u,v)=>{
    let x=((u+8)%1)*w,y=((v+8)%1)*h;
    const i=Math.floor(x),j=Math.floor(y),k=(i+1)%w;
    const row=t=>mix(grid[t*w+i],grid[t*w+k],ease(x-i));
    return mix(row(j),row((j+1)%h),ease(y-j));
  };
}
const field=[4,8,16,32,64,128,256,512].map(w=>layer(w));
const rain=[layer(29,4),layer(111,6),layer(201,13)];
const height=new Float32Array(n*n),pits=new Float32Array(n*n),stains=new Float32Array(n*n);
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,u=i/n,v=j/n;
  const x=u+.058*field[0](v,u),y=v+.045*field[1](u,v);
  const [a,b,c,d,e,f,g,h]=field.map(l=>l(x,y));
  const p=.32*a+.21*b+.16*c+.10*d+.08*e+.055*f+.045*g+.03*h;
  const s=u+.009*b+.003*d+.001*g;
  const r=rain[0](s,v)*.45+rain[1](s,v)*.35+rain[2](s,v)*.20;
  height[k]=.23*f+.26*g+.24*h+.09*r+.18*e+.16*ease(Math.min(1,Math.max(0,(p-.47)*30)));
  pits[k]=.5+1.75*(p-.5);
  stains[k]=.5+1.3*(r-.5);
}
const raw=Buffer.alloc(n*(n*4+1)),byte=x=>Math.round(Math.max(0,Math.min(1,x))*255);
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,o=4*k+j+1,H=(x,y)=>height[((j+y+n)%n)*n+(i+x+n)%n];
  raw[o]=byte(.5+1.17*(H(1,0)-H(-1,0)));
  raw[o+1]=byte(.5+1.17*(H(0,-1)-H(0,1)));
  raw[o+2]=byte(pits[k]);raw[o+3]=byte(stains[k]);
}
function word(n){let b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b;}
function chunk(id,b){
  const d=Buffer.concat([Buffer.from(id),b]);let c=-1;
  for(const t of d){c^=t;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}
  return Buffer.concat([word(b.length),d,word(~c)]);
}
const header=Buffer.concat([word(n),word(n),Buffer.from([8,6,0,0,0])]);
fs.writeFileSync(path.join(__dirname,'../dist/assets/mat/weather.png'),Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))
]));

// Two more tiling materials. Red is quarter-sawn oak, green is brushed
// metal and blue contains dark pinholes in the enamel. All noise is periodic.
const fibres=layer(13,271),rays=layer(28,91),iron=layer(9,451),haze=layer(22,22);
const row=Buffer.alloc(n*(n*3+1)),tau=Math.PI*2;
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n,o=3*(j*n+i)+j+1;
  let warp=.024*field[0](u,v)+.009*field[1](u,v),heart=0;
  for(const [x,y] of [[.35,.27],[.84,.71]]){
    const dx=u-x,dy=v-y;
    const a=Math.exp(-dx*dx*74-dy*dy*210);
    warp+=1.89*dy*a;heart+=Math.exp(-dx*dx*1170-dy*dy*2310);
  }
  const h=v+warp,ray=rays(u,h),grain=fibres(u,h),pore=field[7](u,h);
  const ring=Math.sin(tau*(34*h+1.15*field[0](u,h)+.14*ray));
  const wood=.32+.22*grain+.12*ray+.08*pore+.12*haze(u,h)+.097*ring-.14*Math.max(0,ring)**5-.26*heart;
  const steel=.55+.21*iron(u,v)+.12*haze(u,v)+.075*rnd()-.13*Math.max(0,field[4](v,u)-.62);
  const pock=.5*field[6](u,v)+.32*field[5](u,v)+.18*pore;
  row[o]=byte(wood);row[o+1]=byte(steel);row[o+2]=byte(.88-.55*ease(Math.max(0,Math.min(1,(pock-.62)*5))));
}
const rgb=Buffer.concat([word(n),word(n),Buffer.from([8,2,0,0,0])]);
fs.writeFileSync(path.join(__dirname,'../dist/assets/mat/workshop.png'),Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',rgb),chunk('IDAT',zlib.deflateSync(row)),chunk('IEND',Buffer.alloc(0))
]));

// A physically scaled fracture atlas. Red = height of torn wood, green = newly
// exposed fibres, blue = height of split rock. Wrap all features at tile edges.
function writeRGB(name,size,sample){
  const pixels=Buffer.alloc(size*(size*3+1));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const rgb=sample(x/size,y/size),o=(size*y+x)*3+y+1;
    for(let c=0;c<3;c++)pixels[o+c]=byte(rgb[c]);
  }
  const ihdr=Buffer.concat([word(size),word(size),Buffer.from([8,2,0,0,0])]);
  fs.writeFileSync(path.join(__dirname,'../dist/assets/mat/'+name+'.png'),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))
  ]));
}
function boundaries(resolution){
  const points=Array.from({length:resolution**2},()=>[.12+.76*rnd(),.12+.76*rnd()]);
  const wrap=x=>(x+resolution*8)%resolution;
  return (u,v)=>{
    const x=u*resolution,y=v*resolution;
    let near=10,second=10;
    for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++)for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++){
      const p=points[wrap(j)*resolution+wrap(i)],d=(x-i-p[0])**2+(y-j-p[1])**2;
      if(d<near){second=near;near=d;}else if(d<second)second=d;
    }
    return Math.sqrt(second)-Math.sqrt(near);
  };
}
const ramp=(a,b,x)=>ease(Math.max(0,Math.min(1,(x-a)/(b-a))));
const fissure=boundaries(5),flakes=boundaries(15);
const splints=layer(14,186),splits=layer(7,67),scab=layer(25,62),hair=layer(34,495);
const knots=Array.from({length:8},()=>[rnd(),rnd(),.4+.7*rnd()]);
writeRGB('fracture',1024,(u,v)=>{
  const [a,b,c,d,e,f,g,h]=field.map(l=>l(u,v));
  const warp=(x,y)=>.056*field[1](x,y)+.022*field[3](x,y)+.008*field[5](x,y)+.004*field[7](x,y);
  const x=u+warp(u,v),y=v+warp(v,1-u);
  const rift=fissure(x,y),flake=flakes(x*.98+.02*u,y);
  const friable=ramp(.32,.66,.32*a+.25*c+.21*e+.12*g+.10*h);
  const fault=ramp(.30,.53,.48*b+.28*d+.24*f);
  const edge=(1-ramp(.012,.23,rift))*friable;
  const spall=ramp(.49,.56,.41*friable+.15*e+.14*g+.1*h+.20*edge);
  const rock=.78-fault*(.49*(1-ramp(.009,.051,rift))+.14*(1-ramp(.02,.13,rift)))
    -.12*edge-.235*spall-.29*(1-ramp(.012,.074,flake))*ramp(.53,.83,friable)
    +.093*spall*(h-.5)+.088*(g-.5)*friable;
  let grain=v+.021*a+.005*c+.0013*e+.00072*g,eye=0;
  for(const [cx,cy,r] of knots){
    const dx=u-cx-Math.round(u-cx),dy=v-cy-Math.round(v-cy);
    const q=(dx*dx*134+dy*dy*1060)/(r*r);
    grain+=dy*1.6*Math.exp(-q);eye+=Math.exp(-q*7.4);
  }
  const line=splits(u,grain),strand=splints(u,grain),tip=hair(u,grain);
  const hole=ramp(.57,.70,.42*scab(u,grain)+.24*strand+.14*g+.12*c+.08*tip);
  const erosion=ramp(.38,.67,.36*a+.29*d+.23*line+.12*strand);
  const crack=ramp(.69,.78,line*.82+strand*.18)*ramp(.24,.54,.56*c+.44*f);
  const check=ramp(.68,.81,strand+.12*(tip-.5));
  const raw=ramp(.52,.63,.32*line+.20*strand+.29*erosion+.11*tip+.08*g);
  const wood=.77-.55*crack-.39*hole-.27*check-.19*raw-.39*eye+.12*(tip-.5)*erosion;
  return [wood,raw*(1-crack)*(.6+.4*tip)+hole*.23,rock];
});
// Band-limited short wave slopes and cellular foam for two independently
// advected surface layers. Mipmaps suppress sparkling noise at the horizon.
const bubbles=boundaries(23),lace=boundaries(58);
const ocean=(x,y)=>.62*field[1](x,y)+.34*field[2](x,y)+.20*field[3](x,y)+.086*field[4](x,y)+.034*field[5](x,y)+.012*field[6](x,y);
writeRGB('capillary',512,(u,v)=>{
  const x=u+.054*field[1](u,v)+.013*field[3](v,u),y=v+.047*field[2](v,u)+.006*field[4](u,v);
  const d=1/512;
  const froth=(1-ramp(.0,.18,bubbles(x,y)))*.53+(1-ramp(.0,.24,lace(x,y)))*.26+.21*field[6](u,v);
  return [.5+(ocean(x+d,y)-ocean(x-d,y))*4.8,.5+(ocean(x,y-d)-ocean(x,y+d))*4.8,froth];
});
