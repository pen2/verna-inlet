/* Eye paths in metres. Rounded corners stay within the clearance of authored waypoints. */
(() => {
  'use strict';
  const {add,sub,mul}=V3;
  const mix=(a,b,t)=>add(a,mul(sub(b,a),t));
  const distance=(a,b)=>Math.hypot(...sub(a,b));
  function route(points){
    const corners=points.filter((p,i)=>i===0||distance(p,points[i-1])>.001);
    const samples=[corners[0]];
    for(let i=1;i<corners.length-1;i++){
      const a=corners[i-1],b=corners[i],c=corners[i+1];
      const before=distance(a,b),after=distance(b,c),r=Math.min(.27,before*.31,after*.31);
      const start=mix(b,a,r/before),end=mix(b,c,r/after);
      samples.push(start);
      for(let j=1;j<=5;j++){
        const u=j/5;samples.push(mix(mix(start,b,u),mix(b,end,u),u));
      }
    }
    if(corners.length>1)samples.push(corners[corners.length-1]);
    const lengths=[0];
    for(let i=1;i<samples.length;i++)lengths.push(lengths[i-1]+distance(samples[i-1],samples[i]));
    const length=lengths.at(-1);
    function at(q){
      if(!length||q<=0)return samples[0].slice();
      if(q>=1)return samples.at(-1).slice();
      const target=q*length;let hi=1;
      while(lengths[hi]<target)hi++;
      const lo=hi-1;
      return mix(samples[lo],samples[hi],(target-lengths[lo])/(lengths[hi]-lengths[lo]));
    }
    return {at,length};
  }
  function pathBetween(area,from,to,sameWorld){
    const paths=area.paths||{},direct=paths[from+'>'+to];
    if(direct)return direct;
    const reverse=sameWorld&&paths[to+'>'+from];
    return reverse?reverse.slice().reverse():[];
  }
  const ease=t=>t*t*(3-2*t);
  window.InletWalk={route,pathBetween,ease};
})();
