(() => {
  "use strict";
  const S=InletStory,$=id=>document.getElementById(id),PI=Math.PI,OLD='verna-inlet:survey:v3',SAVE='verna-inlet:harbor:v4',CHECK=SAVE+':before-pump';
  const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const paths={
    book:'M3 4c4-1.5 6-.8 9 1.3C15 3.2 17 2.5 21 4v15c-3.7-1.1-6-.4-9 1.5C8.9 18.5 6.5 18 3 19z M12 5.3v15',
    descend:'M12 3v17 M5.5 13.5L12 20l6.5-6.5',ascend:'M12 21V4 M5.5 10.5L12 4l6.5 6.5',lever:'M3 20h18 M8 17l8-11 M13.6 5.4a2.4 2.4 0 104.8 0 2.4 2.4 0 00-4.8 0z M6 17a2 2 0 104 0 2 2 0 00-4 0z',
    return:'M10 4L3 10l7 6 M4 10h9c5 0 7 3 7 8',walk:'M4 20L19 5 M8 5h11v11',lock:'M6 10h12v10H6z M8.5 10V7a3.5 3.5 0 117 0v3',
    valve:'M12 3v4m0 10v4M3 12h4m10 0h4 M5.8 5.8l3 3m6.4 6.4 3 3m0-12.4-3 3m-6.4 6.4-3 3 M12 5a7 7 0 100 14 7 7 0 000-14z M12 10a2 2 0 100 4 2 2 0 000-4z',
    power:'M13.5 2l-8 12h6L10.5 22l8-12h-6z',handle:'M6 18l8.5-9 M5 15c-3 1-3 5-1 6s5-1 5-3 M14 9a3.2 3.2 0 104-5z',
    compass:'M12 2a10 10 0 100 20 10 10 0 000-20z M16.5 7.5l-3.1 5.9-5.9 3.1 3.1-5.9z',
    pause:'M8 5v14 M16 5v14',sound:'M3 10h4l5-5v14l-5-5H3z M15 9c2 2 2 4 0 6m2.5-9c3.8 3.6 3.8 8.4 0 12',
    mute:'M3 10h4l5-5v14l-5-5H3z M16 9l6 6m0-6-6 6',close:'M5 5l14 14m0-14L5 19',inspect:'M10 3a7 7 0 100 14 7 7 0 000-14z M15 15l6 6',
    play:'M6 4l13 8-13 8z'
  };
  const icon=key=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[key]||paths.inspect)+'"/></svg>';
  document.querySelectorAll('i[data-i]').forEach(el=>{el.innerHTML=icon(el.dataset.i);});
  function readKey(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  function store(key,v){try{localStorage.setItem(key,JSON.stringify(v));return true;}catch{return false;}}
  function erase(key){try{localStorage.removeItem(key);}catch{}}
  let state=S.restore(readKey(SAVE))||S.fresh(),preFinal=S.restore(readKey(CHECK));
  let audioOn=(readKey(SAVE+':audio')??readKey(OLD+':audio'))!==false;
  const audio=window.createInletAudio();audio.setEnabled(audioOn);
  function ambience(){
    if(zone<0)return;
    const sea=VernaAreas[zone].sea;
    const fan=state.aux&&state.fan?({7:1,5:.83,6:.20,4:.045}[zone]||0):0;
    const indoor=({1:.65,2:state.node==='stage'?.24:.82,3:['store','office','cabinet'].includes(state.node)?.78:.08,4:.88,5:1,6:.96,7:.73})[zone]||0;
    const motor=Number(!!((zone===1&&state.power)||(zone===4&&state.pumpA)||(zone===5&&state.finalFill)));
    const load=zone===1?state.bath:zone===4?state.selector:1;
    audio.scene({motor,load,sea:typeof sea==='function'?sea(state.node):Number(sea||0),fan,indoor},.7);
  }
  function locateMotor(){
    const source=zone===1&&state.power?[-6.82,.93,3.81]:zone===4&&state.pumpA?[-9.54,3.19,4.53]:
      zone===5&&state.finalFill?[-.84,.92,-1.17]:null;
    if(!source||!audioOn)return;
    const [x,y,z]=V3.sub(source,camera);
    const distance=Math.hypot(x,y,z);
    const occluded=['lab','pit','lower'].includes(state.node);
    const level=Math.min(1,1.45/(1+.061*distance*distance))*(occluded?.64:1);
    const pan=(x*Math.cos(yaw)+z*Math.sin(yaw))/Math.max(1,distance);
    audio.locate(level,pan);
  }
  function soundLabel(){return icon(audioOn?'sound':'mute')+'<span>環境音 '+(audioOn?'オン':'オフ')+'</span>';}
  function toggleSound(){audioOn=!audioOn;store(SAVE+':audio',audioOn);audio.setEnabled(audioOn);if(audioOn)audio.wake();if(mode==='play')ambience();$('titleSound').innerHTML=soundLabel();}
  $('titleSound').innerHTML=soundLabel();$('titleSound').onclick=toggleSound;
  const wrapAngle=n=>Math.atan2(Math.sin(n),Math.cos(n)),clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  let renderer,zone=-1,mode='title',busy=false,modal=null,restoreFocus=null;
  let camera=[0,2,5],yaw=0,pitch=0,cameraMove=null,aim=null,levels={},current=[],pins=[],raf=0,last=0,held=new Set(),drag=null;
  let chapterTimer,toastTimer,seq=0,stroke=null,reveal=null,cinematic=null;
  function caption(text){
    const el=$('cineText');if(el.textContent!==text){el.textContent=text;el.classList.remove('caption-enter');void el.offsetWidth;el.classList.add('caption-enter');}
    $('cine').hidden=!text;
  }
  function clearCinema(){cinematic=null;caption('');$('blackout').style.opacity=0;document.body.classList.remove('cinematic');audio.stopCinematic();}
  function stepMaterial(node){
    if(['deck','landing','raft','lobby','reading','stage','store','ferry','aboard','mooring','lab'].includes(node))return 'wood';
    if(['shore','rocks'].includes(node))return 'mud';
    if(['bath','pit'].includes(node))return 'tile';
    if(['platform','gallery','grating','middle','motor'].includes(node))return 'metal';
    return 'stone';
  }
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function save(){store(SAVE,state);}
  function coverURL(){if(window.VernaAssets){const url=window.VernaAssets['assets/cove-title.webp'];if(url)$('cover').style.backgroundImage='url("'+url+'")';}}
  coverURL();
  if(!store(SAVE+':storage-test',1))$('saveCaption').textContent='このブラウザでは進行はタブを閉じるまで保持されます';
  else erase(SAVE+':storage-test');
  function title(){
    seq++;reveal=null;clearCinema();mode='title';busy=false;held.clear();drag=null;cameraMove=aim=null;cancelAnimationFrame(raf);raf=0;last=0;closeModal();$('fade').classList.remove('dark');$('outro').hidden=true;$('hud').hidden=true;$('points').hidden=true;
    $('titleScreen').hidden=false;$('cover').hidden=false;$('titleSound').hidden=false;document.body.classList.remove('playing');
    const saved=S.restore(readKey(SAVE));$('begin').textContent=saved&&!saved.ending?'探索を再開する':saved&&saved.ending==='lost'?'機械室から再開':'探索を始める';$('newGame').hidden=!saved;
    if(!saved&&state.seen.deck&&!state.ending){$('begin').textContent='探索を再開する';$('newGame').hidden=false;}
    $('legacy').hidden=!!saved||!S.migrate(readKey(OLD));audio.hush();
  }
  function toast(content,long=false){clearTimeout(toastTimer);const el=$('toast');el.textContent=content;el.classList.add('show');toastTimer=setTimeout(()=>el.classList.remove('show'),long?5600:3500);}
  function dialog(kind,type,title,body,options=[],mark=''){
    if(!modal)restoreFocus=document.activeElement;
    for(const id of ['hud','points','titleScreen','outro','titleSound'])$(id).inert=true;
    modal=kind;drag=null;held.clear();closeAround();const box=$('dialog');box.className=['paper','notes'].includes(kind)?'paper':'';
    box.replaceChildren();const close=document.createElement('button');close.className='close';close.setAttribute('aria-label','閉じる');close.innerHTML=icon('close');close.onclick=closeModal;
    const meta=document.createElement('div');meta.className='doc-meta';const eyebrow=document.createElement('div');eyebrow.className='dialog-type';eyebrow.textContent=type;const heading=document.createElement('h2');heading.id='dialogTitle';heading.textContent=title;
    meta.append(eyebrow);if(mark){const stamp=document.createElement('span');stamp.className='doc-mark';stamp.textContent=mark;meta.append(stamp);}
    box.append(close,meta,heading);if(typeof body==='string'){const p=document.createElement('p');p.textContent=body;box.append(p);}else if(body)box.append(body);
    if(options.length){const row=document.createElement('div');row.className='dialog-actions';for(const o of options){const b=document.createElement('button');b.textContent=o.label;b.className=o.primary?'gold':'';b.onclick=o.on;row.append(b);}box.append(row);}
    $('overlay').hidden=false;box.classList.remove('dialog-open');void box.offsetWidth;box.classList.add('dialog-open');box.scrollTop=0;close.focus({preventScroll:true});
  }
  function closeModal(){
    if(stroke){clearInterval(stroke.timer);stroke=null;}
    for(const id of ['hud','points','titleScreen','outro','titleSound'])$(id).inert=false;
    $('overlay').hidden=true;const was=modal;modal=null;
    if(was&&restoreFocus?.isConnected&&!restoreFocus.closest('[hidden]'))restoreFocus.focus({preventScroll:true});
    restoreFocus=null;
    if(reveal&&was==='paper'&&mode==='play'&&state.node==='rocks'){reveal.phase='look';reveal.time=0;const spot=VernaAreas[0].spots.shore.liftDock;aim=null;focusAt(spot({...state,tide:.40}));busy=true;$('points').hidden=true;}
  }
  function documentPage(id,fromNotebook=false){
    const d=S.papers[id],body=document.createElement('div');
    if(stroke){clearInterval(stroke.timer);stroke=null;}
    if(d.table){const table=document.createElement('table');table.className='doc-table';const tb=document.createElement('tbody');d.table.forEach(row=>{const tr=document.createElement('tr');row.forEach(cell=>{const td=document.createElement('td');td.textContent=cell;tr.append(td);});tb.append(tr);});table.append(tb);body.append(table);}
    const line=document.createElement('p');line.textContent=d.text;body.append(line);
    if((id==='bottles'||id==='missing')&&state.docs.includes('missing')&&state.docs.includes('bottles')){const n=document.createElement('p');n.textContent='手帳の余白　瓶の札の日付を失踪届に書き写した。四つの日付は、一日もずれていない。';body.append(n);}
    const printing=!fromNotebook&&!reduced&&(id==='letter'||id==='finalLetter');
    const opts=[{label:fromNotebook?'手帳の目次へ':'閉じて探索に戻る',on:fromNotebook?notebook:closeModal}];
    let ink;
    const whole=()=>{
      if(stroke){clearInterval(stroke.timer);stroke=null;}if(ink)ink.textContent=d.text;
      const b=$('dialog').querySelector('.show-all');if(b){b.disabled=true;b.classList.add('print-done');}
    };
    if(printing){
      line.className='printing-line';line.dataset.full=d.text;line.setAttribute('aria-label',d.text);
      ink=document.createElement('span');ink.setAttribute('aria-hidden','true');line.replaceChildren(ink);
      opts.push({label:'全文を表示',on:whole});
    }
    dialog('paper',d.type,d.title,body,opts,d.mark);
    if(printing){
      $('dialog').classList.add('telex');$('dialog').querySelector('.dialog-actions').lastElementChild.classList.add('show-all');
      let n=0;stroke={timer:setInterval(()=>{n+=3;ink.textContent=d.text.slice(0,n);if(n>=d.text.length)whole();},34)};
    }

  }
  function menuList(entries){const list=document.createElement('div');list.className='menu-list';for(const [label,sub,on] of entries){const b=document.createElement('button');b.className='menu-item';const l=document.createElement('span');l.textContent=label;const m=document.createElement('small');m.textContent=sub;b.append(l,m);b.onclick=on;list.append(b);}return list;}
  function notebook(){const entries=state.docs.map(id=>[S.papers[id].title,S.papers[id].type,()=>documentPage(id,true)]);dialog('notes','FIELD NOTES','航海手帳',entries.length?menuList(entries):'まだ記録はありません。島で見つけた書物や品物を調べると、ここで読み返せます。');}
  function help(){dialog('help','CONTROLS','操作方法','風景をドラッグ、または矢印キーで周囲を見回します。矢印と「移動」の札は次の足場を示します。丸い目印を押すと、手の届く装置や文書を調べられます。\n\n「周囲を調べる」では、今いる足場から届くものを一覧から選べます。選ぶとそちらを向いて操作します。手帳には発見した記録が残ります。\n\nJ　航海手帳　　E　周囲を調べる\nEsc　メニュー・閉じる　　Tab／Enter　選択・決定',[{label:'閉じる',on:closeModal}]);}
  function resetPrompt(){dialog('reset','A NEW VOYAGE','最初から探索しますか','今回の探索を記録し直して、干上がった入り江の船上から始めます。',[{label:'戻る',on:closeModal},{label:'最初から始める',on:()=>{closeModal();erase(SAVE);erase(CHECK);preFinal=null;start(S.fresh());}}]);}
  function pause(){dialog('pause','VERNA INLET','メニュー',menuList([['探索に戻る','Esc',closeModal],['操作方法','',help],['環境音',audioOn?'オン':'オフ',()=>{toggleSound();pause();}],['表題に戻る','進行は自動保存',()=>{save();title();}]]));}
  $('titleHelp').onclick=help;$('pause').onclick=()=>{if(!busy)pause();};$('notes').onclick=()=>{if(!busy)notebook();};$('newGame').onclick=resetPrompt;
  $('overlay').addEventListener('click',e=>{if(e.target===$('overlay'))closeModal();});
  function closeAround(){$('nearby').hidden=true;$('around').setAttribute('aria-expanded','false');}
  function lookAt(p,from=camera){
    const d=V3.sub(p,from);return [Math.atan2(d[0],-d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2]))];
  }
  function focusAt(p){const [y,q]=lookAt(p);aim={from:[yaw,pitch],dy:wrapAngle(y-yaw),dp:q-pitch,t:0};}
  function around(){
    if(busy||mode!=='play')return;const panel=$('nearby');if(!panel.hidden){closeAround();return;}
    panel.replaceChildren();const h=document.createElement('h3');h.textContent='この足場から調べられるもの';panel.append(h);
    for(const a of current){
      const b=document.createElement('button');b.innerHTML=icon(a.icon);b.append(document.createTextNode((a.returning?'戻る　':a.travel?'移動　':'')+a.label));
      b.onclick=()=>{closeAround();const origin=state.node;focusAt(a.at);busy=true;$('points').hidden=true;
        setTimeout(()=>{busy=false;if(mode==='play'&&!modal&&state.node===origin){$('points').hidden=false;use(a.id);}},reduced?30:420);
      };panel.append(b);
    }
    panel.hidden=false;$('around').setAttribute('aria-expanded','true');
  }
  $('around').onclick=around;
  function refresh(){
    current=S.actions(state);pins=[];$('points').replaceChildren();closeAround();$('objective').textContent=S.objective(state);$('notecount').textContent=state.docs.length||'';
    for(const a of current){const btn=document.createElement('button');btn.className='pin '+(a.travel&&a.icon!=='walk'?'walk ':'')+a.icon+(a.locked?' blocked':'');if(a.returning)btn.className+=' returning';btn.dataset.action=a.id;btn.setAttribute('aria-label',(a.returning?'戻る　':a.travel?'移動　':'')+a.label);
      const glyph=document.createElement('span');glyph.className='pin-glyph';glyph.innerHTML=icon(a.icon);const label=document.createElement('span');label.className='pin-name';label.textContent=a.label;btn.append(glyph,label);btn.onclick=()=>use(a.id);pins.push(btn);$('points').append(btn);}
  }
  function pinLayout(){
    const w=window.innerWidth,h=$('app').clientHeight,near=[];for(let i=0;i<current.length;i++){
      const p=renderer.project(current[i].at),visible=p.w>.11&&p.x>18&&p.x<w-18&&p.y>53&&p.y<h-54;
      let b=pins[i];b.classList.remove('edge');b.hidden=!visible;if(!visible)continue;b.style.left=p.x+'px';b.style.top=p.y+'px';b.classList.remove('minor');near.push({b,x:p.x,y:p.y,locked:current[i].locked});}
    // A single edge cue keeps a destination discoverable in a narrow or turned-away view.
    if(!near.some(item=>!item.locked)){
      let nearest=null;
      current.forEach((a,i)=>{
        if(!a.travel||a.returning||a.locked||!pins[i].hidden)return;
        const [bearing,altitude]=lookAt(a.at),dx=wrapAngle(bearing-yaw),dy=altitude-pitch;
        const score=Math.abs(dx)+.65*Math.abs(dy)+(a.id==='back'?1.6:0);
        if(!nearest||score<nearest.score)nearest={i,dx,dy,score};
      });
      if(nearest){
        const {i,dx,dy}=nearest,b=pins[i],horizontal=Math.abs(dx)>.36&&Math.abs(dx)>Math.abs(dy)*.87;
        const x=horizontal?(dx<0?83:w-83):w/2,y=horizontal?h*.57:dy<0?h*.77:h*.24;
        b.style.left=x+'px';b.style.top=y+'px';b.hidden=false;b.classList.add('edge');b.classList.remove('minor');
        b.style.setProperty('--direction',horizontal?(dx<0?'-135deg':'45deg'):(dy<0?'135deg':'-45deg'));
      }
    }
    // Avoid stacked targets on small screens, prioritising physical access over label density.
    const placed=[];for(const item of near){let x=item.x,y=item.y;
      for(const prev of placed){if(Math.abs(x-prev.x)<40&&Math.abs(y-prev.y)<38){x=clamp(x+(x>=prev.x?36:-36),24,w-24);y=clamp(y+22,58,h-58);}
        if(Math.abs(x-prev.x)<139&&Math.abs(y-prev.y)<31)item.b.classList.add('minor');}
      if(x!==item.x||y!==item.y){item.b.style.left=x+'px';item.b.style.top=y+'px';}
      placed.push({x,y});
    }
  }
  function loadScene(ch){const scene=InletScenes[ch]();if(scene.horizon==='cove'&&scene.skyTurn===undefined)scene.skyTurn=-.33;renderer.scene(scene,levels);zone=ch;}
  function setLevels(){levels={};for(const [k,v] of Object.entries(state))if(typeof v==='number')levels[k]=v;}
  function enterNode(oldNode=null,initial=false){
    const [ch,position,target]=S.nodes[state.node],changed=ch!==zone;
    if(initial||!S.sameScene(zone,ch)){setLevels();loadScene(ch);}else zone=ch;
    camera=position.slice();[yaw,pitch]=lookAt(target);cameraMove=aim=null;drag=null;ambience();
    const c=S.chapters[ch];$('locEn').textContent=c.en;$('locName').textContent=c.name;refresh();
    if(changed||initial){$('entry').children[0].textContent=c.en;$('entry').children[1].textContent=c.name;$('entry').classList.add('show');clearTimeout(chapterTimer);chapterTimer=setTimeout(()=>$('entry').classList.remove('show'),1950);}
    if(changed||initial){toast(state.node==='deck'?'嵐はやんでいた。舷側から身を乗り出すと、波のあるはずのところに私の影が落ちた。':c.intro,true);}
    if(state.node==='engine'&&!state.finalLetter){state.finalLetter=1;audio.play('type');save();toast('扉が閉まると、机のテレタイプが音を立てた。紙に「船を出す前に」と打ち出される。',true);}
  }
  async function start(s){
    if(busy)return;busy=true;const token=++seq;closeModal();clearCinema();audio.wake();$('load').hidden=false;await sleep(35);
    try{
      if(!renderer)renderer=new InletRenderer($('world'));
      await renderer.ready;if(token!==seq)return;state=s;
      if(state.ending==='lost')state=preFinal||S.restore(readKey(CHECK))||S.fresh();
      if(state.ending==='safe')state=S.fresh();
      const firstWatch=state.node==='deck'&&!state.seen.deck;state.seen[state.node]=true;mode='play';zone=-1;
      if(audioOn)audio.wake();
      $('titleScreen').hidden=true;$('outro').hidden=true;$('cover').hidden=true;$('titleSound').hidden=true;$('hud').hidden=false;$('points').hidden=false;
      document.body.classList.add('playing');enterNode(null,true);
      if(firstWatch)dialog('prologue','航海手帳　／　最初の頁','嵐のあと', 'ヴェルナ島の沖で嵐にあった。漁をやめて三年になるが、風が回る前の、帆布が一度だけぱんと鳴る音は覚えている。その音を聞いて舵に手をかけた。次に覚えているのは、頬に当たる甲板の冷たさだ。\n\n目を開けると、嵐はやんでいた。海図でしか知らないヴェルナ島の入り江に、私の船がいる。波に揺れていいはずなのに、船は少し左に傾いたまま、ぴくりともしなかった。',[{label:'身を起こす',primary:true,on:closeModal}]);
      save();last=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
    }catch(e){console.error(e);title();dialog('error','GRAPHICS','描画を開始できませんでした','このゲームはWebGLを使用します。ブラウザのグラフィックアクセラレーションを有効にし、再度開いてください。\n'+e.message);}
    finally{$('load').hidden=true;busy=false;}
  }
  $('begin').onclick=()=>{audio.wake();start(S.restore(readKey(SAVE))||state);};
  $('legacy').onclick=()=>{const imported=S.migrate(readKey(OLD));if(imported){audio.wake();start(imported);}};
  function afterTravel(prev){
    enterNode(prev);$('fade').classList.remove('dark');save();
    if(state.node==='engine'&&state.fan)toast('機械室まで風が通っている。発電機の上で、点検用の布が吸い込み口へなびいている。',true);
  }
  async function changeMap(prev,token){
    $('fade').classList.add('dark');
    await sleep(reduced?80:290);if(token!==seq)return;
    afterTravel(prev);
    await sleep(reduced?70:210);if(token!==seq)return;
    $('points').hidden=false;busy=false;
  }
  function travel(prev){
    const token=++seq,dest=state.node,[next,position,target]=S.nodes[dest],area=VernaAreas[zone];
    const continuous=S.sameScene(zone,next);
    const via=InletWalk.pathBetween(area,prev,dest,continuous);
    busy=true;aim=null;drag=null;held.clear();closeAround();$('points').hidden=true;$('toast').classList.remove('show');
    if(!continuous&&!via.length){audio.footpath(stepMaterial(prev),3,.58);changeMap(prev,token);return;}
    const points=[camera.slice(),...via];
    if(continuous)points.push(position);
    const curve=InletWalk.route(points);
    const ride=((prev==='raft'||prev==='shore')&&dest==='landing'||prev==='landing'&&dest==='shore')?area.ride:null;
    const duration=reduced?clamp(.20+.025*curve.length,.24,.68):
      ride?6.7:clamp(.68+curve.length*.18,.95,4.5);
    const facing=continuous?lookAt(target,position):lookAt(curve.at(1),curve.at(.94));
    cameraMove={prev,dest,token,continuous,curve,duration,ride,t:0,finalFacing:facing};
    if(ride){audio.footpath('wood',2,.62);audio.play('splash');}
    else{
      const climb=continuous&&(['deck','pit','middle','gallery'].some(n=>n===prev||n===dest));
      audio.footpath(climb?'ladder':stepMaterial(dest),Math.max(2,Math.round(duration*(climb?2.55:1.98))),duration,climb?'ladder':stepMaterial(prev));
    }
  }
  function advanceWalk(dt){
    const m=cameraMove;
    m.t=Math.min(1,m.t+dt/m.duration);const q=InletWalk.ease(m.t);
    const deck=m.ride?.(m.prev,m.dest,q);
    camera=deck?deck.eye.slice():m.curve.at(q);
    if(deck)levels.raftRide=deck.amount;
    if(!reduced&&!deck)camera[1]+=.027*Math.sin(q*m.duration*11)*Math.sin(Math.PI*q);
    const ahead=m.curve.at(Math.min(1,q+.06)),behind=m.curve.at(Math.max(0,q-.035));
    const tangent=V3.sub(ahead,behind);
    const toward=deck?.look?lookAt(deck.look):Math.hypot(tangent[0],tangent[2])>.05?
      [Math.atan2(tangent[0],-tangent[2]),clamp(Math.atan2(tangent[1],Math.hypot(tangent[0],tangent[2])),-.60,.60)]:[yaw,clamp(pitch,-.35,.35)];
    const blend=InletWalk.ease(clamp((q-.55)/.45,0,1)),response=1-Math.exp(-dt*(reduced?14:7));
    const goal=toward[0]+wrapAngle(m.finalFacing[0]-toward[0])*blend;
    yaw+=wrapAngle(goal-yaw)*response;
    pitch+=(toward[1]+(m.finalFacing[1]-toward[1])*blend-pitch)*response;
    if(q>.88){
      const settle=InletWalk.ease((q-.88)/.12);
      yaw+=wrapAngle(m.finalFacing[0]-yaw)*settle;pitch+=(m.finalFacing[1]-pitch)*settle;
    }
    if(m.t===1){
      cameraMove=null;
      if(m.continuous){afterTravel(m.prev);$('points').hidden=false;busy=false;}
      else changeMap(m.prev,m.token);
    }
  }
  function use(id){
    if(mode!=='play'||busy||modal)return;
    const a=S.actions(state).find(q=>q.id===id);if(!a)return;
    if(a.confirmReturn){
      dialog('return','来た道を戻る',a.label,'前の場所まで引き返しますか。',[{label:'ここに留まる',primary:true,on:closeModal},{label:'引き返す',on:()=>{closeModal();const origin=state.node;a.run(state);travel(origin);}}]);
      return;
    }
    const prev=state.node,effect=a.run(state);
    if(effect.confirm){dialog('commit','ENGINE START','最後の送水を始めますか','入り江に水を戻します。始動したら、送水が終わるまで発電機は止められません。',[{label:'もう少し調べる',on:closeModal},{label:'発電機を始動する',primary:true,on:finalPump}]);return;}
    if(effect.move){travel(prev);return;}
    if(effect.ending){beginCut('sail');save();return;}
    if(effect.reveal)reveal={phase:'reading',time:0};
    if(effect.sound){
      const cue=effect.sound==='tap'?'tap':id==='basins'?'divert':id==='selector'?(effect.sound==='pump'?'divert':'lever'):
        ['bridge','courts'].includes(id)?'valve':id==='drawer'?'door':id==='shutter'?'lever':effect.sound;
      if(id==='chain')audio.play('chain');
      if(id==='hallPower'&&cue==='type')audio.play('relay');
      audio.play(cue);
    }
    const waterViews={basins:[.4,-.48,-1.48],runPump:[state.selector?5.9:-5.6,1.28,-1.8],selector:[.12,-1.5,-3.65],courts:VernaAreas[3].spots.canal.officeDoor,bridge:VernaAreas[2].spots.stage.lane};
    if(['water','pump'].includes(effect.sound)&&Array.isArray(waterViews[id]))focusAt(waterViews[id]);
    if(['basins','runPump','starter'].includes(id)&&effect.sound!=='tap')renderer.plumeAge=5;
    save();renderer.shadowDirty=true;renderer.needsMirror=true;refresh();ambience();
    if(effect.doc)documentPage(effect.doc);else if(effect.text)toast(effect.text,true);
  }
  function beginCut(kind){
    busy=true;aim=cameraMove=null;drag=null;held.clear();closeAround();$('points').hidden=true;
    document.body.classList.add('cinematic');cinematic={kind,time:0,cane:false,boarded:false,startPitch:pitch,startYaw:yaw,turned:false};
    if(kind==='sail'){audio.play('boat');levels.sail=0;}else audio.play('motor');
  }
  function finalPump(){
    if(busy||modal!=='commit')return;
    closeModal();preFinal=S.restore(state);store(CHECK,preFinal);
    if(!S.launch(state))return;
    renderer.plumeAge=15;ambience();save();beginCut(state.ending==='lost'?'lost':'floats');
  }
  function endCard(which){
    cinematic=null;busy=false;mode='ending';$('hud').hidden=true;$('points').hidden=true;$('cine').hidden=true;$('blackout').style.opacity=0;
    document.body.classList.remove('cinematic');$('outro').hidden=false;$('outro').classList.toggle('lost',which==='lost');
    const asset='assets/last-bottle.webp';
    $('outro').style.backgroundImage=which==='lost'?'linear-gradient(90deg,#0a1312f5 0%,#16201ddc 44%,#11201b3d 86%),url("'+((window.VernaAssets||{})[asset]||asset)+'")':'linear-gradient(90deg,#0a1715f0 5%,#10211acc 44%,#14201b25 85%)';
    $('epilogue').hidden=$('shareX').hidden=which!=='safe';
    if(which==='safe')$('outro').style.backgroundColor='transparent';else $('outro').style.backgroundColor='#111a18';
    $('endEn').textContent=which==='lost'?'LOST AT VERNA':'GAME CLEAR';$('endTitle').textContent=which==='lost'?'脱出失敗':'脱出成功';
    $('endText').textContent=which==='lost'?'本土行きの木箱に、瓶がもう一本収まった。荷札には、あなたの船の登録番号。\nあなたは姿を変えて、島を離れた。':'沖へ出て、ようやく舵を握る手を緩めた。振り返ると、あの家の二階の灯が岬の向こうに消えていく。\n\nもう、この奇妙な島に近づくことはないだろう。';
    $('outro').classList.toggle('cleared',which==='safe');
    $('outro').scrollTop=0;
    $('retry').className=which==='lost'?'gold':'secondary';
    $('retry').textContent=which==='lost'?'始動直前からやり直す':'航海手帳を読み返す';
    $('retry').onclick=which==='lost'?()=>start(S.restore(preFinal)||S.restore(readKey(CHECK))||S.fresh()):notebook;
    $('endMenu').onclick=title;
    $(which==='safe'?'epilogue':'retry').focus({preventScroll:true});
    audio.scene({sea:which==='safe'?.70:0,indoor:which==='lost'?1:0,fan:0},2);
  }
  const share=new URL('https://twitter.com/intent/tweet');
  share.searchParams.set('text',[
    '『ヴェルナの入り江』をクリアしました。',
    document.querySelector('link[rel="canonical"]').href,
    '#ヴェルナの入り江'
  ].join('\n'));
  $('shareX').href=share.href;

  $('epilogue').onclick=()=>{
    const journal=document.createElement('div');
    journal.className='journal';
    for(const [date,text] of S.epilogue(state)){
      const heading=document.createElement('h3');
      heading.textContent=date;
      const paragraph=document.createElement('p');
      paragraph.textContent=text;
      journal.append(heading,paragraph);
    }
    dialog('paper','帰港後の航海手帳','水の重さ',journal,[{label:'手帳を閉じる',on:closeModal}]);
  };
  function advanceCut(dt){
    const c=cinematic;c.time+=dt;const t=c.time;
    if(c.kind==='lost'){
      if(t<4.9)caption('窓の向こうで、水が船腹まで戻ってきた。');
      else if(t<10.6)caption('レバーから手を離そうとした。\n小指から順に、指が動かなくなっている。');
      else if(t<16.1)caption('膝が折れた。目は開いているのに、体を起こせない。');
      else if(t<22.1)caption('扉が開いた。杖の先が床を打つ。\n音は、すぐ耳もとで止まった。');
      else caption('暗がりで、瓶の触れ合う音がした。');
      if(t>13.8&&!c.cane){c.cane=true;audio.cane();}
      if(t>22.2&&!c.turned){c.turned=true;audio.play('glass');}
      pitch=c.startPitch-(reduced?.09:.55)*clamp((t-7.7)/8.6,0,1);
      $('blackout').style.opacity=clamp((t-9.8)/9.6,0,1);
      if(t>=26.8)endCard('lost');
    }else if(c.kind==='floats'){
      if(!c.turned){const o=renderer.sc.exhaust;if(o)focusAt(o);c.turned=true;}
      caption(t<4.1?'排気口で紙が鳴った。流れ出た靄が風道の金網に吸い込まれていく。':'指を握って、ひらく。動く。窓の向こうでは、船がゆっくり浮いている。');
      if(t>=7.9&&!c.boarded){c.boarded=true;$('fade').classList.add('dark');audio.footpath('stone',4,.88);}
      if(t>=8.45){enterNode('engine');clearCinema();$('fade').classList.remove('dark');$('points').hidden=false;busy=false;save();}
    }else{
      const q=clamp(t/14,0,1);levels.sail=q;const pose=VernaAreas[8].departure(q);camera=pose.eye;[yaw,pitch]=lookAt(pose.look);
      caption(t<3.65?'船べりをひと蹴りする。綱が手を離れ、桟橋との間に水が通った。':t<7.7?'岸を振り返った。二階の窓に、杖をついた男が立っている。':t<12.4?'ヴェラは片手を窓枠に置いたまま、小さくなる船を見下ろしていた。':'');
      if(t>=14.5)endCard('safe');
    }
  }
  function frame(now){
    if(mode!=='play'){raf=0;return;}const dt=last?Math.min((now-last)/1000,.085):.016;last=now;
    let moving=false;for(const k of Object.keys(levels)){if((reveal&&k==='tide')||(cameraMove?.ride&&k==='raftRide')||(cinematic?.kind==='sail'&&k==='sail'))continue;const goal=state[k],gap=goal-levels[k];if(Math.abs(gap)>.002){levels[k]+=gap*Math.min(1,dt*(reduced?20:['bath','pumpA','pumpB','street','bridge'].includes(k)?1.15:2.7));moving=true;}else levels[k]=goal;}
    if(reveal&&reveal.phase==='look'){
      reveal.time+=dt;const q=clamp((reveal.time-.45)/3.95,0,1);levels.tide=q*q*(3-2*q);moving=true;
      if(q>0&&!reveal.sounded){audio.play('rush');reveal.sounded=true;toast('振り返ると、潮だまりの水が坂になっていた。泥に張りついていた筏が、岸でこつこつと鳴っている。',true);}
      if(reveal.time>=4.7){reveal=null;busy=false;$('points').hidden=false;refresh();}
    }
    if(cameraMove){advanceWalk(dt);moving=true;}
    if(aim){const a=aim;a.t=clamp(a.t+dt*(reduced?30:2.6),0,1);const u=a.t*a.t*(3-2*a.t);yaw=a.from[0]+a.dy*u;pitch=a.from[1]+a.dp*u;if(a.t>=1)aim=null;moving=true;}
    if(!modal&&!busy){const dx=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft')),dy=Number(held.has('ArrowUp'))-Number(held.has('ArrowDown'));if(dx||dy){yaw+=dx*dt*1.25;pitch=clamp(pitch+dy*dt*1.05,-1.22,1.29);moving=true;}}
    if(cinematic){advanceCut(dt);moving=true;}locateMotor();renderer.setCamera(camera,yaw,pitch);renderer.render(dt,levels,moving||!!drag);if(!modal&&!busy&&mode==='play')pinLayout();raf=requestAnimationFrame(frame);
  }
  const canvas=$('world');
  canvas.addEventListener('pointerdown',e=>{if(mode!=='play'||busy||modal||cameraMove||e.button!==0)return;closeAround();aim=null;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;yaw-=dx*.0045;pitch=clamp(pitch+dy*.0045,-1.27,1.32);drag={x:e.clientX,y:e.clientY};});
  const release=()=>{drag=null;};canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
  window.addEventListener('keydown',e=>{
    if(e.key==='Tab'&&modal){const all=[...$('dialog').querySelectorAll('button:not([disabled])')];if(e.shiftKey&&document.activeElement===all[0]){e.preventDefault();all.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===all.at(-1)){e.preventDefault();all[0].focus();}return;}
    if(e.key==='Escape'){if(modal){closeModal();return;}if(mode!=='play'||busy)return;if(!$('nearby').hidden)closeAround();else pause();return;}
    if(mode!=='play'||modal||busy)return;
    if(e.key.startsWith('Arrow')){e.preventDefault();held.add(e.key);aim=null;return;}if(e.repeat)return;
    if(e.key.toLowerCase()==='e'){e.preventDefault();around();}if(e.key.toLowerCase()==='j'){e.preventDefault();notebook();}
  });
  window.addEventListener('keyup',e=>held.delete(e.key));window.addEventListener('blur',()=>{held.clear();drag=null;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){audio.suspend();last=0;}else if(audioOn&&mode==='play'){audio.wake();ambience();}});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();save();toast('描画を中断しました。ページを開き直すと、この場所から再開できます。',true);});
  window.addEventListener('pointerdown',()=>document.body.classList.add('pointer-mode'),{capture:true});
  window.addEventListener('keydown',()=>document.body.classList.remove('pointer-mode'),{capture:true});
  title();
})();
