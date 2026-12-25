// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// A small WebGL 2 renderer for the hero scene: six draw calls per frame (two
// for the shadow map, then ground shadow, terrain, models and bid arcs) and no
// library. It runs in a worker, or on the page where a worker cannot draw.

import { buildScene } from './models.js';
import { BONES, cameraAt, lookAt, multiply, poseArcs, poseBones, poseWaves } from './timeline.js';

const SHADOW_SIZE = 2048;
const SUN = [-0.52, 0.72, 0.46];
const SUN_MATRIX = (() => {
  const r = 8.6;
  const [near, far] = [2, 34];
  const ortho = [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (near - far), 0, 0, 0, (far + near) / (near - far), 1];
  return multiply(ortho, lookAt(SUN.map((v) => v * 18), [0, 0, 0]));
})();

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
`;

const LIGHT = `
uniform sampler2DShadow uShadow;
uniform mat4 uSun;
uniform vec3 uEye;
const vec3 SUN = normalize(vec3(${SUN.join(', ')}));
float shadowAt(vec3 world, vec3 n) {
  vec3 p = (uSun * vec4(world + n * 0.03, 1.0)).xyz * 0.5 + 0.5;
  float slope = 1.0 - max(dot(n, SUN), 0.0);
  float sum = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++)
    sum += texture(uShadow, vec3(p.xy + vec2(x, y) * ${(1.35 / SHADOW_SIZE).toFixed(7)}, p.z - 0.0009 - 0.0016 * slope));
  return sum / 9.0;
}
// finish: 0 matte, up to 0.5 glossy, above 0.5 increasingly self-lit
vec3 shade(vec3 srgb, vec3 n, vec3 world, float finish, float ao) {
  vec3 base = pow(srgb, vec3(2.2));
  float glow = max(finish - 0.5, 0.0) * 2.0;
  float gloss = finish > 0.5 ? 0.0 : finish * 2.0;
  float facing = max(dot(n, SUN), 0.0);
  float sun = facing * shadowAt(world, n);
  vec3 view = normalize(uEye - world);
  vec3 sky = mix(vec3(0.40, 0.36, 0.34), vec3(0.40, 0.49, 0.58), n.y * 0.5 + 0.5);
  vec3 color = base * (sky * ao + vec3(0.86, 0.77, 0.62) * sun);
  float fresnel = pow(1.0 - max(dot(n, view), 0.0), 4.0);
  color += vec3(0.55, 0.65, 0.72) * fresnel * (0.10 + gloss * 0.35) * ao;
  float spark = pow(max(dot(n, normalize(SUN + view)), 0.0), mix(16.0, 90.0, gloss));
  color += mix(vec3(1.0), base, 0.35) * spark * gloss * (0.25 + 1.1 * sun);
  color = mix(color, base * 1.06, glow);
  color = mix(vec3(dot(color, vec3(0.2126, 0.7152, 0.0722))), color, 1.12);
  color = color / (1.0 + max(color - 0.85, 0.0) * 0.8);
  return pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
}
`;

const HEX_POSITION = `
layout(location = 0) in vec3 aCorner; // x, level, z
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aPlace;  // x, z, top, bottom
layout(location = 3) in vec4 aColor;  // rgb, gloss
layout(location = 4) in float aStiff;
uniform vec4 uWaves[4]; // x, z, radius, strength
float waveAt(int i, vec2 p) {
  float d = (distance(p, uWaves[i].xy) - uWaves[i].z) / 0.34;
  return uWaves[i].w * exp(-d * d);
}
vec3 hexPosition(out vec2 wave) {
  wave = vec2(waveAt(0, aPlace.xy) + waveAt(1, aPlace.xy), waveAt(2, aPlace.xy) + waveAt(3, aPlace.xy));
  float lift = (wave.x + wave.y) * 0.24 * (1.0 - aStiff);
  float y = aCorner.y < 0.5 ? aPlace.w : aPlace.z + lift - (aCorner.y < 1.5 ? 0.03 : 0.0);
  return vec3(aPlace.x + aCorner.x, y, aPlace.y + aCorner.z);
}
`;

const BONE_POSITION = `
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
layout(location = 3) in float aFinish;
layout(location = 4) in uint aBone;
uniform mat4 uBones[${BONES}];
`;

const SHADERS = {
  hexDepth: [`${HEX_POSITION}
uniform mat4 uView;
void main() { vec2 w; gl_Position = uView * vec4(hexPosition(w), 1.0); }`, 'void main() {}'],
  modelDepth: [`${BONE_POSITION}
