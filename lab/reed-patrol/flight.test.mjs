import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, cue, hunter, midge, moment, perch, resolve, returnTime, strike } from './flight.mjs';

test('each launch cue meets a moving midge and gives recoverable early and late misses', () => {
  for (const c of courses) {
    const launch = (932-cue(c))/c.speed;
    assert.ok(launch>0 && cue(c)<900);
    assert.equal(resolve(launch-.65,c).timing,'Early');
    assert.equal(resolve(launch+.65,c).timing,'Late');
    assert.ok(resolve(launch,c).points>=90);
    assert.equal(moment(launch+strike-1/60,launch,c).result,null);
    assert.equal(moment(launch+strike,launch,c).result.caught,true);
    assert.equal(moment(launch+returnTime,launch,c).home,true);
    assert.equal(moment(launch+returnTime,launch,c).dragon.x,perch.x);
    assert.equal(moment(launch+returnTime,launch,c).prey.y,perch.y);
    assert.deepEqual(moment(launch,launch,c),moment(launch,null,c));
    assert.deepEqual(moment(launch+strike,launch,c).prey,midge(launch+strike,c));
    for (let i=0;i<=360;i++) {
      const h=hunter(i/100,c);
      assert.ok(h.x>100 && h.x<900 && h.y>0 && h.y<400);
      assert.ok(h.flying>=0 && h.flying<=1);
    }
  }
});

test('changing only drift changes the outcome and scrubbing backwards restores the midge', () => {
  const still=courses[0], wind={...still,wind:-60}, launch=2.6;
  assert.ok(resolve(launch,still).caught);
  assert.equal(resolve(launch,wind).timing,'Early');
  const earlier=moment(3,launch,still);
  moment(4.2,launch,still);
  assert.deepEqual(moment(3,launch,still),earlier);
  assert.deepEqual(earlier.prey,moment(3,launch,wind).prey);
});
