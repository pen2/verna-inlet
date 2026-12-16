// Exercise the actual synthesis functions without an audio device.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/../dist/soundscape.js','utf8');
const sandbox={window:{}};
vm.runInNewContext(code.replace('window.createInletAudio =','window.test={footBuffer,foleyBuffer,motorBuffer,floors,roomResponse};window.createInletAudio ='),sandbox);
const a=sandbox.window.test;
const ctx={
  createBuffer(numberOfChannels,length,sampleRate){
    const data=Array.from({length:numberOfChannels},()=>new Float32Array(length));
    return {numberOfChannels,length,sampleRate,getChannelData:i=>data[i]};
  }
};
function check(buffer){
  for(let i=0;i<buffer.numberOfChannels;i++){
    const samples=buffer.getChannelData(i);
    let peak=0,sum=0;
    for(const v of samples){peak=Math.max(peak,Math.abs(v));sum+=v*v;}
    assert.ok(peak>.1&&peak<1&&sum/samples.length>.000001);
  }
  return buffer.getChannelData(0);
}
const marks=new Set();
for(const material of Object.keys(a.floors))for(let i=0;i<6;i++){
  const data=check(a.footBuffer(ctx,material,i));
  marks.add(Buffer.from(data.buffer).subarray(2800,2840).toString('hex'));
}
assert.equal(marks.size,36);
for(const name of ['water','chain','lever','glass','valve','relay','motor','diesel','gate','door'])check(a.foleyBuffer(ctx,name,0));
const run=check(a.motorBuffer(ctx,false,true));
assert.ok(Math.abs(run[0]-run.at(-1))<.15);
for(const rate of [24000,44100,48000,96000]){
  const room=a.roomResponse({...ctx,sampleRate:rate});
  assert.equal(room.sampleRate,rate);
  assert.equal(room.length,Math.floor(.85*rate));check(room);
}
console.log('36 footfalls, 10 mechanical and environmental cues, continuous motor and stereo room impulse passed.');