uniform mat4 uView;
void main() { gl_Position = uView * uBones[aBone] * vec4(aPosition, 1.0); }`, 'void main() {}'],
  hex: [`${HEX_POSITION}
uniform mat4 uView;
out vec3 vWorld; out vec3 vNormal; out vec4 vColor; out vec2 vWave; out float vDepth;
void main() {
  vWorld = hexPosition(vWave);
  vNormal = aNormal; vColor = aColor; vDepth = aPlace.z - vWorld.y;
  gl_Position = uView * vec4(vWorld, 1.0);
}`, `${LIGHT}
in vec3 vWorld; in vec3 vNormal; in vec4 vColor; in vec2 vWave; in float vDepth;
out vec4 color;
void main() {
  vec3 n = normalize(vNormal);
  float side = step(0.08, vDepth);
  vec3 soil = mix(vec3(0.80, 0.63, 0.45), vec3(0.36, 0.47, 0.49), smoothstep(0.1, 1.35, vDepth));
  vec3 base = mix(vColor.rgb, soil, side * smoothstep(0.08, 0.16, vDepth));
  base = mix(base, vec3(0.95, 0.47, 0.29), clamp(vWave.x, 0.0, 1.0) * 0.78 * (1.0 - side));
  base = mix(base, vec3(0.09, 0.66, 0.61), clamp(vWave.y * 1.7, 0.0, 1.0) * 0.78 * (1.0 - side));
  float ao = mix(1.0, 0.62, side * smoothstep(0.0, 0.5, vDepth));
  color = vec4(shade(base, n, vWorld, vColor.a, ao), 1.0);
}`],
  model: [`${BONE_POSITION}
uniform mat4 uView;
out vec3 vWorld; out vec3 vNormal; out vec3 vColor; out float vFinish; out float vAo;
void main() {
  vec4 world = uBones[aBone] * vec4(aPosition, 1.0);
  vWorld = world.xyz; vNormal = mat3(uBones[aBone]) * aNormal; vColor = aColor.rgb; vFinish = aFinish;
  vAo = mix(0.6, 1.0, smoothstep(0.2, 0.52, world.y));
  gl_Position = uView * world;
}`, `${LIGHT}
in vec3 vWorld; in vec3 vNormal; in vec3 vColor; in float vFinish; in float vAo;
out vec4 color;
void main() { color = vec4(shade(vColor, normalize(vNormal), vWorld, vFinish, vAo), 1.0); }`],
  arc: [`
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aAlong; // 0..1, arc id
uniform mat4 uView;
out vec3 vNormal; out vec2 vAlong;
void main() { vNormal = aNormal; vAlong = aAlong; gl_Position = uView * vec4(aPosition, 1.0); }`, `
uniform vec2 uArcs[3]; // drawn, opacity
uniform float uTime;
in vec3 vNormal; in vec2 vAlong;
out vec4 color;
void main() {
  int id = int(vAlong.y + 0.5);
  vec2 arc = uArcs[id];
  if (vAlong.x > arc.x || arc.y <= 0.0) discard;
  float runs = id == 2 ? 6.0 : 11.0;
  float dash = smoothstep(0.30, 0.36, abs(fract(vAlong.x * runs - uTime * 1.2) - 0.5));
  vec3 tone = id == 2 ? vec3(0.91, 0.40, 0.22) : vec3(0.06, 0.55, 0.51);
  tone = mix(tone, vec3(1.0), (0.5 + 0.5 * vNormal.y) * 0.25 + (1.0 - dash) * 0.12);
  float alpha = arc.y * mix(1.0, 0.55, dash);
  color = vec4(tone * alpha, alpha);
}`],
  ground: [`
