import {generateRockGeometry, growRockSurface} from './rock.mjs';

let geometry;

self.onmessage = ({data: {id, params}}) => {
  const hasNewShape = !geometry || Object.keys(geometry.params).some(key => geometry.params[key] !== params[key]);
  if (hasNewShape) geometry = generateRockGeometry(params);
  const ecology = growRockSurface(geometry, params);
  const surfaceBuffers = [ecology.bare.buffer, ecology.surface.buffer, ...Object.values(ecology.fields).map(field => field.buffer)];
  self.postMessage({id, geometry, ecology}, surfaceBuffers);
};
