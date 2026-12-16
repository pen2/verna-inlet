/* All geometry is original, measured in metres. Static props share one batch per material. */
(() => {
  "use strict";
  const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const id=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  function mm(a,b) {
    const out=new Float32Array(16);
    for(let col=0;col<4;col++)for(let row=0;row<4;row++)
      out[col*4+row]=a[row]*b[col*4]+a[row+4]*b[col*4+1]+a[row+8]*b[col*4+2]+a[row+12]*b[col*4+3];
    return out;
  }
  function transform(m,p) {
    return [0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);
  }
  function placement({x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1,sx=1,sy=1,sz=1}={}) {
    const X=id(),Y=id(),Z=id();
    X[5]=X[10]=Math.cos(rx); X[6]=Math.sin(rx);X[9]=-X[6];
    Y[0]=Y[10]=Math.cos(ry);Y[8]=Math.sin(ry);Y[2]=-Y[8];
    Z[0]=Z[5]=Math.cos(rz);Z[1]=Math.sin(rz);Z[4]=-Z[1];
    const m=mm(Y,mm(X,Z));
    for(let i=0;i<4;i++){m[i]*=s*sx;m[i+4]*=s*sy;m[i+8]*=s*sz;}
    m[12]=x;m[13]=y;m[14]=z;return m;
  }
  function view(eye,forward) {
    const back=mul(unit(forward),-1),right=unit(cross([0,1,0],back)),up=cross(back,right);
    return new Float32Array([right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,eye),-dot(up,eye),-dot(back,eye),1]);
  }
  function perspective(fov,aspect,near,far) {
    const m=new Float32Array(16),f=1/Math.tan(fov/2);
    m[0]=f/aspect;m[5]=f;m[10]=(far+near)/(near-far);m[11]=-1;m[14]=2*far*near/(near-far);return m;
  }
  function orthographic(r,near,far) {
    const m=id();m[0]=m[5]=1/r;m[10]=-2/(far-near);m[14]=-(far+near)/(far-near);return m;
  }
  const v=(x,y,z)=>[x,y,z];
  class Geometry {
    constructor(){this.faces=new Map();this.matrix=id();}
    group(opts,fn){const old=this.matrix;this.matrix=mm(old,placement(opts));try{fn();}finally{this.matrix=old;}}
    mesh(mat,verts,indices,normals=null,uvs=null){
      if(!this.faces.has(mat))this.faces.set(mat,[]);
      const arr=this.faces.get(mat),pos=verts.map(p=>transform(this.matrix,p));
      const m=this.matrix;
      // The source boards have vertical grain. Rotate the UV frame for
      // horizontal rails, shelves and lintels, leaving posts and logs upright.
      let grainAxis=-1;
      if(!uvs&&(mat==='timber'||mat==='boathull')){
        const span=[0,1,2].map(j=>{
          let lo=Infinity,hi=-Infinity;
          for(const p of verts){lo=Math.min(lo,p[j]);hi=Math.max(hi,p[j]);}
          return hi-lo;
        });
        grainAxis=span.indexOf(Math.max(...span));
      }
      const columnSize=j=>Math.max(.000001,m[j]*m[j]+m[j+1]*m[j+1]+m[j+2]*m[j+2]);
      let smoothNormals;
      if(normals){
        const ax=columnSize(0),ay=columnSize(4),az=columnSize(8);
        smoothNormals=normals.map(n=>unit([0,1,2].map(j=>m[j]*n[0]/ax+m[4+j]*n[1]/ay+m[8+j]*n[2]/az)));
      }
      for(let k=0;k<indices.length;k+=3){
        const ia=indices[k],ib=indices[k+1],ic=indices[k+2],a=pos[ia],b=pos[ib],c=pos[ic];
        const n=unit(cross(sub(b,a),sub(c,a))),ln=unit(cross(sub(verts[ib],verts[ia]),sub(verts[ic],verts[ia])));
        if(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2])<.1)continue;
        const major=Math.abs(ln[1])>.64?1:Math.abs(ln[0])>Math.abs(ln[2])?0:2;
        for(const i of [ia,ib,ic]){
          const p=verts[i];
          const u=major===0?p[2]:p[0],w=major===1?p[2]:p[1];
          arr.push(...pos[i],...(smoothNormals?smoothNormals[i]:n),...(uvs?uvs[i]:grainAxis===(major===0?2:0)?[w,u]:[u,w]));
        }
      }
    }
    quad(mat,a,b,c,d,uv=[[0,0],[1,0],[1,1],[0,1]]){
      if(!this.faces.has(mat))this.faces.set(mat,[]);
      const out=this.faces.get(mat),v=[a,b,c,d].map(p=>transform(this.matrix,p));
      const n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));
      for(const i of [0,1,2,0,2,3])out.push(...v[i],...n,...uv[i]);
    }
    box(mat,x,y,z,w,h,d){
      const a=w/2,b=h/2,c=d/2;
      const pts=[v(x-a,y-b,z-c),v(x+a,y-b,z-c),v(x+a,y+b,z-c),v(x-a,y+b,z-c),v(x-a,y-b,z+c),v(x+a,y-b,z+c),v(x+a,y+b,z+c),v(x-a,y+b,z+c)];
      this.mesh(mat,pts,[0,3,2,0,2,1,4,5,6,4,6,7,0,4,7,0,7,3,1,2,6,1,6,5,3,7,6,3,6,2,0,1,5,0,5,4]);
    }
    // A flat centre, twelve chamfers and eight mitred corners. Keep the
    // actual object-space UVs so that the grain continues across the bevel.
    bevel(mat,x,y,z,w,h,d,r=.009,edge=mat){
      const mid=[x,y,z],half=[w*.5,h*.5,d*.5];
      r=Math.min(r,...half.map(t=>t*.84));
      const point=(sign,axis)=>mid.map((m,i)=>m+sign[i]*(half[i]-(axis===i?0:r)));
      const quad=[0,1,2,0,2,3],corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
      for(let a=0;a<3;a++){
        const b=(a+1)%3,c=(a+2)%3;
        for(const s of [-1,1]){
          const signs=corners.map(([u,v])=>{const p=[];p[a]=s;p[b]=u;p[c]=v;return p;});
          this.mesh(mat,signs.map(p=>point(p,a)),quad);
          for(const t of [-1,1]){
            const p=[0,0,0];p[a]=s;p[b]=t;p[c]=-1;
            const q=p.slice();q[c]=1;
            this.mesh(edge,[point(p,a),point(q,a),point(q,b),point(p,b)],quad);
          }
        }
      }
      for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){
        this.mesh(edge,[0,1,2].map(i=>point([sx,sy,sz],i)),[0,1,2]);
      }
    }
    beam(mat,a,b,r,segments=10,rt=r){
      const d=unit(sub(b,a));if(!Math.hypot(...d))return;
      const e=unit(cross(d,Math.abs(d[1])<.9?[0,1,0]:[0,0,1])),f=cross(d,e);
      const pts=[],normals=[],uvs=[],sides=[],cap=[a,b],ends=[];
      const length=Math.hypot(...sub(b,a)),circumference=Math.PI*(r+rt),slope=(r-rt)/length;
      for(let k=0;k<=segments;k++){
        const angle=k/segments*Math.PI*2,ray=add(mul(e,Math.cos(angle)),mul(f,Math.sin(angle)));
        const low=add(a,mul(ray,r)),high=add(b,mul(ray,rt));
        pts.push(low,high);const normal=unit(add(ray,mul(d,slope)));normals.push(normal,normal);
        uvs.push([circumference*k/segments,0],[circumference*k/segments,length]);
        if(k<segments){cap.push(low,high);const j=2+k*2,l=2+2*((k+1)%segments);ends.push(0,l,j,1,j+1,l+1);}
        if(k){const j=k*2-2;sides.push(j,j+2,j+3,j,j+3,j+1);}
      }
      this.mesh(mat,pts,sides,segments>=9?normals:null,uvs);this.mesh(mat,cap,ends);
    }
    cyl(mat,x,y,z,r0,r1,h,seg=16){this.beam(mat,[x,y-h/2,z],[x,y+h/2,z],r0,seg,r1);}
    ball(mat,x,y,z,rx,ry,rz,seg=12){
      const pts=[],ind=[],normals=[],rings=Math.max(3,Math.round(seg/2));
      for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){
        const u=i/seg*Math.PI*2,t=j/rings*Math.PI;pts.push([x+rx*Math.sin(t)*Math.cos(u),y+ry*Math.cos(t),z+rz*Math.sin(t)*Math.sin(u)]);
        normals.push(unit([Math.sin(t)*Math.cos(u)/Math.max(rx,.0001),Math.cos(t)/Math.max(ry,.0001),Math.sin(t)*Math.sin(u)/Math.max(rz,.0001)]));
        if(j&&i){const k=pts.length-1;ind.push(k-seg-2,k,k-1,k-seg-2,k-seg-1,k);}
      }this.mesh(mat,pts,ind,seg>=10?normals:null);
    }
    torus(mat,x,y,z,r,tube,axis='z'){
      const pts=[],ind=[],normals=[],s=28,t=8;
      for(let i=0;i<=s;i++)for(let j=0;j<=t;j++){
        const a=i/s*2*Math.PI,b=j/t*2*Math.PI,p=(r+tube*Math.cos(b))*Math.cos(a),q=(r+tube*Math.cos(b))*Math.sin(a),h=tube*Math.sin(b);
        pts.push(axis==='x'?[x+h,y+p,z+q]:axis==='y'?[x+p,y+h,z-q]:[x+p,y+q,z+h]);
        const radialX=Math.cos(a)*Math.cos(b),radialY=Math.sin(a)*Math.cos(b),axial=Math.sin(b);
        normals.push(axis==='x'?[axial,radialX,radialY]:axis==='y'?[radialX,axial,-radialY]:[radialX,radialY,axial]);
        if(i&&j){const k=pts.length-1;ind.push(k-t-2,k-1,k,k-t-2,k,k-t-1);}
      }this.mesh(mat,pts,ind,normals);
    }
  }
  window.V3={add,sub,mul,dot,cross,unit,id,mm,transform,placement,view,perspective,orthographic,Geometry};
})();