uniform mat4 uView;
out vec2 vAt;
void main() {
  vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  gl_Position = uView * vec4(vAt.x * 9.6 + 0.9, -2.6, vAt.y * 8.6 - 0.2, 1.0);
}`, `
in vec2 vAt;
out vec4 color;
void main() {
  float a = 0.30 * pow(max(1.0 - length(vAt), 0.0), 1.5);
  color = vec4(vec3(0.07, 0.24, 0.26) * a, a);
}`],
};

export function createRenderer(canvas, build = buildScene) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL 2 is not available');

  // Start all compilations before asking for any result, so that the driver
  // can work on them in parallel.
  const pending = Object.entries(SHADERS).map(([name, sources]) => {
    const program = gl.createProgram();
    sources.forEach((source, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(shader, HEAD + source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    return [name, program];
  });

  const scene = build();
  const programs = {};
  for (const [name, program] of pending) {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const logs = gl.getAttachedShaders(program).map((shader) => gl.getShaderInfoLog(shader)).join('\n');
      throw new Error(`hero shader "${name}": ${gl.getProgramInfoLog(program)}\n${logs}`);
    }
    const uniforms = {};
    const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < total; i += 1) {
      const key = gl.getActiveUniform(program, i).name.replace('[0]', '');
      uniforms[key] = gl.getUniformLocation(program, key);
    }
    programs[name] = { program, uniforms };
  }

  const upload = (data) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  };
  const attribute = (index, size, type, normalized, stride, offset, divisor = 0) => {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, type, normalized, stride, offset);
    if (divisor) gl.vertexAttribDivisor(index, divisor);
  };
  const vao = (setup) => {
    const object = gl.createVertexArray();
    gl.bindVertexArray(object);
    setup();
    gl.bindVertexArray(null);
    return object;
  };

  const hexes = vao(() => {
    upload(scene.prism);
    attribute(0, 3, gl.FLOAT, false, 24, 0);
    attribute(1, 3, gl.FLOAT, false, 24, 12);
    upload(scene.hexes);
    attribute(2, 4, gl.FLOAT, false, 36, 0, 1);
    attribute(3, 4, gl.FLOAT, false, 36, 16, 1);
    attribute(4, 1, gl.FLOAT, false, 36, 32, 1);
  });
  const models = vao(() => {
    upload(scene.models.buffer);
    attribute(0, 3, gl.FLOAT, false, 24, 0);
    attribute(1, 3, gl.BYTE, true, 24, 12);
    attribute(2, 4, gl.UNSIGNED_BYTE, true, 24, 16);
    attribute(3, 1, gl.UNSIGNED_BYTE, true, 24, 20);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_BYTE, 24, 21);
  });
  const arcs = vao(() => {
    upload(scene.arcs);
    attribute(0, 3, gl.FLOAT, false, 32, 0);
    attribute(1, 3, gl.FLOAT, false, 32, 12);
    attribute(2, 2, gl.FLOAT, false, 32, 24);
  });
  const empty = gl.createVertexArray();
  const count = { prism: scene.prism.length / 6, hexes: scene.hexes.length / 9, models: scene.models.count, arcs: scene.arcs.length / 8 };

  const shadowMap = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowMap);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
  ]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  const shadowTarget = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowMap, 0);
  gl.drawBuffers([gl.NONE]);

  const bones = new Float32Array(BONES * 16);
  const waves = new Float32Array(16);
  const bids = new Float32Array(6);
  gl.enable(gl.CULL_FACE);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const use = (name, view, eye) => {
    const { program, uniforms } = programs[name];
    gl.useProgram(program);
    gl.uniformMatrix4fv(uniforms.uView, false, view);
    if (uniforms.uBones) gl.uniformMatrix4fv(uniforms.uBones, false, bones);
    if (uniforms.uWaves) gl.uniform4fv(uniforms.uWaves, waves);
    if (uniforms.uSun) gl.uniformMatrix4fv(uniforms.uSun, false, SUN_MATRIX);
    if (uniforms.uEye) gl.uniform3fv(uniforms.uEye, eye);
    return uniforms;
  };
  const drawHexes = () => {
    gl.bindVertexArray(hexes);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, count.prism, count.hexes);
  };
  const drawModels = () => {
    gl.bindVertexArray(models);
    gl.drawArrays(gl.TRIANGLES, 0, count.models);
  };

  return {
    count,
    resize(width, height) {
      canvas.width = Math.max(1, Math.round(width));
      canvas.height = Math.max(1, Math.round(height));
    },
    draw(time, tilt, { eye, matrix } = cameraAt(time, tilt)) {
      poseBones(time, bones);
      poseWaves(time, waves);
      poseArcs(time, bids);

      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE); // thin parts throw shadows from both sides
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use('hexDepth', SUN_MATRIX);
      drawHexes();
      use('modelDepth', SUN_MATRIX);
      drawModels();

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, shadowMap);

      gl.enable(gl.BLEND);
      gl.depthMask(false);
      use('ground', matrix);
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.disable(gl.BLEND);
      gl.depthMask(true);
      use('model', matrix, eye);
      drawModels();
      use('hex', matrix, eye);
      drawHexes();

      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.enable(gl.CULL_FACE);
      const uniforms = use('arc', matrix);
      gl.uniform2fv(uniforms.uArcs, bids);
      gl.uniform1f(uniforms.uTime, time);
      gl.bindVertexArray(arcs);
      gl.drawArrays(gl.TRIANGLES, 0, count.arcs);
      gl.depthMask(true);
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
