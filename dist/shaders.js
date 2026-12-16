(() => {
  "use strict";
  const common = 'precision highp float;\n';
  const noise = [
    'float hash(vec2 p){return fract(sin(dot(mod(p, 312.0), vec2(127.1,311.7)))*43758.5453);}',
    'float noise2(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);}'
  ].join('\n');
  const skyUV='uniform float skyTurn;vec2 skyUV(vec3 d){return vec2(fract(atan(d.z,d.x)/6.2831853+.85+skyTurn),.5+asin(clamp(d.y,-1.,1.))/3.141593);}';
  const distant='uniform sampler2D panorama;vec3 distant(vec3 d){return texture2D(panorama,skyUV(normalize(d))).rgb;}';
  // Animate in world space before projection, including the two shadow passes.
  const breeze=`
    uniform float windTime,flexType;
    vec3 bend(vec3 p,vec2 st){
      if(flexType<.5)return p;
      float t=windTime,phase=.33*p.x-.21*p.z;
      float gust=.68+.23*sin(.81*t-phase)+.09*sin(1.39*t+.42*phase);
      float swing=sin(2.45*t-phase)+.27*sin(4.05*t+.39*phase);
      if(flexType<1.5){
        // The y correction takes up a little of the slack at maximum deflection.
        float excursion=gust*(.87*swing+.16*sin(4.7*t+st.y*2.));
        p+=st.x*vec3(.78*excursion,.19*excursion*excursion,.74*excursion+.19*sin(2.13*t-phase));
      }else{
        float w=flexType<2.5?.24*st.y*st.y:.17*st.x;
        p+=w*gust*vec3(.47+.82*swing,-.12*abs(swing),.35*cos(t*2.12-phase));
      }
      return p;
    }`;
  const vert=common+breeze+
  'attribute vec3 position,normal;attribute vec2 uv;uniform mat4 vp,model,lightVP,reflVP;varying vec3 P,N;varying vec2 UV;varying vec4 shadowP,reflP;'+
  'void main(){vec4 w=model*vec4(position,1.);w.xyz=bend(w.xyz,uv);P=w.xyz;N=model[0].xyz*normal.x/max(dot(model[0].xyz,model[0].xyz),.000001)+model[1].xyz*normal.y/max(dot(model[1].xyz,model[1].xyz),.000001)+model[2].xyz*normal.z/max(dot(model[2].xyz,model[2].xyz),.000001);UV=uv;shadowP=lightVP*w;reflP=reflVP*w;gl_Position=vp*w;}';
  const shadowVert=common+breeze+'attribute vec3 position;attribute vec2 uv;varying vec2 st;uniform mat4 vp,model;void main(){st=uv;vec4 w=model*vec4(position,1.);w.xyz=bend(w.xyz,uv);gl_Position=vp*w;}';
  const shadowFrag=common+'varying vec2 st;uniform float cutout;uniform sampler2D cutTex;void main(){if(cutout>.5 && texture2D(cutTex,st).a<.39)discard;float d=gl_FragCoord.z;vec3 k=fract(d*vec3(1.,255.,65025.));k.xy-=k.yz/255.;gl_FragColor=vec4(k,1.);}';
  const solid=common+noise+skyUV+`
    varying vec3 P,N;varying vec2 UV;varying vec4 shadowP;
    uniform sampler2D tex,shadowMap,skyProbe,localDepth,wearMap,workshop,fracture;
    uniform float channel,wearAmount,strand;
    // dry roughness, surface relief, patina family, water retention
    uniform vec4 finish;
    uniform mat4 localVP;
    uniform vec3 tint,eye,sun,lamps[5],lampColors[5],mist;
    uniform float uvScale,metal,emissive,fog,ambient,direct,clipY,shadowPixel,kind,detail,localIndex;
    float depthAt(sampler2D map,vec2 p){return dot(texture2D(map,p).rgb,vec3(1.,.0039215686,.0000153787));}
    float visibility(sampler2D map,vec4 pos,float bias,float texel){
      if(pos.w<=0.)return 1.;
      vec3 p=pos.xyz/pos.w*.5+.5;
      if(any(lessThan(p,vec3(.002)))||any(greaterThan(p,vec3(.998))))return 1.;
      // Compare at texel centres, then interpolate *visibility* rather than
      // packed depth. This keeps grazing sunlight from stippling flat floors.
      vec2 xy=p.xy/texel-.5,f=fract(xy),c=(floor(xy)+.5)*texel;
      float z=p.z-bias;
      vec2 dx=vec2(texel,0.),dy=dx.yx;
      float a=mix(step(z,depthAt(map,c)),step(z,depthAt(map,c+dx)),f.x);
      float b=mix(step(z,depthAt(map,c+dy)),step(z,depthAt(map,c+dx+dy)),f.x);
      return mix(a,b,f.y);
    }
    float luma(vec3 c){return dot(c,vec3(.25,.54,.21));}
    float profile(vec3 c){return channel<.5?luma(c):(channel<1.5?c.r:c.g);}
    vec3 relief(vec3 n,vec2 st,float height,float dist,vec2 grain){
      #ifdef HAS_RELIEF
      vec3 dp1=dFdx(P),dp2=dFdy(P);vec2 ds1=dFdx(st),ds2=dFdy(st);
      vec3 t1=cross(dp2,n),t2=cross(n,dp1);
      vec3 T=t1*ds1.x+t2*ds2.x,B=t1*ds1.y+t2*ds2.y;
      float norm=max(dot(T,T),dot(B,B));
      if(finish.y>.001&&dist<32.&&norm>1.e-14){
        float dx=profile(texture2D(tex,st+vec2(.0015,0.)).rgb)-height;
        float dy=profile(texture2D(tex,st+vec2(0.,.0015)).rgb)-height;
        vec2 slope=detail*vec2(dx,dy)+grain*finish.y;
        float strength=1.-smoothstep(7.,26.,dist);
        return normalize(n-(T*slope.x+B*slope.y)*inversesqrt(norm)*strength);
      }
      #endif
      return n;
    }
    void main(){
      if(P.y<clipY)discard;
      vec2 st=UV*uvScale;vec4 sampleColor=texture2D(tex,st);
      if(kind>3.5&&sampleColor.a<.38)discard;
      // The opaque target's unused alpha stores view depth with extra precision near the camera.
      float viewDepth=min(1.,sqrt(1./gl_FragCoord.w)*.125);
      float dist=distance(eye,P),height=profile(sampleColor.rgb);
      if(channel>.5)sampleColor.rgb=vec3(height);
      vec3 v=normalize(eye-P),g=normalize(N);
      if(dot(g,v)<0.)g=-g;
      float nl=max(0.,dot(g,sun));
      float slopeBias=shadowPixel*(.31+.69*sqrt(max(0.,1.-nl*nl))/max(.21,nl));
      float sh=visibility(shadowMap,shadowP,slopeBias,shadowPixel);
      vec3 base=tint*sampleColor.rgb;
      if(kind>3.5){
        vec3 leaves=base*vec3(.89,.97,.97)*(.55+.40*direct*sh+.25*ambient);
        gl_FragColor=vec4(mix(leaves,mist,1.-exp(-fog*dist)),viewDepth);return;
      }
      // Material coordinates move with the part. Runoff follows gravity on walls.
      vec2 q=vec2(P.x+.71*P.z,P.y+.17*P.z);
      vec2 plane=mix(vec2(.83*P.x+.77*P.z,P.y),P.xz,smoothstep(.42,.81,abs(g.y)));
      vec4 large=texture2D(wearMap,plane*.251+.06*q);
      vec4 crust=texture2D(wearMap,UV*.83+vec2(.47,.31));
      vec4 grit=texture2D(wearMap,UV*2.8);
      float weather=clamp(finish.y*4.,0.,1.);
      float trails=(large.a-.5)*(1.-abs(g.y));
      float deposit=.49*large.b+.28*crust.b+.23*grit.b+.31*trails;
      float rust=smoothstep(.58,.72,deposit+.12*(.5-height));
      float wet=finish.w*smoothstep(.27,.63,.87-deposit+.16*g.y-.22*(height-.5));
      vec2 grain=(grit.rg-.5)*.83+(crust.rg-.5)*.43;
      base*=1.+weather*(.15*(large.b-.5)+.15*(grit.b-.5)-.21*trails);
      if(finish.z==1.){ // oxide under flaking enamel
        base=mix(base,vec3(.41,.213,.104)*(.50+.73*crust.b),rust*.83);
        float pits=texture2D(workshop,UV*1.38).b;
        base*=.23+.88*pits;
        grain*=.55+rust+.84*max(0.,.82-pits);
      }else if(finish.z==2.){ // brass and oxidised copper
        base=mix(base,vec3(.16,.31,.26)*(.5+crust.b),rust*.72);
        base*=.86+.22*texture2D(wearMap,UV*vec2(.67,6.)).a;
      }else if(finish.z==3.){ // split fibres and rings
        vec2 wood=(channel>.5?UV:UV.yx)*vec2(.64,2.8);
        float fibre=texture2D(wearMap,wood.yx+vec2(.022*crust.b,0.)).a;
        base*=.80+.37*fibre;
        grain.y+=.28*(fibre-.5);
      }else if(finish.z==4.){ // mineral bloom and damp patches
        base=mix(base,base*vec3(.57,.67,.48),rust*.75);
        base+=vec3(.11,.10,.082)*smoothstep(.64,.82,large.a+crust.b*.22)*crust.b;
      }
      // Torn grain, dark split cores and chalky fracture lips. Use the same
      // height field for diffuse occlusion, relief and changes in gloss.
      float damage=0.;
      if(wearAmount>.01&&dist<34.){
        bool wood=finish.z==3.;
        vec2 longAxis=channel>.5?UV:UV.yx;
        vec2 uvD=wood?longAxis*vec2(.58,1.04):UV*.43;
        vec3 f=texture2D(fracture,uvD).rgb;
        vec3 fx=texture2D(fracture,uvD+vec2(.0013,0.)).rgb;
        vec3 fy=texture2D(fracture,uvD+vec2(0.,.0013)).rgb;
        vec2 lip=wood?vec2(fx.r,fy.r)-f.r:vec2(fx.b,fy.b)-f.b;
        float loss=wood?.77-f.r:.78-f.b;
        float scale=wearAmount*(1.-smoothstep(14.,34.,dist))*(.40+.78*large.b+.23*crust.b);
        if(wood&&channel<.5)lip=lip.yx;
        damage=scale*smoothstep(.02,.47,loss);
        grain+=clamp(lip*scale*6.,-.97,.97);
        if(wood){
          float bleach=smoothstep(.42,.73,.61*large.b+.26*crust.b+.24*trails+.24*f.g);
          base=mix(base,vec3(.78,.74,.65)*(.38+.60*height),.72*bleach*scale);
          base+=scale*f.g*vec3(.14,.10,.065)*(.34+height);
          base*=1.-.60*damage;
        }else{
          float lichen=smoothstep(.55,.67,.47*large.b+.30*crust.b+.17*grit.b+.13*loss+.05*g.y);
          base=mix(base,vec3(.36,.37,.21)*(.22+grit.b),.72*scale*lichen);
          base*=1.-.67*damage;
          base+=vec3(.132,.124,.106)*scale*smoothstep(.045,.28,length(lip))*(1.-damage);
        }
      }
      // A dark, still-damp strip above the last wave, feathered into the dry rock.
      float brine=step(2.5,finish.z)*step(finish.z,4.5)*(1.-smoothstep(.02,.51,P.y-strand+.26*(crust.b-.5)));
      wet=max(wet,brine*.86);
      base*=1.-.19*wet-.14*brine;
      vec3 n=relief(g,st,height,dist,grain*(1.-.71*wet));
      float rough=clamp(finish.x+.24*(.5-height)+weather*(.12*(crust.b-.5)+.21*rust)+.19*damage-.47*wet,.12,.98);
      float facing=clamp(dot(n,v),0.,1.),rim=pow(1.-facing,4.);
      float exponent=clamp(2./(rough*rough*rough)-2.,5.,210.);
      vec3 sunTint=vec3(1.24,1.,.73);
      float diffuse=max(0.,dot(n,sun))*sh;
      vec3 light=mix(vec3(.56,.50,.41),vec3(.78,.90,1.12),n.y*.5+.5)*ambient;
      light+=sunTint*(1.64*direct)*diffuse;
      vec3 highlight=sunTint*direct*sh*pow(max(0.,dot(n,normalize(v+sun))),exponent)*smoothstep(0.,.16,diffuse);
      for(int i=0;i<5;i++){
        vec3 power=lampColors[i],delta=lamps[i]-P;
        if(dot(power,power)<.00001)continue;
        float d2=max(dot(delta,delta),.0001);
        vec3 l=delta*inversesqrt(d2);
        float atten=2.06/(1.+d2*.39);
        if(abs(float(i)-localIndex)<.4){
          float shade=visibility(localDepth,localVP*vec4(P,1.),.0018,.00195);
          atten*=mix(.14,1.,shade);
        }
        float nDot=max(0.,dot(n,l));
        light+=power*atten*(.037+1.21*nDot);
        highlight+=power*atten*sqrt(nDot)*pow(max(0.,dot(n,normalize(l+v))),exponent*.80);
      }
      // Keep a little indirect bounce in blue shadows and overcast interiors.
      if(finish.z==5.)light/=1.+.44*max(light-vec3(.71),vec3(0.));
      vec3 c=base*pow(max(light,vec3(.015)),vec3(.72));
      float sheen=(.07+.57*metal+.29*wet)*(1.-rough*.83);
      c+=highlight*sheen*(1.+.48*rim)*mix(vec3(1.),tint,metal*.55)+tint*emissive;
      if(sheen>.042||kind>1.5){
        vec3 r=reflect(-v,n);
        vec3 env=texture2D(skyProbe,skyUV(r)).rgb;
        env*=clamp(.19+ambient*.85+direct*sh*.42,.24,.97);
        if(kind>1.5){
          // Bright horizon band on curved bottles and wheelhouse glazing.
          float band=exp(-abs(r.y-.09)*13.);
          env+=vec3(.44,.54,.61)*band*(.53+.47*sh);
        }
        env=mix(env,light*.235,rough*.51);
        float film=sheen*(.34+1.22*rim);
        if(kind<1.5)c=mix(c,env,min(.7,film));
        else if(kind<2.5)c=mix(c*.67,env*vec3(.84,.94,.95),.30+.47*rim);
        else c=mix(c*.60,env*vec3(.74,.70,.81),.16+.60*rim);
      }
      c=mix(c,mist,1.-exp(-fog*dist));
      vec3 bright=max(c-.74,0.);
      gl_FragColor=vec4(min(c,.74)+bright/(1.+bright*3.1),viewDepth);
    }`;
  const skyVert=common+'attribute vec2 position;varying vec2 coord;void main(){coord=position;gl_Position=vec4(position,.9999,1.);}';
  const skyFrag=common+skyUV+distant+'varying vec2 coord;uniform vec3 forward,right,up,mist;uniform float aspect,spread;void main(){vec3 d=normalize(forward+spread*(coord.x*aspect*right+coord.y*up));vec3 c=distant(d);float y=dot(c,vec3(.27,.56,.17));c=mix(vec3(y),c,.91)*vec3(.93,.96,.97);gl_FragColor=vec4(c,1.);}';
  const waveField=`
    // Finite-depth swell with a sharper leeward face. Components encode height
    // and the two derivatives, shared by displacement, shading and splash timing.
    vec3 wave(vec2 p,float t,vec2 k,float omega,float a){
      float phase=dot(p,k)-omega*t;
      float s=sin(phase),c=cos(phase);
      return a*vec3(s+.19*(s*s-.5),k*c*(1.+.38*s));
    }
    vec3 swell(vec2 p,float t){
      return wave(p,t,vec2(.32,.71),2.33,.116)+wave(p,t,vec2(-.71,.46),2.60,.074)
            +wave(p,t,vec2(.35,1.49),3.64,.042)+wave(p,t,vec2(1.77,.88),4.24,.023);
    }
    uniform vec4 boat;uniform float speed;
    vec2 localWater(vec2 p){
      vec2 d=p-boat.xy;return vec2(dot(d,vec2(boat.w,-boat.z)),dot(d,boat.zw));
    }
    // Bow waves diverge into a broken trail of foam beyond the transom.
    vec2 wake(vec2 p,float t){
      if(speed<=.001)return vec2(0.);
      vec2 uv=localWater(p);float aft=2.24-uv.y;
      float activeTrail=speed*smoothstep(0.,1.5,aft)*(1.-smoothstep(5.,20.,aft));
      float crossDist=abs(uv.x)-(.34+.329*aft+.081*sin(3.4*aft-5.*t));
      float bow=exp(-abs(crossDist)*5.3);
      float wash=exp(-abs(uv.x)*.79)*smoothstep(4.8,5.65,aft);
      return activeTrail*vec2(.155*bow+.056*wash*sin(3.9*aft-6.*t),bow+.98*wash);
    }`;
  const waterVert=common+waveField+`
    attribute vec3 position,normal;
    uniform mat4 model,vp,reflVP,lightVP;
    varying vec4 sunPos,reflP;uniform float time,waveMode;
    varying vec3 P,N;
    void main(){
      vec4 w=model*vec4(position,1.);
      vec3 n=model[0].xyz*normal.x/max(.00001,dot(model[0].xyz,model[0].xyz))+model[1].xyz*normal.y/max(.00001,dot(model[1].xyz,model[1].xyz))+model[2].xyz*normal.z/max(.00001,dot(model[2].xyz,model[2].xyz));
      if(waveMode>.5)w.y+=swell(w.xz,time).x+wake(w.xz,time).x;
      sunPos=lightVP*w;P=w.xyz;N=normalize(n);reflP=reflVP*w;gl_Position=vp*w;
    }`;
  const water=common+noise+skyUV+distant+waveField+`
    varying vec3 P,N;varying vec4 reflP,sunPos;
    uniform sampler2D reflection,shadowMap,transmission,capillary;
    uniform vec3 eye,sun,mist,lamps[5],lampColors[5];uniform mat4 vp;
    uniform vec2 screenPixel;uniform float shadowPixel,hasBottom,time,fog,reflY,waveMode,spill,direct,ambient;
    float border(vec2 p){return smoothstep(.001,.048,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));}
    float shadeAt(vec2 p,float z){
      float d=dot(texture2D(shadowMap,p).rgb,vec3(1.,.0039215686,.0000153787));
      return smoothstep(-.00052,.00052,d-z+.00046);
    }
    float decode(float a){return a*a*64.;}
    void main(){
      vec2 p=P.xz,screen=gl_FragCoord.xy*screenPixel;
      float t=time,dist=distance(eye,P),z=1./gl_FragCoord.w;
      vec3 v=normalize(eye-P),n=normalize(N);
      if(dot(n,v)<0.)n=-n;
      float u=noise2(p*.47+vec2(-.119,-.142)*t),b=noise2(p*1.23-vec2(.13,.19)*t);
      vec3 swellData=vec3(0.);vec2 wash=vec2(0.);
      if(waveMode>.5){
        swellData=swell(p,t);
        wash=wake(p,t);
        vec2 slope=swellData.yz;
        if(speed>.001)slope+=(vec2(wake(p+vec2(.05,0.),t).x,wake(p+vec2(0.,.05),t).x)-wash.x)*20.;
        n=normalize(n-vec3(slope.x,0.,slope.y));
      }
      vec2 face=vec2(.58*P.x+.82*P.z,P.y);
      float threads=noise2(face*vec2(3.2,1.7)-vec2(0.,t*.36));
      float rivulets=sin(face.x*15.+threads*8.+P.y*1.9-t*.63);
      vec2 flow=mix(p,face,spill);
      vec2 travel=mix(vec2(.043,.091),vec2(-.011,.36),spill)*t;
      mat2 rotation=mat2(.8,-.6,.6,.8);
      vec3 small=texture2D(capillary,flow*vec2(.18,.32)-travel+.054*u).rgb;
      vec3 fine=texture2D(capillary,rotation*flow*.56+vec2(.77,-.58)*travel+.022*small.rg).rgb;
      vec3 lace=texture2D(capillary,flow*vec2(.67,1.36)-travel*1.14+fine.rg*.042).rgb;
      vec2 ripple=(small.rg-.5)*.363+rotation*(fine.rg-.5)*.264+(lace.rg-.5)*.149;
      ripple+=waveMode*.042*vec2(sin(dot(p,vec2(4.14,7.52))+.93*b-8.2*t),
          sin(dot(p,vec2(-3.76,5.65))+2.8*u-7.4*t))*(1.-smoothstep(9.,31.,dist));
      ripple*=mix(.46,1.,max(waveMode,spill))*(.74+.49*u)/(1.+.019*dist);
      n=normalize(n+vec3(ripple.x,.13*spill*(threads-.5),ripple.y)+vec3(.07*rivulets,.0,-.052*rivulets)*spill);
      float facing=clamp(dot(v,n),0.,1.);
      vec3 reflectDir=reflect(-v,n),env=distant(reflectDir);
      vec2 proj=reflP.xy/max(.0001,reflP.w)*.5+.5+vec2(n.x,n.z)*(.047+.036*facing);
      float valid=step(.01,reflP.w)*(1.-smoothstep(.32,1.4,abs(P.y-reflY)))*border(proj)*abs(n.y);
      // Blend the reflected sky from the wave normal with projected nearby geometry.
      float horizon=smoothstep(7.,29.,dist)*waveMode*smoothstep(-.04,.21,reflectDir.y);
      env=mix(env,texture2D(reflection,clamp(proj,.002,.998)).rgb,valid*(1.-.79*horizon));
      vec3 sp=sunPos.xyz*.5+.5;
      float sunlit=1.;
      if(all(greaterThan(sp,vec3(0.)))&&all(lessThan(sp,vec3(1.)))){
        vec2 d=shadowPixel*vec2(.68,.29);
        vec2 e=vec2(-d.y,d.x);
        sunlit=.25*(shadeAt(sp.xy+d,sp.z)+shadeAt(sp.xy-d,sp.z)+shadeAt(sp.xy+e,sp.z)+shadeAt(sp.xy-e,sp.z));
      }
      // Project a refracted view ray through the surface. Reject screen-edge
      // samples and objects between the water and the camera (railings, bow).
      vec4 under=texture2D(transmission,screen);
      float gap=under.a>.998?16.:max(0.,decode(under.a)-z);
      float path=mix(7.,gap*dist/max(.1,z),hasBottom);
      vec3 ray=refract(-v,n,.7502);
      float reach=clamp(path*.56,0.,1.48);
      vec4 hit=vp*vec4(P+ray*reach,1.);
      vec2 through=hit.xy/max(.01,hit.w)*.5+.5;
      vec2 offset=through-screen;
      through=screen+offset*min(.64,.064/max(.001,length(offset)));
      vec4 bent=texture2D(transmission,clamp(through,.001,.999));
      float accept=border(through)*smoothstep(.012,.145,decode(bent.a)-z)*hasBottom;
      vec3 bottom=mix(under.rgb,bent.rgb,accept);
      float thickness=mix(path,max(0.,decode(bent.a)-z)*dist/max(.1,z),accept*.75);
      vec3 light=vec3(.47,.56,.61)*ambient+vec3(.91,.94,.84)*(.16+direct*sunlit);
      vec3 deep=mix(vec3(.042,.103,.120),vec3(.095,.225,.213),.55*u+.24*b+.12*waveMode);
      vec3 extinction=exp(-vec3(.96,.45,.38)*max(.04,thickness));
      float caustic=pow(max(0.,1.-abs(small.r+fine.g-1.)*4.),4.);
      bottom*=vec3(.95,1.,.98)+vec3(.17,.28,.24)*direct*sunlit*caustic*smoothstep(.05,.46,thickness);
      vec3 body=mix(deep*light,bottom,extinction*.93);
      float fres=.025+.975*pow(1.-facing,5.);
      vec3 color=mix(body,env,.15+.84*fres);
      for(int i=0;i<5;i++){
        vec3 delta=lamps[i]-P;vec3 l=normalize(delta);
        float stripe=pow(max(0.,dot(n,normalize(l+v))),94.);
        color+=lampColors[i]*(.018+.63*stripe)/(1.+.15*dot(delta,delta));
      }
      float brilliance=clamp(dot(reflectDir,sun),0.,1.);
      color+=vec3(1.,.84,.62)*direct*sunlit*(pow(brilliance,715.)*2.23+pow(brilliance,85.)*.17);
      float bubbles=.44*small.b+.33*fine.b+.23*lace.b;
      if(waveMode>.5){
        float shallow=path*max(.24,abs(v.y));
        float band=.11+.48*b+.16*sin(3.2*u-2.06*t)+.86*swellData.x;
        float contact=1.-smoothstep(.02,.095+.19*b,shallow);
        float surf=1.-smoothstep(.0,.38,abs(shallow-band));
        float crest=smoothstep(.108,.22,swellData.x)*smoothstep(.38,.75,b+.22*small.r);
        float froth=smoothstep(.23,.67,bubbles+.22*b);
        float fringe=smoothstep(.41,.67,lace.b+.13*small.r)*smoothstep(.47,.73,u);
        float white=max(crest*.76,max(.93*contact,surf*.73))*froth+contact*.17+wash.y*(.39+froth)+fringe*(.095+.26*surf);
        color=mix(color,vec3(.82,.91,.86)*min(light+.14,vec3(1.)),min(.94,white)*(1.-smoothstep(19.,74.,dist)));
      }
      float air=smoothstep(.63,.83,threads)*pow(abs(rivulets),10.);
      color=mix(color,vec3(.51,.68,.62),spill*(.11+.19*air+.26*smoothstep(.38,.71,bubbles)));
      float alpha=mix(1.,.74+.16*fres+.07*air,spill);
      gl_FragColor=vec4(mix(color,mist,1.-exp(-fog*dist*.52)),alpha);
    }`;
  const sprayVert=common+waveField+`
    attribute vec3 position,normal;attribute vec2 uv;
    uniform mat4 vp;uniform float time,pixels;
    varying float opacity,haze;
    void main(){
      // Each seed stores a local impact point, travel direction and impulse.
      // Evaluate the crest at launch so droplets do not follow the falling sea.
      vec2 source=position.xz,axis=normal.xy;
      bool moving=normal.z<0.;
      if(moving){
        source=boat.xy+mat2(boat.w,-boat.z,boat.z,boat.w)*source;
        axis=mat2(boat.w,-boat.z,boat.z,boat.w)*axis;
      }
      float a=fract(uv.x+time*1.19),age=a/1.19;
      vec3 arrival=swell(source,time-age);
      float impulse=moving?speed:smoothstep(.017,.139,arrival.x);
      float vel=abs(normal.z)*(1.14+2.79*uv.y)*(.62+.43*impulse);
      float lift=vel*age-4.905*age*age;
      vec2 tangent=vec2(-axis.y,axis.x);
      vec2 drift=axis*(.32+uv.y*.68)+tangent*(uv.x-.5)*2.48+vec2(.61,.22)*age;
      vec3 p=vec3(source.x,position.y+arrival.x+lift,source.y);
      if(moving)drift-=boat.zw*(1.65*speed);
      p.xz+=drift*age;
      gl_Position=vp*vec4(p,1.);
      haze=step(.83,fract(uv.x*39.19));
      float size=mix(.011+.027*uv.x,.125+.26*a,haze);
      gl_PointSize=clamp(pixels*size/max(.3,gl_Position.w),1.,58.);
      opacity=impulse*(.92-.76*haze)*smoothstep(0.,.064,a)*(1.-smoothstep(.49,.86,a))*smoothstep(-.08,.06,lift);
    }`;
  const sprayFrag=common+`
    varying float opacity,haze;
    void main(){
      vec2 q=gl_PointCoord-.5;
      float edge=1.-smoothstep(.24*(1.-haze),.5,length(q));
      gl_FragColor=vec4(.85,.935,.92,opacity*edge);
    }`;
  const clearAir=`
    uniform vec3 laneFrom[3],laneTo[3];uniform vec2 laneWeight[3];
    float airborne(vec3 p){
      float fill=1.;
      for(int i=0;i<3;i++){
        vec3 axis=laneTo[i]-laneFrom[i];
        float t=clamp(dot(p-laneFrom[i],axis)/max(dot(axis,axis),.0001),0.,1.);
        float d=distance(p,laneFrom[i]+t*axis),r=max(.01,laneWeight[i].x);
        fill*=1.-laneWeight[i].y*(1.-smoothstep(.78*r,r,d));
      }
      return fill;
    }`;
  const fxVert=common+clearAir+`
    attribute vec3 position;uniform mat4 vp;uniform float time,dpr,density;varying float strength;
    void main(){vec3 p=position+vec3(.11*sin(time*.12+position.z*3.),.14*sin(time*.16+position.x),.13*cos(time*.11+position.y));
      gl_Position=vp*vec4(p,1.);gl_PointSize=clamp(dpr*7.5/max(1.,gl_Position.w),1.,3.);
      strength=density*airborne(p)*(.18+.24*pow(.5+.5*sin(position.x*63.+time*.42),3.));}`;
  const fxFrag=common+'varying float strength;void main(){float a=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.93,.83,.68,a*strength);}';
  const rayVert=common+'attribute vec3 position;attribute vec2 uv;uniform mat4 vp;varying vec2 st;varying vec3 place;void main(){place=position;st=uv;gl_Position=vp*vec4(position,1.);}';
  const rayFrag=common+noise+clearAir+`
    varying vec2 st;varying vec3 place;uniform float time,density;
    void main(){float side=smoothstep(0.,.42,st.x)*(1.-smoothstep(.56,1.,st.x));
      float fade=smoothstep(0.,.12,st.y)*(1.-smoothstep(.28,1.,st.y));
      float grain=.38+.62*noise2(vec2(st.x*10.+time*.017,st.y*.9));
      gl_FragColor=vec4(.98,.81,.53,.22*side*fade*grain*density*airborne(place));}`;
  const plumeVert=common+'attribute vec3 position;uniform mat4 vp;uniform vec3 origin,drift;uniform float time,pixels;varying float age;void main(){float a=fract(position.x+time*.17);vec3 p=origin+drift*a+vec3(sin(a*6.3+position.y*40.)*.21*a+position.z*.24*a,a*.43,cos(a*8.+position.z*30.)*.20*a);gl_Position=vp*vec4(p,1.);gl_PointSize=clamp((.13+.83*a)*pixels/max(.1,gl_Position.w),2.,100.);age=sin(a*3.14159);}';
  const plumeFrag=common+'varying float age;uniform float amount;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.01,1.,r))*age*.104*amount;gl_FragColor=vec4(.72,.77,.68,a);}';
  const glazing=common+noise+skyUV+'varying vec3 P,N;varying vec2 UV;uniform vec3 eye;uniform sampler2D panorama;void main(){vec3 n=normalize(N);vec3 v=normalize(eye-P);vec3 env=texture2D(panorama,skyUV(reflect(-v,n))).rgb;float edge=1.-smoothstep(.0,.09,min(min(UV.x,1.-UV.x),min(UV.y,1.-UV.y)));float stains=noise2(UV*vec2(73.,4.));gl_FragColor=vec4(mix(env,vec3(.34,.40,.36),.39),.088+.05*stains+.18*edge*stains+.17*pow(1.-abs(dot(n,v)),3.));}';
  // Opposing horizon samples reject inclined planes. Distances in metres.
  const finishFrag=common+`
    varying vec2 coord;uniform sampler2D frame,depthMap;uniform vec2 pixel;uniform float scale;
    float depth(vec2 p){return 16.5/(220.-texture2D(depthMap,p).r*219.925);}
    float slope(float z,float r,float d){
      float h=z-d;
      return clamp(h/max(.002,r),-1.,1.)*(1.-smoothstep(.13,.52,abs(h)));
    }
    void main(){
      vec2 uv=coord*.5+.5;
      float z=depth(uv),ao=0.;
      vec3 c=texture2D(frame,uv).rgb;
      if(z<30.){
        vec2 axis=vec2(.9659,.2588);
        for(int i=0;i<5;i++){
          float r=.026+.032*float(i);
          vec2 offset=axis*pixel*min(29.,scale*r/z);
          float a=slope(z,r,depth(uv+offset)),b=slope(z,r,depth(uv-offset));
          ao+=max(0.,a+b-.09);
          axis=mat2(.362,.932,-.932,.362)*axis;
        }
      }
      vec3 a=texture2D(frame,uv+pixel*vec2(.62,.62)).rgb;
      vec3 b=texture2D(frame,uv+pixel*vec2(-.62,.62)).rgb;
      vec3 d=texture2D(frame,uv+pixel*vec2(.62,-.62)).rgb;
      vec3 e=texture2D(frame,uv-pixel*.62).rgb;
      vec3 delta=max(abs(a-e),abs(b-d));
      c=mix(c,(a+b+d+e)*.25,.65*smoothstep(.09,.38,max(delta.r,max(delta.g,delta.b))));
      c*=1.-min(.36,.068*ao)*(1.-smoothstep(12.,30.,z));
      vec3 glow=vec3(0.);
      for(int i=0;i<6;i++){
        float angle=float(i)*2.40;
        vec2 ray=vec2(cos(angle),sin(angle))*(2.6+float(i)*1.66);
        vec3 sampleRGB=texture2D(frame,uv+pixel*ray).rgb;
        glow+=sampleRGB*smoothstep(.76,.98,sampleRGB.r);
      }
      c+=glow*.016;
      c*=1.-.046*dot(coord,coord);
      gl_FragColor=vec4(c,1.);
    }`;
  window.VernaShaders={sprayVert,sprayFrag,finishFrag,waterVert,glazing,plumeVert,plumeFrag,vert,solid,shadowVert,shadowFrag,skyVert,skyFrag,water,fxVert,fxFrag,rayVert,rayFrag};
})();
