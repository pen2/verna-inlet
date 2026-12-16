/* Original procedural field sound and mechanical foley for Verna Inlet.
   Buffers are rendered once on demand. The game clock never drives audio synthesis. */
(() => {
  'use strict';

  const RATE = 24000;
  const TAU = Math.PI * 2;
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const smooth = x => { const a = clamp(x); return a * a * (3 - 2 * a); };

  function random(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function normalise(buffer, peak) {
    const streams = Array.from({length: buffer.numberOfChannels}, (_, ch) => buffer.getChannelData(ch));
    let maximum = 0;
    for (const data of streams) for (let i = 0; i < data.length; i++) maximum = Math.max(maximum, Math.abs(data[i]));
    if (maximum > 0) {
      const scale = peak / maximum;
      for (const data of streams) for (let i = 0; i < data.length; i++) data[i] *= scale;
    }
    return buffer;
  }

  // Each breaker arrives from a different bearing. Its low roll precedes the crest,
  // then pebbly wash and a thin, wider layer of foam recede at different rates.
  function seaBuffer(context) {
    const seconds = 31.6, length = Math.round(seconds * RATE);
    const buffer = context.createBuffer(2, length, RATE);
    const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
    const rng = random(0xb73a4e9d);

    function swell(start, duration, volume, pan, short) {
      let low = 0, mid = 0, splash = 0, sprayL = 0, sprayR = 0, roughness = 0;
      const crest = duration * (.24 + .13 * rng());
      const leftBody = Math.sqrt((1 - pan) * .5), rightBody = Math.sqrt((1 + pan) * .5);
      const coarse = short ? .22 : .125;
      const frames = Math.round(RATE * duration);
      let pos = Math.round(start * RATE) % length;
      for (let i = 0; i < frames; i++) {
        const t = i / RATE, end = 1 - smooth((t - crest) / (duration - crest));
        const roll = smooth(t / crest) * end;
        const foam = smooth((t - crest * .72) / (crest * .40)) * end * end;
        const n = rng() * 2 - 1, nl = rng() * 2 - 1, nr = rng() * 2 - 1;
        low += .024 * (n - low);
        mid += coarse * (n - mid);
        splash += .68 * (n - splash);
        sprayL += .52 * (nl - sprayL);
        sprayR += .52 * (nr - sprayR);
        roughness += .00022 * (Math.abs(n) - roughness);
        const lap = .65 + .35 * Math.sin(TAU * (short ? 1.53 : .64) * t + pan * 4);
        const body = (low * 2.8 + (mid - low) * 1.15) * roll;
        const foamWeight = foam * lap * (.58 + roughness * .55);
        const common = body + (splash - mid) * foamWeight * .45;
        left[pos] += volume * (leftBody * common + (nl - sprayL) * foamWeight * .23);
        right[pos] += volume * (rightBody * common + (nr - sprayR) * foamWeight * .23);
        if (++pos === length) pos = 0;
      }
    }

    for (const onset of [0, 3.12, 6.91, 10.42, 15.14, 18.52, 22.93, 27.87]) {
      swell(onset, 4.4 + rng() * 2.8, .61 + .55 * rng(), rng() * 1.07 - .535, false);
    }
    for (let j = 0; j < 28; j++) {
      swell(j * seconds / 28 + rng() * .55, .63 + rng() * 1.06, .14 + rng() * .26, rng() * 1.68 - .84, true);
    }
    return normalise(buffer, .88);
  }

  // A crossfade between two pieces of the same continuous take removes the loop join.
  function machineryBed(context, fan) {
    const seconds = fan ? 5.6 : 6.8;
    const length = Math.round(seconds * RATE), overlap = Math.round(.19 * RATE);
    const buffer = context.createBuffer(1, length, RATE), out = buffer.getChannelData(0);
    const rng = random(fan ? 0x7a315766 : 0x1385d34c);
    let low = 0, body = 0, air = 0, phase = 0;
    for (let i = 0; i < length + overlap; i++) {
      const t = i / RATE, n = 2 * rng() - 1;
      low += .020 * (n - low);
      body += .083 * (n - body);
      air += .35 * (n - air);
      let value;
      if (fan) {
        phase += TAU / RATE * (22.7 + .09 * Math.sin(t * 1.42));
        const blades = Math.sin(phase * 5 + .08 * Math.sin(phase));
        const bladeWash = .81 + .19 * blades;
        value = (body * .70 + (air - body) * .58 + low * .55) * bladeWash;
        value += .037 * blades + .023 * Math.sin(phase * 2.015);
      } else {
        const draft = .80 + .12 * Math.sin(t * 1.2) + .08 * Math.sin(t * 2.1 + .77);
        value = (low * 1.5 + .14 * (body - low)) * draft;
      }
      if (i < length) out[i] = value;
      else {
        const k = i - length, mix = smooth(k / overlap);
        out[k] = out[k] * mix + value * (1 - mix);
      }
    }
    return normalise(buffer, .75);
  }

  // Strike resonances and friction noises are mixed into a short mono field recording.
  class Clip {
    constructor(context, seconds, seed) {
      this.buffer = context.createBuffer(1, Math.ceil(RATE * seconds), RATE);
      this.data = this.buffer.getChannelData(0);
      this.rng = random(seed);
    }

    band(at, duration, highpass, lowpass, level, attack = .004, decay = .075) {
      const start = Math.round(at * RATE);
      const frames = Math.min(Math.floor(duration * RATE), this.data.length - start);
      const high = 1 - Math.exp(-TAU * highpass / RATE);
      const low = 1 - Math.exp(-TAU * lowpass / RATE);
      const drop = Math.exp(-1 / (RATE * decay));
      let bass = 0, noise = 0, envelope = 1;
      for (let i = 0; i < frames; i++) {
        noise += low * (this.rng() * 2 - 1 - noise);
        bass += high * (noise - bass);
        const edges = Math.min(1, i / Math.max(1, RATE * attack), (frames - i) / 60);
        this.data[start + i] += (noise - bass) * envelope * level * edges;
        envelope *= drop;
      }
    }

    mode(at, duration, hz, lastHz, level, decay, attack = .0018) {
      const start = Math.round(at * RATE);
      const frames = Math.min(Math.floor(duration * RATE), this.data.length - start);
      let phase = 0, frequency = hz, envelope = 1;
      const settle = 1 - Math.exp(-1 / (RATE * Math.min(.12, duration * .36)));
      const drop = Math.exp(-1 / (RATE * decay));
      for (let i = 0; i < frames; i++) {
        frequency += (lastHz - frequency) * settle;
        phase += frequency * TAU / RATE;
        const edges = Math.min(1, i / Math.max(1, RATE * attack), (frames - i) / 55);
        this.data[start + i] += Math.sin(phase) * envelope * level * edges;
        envelope *= drop;
      }
    }
  }

  // Fundamental, friction band, grit density, damped structural modes.
  const floors={
    stone:[97,450,3700,18,[[305,.032,.13],[884,.026,.07]]],
    tile:[112,850,5100,6,[[557,.039,.13],[1463,.030,.10],[2223,.022,.06]]],
    wood:[75,190,1740,5,[[139,.105,.27],[243,.070,.19],[472,.034,.11]]],
    metal:[94,640,5100,5,[[268,.122,.19],[658,.104,.16],[1140,.078,.10],[1945,.04,.07]]],
    ladder:[106,1160,6200,2,[[447,.10,.27],[1023,.071,.13],[1489,.060,.11]]],
    mud:[62,120,1260,25,[[125,.024,.14]]]
  };

  function footBuffer(context,surface,variant){
    const [low,hp,lp,grit,rings]=floors[surface]||floors.stone;
    const c=new Clip(context,.68,0x72aded+variant*733+low*57),r=c.rng;
    const pitch=.96+.085*r(),toe=.076+.048*r(),lift=toe+.10+.036*r();
    // Heel strike, compression, forefoot slap. A slight scuff precedes the heel.
    c.band(.001,.049,hp,lp,.31,.016,.021);
    for(const [at,force] of [[.026,1],[toe,.51+.19*r()]]){
      c.mode(at,.18,low*pitch*1.72,low*.69,.52*force,.032,.002);
      c.band(at,.152,55,580,1.69*force,.004,.042);
      c.band(at+.003,.103,hp,lp,.86*force,.001,.022);
      for(const [f,tail,amp] of rings)c.mode(at,.46,f*pitch,f*pitch*.992,amp*force,tail);
    }
    for(let i=0;i<grit;i++){
      const t=.028+r()**2*.19;
      c.band(t,.029,910+430*r(),3150+3700*r(),.035+.27*r(),.0006,.003+.008*r());
    }
    c.band(lift,.115,hp*.68,lp*.69,.54,.021,.042);
    if(surface==='mud'){
      c.band(.085,.21,100,1310,1.26,.021,.088);
      for(let i=0;i<8;i++){
        const hz=134+590*r();
        c.mode(lift+.067*r(),.055,hz*.61,hz*1.48,.037+.083*r(),.013,.001);
      }
      c.band(lift+.015,.155,280,2540,.91,.013,.046);
    }else if(surface==='wood'&&variant%3!==1){
      for(let j=0;j<7;j++)c.mode(.114+j*.014,.048,371+j*25,325+j*28,.025+.06*r(),.017,.003);
    }else if(surface==='ladder'||surface==='metal'){
      c.mode(lift,.24,805*pitch,801*pitch,.08,.062);
      c.band(lift,.052,660,4100,.39,.001,.010);
    }else if(surface==='tile'&&variant%2){
      c.mode(lift,.062,785,990,.042,.029,.008);
    }
    return normalise(c.buffer,.84);
  }

  // Each compression stroke excites the block, exhaust, belt and valve train.
  // Run a short overlap beyond the loop, then crossfade to the next revolution.
  function motorBuffer(context,boat,running=false){
    const seconds=running?7.4:boat?11.5:2.65,frames=Math.round(RATE*seconds);
    const overlap=running?Math.round(.29*RATE):0;
    const buffer=context.createBuffer(1,frames,RATE),out=buffer.getChannelData(0);
    const r=random(running?0x5862:boat?0xfb311:0x644ab);
    let phase=.86,shaft=0,stroke=0,compression=0,lifter=0,body=0,low=0,mid=0,high=0,whine=0;
    for(let i=0;i<frames+overlap;i++){
      const t=i/RATE;
      const spin=running?1:smooth((t-.19)/(boat?2.35:1.38));
      const rate=(boat?3.2+10*spin+5*smooth((t-2.3)/3.8):3.6+11.3*spin)
        *(1+.014*Math.sin(4.27*t)+.007*Math.sin(13.94*t));
      const previous=phase;
      phase+=rate/RATE;
      if(phase>=1){
        phase-=1;stroke++;
        compression=(stroke%2?.83:1)*(.81+.26*r());
        if(!running&&stroke===2)compression*=.26;
      }
      if(previous<.39&&phase>=.39)lifter=.68+.32*r();
      compression*=.99846;lifter*=.9904;
      const n=r()*2-1;
      low+=.038*(n-low);mid+=.154*(n-mid);high+=.65*(n-high);
      body+=TAU*((boat?49:69)+compression*38)/RATE;
      shaft+=TAU*rate/RATE;
      whine+=TAU*(rate*14.76+1.44*Math.sin(3.3*t))/RATE;
      const block=compression*(.68*Math.sin(body)+2.25*low+.47*mid);
      const click=lifter*((high-mid)*.78+.19*Math.sin(whine*3.13));
      const drive=spin*(.114*Math.sin(shaft*4)+.063*Math.sin(shaft*7)+.038*Math.sin(whine));
      const wash=(mid-low)*(.075+.23*spin)*(.71+.29*Math.cos(shaft*.32));
      const env=running?1:smooth(t/.032)*smooth((seconds-t)/(boat?1.4:.68));
      const sample=(block+click+drive+wash)*env;
      if(i<frames)out[i]=sample;
      else {const j=i-frames;out[j]=sample+(out[j]-sample)*smooth(j/overlap);}
    }
    return normalise(buffer,.82);
  }

  function roomResponse(context){
    // ConvolverNode requires the native rate even when the effects are resampled.
    const rate=context.sampleRate;
    const length=Math.floor(rate*.85),buffer=context.createBuffer(2,length,rate),r=random(0xf296);
    for(let ch=0;ch<2;ch++){
      const out=buffer.getChannelData(ch);let body=0;
      for(let i=0;i<length;i++){
        const t=i/rate;
        body+=(r()*2-1-body)*(.46-.34*t);
        out[i]=body*smooth((t-.031)/.037)*Math.exp(-7.2*t);
      }
      for(const [time,gain] of [[.019,.81],[.035,-.61],[.052,.53],[.078,.38],[.117,-.29]])
        out[Math.round((time+r()*.006)*rate)]+=gain*4;
    }
    return normalise(buffer,.95);
  }

  function foleyBuffer(context, name, variant) {
    if (name === 'diesel' || name === 'motor') return motorBuffer(context, name === 'diesel');
    const lengths = {lever:.85,glass:.96,chain:.76,tap:.16, relay:.32, metal:.50, key:.13, carriage:.59, cane:.38, paper:.59, water:1.8, splash:.85, gate:1.36, valve:1.10, door:1.02};
    const clip = new Clip(context, lengths[name] || .24, 0x291692 + (variant + 1) * 919 + name.charCodeAt(0));
    switch (name) {
      case 'lever':
        // Release, quadrant teeth, and the stop block ringing in its bracket.
        for(const [t,k] of [[.004,.66],[.035,.28],[.34,1],[.379,.42]]){
          clip.band(t,.064,275,4830,1.19*k,.001,.012);
          clip.mode(t,.31,236,171,.45*k,.057);
          clip.mode(t,.27,809,798,.21*k,.047);
        }
        for(let j=0;j<9;j++){
          const t=.071+.24*(.5-.5*Math.cos(Math.PI*j/9));
          clip.band(t,.023,1280,6570,.49,.0007,.005);
          clip.mode(t,.053,1370,1325,.11,.013);
        }
        clip.band(.046,.29,170,1060,.88,.07,.21);
        break;
      case 'glass':
        for(const [t,s] of [[.01,.9],[.139,.69],[.316,.34]]){
          clip.band(t,.025,1500,8200,.38,.0007,.005);
          for(const hz of [864,1375,2378,4092])clip.mode(t,.61,hz*s,hz*s,.18*s,.122,.001);
        }
        break;
      case 'chain':
        for(let j=0;j<10;j++){
          const t=.012+j*.041+.016*clip.rng(),f=619+920*clip.rng();
          clip.band(t,.051,420,5890,.64,.001,.012);
          clip.mode(t,.156,f,f*.993,.17,.038);
          clip.mode(t,.20,f*.53,f*.49,.12,.064);
        }
        break;
      case 'cane':
        clip.band(.007,.052,930,7400,1.04,.0009,.0068);
        clip.band(.012,.11,135,1640,.63,.0016,.032);
        clip.mode(.008,.21,470,437,.33,.044);
        clip.mode(.010,.14,1464,1449,.19,.021);
        clip.mode(.014,.15,195,153,.19,.035);
        clip.band(.050,.06,540,2400,.18,.004,.016);
        break;
      case 'key':
        clip.band(0,.045,650,6850,.92,.001,.010);
        clip.mode(.002,.070,811,750,.35,.016);
        clip.mode(.009,.085,273,257,.46,.018);
        clip.band(.022,.052,315,3420,.73,.001,.012);
        break;
      case 'carriage':
        for (let i = 0; i < 10; i++) clip.band(.022 * i,.036,360,3180,.57 - .022*i,.001,.011);
        clip.mode(.22,.20,230,199,.38,.055);
        clip.mode(.232,.26,1680,1650,.12,.076);
        break;
      case 'paper':
        for (const at of [.005,.075,.203,.289]) {
          clip.band(at,.15,770,5970,.56 + .32*clip.rng(),.011,.053);
          clip.band(at+.026,.06,1990,6900,.25,.003,.019);
        }
        break;
      case 'water':
      case 'splash': {
        const rush = name === 'water', span = rush ? 1.1 : .53;
        clip.band(.003,span,40,930,1.50,rush?.085:.008,span*.60);
        clip.band(span*.13,span*.85,450,5600,.91,.033,span*.42);
        for (let i = 0; i < (rush ? 26 : 12); i++) {
          const at = .03 + clip.rng()*span, f = 170 + 830*clip.rng();
          clip.mode(at,.064,f*.65,f,.043+.070*clip.rng(),.010+.009*clip.rng(),.002);
        }
        break;
      }
      case 'gate':
        for (let i = 0; i < 8; i++) {
          const t = i*.081 + .02*clip.rng();
          clip.band(t,.16,80,1670,.55,.004,.042);
          clip.mode(t,.16,141+i*2,104,.16,.042);
        }
        clip.band(.63,.37,310,2450,.64,.028,.10);
        clip.mode(.90,.36,97,59,.48,.097);
        clip.band(.90,.16,450,3240,.90,.002,.039);
        break;
      case 'valve':
        for (const [at, hz] of [[.01,487],[.26,528],[.56,453]]) {
          clip.band(at,.18,155,2270,.72,.008,.059);
          clip.mode(at+.025,.18,hz*.79,hz,.20,.063,.021);
          clip.mode(at+.035,.14,hz*1.75,hz*2.04,.13,.050,.014);
          clip.band(at+.159,.07,640,3600,.51,.001,.016);
        }
        clip.mode(.79,.26,294,230,.56,.064);
        clip.band(.79,.15,150,2380,.70,.002,.032);
        break;
      case 'door':
        clip.band(.006,.071,490,3940,.69,.001,.017);
        clip.mode(.012,.11,625,498,.17,.018);
        clip.band(.105,.36,170,1290,.39,.046,.17);
        clip.mode(.122,.38,146,177,.112,.21,.052);
        clip.mode(.177,.26,523,411,.049,.16,.034);
        clip.band(.52,.23,116,1120,.31,.027,.09);
        clip.band(.74,.16,83,1830,.95,.003,.049);
        clip.mode(.74,.25,141,80,.40,.060);
        clip.band(.756,.079,810,4700,.48,.001,.019);
        break;
      case 'metal':
        clip.band(0,.065,380,4520,.8,.002,.018);
        clip.mode(.003,.35,426,391,.44,.076);
        clip.mode(.013,.19,958,948,.21,.043);
        clip.mode(.085,.23,162,132,.27,.050);
        break;
      case 'relay':
        clip.band(.002,.056,550,5030,.95,.0017,.014);
        clip.mode(.002,.13,581,488,.43,.024);
        clip.band(.073,.046,265,2560,.78,.0022,.012);
        clip.mode(.074,.12,219,192,.32,.028);
        break;
      default:
        clip.band(0,.057,300,2920,.62,.0015,.015);
        clip.mode(.001,.095,305,256,.30,.023);
    }
    return normalise(clip.buffer,.80);
  }

  function createInletAudio() {
    let context = null, graph = null, enabled = true, awake = false, hidden = false;
    let idleTimer = 0, nextFoot = 0, lastCue = '', lastCueAt = -1;
    const voices = new Set(), bank = new Map();
    let place = {sea:0, fan:0, indoor:0, motor:0, load:0};
    const rng = random(0x871923);

    function gain(value = 1) {
      const node = context.createGain();
      node.gain.value = value;
      return node;
    }
    function lowpass(hz) {
      const node = context.createBiquadFilter();
      node.type = 'lowpass'; node.frequency.value = hz; node.Q.value = .62;
      return node;
    }
    function loop(buffer, hz, destination) {
      const source = context.createBufferSource(), level = gain(0), filter = lowpass(hz);
      source.buffer = buffer; source.loop = true;
      source.connect(filter); filter.connect(level); level.connect(destination); source.start();
      return {source, level, filter};
    }

    function build() {
      const Constructor = window.AudioContext || window.webkitAudioContext;
      if (!Constructor) return false;
      context = new Constructor();
      const master = gain(0), limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -12; limiter.knee.value = 10; limiter.ratio.value = 3.5;
      limiter.attack.value = .006; limiter.release.value = .16;
      master.connect(limiter); limiter.connect(context.destination);

      const effects = gain(1), room = gain(0);
      effects.connect(master); room.connect(master);
      let hasImpulse=false;
      if(context.createConvolver){
        try{
          const space=context.createConvolver(),send=gain(.74);
          space.buffer=roomResponse(context);
          effects.connect(space);space.connect(send);send.connect(room);
          hasImpulse=true;
        }catch(e){console.warn('Room impulse unavailable',e.name);}
      }
      if(!hasImpulse&&context.createDelay){
        const echo=context.createDelay(.25),amount=gain(.23);
        echo.delayTime.value=.046;
        effects.connect(echo);echo.connect(amount);amount.connect(room);
      }
      const bearing=context.createStereoPanner?.()||gain(1),range=gain(.75);
      bearing.connect(range);range.connect(effects);
      graph = {
        master, effects, room, bearing, range,
        sea: loop(seaBuffer(context),6900,master),
        draft: loop(machineryBed(context,false),720,master),
        motor: loop(motorBuffer(context,false,true),3600,bearing),
        fan: loop(machineryBed(context,true),5800,master)
      };
      graph.fan.source.playbackRate.value = .56;
      return true;
    }

    function glide(parameter, value, seconds) {
      const now = context.currentTime;
      if (typeof parameter.cancelAndHoldAtTime === 'function') parameter.cancelAndHoldAtTime(now);
      else {
        const previous = parameter.value;
        parameter.cancelScheduledValues(now);
        parameter.setValueAtTime(previous, now);
      }
      parameter.setTargetAtTime(value, now, Math.max(.016, seconds / 3.5));
    }

    function updateMix(seconds) {
      if (!graph) return;
      const {sea,fan,indoor,motor,load}=place;
      glide(graph.motor.level.gain,.315*motor,Math.max(motor?1.48:.5,seconds));
      glide(graph.motor.source.playbackRate,.87+.16*load,Math.max(.7,seconds));

      glide(graph.sea.level.gain, .77 * sea, seconds);
      glide(graph.sea.filter.frequency, 800 + 6400*(1 - indoor), seconds);
      glide(graph.draft.level.gain, .039 + .032*indoor, seconds);
      glide(graph.draft.filter.frequency, 400 + 700*(1 - indoor), seconds);
      glide(graph.fan.level.gain, .45*Math.pow(fan,.91), Math.max(1.05,seconds));
      glide(graph.fan.source.playbackRate, .55 + .46 * Math.sqrt(fan), Math.max(1.48,seconds));
      glide(graph.fan.filter.frequency, 390 + 4840*fan, Math.max(.70,seconds));
      glide(graph.room.gain, .06 + .59*indoor, seconds);
    }

    let lastPan=-2,lastRange=-1;
    function locate(level,pan){
      if(!audible())return;
      if(Math.abs(level-lastRange)>.018){
        glide(graph.range.gain,level,.21);
        glide(graph.motor.filter.frequency,410+4010*level,.24);
        lastRange=level;
      }
      if(graph.bearing.pan&&Math.abs(pan-lastPan)>.025){
        glide(graph.bearing.pan,.69*pan,.14);lastPan=pan;
      }
    }

    function scene({sea=0, fan=0, indoor=0, motor=0, load=0} = {}, seconds = 1) {
      const next = {motor:clamp(Number(motor)||0),load:clamp(Number(load)||0),sea:clamp(Number(sea)||0),fan:clamp(Number(fan)||0),indoor:clamp(Number(indoor)||0)};
      if (Object.keys(place).every(key => place[key] === next[key] ||
          (next[key] > 0 && next[key] < 1 && Math.abs(place[key] - next[key]) < .018))) return;
      place = next;
      updateMix(clamp(Number(seconds)||0,0,8));
    }

    function disconnect(voice) {
      if (!voices.delete(voice)) return;
      for (const node of voice.nodes) node.disconnect();
    }
    function cancel(group) {
      if (!context) return;
      const now = context.currentTime;
      for (const voice of voices) {
        if (group && voice.group !== group) continue;
        if (voice.when > now || context.state !== 'running') {
          voice.source.stop(now);
          disconnect(voice);
        } else if (!voice.stopping) {
          voice.stopping = true;
          glide(voice.gain.gain,0,.021);
          voice.source.stop(now+.026);
        }
      }
    }
    function audible() {
      return !!graph && enabled && awake && !hidden && context.state !== 'closed';
    }
    function wake() {
      awake = true;
      hidden = typeof document !== 'undefined' && document.hidden;
      if (!enabled || hidden) return;
      clearTimeout(idleTimer);
      try {
        if (!context && !build()) return;
        if (!graph) return;
        if (context.state !== 'running') context.resume().catch(() => {});
        glide(graph.master.gain,.84,.18);
        updateMix(.67);
      } catch { /* Web Audio can be disabled by the browser. The game remains playable. */ }
    }
    function sleepAfterFade() {
      clearTimeout(idleTimer);
      if (!graph) return;
      cancel(); glide(graph.master.gain,0,.10);
      idleTimer = setTimeout(() => {
        if ((!enabled || !awake || hidden) && context.state === 'running') context.suspend().catch(() => {});
      },155);
    }
    function setEnabled(value) {
      enabled = !!value;
      if (!enabled) sleepAfterFade();
      else if (awake && !hidden) wake();
    }
    function hush() { awake = false; sleepAfterFade(); }
    function suspend() {
      hidden = true; clearTimeout(idleTimer);
      if (graph) {
        cancel();
        graph.master.gain.cancelScheduledValues(context.currentTime);
        graph.master.gain.setValueAtTime(0,context.currentTime);
        if (context.state === 'running') context.suspend().catch(() => {});
      }
    }

    function bufferFor(name, variant) {
      const key = name + '/' + variant;
      if (!bank.has(key)) {
        const buffer = Object.hasOwn(floors,name)
          ? footBuffer(context,name,variant)
          : foleyBuffer(context,name,variant);
        bank.set(key,buffer);
      }
      return bank.get(key);
    }

    function playVoice(name, {group = 'foley', delay = 0, volume = .48, pan = 0, rate = 1, hz = 0, variant = 0} = {}) {
      if (!audible() || voices.size >= 72) return;
      const source = context.createBufferSource(), level = gain(volume);
      source.buffer = bufferFor(name,variant); source.playbackRate.value = rate;
      const nodes = [source,level]; let last = source;
      if (hz > 0) {
        const filter = lowpass(hz); last.connect(filter); last = filter; nodes.push(filter);
      }
      if (typeof context.createStereoPanner === 'function') {
        const stereo = context.createStereoPanner(); stereo.pan.value = clamp(pan,-1,1);
        last.connect(stereo); last = stereo; nodes.push(stereo);
      }
      last.connect(level); level.connect(graph.effects);
      const when = context.currentTime + Math.max(.003,delay);
      const voice = {source, gain:level, nodes, when, group, stopping:false};
      voices.add(voice);
      source.onended = () => disconnect(voice);
      source.start(when);
    }

    function footpath(surface = 'stone', count = 3, duration = .7, origin = surface) {
      if (!audible()) return;
      const material = Object.hasOwn(floors,surface) ? surface : 'stone';
      const steps = Math.round(clamp(Number(count)||1,1,12)), span = clamp(Number(duration)||.7,.10,9);
      cancel('footsteps');
      for (let i = 0; i < steps; i++) {
        const side = ++nextFoot % 2 ? -1 : 1;
        const delay = steps === 1 ? .01 : .012 + i * Math.max(.12,(span - .11)/(steps-1));
        const floor=i<steps*.36&&Object.hasOwn(floors,origin)?origin:material;
        playVoice(floor,{group:'footsteps',delay:delay+(i?.021*rng():0),volume:.39+rng()*.105,pan:side*.165,rate:.945+rng()*.096,variant:Math.floor(rng()*6)});
      }
    }

    function cane(sequence) {
      if (!audible()) return;
      cancel('cane');
      const defaultTimes = [.10,1.19,2.38,3.24,4.46,5.43,6.77,7.62];
      const times = Array.isArray(sequence)
        ? sequence.filter(t => Number.isFinite(t) && t >= 0 && t < 30).slice(0,18)
        : defaultTimes;
      times.forEach((delay,i) => {
        const approach = i / Math.max(1,times.length-1), pan = .58 - approach*.78;
        playVoice('cane',{group:'cane',delay,volume:.19+.53*approach,pan,rate:.94+.09*rng(),hz:1500+4600*approach,variant:i%3});
        if (i % 2 === 0) playVoice('stone',{group:'cane',delay:delay+.31,volume:.065+.12*approach,pan:pan-.05,rate:.83,hz:2050,variant:i%3});
      });
    }

    function printLine() {
      cancel('print');
      let position = .015;
      for (let i = 0; i < 17; i++) {
        playVoice('key',{group:'print',delay:position,pan:-.18+i*.017,volume:.37+.09*rng(),rate:.92+.16*rng(),variant:i%3});
        position += .061+rng()*.047+(i===7?.15:0);
      }
      playVoice('carriage',{group:'print',delay:position+.075,pan:.04,volume:.33});
    }

    const cues = {
      glass:['glass',.31],lever:['lever',.49],chain:['chain',.35],relay:['relay',.45], power:['relay',.45], tap:['tap',.30], metal:['metal',.46],
      gate:['gate',.63], door:['door',.49], paper:['paper',.34], page:['paper',.34], water:['water',.63],
      rush:['water',.63], splash:['splash',.62],
      motor:['motor',.57], engine:['motor',.61]
    };
    function play(cue) {
      if (!audible() || !cue) return;
      const now = context.currentTime;
      if (lastCue === cue && now - lastCueAt < .074) return;
      lastCue = cue; lastCueAt = now;
      if (cue === 'step') { footpath('stone',1); return; }
      if (cue === 'type' || cue === 'teletype' || cue === 'tube') { printLine(); return; }
      if (cue === 'cane') { cane(); return; }
      if(cue==='divert'){
        playVoice('lever',{volume:.54,rate:.97+.074*rng()});
        playVoice('water',{volume:.49,delay:.34,rate:.91+.13*rng()});
        return;
      }
      if(cue==='motor')playVoice('relay',{volume:.41});
      if (cue === 'pump') {
        cancel('pump');
        playVoice('relay',{group:'pump',volume:.32,pan:-.09});
        playVoice('motor',{group:'pump',volume:.55,delay:.13,pan:-.28});
        playVoice('water',{group:'pump',volume:.43,delay:.62,pan:.19,rate:.84});
        playVoice('splash',{group:'pump',volume:.24,delay:1.82,pan:.35,rate:.87});
        return;
      }
      if (cue === 'valve') {
        playVoice('valve',{volume:.46,rate:.97+.06*rng()});
        playVoice('water',{volume:.48,delay:.64});
        return;
      }
      if (cue === 'boat') {
        cancel('boat');
        playVoice('relay',{group:'boat',volume:.32,pan:-.25});
        playVoice('diesel',{group:'boat',delay:.13,volume:.64,pan:-.24});
        playVoice('splash',{group:'boat',delay:1.9,volume:.30,pan:.62,rate:.83});
        playVoice('water',{group:'boat',delay:4.3,volume:.24,pan:.38,rate:.9});
        return;
      }
      const [name,volume] = cues[cue] || cues.tap;
      playVoice(name,{volume,rate:.97+.06*rng(),pan:(rng()-.5)*.15});
    }

    return {setEnabled,wake,suspend,scene,locate,play,footpath,cane,hush,
      stopCinematic() { cancel('cane'); cancel('boat'); cancel('print'); }
    };
  }
  window.createInletAudio = createInletAudio;
})();
