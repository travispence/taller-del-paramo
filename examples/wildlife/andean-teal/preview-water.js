import * as THREE from '../../../vendor/three/three.module.js';

export function makeWater() {
  const uniforms = {
    time: { value: 0 },
    birdX: { value: 0 },
    wake: { value: 1 },
    splash: { value: 0 },
  };
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 1.55).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms,
      vertexShader: `
        varying vec2 waterXZ;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          waterXZ = world.xz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        uniform float time;
        uniform float birdX;
        uniform float wake;
        uniform float splash;
        varying vec2 waterXZ;
        void main() {
          vec2 p = waterXZ;
          float x = birdX - p.x;
          float spread = abs(p.y) - max(0., x) * .46;
          float envelope = (1.0 - smoothstep(.03, .36, x)) * smoothstep(.015, .13, x);
          float v = pow(max(0., cos(91.0 * spread)), 11.0) * exp(-43.0 * abs(spread));
          float bow = 1.0 - smoothstep(.0, .013, abs(length(vec2(x, p.y * 1.54)) - .146));
          bow *= 1.0 - smoothstep(-.085, .04, x);
          float crest = (v * envelope + bow * .48) * wake;
          float ripple = sin(54.0 * p.y + 4.0 * sin(23.0 * p.x + time * .6) - time * 2.6);
          ripple *= sin(13.0 * p.x - 29.0 * p.y + time * 1.5);
          float splashDistance = length(vec2((p.x - .025) * .82, p.y));
          float ring = pow(max(0., cos(splashDistance * 104.0 - time * 19.0)), 12.0);
          ring *= (1.0 - smoothstep(.041, .32, splashDistance)) * splash;
          float fade = 1.0 - smoothstep(.24, 1.0, length((p - vec2(.15, 0.0)) / vec2(1.42, .71)));
          vec3 colour = vec3(.027, .059, .057) + max(0., ripple) * .015;
          colour = mix(colour, vec3(.21, .36, .33), clamp(crest + ring, 0., .82));
          float alpha = fade * (.29 + (crest + ring) * .33);
          gl_FragColor = vec4(colour, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  water.renderOrder = 3;
  return { water, uniforms };
}
