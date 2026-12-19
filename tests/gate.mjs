import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { DRAW_CAP, START, canStand, decoySpots, doors, movePlayer, playerSpawns, rooms, roomAt, roomLinks, spots, vacuumAt, vacuumLength, VACUUM_SPEED } from '../app/game/layout.js';
import { BREEZE_WIN, DAG_SECONDS, EXPERT_LEADERBOARD, EXPERT_ROUND_SECONDS, GOAL, LEADERBOARD, MISS_SECONDS, PATRIOT_CHANCE, ROUND_SECONDS, Run, options, readTimes, saveTime } from '../app/game/rules.js';
import { navigation } from './navigation.mjs';

const fault=process.argv[2];
const capture=options('?gate=off&seed=42&quality=low&touch=on&cull=off&roomba=off&music=off&patriot=off&lap=off&stamp=on', false,123);
assert.deepEqual(capture,{test:false,capture:true,seed:11,mode:'standard',low:true,cull:false,touch:true,patriot:'off',roomba:false,music:false,lap:'off',stamp:true});
assert.equal(options('?touch=off&seed=9',true,5).touch,false);
assert.equal(options('?seed=12',false,5).seed,12);
assert.equal(options('',false,5).seed,5);
assert.equal(options('?lap=4',false,5).lap,4);
assert.equal(GOAL,10);
assert.equal(BREEZE_WIN,'your did it! you wind');
assert.equal(ROUND_SECONDS,90);
assert.equal(EXPERT_ROUND_SECONDS,45);
assert.equal(MISS_SECONDS,1);
assert.equal(options('?mode=expert',false,5).mode,'expert');
const gliding={x:.30,z:.30};
movePlayer(gliding,-.08,0);
assert(gliding.z>.30&&gliding.x===.30,'blocked movement should glide along a valid tangent');

const run=new Run(capture);
function shout(scoring,target){
  const outcome=scoring.shout(target);
  if(fault==='wrong-cat-reward' && target==='decoy')scoring.score+=2;
  return outcome;
}
assert.equal(shout(run,'decoy'),'dag');
assert.equal(run.score,-1,'wrong cat must cost one point');
assert.equal(run.dags,1);
assert.equal(run.misses,1);
assert.equal(run.time,84);
run.tick(12.25);
assert.equal(run.time,71.75);
const first=run.spot.id;
assert.equal(run.shout(null),'miss');
assert.equal(run.misses,2);
assert.equal(run.spot.id,first);
assert.equal(run.time,70.75);
while(!run.won)run.shout('bobo');
assert.equal(run.found,11);
assert.equal(run.shout('decoy'),'ended');
assert.equal(run.time,70.75);
const timeout=new Run(capture);
timeout.tick(89.5);
assert.equal(timeout.remaining,.5);
timeout.tick(.5);
assert.equal(timeout.lost,true);
assert.equal(timeout.remaining,0);
const expert=new Run(options('?mode=expert',false,0));
assert.equal(expert.mode,'expert');
assert.equal(expert.roundSeconds,EXPERT_ROUND_SECONDS);
expert.tick(EXPERT_ROUND_SECONDS-.5);
assert.equal(expert.remaining,.5);
expert.tick(.5);
assert.equal(expert.lost,true);

const forced=new Run(options('?seed=11&lap=1&patriot=on',false,0));
assert.equal(forced.spot.lap,undefined);
assert.equal(forced.shout('bobo'),'found');
assert.equal(forced.spot.lap,true);
assert.equal(forced.patriot,true);
assert.equal(forced.shout('bobo'),'patriot');
assert.equal(forced.score,4);
const lastFind=new Run(options('?seed=11&lap=off&patriot=on',false,0));
lastFind.shout('bobo');
lastFind.score=8;
assert.equal(lastFind.shout('bobo'),'win');
assert.equal(lastFind.score,11,'a Patriot final find still adds three points');
assert.equal(DRAW_CAP,250,'shared draw cap changed');
const storage=new Map();
const fakeStorage={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)};
storage.set(LEADERBOARD,'["bad",null]');
assert.deepEqual(readTimes(fakeStorage),[]);
for(let i=0;i<12;i++){run.elapsed=i;saveTime(fakeStorage,run);}
assert.deepEqual(readTimes(fakeStorage).map(entry=>entry.time),Array.from({length:10},(_,i)=>ROUND_SECONDS-DAG_SECONDS-2*MISS_SECONDS-i));
const expertStorage=new Map();
const expertFake={getItem:key=>expertStorage.get(key),setItem:(key,value)=>expertStorage.set(key,value)};
expert.elapsed=10;expert.lost=false;saveTime(expertFake,expert);
assert.equal(expertStorage.has(EXPERT_LEADERBOARD),true);
assert.equal(expertStorage.has(LEADERBOARD),false);

