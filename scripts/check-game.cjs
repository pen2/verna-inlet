/* Run with node scripts/check-game.cjs. Exercises the real scene descriptions and game rules. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),context=vm.createContext({console});
context.window=context;
for(const src of ['geometry','walk','props','buildings','scenes','machines','inlet-maps','settlement','harbor-end','story']){
  vm.runInContext(fs.readFileSync(path.join(root,src+'.js'),'utf8'),context,{filename:src+'.js'});
}
const S=context.InletStory,areas=context.VernaAreas;
const prompts=[];
for(const node of Object.keys(S.nodes)){
  const current={...S.fresh(),node,tide:1,bath:1,latch:1,bridge:1,street:1,chain:1,pumpA:1,pumpB:1,supply:1};
  for(const action of S.actions(current)){
    if(!action.travel)continue;
    const next={...current,seen:{}};
    assert.ok(action.run(next).move);
    if(action.confirmReturn)prompts.push(node+'>'+next.node);
  }
}
assert.deepEqual(prompts.sort(),['bath>landing','canal>stage','engine>lower','lobby>grating','works>ferry']);
for(const docs of [[],Object.keys(S.papers)]){
  const journal=S.epilogue({docs}).flat().join('\n');
  assert.match(journal,/換気.+発電機.+ガス/);
  assert.match(journal,/瓶の中の黒い液/);
  assert.equal(journal.includes('杏ジャム'),docs.includes('bottles'));
  assert.equal(journal.includes('赤鉛筆'),docs.includes('tidebook'));
}
const performed=new Set();
function use(s,id){
  const action=S.actions(s).find(a=>a.id===id);
  assert.ok(action,'Missing '+id+' at '+s.node);
  const from=s.node;const result=action.run(s);
  performed.add(from+'/'+id);
  assert.ok(result);assert.ok(S.nodes[s.node]);assert.equal(S.restore(JSON.parse(JSON.stringify(s))).node,s.node);
  return result;
}
function pathTo(s,order){for(const id of order.trim().split(/\s+/))use(s,id);}
const s=S.fresh();
assert.equal(s.node,'deck');assert.equal(S.actions(s).length,1);use(s,'land');
assert.ok(!use(s,'liftDock').move);
pathTo(s,'toRocks stone');assert.equal(s.tide,1);assert.equal(s.docs.join(','),'stone');
assert.equal(use(s,'stone').reveal,false);
pathTo(s,'back liftDock untie bathDoor');
assert.ok(!use(s,'basins').move);assert.equal(s.bath,0);
pathTo(s,'starter basins onGrid');assert.ok(!use(s,'hotelDoor').move);
pathTo(s,'rim basins');assert.ok(!use(s,'downPit').move);
pathTo(s,'basins downPit latch rim onGrid hotelDoor news');
assert.ok(!S.actions(s).some(a=>a.id==='lore'));
pathTo(s,'toShelf lore tidebook minutes back toStage');assert.ok(!use(s,'bridge').move);assert.equal(s.bridge,0);
pathTo(s,'back hallPower letter toStage bridge lane courts officeDoor missing sideDoor toCabinet');
assert.ok(!S.actions(s).some(a=>a.id==='bottles'));pathTo(s,'drawer bottles drawer back back toCleat chain back up courts');assert.ok(!use(s,'ferry').move);
pathTo(s,'courts ferry toWorks labDoor gas back toMotor runPump directDown');assert.ok(!use(s,'lower').move);
pathTo(s,'selector lower');
assert.ok(!use(s,'toEngine').move);pathTo(s,'supply supply');assert.ok(!use(s,'toEngine').move);
pathTo(s,'supply toEngine');assert.equal(s.node,'engine');
const noEvidence=S.restore({...s,docs:[]});assert.ok(S.launch(noEvidence));assert.equal(noEvidence.ending,'lost');
pathTo(s,'finalLetter toBottles bench cargo back toService plan ascend shutter');
assert.equal(s.fan,0);assert.equal(s.vent,1);
pathTo(s,'down circuit');assert.equal(s.fan,1);
pathTo(s,'ascend shutter');assert.equal(s.fan,0);
pathTo(s,'shutter down back');assert.equal(s.fan,1);
const noPower=S.restore(s);pathTo(noPower,'toService circuit back');assert.equal(noPower.fan,0);assert.ok(S.launch(noPower));assert.equal(noPower.ending,'lost');
const informed=S.restore({...s,fan:0});assert.ok(S.launch(informed));assert.equal(informed.ending,'lost');
assert.equal(s.docs.length,Object.keys(S.papers).length);
s.docs=[];assert.ok(S.launch(s));assert.equal(s.node,'mooring');assert.ok(!s.ending);
pathTo(s,'board back board sail');assert.equal(s.ending,'safe');assert.equal(S.actions(s).length,0);
const imported=S.migrate({version:3,node:'gate',rain:1,hotel:1,gate:1,docs:['stone','lore'],seen:{gate:true}});assert.equal(imported.node,'stage');assert.ok(imported.tide&&imported.bridge);
assert.equal(S.restore({version:4,node:'unknown'}),null);
assert.equal(S.restore({version:4,node:'platform',aux:1,lift:1}).node,'vent');
assert.equal(S.restore({version:4,node:'gallery',aux:1,fan:1,catch:1}).vent,1);
assert.equal(S.restore({version:4,node:'landing',tide:1}).raftRide,1);
for(const [from,to] of [['deck','shore'],['bath','pit'],['works','middle'],['middle','lower'],['gallery','vent']]){
  const trial={...S.fresh(),node:from,bath:1,pumpA:1,pumpB:1};
  const down=S.actions(trial).find(a=>{const data={...trial,seen:{}};return a.travel&&a.run(data).move&&data.node===to;});
  assert.equal(down.icon,'descend');
}
assert.equal(areas[8],context.InletCove.returnArea);
assert.equal(areas[5].world,areas[7].world);assert.equal(areas[5].build,areas[6].build);
const sceneHall=areas[2].build(),unlit=sceneHall.lighting(S.fresh(),0),lit=sceneHall.lighting({...S.fresh(),hallPower:1},1);
assert.ok(lit.lampColors.reduce((sum,v)=>sum+v,0)>unlit.lampColors.reduce((sum,v)=>sum+v,0)+3);
const intake=areas[5].build();intake.eye=areas[5].views.engine[0];
const airOn={...S.fresh(),aux:1,catch:1,vent:1,fan:1};
assert.ok(intake.lighting(airOn,1).dust<intake.lighting(S.fresh(),1).dust*.40);
assert.ok(intake.windLanes.some(l=>l.active(airOn)>=.99));
for(const q of [0,.18,.5,.83,1]){
  const f=areas[0].ride('shore','landing',q),b=areas[0].ride('landing','shore',1-q);
  assert.ok(Math.hypot(...f.eye.map((x,i)=>x-b.eye[i]))<.001&&Math.abs(f.amount-b.amount)<.001);
}
assert.ok(areas[0].views.landing[0][1]-areas[0].views.shore[0][1]>3);
assert.ok(areas[4].views.works[0][1]-areas[4].views.lower[0][1]>4);
for(const [i,area] of areas.entries()){
  const scene=area.build(), batches=[scene.static,...scene.moving.map(item=>item.g)];
  if(scene.panes)batches.push(scene.panes);
  scene.hangers.forEach(({pose,anchor},index)=>{
    const {transform,placement,sub}=context.V3;
    const offset=sub(scene.lamps.slice(3*index,3*index+3),anchor),radius=Math.hypot(...offset);
    assert.ok(Number.isFinite(radius)&&radius>.3,'bad light '+i);
    const travel=[];
    for(const time of [0,.37,1.2,3.4,7.5]){
      const matrix=placement(pose(airOn,time)),position=transform(matrix,offset);
      assert.ok(Math.hypot(...sub(transform(matrix,[0,0,0]),anchor))<.00001,'detached anchor');
      assert.ok(Math.abs(Math.hypot(...sub(position,anchor))-radius)<.00001,'stretching cable');
      travel.push(position[0]);
    }
    assert.ok(Math.max(...travel)-Math.min(...travel)>.01,'stationary lamp');
    assert.ok(scene.moving.some(o=>o.fn===pose),'lamp lacks matching geometry');
  });
  for(const g of batches){
    const cable=g.faces.get('flex');
    if(cable){
      let fixed=0,movable=0;
      for(let v=6;v<cable.length;v+=8)if(cable[v]===0)fixed++;else if(cable[v]>.04)movable++;
      assert.ok(fixed&&movable,'missing anchored cable ends or sag');
    }
  }
  if(i===0||i===8){
    assert.ok(scene.breakers.length>4);
    for(const point of scene.breakers){
      assert.ok(point.every(Number.isFinite)&&point[1]===scene.mirror(S.fresh()),'bad splash tide');
    }
  }
  if(i===8){
    assert.equal(scene.boatWake(S.fresh())[4],0);
    assert.equal(scene.boatWake({sail:.45})[4],1);
  }
  for(const g of batches)for(const [m,vertices] of g.faces){
    assert.equal(vertices.length%24,0,'bad triangle in '+i+'/'+m);assert.ok(vertices.every(Number.isFinite),'nonfinite geometry '+i+'/'+m);
  }
  for(const [edge,via] of Object.entries(area.paths||{})){
    const [from,to]=edge.split('>');assert.ok(S.nodes[from]&&S.nodes[to],'invalid edge '+edge);
    if(S.nodes[from][0]!==i)continue;
    const p=S.nodes[from][1],same=(i===S.nodes[to][0])||(area.world&&area.world===areas[S.nodes[to][0]].world);
    const points=same?[p,...via,S.nodes[to][1]]:[p,...via],curve=context.InletWalk.route(points);
    assert.ok(Number.isFinite(curve.length));
    for(let step=0;step<=24;step++)assert.ok(curve.at(step/24).every(Number.isFinite),'invalid camera on '+edge);
  }
  for(const val of [0,.37,1]){
    const sample=S.fresh();
    for(const key of Object.keys(sample))if(key!=='version'&&typeof sample[key]==='number')sample[key]=val;
    for(const o of scene.moving){const model=context.V3.placement(o.fn(sample,2.8));assert.ok([...model].every(Number.isFinite),'bad model at '+i);}
    for(const [node,poses] of Object.entries(area.views)){
      sample.node=node;assert.ok(poses.flat().every(Number.isFinite));assert.notEqual(poses[0].join(),poses[1].join());
      for(const action of S.actions(sample))assert.ok(action.at.length===3&&action.at.every(Number.isFinite),'bad anchor '+node+'/'+action.id);
    }
  }
}
for(const p of [0,.2,.5,.8,1]){const shot=areas[8].departure(p);assert.ok([...shot.eye,...shot.look].every(Number.isFinite));}
assert.ok(Math.hypot(...areas[8].departure(1).eye.map((x,i)=>x-areas[8].departure(0).eye[i]))>20);
console.log(areas.length+' maps, '+Object.keys(S.nodes).length+' viewpoints, '+Object.keys(S.papers).length+' records; both endings, ventilation power, local gates, old saves, geometry, lamp pivots, cables, spray, wake and boat camera passed.');

