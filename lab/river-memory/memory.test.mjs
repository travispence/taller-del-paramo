import assert from 'node:assert/strict';
import test from 'node:test';
import {at,curves,visits,end,exposed,shower,trend,confluence,WEST,NORTH,LAKE,JOIN} from './memory.mjs';

test('one storm produces distinct peaks and plausible delayed outflow',()=>{
  assert.ok(Math.abs(shower.reduce((a,b)=>a+b)-23)<1e-8);
  assert.equal(shower[13],0);
  assert.deepEqual(curves.slice(0,4).map(c=>c.indexOf(c.reduce((a,b)=>a.level>b.level?a:b))),[11,16,23,31]);
  for(const c of curves){
    assert.equal(c.length,end+1);
    const released=c.reduce((a,b)=>a+b.flow,0);
    assert.ok(released>20 && released<=23+1e-8);
    for(const {level,wet,pools,wrack} of c){
      assert.ok(level>=0 && wet>=pools && pools>=level && wet<=1 && wrack>=0 && wrack<=1);
    }
    assert.deepEqual(at(c,end),at(c,0));
  }
  assert.ok(curves[LAKE][31].level<curves[NORTH][23].level);
  assert.deepEqual(curves[JOIN],confluence(curves[WEST],curves[NORTH]));
  const f=curves[JOIN][15].flow;
  assert.ok(Math.abs(f-.42*curves[WEST][14].flow-.58*curves[NORTH][14].flow)<1e-9);
});

test('the west bar emerges while the north branch is still rising',()=>{
  assert.equal(exposed(13),false);
  assert.equal(exposed(19),false);
  assert.equal(exposed(20),true);
  assert.equal(trend(curves[WEST],21),'falling');
  assert.equal(trend(curves[NORTH],21),'rising');
  assert.equal(exposed(21,curves[NORTH]),false);
});

test('paired visits have equal stage and different banks even when scrubbed backwards',()=>{
  for(const curve of curves){
    const [first,last]=visits(curve);
    assert.ok(last>first);
    const a=at(curve,first),b=at(curve,last);
    assert.ok(Math.abs(a.level-b.level)<1e-10);
    assert.equal(a.wrack,0);
    assert.ok(b.wrack>0);
    assert.deepEqual(at(curve,first),a);
  }
  const w=curves[WEST],a=at(w,visits(w)[1]);
  assert.ok(a.wet>a.pools && a.pools>a.level);
  assert.ok(at(w,40).pools<a.pools && at(w,40).wet<a.wet);
});
