import {generateRockGeometry, growRockSurface, rockGeometryMatches} from './rock.mjs';

let geometry;

self.onmessage = ({data: {id, params}}) => {
  if (!rockGeometryMatches(geometry, params)) geometry = generateRockGeometry(params);
  const ecology = growRockSurface(geometry, params);
  const surfaceBuffers = [ecology.bare.buffer, ecology.surface.buffer, ...Object.values(ecology.fields).map(field => field.buffer)];
  self.postMessage({id, geometry, ecology}, surfaceBuffers);
};
