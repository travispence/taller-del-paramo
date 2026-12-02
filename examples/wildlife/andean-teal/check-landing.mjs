import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnimationMixer } from '../../../vendor/three/three.module.js';
import { firstWaterContact, landingFootContacts, landingPath } from './landing.js';
import { readModel } from './read-model.js';

const bytes = await readFile(new URL('./andean-teal.glb', import.meta.url));
const { root, clips } = readModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const landing = clips.find(clip => clip.name === 'Landing');
const mixer = new AnimationMixer(root);
const action = mixer.clipAction(landing).play();

function poseAt(time) {
  const path = landingPath(time, landing.duration);
  root.position.set(path.x, path.y, 0);
  action.time = time;
  mixer.update(0);
}

const contacts = landingFootContacts(root, landing.duration, poseAt);
assert.equal(firstWaterContact(1, () => ({ y: 1 })), null);
assert.deepEqual(landingPath(landing.duration, landing.duration), { x: -0, y: 0 });
for (const contact of contacts) {
  assert.ok(contact.time > .43 && contact.time < .46, 'The foot should enter the water during the flare');
  assert.ok(contact.x > -.24 && contact.x < -.22, 'The first ripple should stay behind the gliding bird');
}
assert.ok(contacts[0].z < 0 && contacts[1].z > 0);
assert.deepEqual(contacts, landingFootContacts(root, landing.duration, poseAt), 'Seeking must reproduce both contacts');
console.log('Landing contacts on the posed GLB (seconds, metres):', contacts);