const nav=navigation();
assert(canStand(START.x,START.z,.45));
for(const spawn of playerSpawns){
  assert(canStand(spawn.x,spawn.z,.45),'player spawn must have at least 0.90 m clearance: '+spawn.id);
  assert(nav.reachable.some(point=>Math.hypot(point.x-spawn.x,point.z-spawn.z)<.2),'player spawn must be reachable: '+spawn.id);
}
const relocating=new Run(capture);
for(let find=0;find<8;find++){
  const previous=relocating.playerSpawn;
  assert.equal(relocating.shout('bobo',previous),'found');
  const spawn=relocating.playerSpawn;
  assert.notEqual(spawn.id,previous.id);
  for(const {x,z} of [previous,relocating.spot,relocating.decoySpot]){
    assert(Math.hypot(spawn.x-x,spawn.z-z)>=1.65,'player spawned too close to a previous position or cat');
  }
}
assert.deepEqual(new Set(nav.reachable.map(({x,z})=>roomAt(x,z))),new Set(Object.keys(rooms)),'every named room must have a walkable path');
for(const [from,to] of Object.entries(roomLinks))for(const room of to)assert(roomLinks[room].includes(from),'room link must work both ways');
const indoorArea=Object.entries(rooms).reduce((area,[room,[x,z,right,bottom]])=>
  area+(room==='patio'?0:(right-x)*(bottom-z)),0);
const [,patioTop,patioRight]=rooms.patio;
assert((indoorArea-patioTop*patioRight)*10.76391<=1000,'apartment and balcony exceed 1,000 sq ft');
const [bathLeft,bathTop,bathRight,bathBottom]=rooms.bath;
assert((bathRight-bathLeft)*(bathBottom-bathTop)<7,'bathroom exceeds 7 square metres');
assert(rooms.hall[3]-rooms.hall[1]<1.30,'hall should stay under 1.30 m wide');

function clearPath(a,b,standing=canStand){
  return Array.from({length:31},(_,n)=>n/30).every(t=>standing(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.45));
}
const diningWest=rooms.dining[0],diningEast=rooms.dining[2];
const testCanStand=fault==='blocked-dining'?(x,z,r)=>Math.abs(x-diningWest)>.05&&canStand(x,z,r):canStand;
assert(clearPath([diningWest-.55,1.98],[diningWest+.47,1.98],testCanStand),'living-to-dining route must clear 0.90 m');
assert(clearPath([diningEast-.58,2.25],[diningEast+.28,2.25]),'kitchen-to-dining route must clear 0.90 m');
for(const name of ['patio','hall','bedroom']){
  const {left,right,z}=doors[name];
  const center=(left+right)/2;
  assert(clearPath([center,z-.43],[center,z+.43]),name+' doorway must clear 0.90 m');
}
const bathEntry=(doors.bath.left+doors.bath.right)/2;
assert(clearPath([bathEntry,5.16],[bathEntry,7.00]),'bathroom entry must stay clear for 0.90 m from hall to the fixtures');
for(let distance=0;distance<vacuumLength;distance+=.05){
  const current=vacuumAt(distance/VACUUM_SPEED,0);
  assert(canStand(current.x,current.z,.19),'vacuum route obstructed at '+JSON.stringify(current));
}

assert.equal(spots.length,58);
assert.equal(new Set(spots.map(spot=>spot.id)).size,spots.length);
const regular=new Map(spots.map(spot=>[spot.id,0]));
const decoys=new Map(decoySpots.map(spot=>[spot.id,0]));
let lapCount=0,patriotCount=0,vacuumCount=0;
for(let seed=1;seed<=800;seed++){
  const game=new Run(options('?seed='+seed,false,0));
  let previous=null,other=null,patriots=0;
  assert(!game.spot.lap,'lap before first find');
  while(!game.won){
    const active=fault==='repeat-spot' && previous?previous:game.spot.id;
    assert.notEqual(active,previous,'Bobo spot repeated');
    assert.notEqual(game.decoySpot.id,other,'decoy spot repeated');
    if(game.spot.lap)lapCount++;
    if(game.patriot){
      assert(game.found>=1&&game.found<=7);
      patriots++;
      patriotCount++;
    }
    if(game.spot.moving)vacuumCount++;
    if(regular.has(active))regular.set(active,regular.get(active)+1);
    decoys.set(game.decoySpot.id,decoys.get(game.decoySpot.id)+1);
    previous=active;other=game.decoySpot.id;
    game.shout('bobo');
  }
  assert(patriots<=1);
}
function even(counts){
  const values=[...counts.values()];
  assert(Math.min(...values)>Math.max(...values)*.55,'spot coverage is too uneven');
}
even(regular);even(decoys);
assert(lapCount>120&&lapCount<205,'lap frequency outside expected 20% range');
assert(Math.abs(patriotCount/800-PATRIOT_CHANCE)<.06,'Patriot frequency outside the expected 40% range');
assert(vacuumCount>230&&vacuumCount<329,'Roomba ride frequency outside expected range');
const dry = new Run(capture);
for(let i=0;i<9;i++){
  assert(!dry.spot.moving&&!dry.spot.lap&&!dry.patriot);
  dry.shout('bobo');
}
if(!fault){
  for(const [name, message] of [['wrong-cat-reward','wrong cat must cost one point'],['blocked-dining','living-to-dining route'],['repeat-spot','Bobo spot repeated']]){
    const child=spawnSync(process.execPath,[import.meta.filename,name],{encoding:'utf8'});
    assert.equal(child.status,1,'planted fault unexpectedly passed: '+name);
    assert(child.stderr.includes(message),'planted fault failed for the wrong reason: '+name);
  }
  console.log('Gate passed: scoring, local records, room connectivity, walkways, Roomba clearance, spot-pool coverage and 3 planted faults.');
}
