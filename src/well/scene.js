import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { buildWell, reach, RISER, TOTAL, WATER_Y } from "./geometry";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

const NOISE = /* glsl */ `
  float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
`;

function stoneMaterial(shared) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float aDay; attribute vec3 aLampA; attribute vec3 aLampB;
        varying float vDay; varying vec3 vLampA; varying vec3 vLampB; varying vec3 vW; varying vec3 vN;`
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vDay = aDay; vLampA = aLampA; vLampB = aLampB; vN = normal;
        vW = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uDay, uLamp, uWater, uTime; uniform vec3 uFlame;
        varying float vDay; varying vec3 vLampA; varying vec3 vLampB; varying vec3 vW; varying vec3 vN;
        ${NOISE}
        float lampFall(vec3 l, vec3 w, float day){
          vec3 d = l - w; float r2 = dot(d, d);
          float on = smoothstep(day - .6, day + .4, uDay);
          float flick = .92 + .08 * sin(uTime * 5. + day * 2.4) * sin(uTime * 3.1 + day);
          return on * flick * (.35 + .65 * max(dot(normalize(d), vN), 0.)) / (.24 + r2 * .85);
        }`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 st = mix(vec3(.50, .235, .125), vec3(.70, .42, .245), n3(vW * vec3(.33, 1.7, .33)));
        st *= .74 + .44 * n3(vW * 2.6) + .16 * (n3(vW * 13.) - .5);
        float side = 1. - abs(vN.y);
        float run = abs(vN.x) > .5 ? vW.z : vW.x;
        float row = floor(vW.y / .4);
        float jy = abs(fract(vW.y / .4) - .5) * 2.;
        float jx = abs(fract(run / 1.1 + row * .37) - .5) * 2.;
        float far = clamp(1.3 - fwidth(vW.y) * 16. - fwidth(run) * 9., 0., 1.);
        st *= 1. - side * far * .38 * max(smoothstep(.93, 1., jy), smoothstep(.965, 1., jx));
        // damp and shade gather with depth, and everything under the water goes green
        float depth = clamp(-vW.y / 73., 0., 1.);
        st = mix(st, st * vec3(.52, .78, .62), smoothstep(.62, 1., depth) * (.45 + .55 * n3(vW * .9)));
        st *= mix(1., .55, depth);
        float under = smoothstep(uWater + .02, uWater - .05, vW.y);
        st = mix(st, vec3(.05, .16, .12) * exp((vW.y - uWater) * .55), under);
        diffuseColor.rgb = st;`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float glow = lampFall(vLampA, vW, vDay) + lampFall(vLampB, vW, vDay + 24.);
        totalEmissiveRadiance += diffuseColor.rgb * uFlame * glow * uLamp;`
      );
  };
  return mat;
}

function waterShader(shared) {
  return {
    name: "WellWater",
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      uTime: shared.uTime,
      uSky: shared.uSky,
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
      void main(){ vUv = textureMatrix * vec4(position, 1.); vW = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform float uTime; uniform vec3 uSky; varying vec4 vUv; varying vec3 vW;
      ${NOISE}
      void main(){
        vec2 w = vec2(n3(vec3(vW.xz * 1.1, uTime * .22)), n3(vec3(vW.zx * 1.3 + 9., uTime * .19))) - .5;
        vec4 uv = vUv; uv.xy += w * .055 * uv.w;
        vec3 refl = texture2DProj(tDiffuse, uv).rgb;
        vec3 v = normalize(cameraPosition - vW);
        float f = mix(.34, 1., pow(1. - clamp(v.y, 0., 1.), 3.));
        vec3 body = vec3(.012, .055, .045) + uSky * .05;
        gl_FragColor = vec4(body + refl * f * vec3(.82, 1., .92), mix(.72, .97, f));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
}

// Points inside the letters of `text`, as [x, y] from 0 to 1 across its width, one per flame.
function letterSpots(text, count) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const size = 160;
  g.font = `900 ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + 20;
  c.width = w;
  c.height = Math.round(size * 1.1);
  g.font = `900 ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
  g.textBaseline = "middle";
  g.fillText(text, 10, c.height / 2);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  // An even grid over the letters, spaced so there are about as many spots as flames.
  const grid = (step) => {
    const out = [];
    for (let y = 0; y < c.height; y += step) for (let x = 0; x < c.width; x += step) if (data[(Math.round(y) * c.width + Math.round(x)) * 4 + 3] > 140) out.push([x / c.width, y / c.height]);
    return out;
  };
  const rough = grid(2).length;
  let inside = grid(Math.max(1, 2 * Math.sqrt(rough / count) * 0.95));
  // Thin it evenly (never by raster order, which leaves diagonal streaks) to one spot per flame.
  inside = inside.map((p, i) => [p, (i * 2654435761) % 4294967296]).sort((a, b) => a[1] - b[1]).map(([p]) => p);
  const spots = [];
  for (let i = 0; i < count; i++) spots.push(inside.length ? inside[i % inside.length] : [0.5, 0.5]);
  // Shuffle, so neighbouring days don't land next to each other: they swarm, not slide.
  for (let i = spots.length - 1; i > 0; i--) {
    const j = (i * 2654435761) % (i + 1);
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  spots.aspect = c.height / c.width;
  return spots;
}

const flameTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,250,225,1)");
  r.addColorStop(0.1, "rgba(255,206,120,.95)");
  r.addColorStop(0.3, "rgba(255,140,40,.26)");
  r.addColorStop(1, "rgba(255,110,20,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

export function createWell(canvas, { onPick } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 600);
  const shared = {
    uDay: { value: 0 },
    uLamp: { value: 1 },
    uWater: { value: WATER_Y },
    uTime: { value: 0 },
    uFlame: { value: new THREE.Color(1, 0.5, 0.15) },
    uSky: { value: new THREE.Color() },
  };

  const { blocks, lamps } = buildWell();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const days = new Float32Array(blocks.length);
  const la = new Float32Array(blocks.length * 3);
  const lb = new Float32Array(blocks.length * 3);
  const stone = new THREE.InstancedMesh(box, stoneMaterial(shared), blocks.length);
  const m = new THREE.Matrix4();
  blocks.forEach((b, i) => {
    m.makeScale(b.sx, b.sy, b.sz).setPosition(b.x, b.top - b.sy / 2, b.z);
    stone.setMatrixAt(i, m);
    days[i] = b.day;
    la.set(b.lampA, i * 3);
    lb.set(b.lampB, i * 3);
  });
  box.setAttribute("aDay", new THREE.InstancedBufferAttribute(days, 1));
  box.setAttribute("aLampA", new THREE.InstancedBufferAttribute(la, 3));
  box.setAttribute("aLampB", new THREE.InstancedBufferAttribute(lb, 3));
  stone.castShadow = stone.receiveShadow = true;
  stone.frustumCulled = false;
  scene.add(stone);

  // One clay lamp per day, and its flame.
  const clay = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x7a3a1e, roughness: 0.9, side: THREE.DoubleSide }),
    lamps.length
  );
  const pos = new Float32Array(lamps.length * 3);
  const ld = new Float32Array(lamps.length);
  lamps.forEach((l, i) => {
    m.makeTranslation(l.pos[0], l.pos[1], l.pos[2]);
    clay.setMatrixAt(i, m);
    pos.set([l.pos[0], l.pos[1] + 0.09, l.pos[2]], i * 3);
    ld[i] = l.day;
  });
  clay.frustumCulled = false;
  scene.add(clay);

  const flameGeo = new THREE.BufferGeometry();
  flameGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  flameGeo.setAttribute("aDay", new THREE.BufferAttribute(ld, 1));
  // "The year spells it": where each flame flies to, and a little delay so they don't move as one.
  const swarmTo = new Float32Array(lamps.length * 3);
  const swarmLag = new Float32Array(lamps.length);
  for (let i = 0; i < lamps.length; i++) swarmLag[i] = ((i * 7919) % 1000) / 1000;
  flameGeo.setAttribute("aTo", new THREE.BufferAttribute(swarmTo, 3));
  flameGeo.setAttribute("aLag", new THREE.BufferAttribute(swarmLag, 1));
  // "Ask the well": up to 12 days whose lamps blaze, one after another (-1 = unused).
  const PICKS = 12;
  const flameUniforms = { ...shared, uMap: { value: flameTexture() }, uPx: { value: 1 }, uPick: { value: new Array(PICKS).fill(-1) }, uPickAge: { value: 99 }, uSwarm: { value: 0 }, uAsking: { value: 0 } };
  let pickedAt = -1;
  const SWARM_MS = 3200;
  let swarmGoal = 0, swarmFrom = 0, swarmAt = -1e9, swarmMs = SWARM_MS, waiting = null;
  // Reduced motion: the letters appear and go without the flight.
  const fly = (goal) => {
    swarmFrom = flameUniforms.uSwarm.value;
    swarmGoal = goal;
    swarmAt = performance.now();
    swarmMs = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : goal ? SWARM_MS : SWARM_MS * 0.5;
  };
  // Where each flame goes: the letters of `text`, in view space, above the water's words.
  const lay = (text) => {
    const spots = letterSpots(text, lamps.length);
    const dist = 14;
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * dist;
    const halfW = halfH * camera.aspect;
    // Short screens (320×568): the water's words fill more of the view, so the letters sit higher and smaller.
    const short = window.innerHeight < 650;
    const width = Math.min(halfW * (short ? 1.2 : 1.5), halfH * 0.5 * text.length);
    spots.forEach(([x, y], i) => {
      swarmTo.set([(x - 0.5) * width, (0.5 - y) * width * spots.aspect + halfH * (short ? 0.6 : 0.42), -dist], i * 3);
    });
    flameGeo.attributes.aTo.needsUpdate = true;
  };
  const flames = new THREE.Points(
    flameGeo,
    new THREE.ShaderMaterial({
      uniforms: flameUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aDay, aLag; attribute vec3 aTo; uniform float uDay, uTime, uPx, uLamp, uPick[${PICKS}], uPickAge, uSwarm, uAsking; varying float vOn, vPick;
        void main(){
          float on = smoothstep(aDay - .6, aDay + .4, uDay);
          float near = 1. + 1.6 * exp(-abs(uDay - aDay) * .9) * step(.5, uDay) * step(uDay, 364.4);
          float pick = 0.;
          for (int i = 0; i < ${PICKS}; i++) {
            float t = uPickAge - float(i) * .45;
            pick = max(pick, step(abs(aDay - uPick[i]), .5) * smoothstep(0., .6, t) * (1. + .5 * exp(-t * 2.5)));
          }
          // While the well answers, the rest of the year dims and the answer's days blaze.
          // The rest of the year dims only while you ask, on the water; back on the steps every lamp burns.
          float asking = uAsking * step(-.5, uPick[0]) * smoothstep(0., .8, uPickAge);
          on = max(on * mix(1., .18, asking), step(.01, pick));
          near *= 1. + 4.2 * pick + .35 * pick * sin(uTime * 3. + aDay);
          vPick = pick;
          // Swarm: each flame leaves its step, loops out, and settles into a letter.
          float s = smoothstep(aLag * .45, aLag * .45 + .55, uSwarm);
          float arc = sin(s * 3.14159);
          vec3 drift = vec3(sin(aLag * 40. + uTime), cos(aLag * 31. + uTime * .8), sin(aLag * 23.)) * 2.6 * arc;
          on = mix(on, 1., s);
          float flick = .9 + .1 * sin(uTime * 7. + aDay * 1.7) * sin(uTime * 4.3 + aDay);
          // The letters are laid out in view space, so they stay level however the camera turns.
          vec4 mv = mix(modelViewMatrix * vec4(position, 1.), vec4(aTo, 1.), s) + vec4(drift, 0.);
          vOn = on * mix(.45, 1., uLamp);
          gl_PointSize = max(max(uPx * 1.25 * near * flick / -mv.z, 3.2 * near), 34. * clamp(pick, 0., 1.)) * step(.001, on);
          gl_PointSize = mix(gl_PointSize, uPx * (.028 + .03 * pick) * flick, s);
          gl_Position = projectionMatrix * mv;
          // An answer's lamps shine through the stone, so you can see where in the year they are.
          if (pick > .01 || s > .6) gl_Position.z = -gl_Position.w * .999;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; varying float vOn, vPick;
        void main(){ vec4 c = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(mix(c.rgb, vec3(1., .93, .78) * c.a * 1.6, clamp(vPick, 0., 1.)), c.a) * max(vOn, vPick); 
          #include <colorspace_fragment>
        }`,
    })
  );
  flames.frustumCulled = false;
  scene.add(flames);

  const wide = reach(60) * 2 + 1;
  const water = new Reflector(new THREE.PlaneGeometry(wide, wide), {
    textureWidth: 768,
    textureHeight: 768,
    shader: waterShader(shared),
  });
  water.material.transparent = true;
  water.rotation.x = -Math.PI / 2;
  water.position.y = WATER_Y;
  scene.add(water);

  // Stars, only seen from the bottom at night.
  const starPos = new Float32Array(900 * 3);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 260;
    starPos.set([Math.cos(a) * r, 240, Math.sin(a) * r], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xdfe9e2, size: 2.6, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false })
  );
  scene.add(stars);

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  const sky = new THREE.HemisphereLight(0xffffff, 0x6b3a22, 1);
  scene.add(sky);
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0x000000, 150, 330);

  const col = (h) => new THREE.Color(h);
  const NIGHT = col("#0a1513"), DUSK = col("#d07a4c"), DAY = col("#a8c3bd");

  function setSun({ altitude, azimuth }) {
    const up = smooth(-5, 14, altitude);
    const low = 1 - smooth(10, 45, altitude);
    const moon = up < 0.04;
    const alt = ((moon ? 58 : Math.max(altitude, 7)) * Math.PI) / 180;
    const az = ((moon ? 215 : azimuth) * Math.PI) / 180;
    sun.position.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)).multiplyScalar(120);
    sun.color.copy(moon ? col("#a9c9c6") : col("#fff1dc").lerp(col("#ff9a4f"), low * 0.85));
    sun.intensity = moon ? 1.1 : 0.6 + 3 * up;
    sky.color.copy(col("#7fa39c").lerp(col("#dbe8e2"), up));
    sky.groundColor.copy(col("#1d1712").lerp(col("#a4603a"), up));
    sky.intensity = mix(0.75, 1.1, up);
    scene.background.copy(NIGHT).lerp(DUSK, smooth(-9, 3, altitude)).lerp(DAY, smooth(6, 30, altitude));
    scene.fog.color.copy(scene.background);
    shared.uSky.value.copy(scene.background);
    shared.uLamp.value = mix(2, 0.55, up);
    stars.material.opacity = 1 - smooth(-8, 0, altitude);
    renderer.shadowMap.needsUpdate = true;
  }

  // The path of the eye. dive: 0 at the rim, 1 as day 1 begins. day: 0 to 365. lift: 0 to 1, looking up from the water.
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let portrait = 0;
  function place({ dive, day, lift }) {
    const week = Math.min(day / 6, 60);
    const turn = 0.62 + (day / TOTAL) * Math.PI * 2.5;
    const y = -day * RISER;
    const r = Math.max(reach(week) - 1.4, 3);
    // rim
    eye.set(mix(-15, -6, portrait), mix(33, 46, portrait), mix(33, 38, portrait));
    look.set(mix(-7.5, 0, portrait), mix(-15, -22, portrait), mix(1, 4, portrait));
    // inside, looking across and down
    a.set(Math.sin(turn) * r * 0.62, y + 5 + r * 0.1, Math.cos(turn) * r * 0.62);
    b.set(-Math.sin(turn) * r * 0.75, y - 1 - r * 0.3, -Math.cos(turn) * r * 0.75);
    const end = smooth(330, 365, day);
    a.y = mix(a.y, WATER_Y + 3.4, end);
    b.y = mix(b.y, WATER_Y - 0.4, end);
    const d = dive * dive * (3 - 2 * dive);
    eye.lerp(a, d);
    look.lerp(b, d);
    if (lift > 0) {
      const u = smooth(0, 1, lift);
      eye.lerp(a.set(Math.sin(turn) * 0.9, WATER_Y + 1.3, Math.cos(turn) * 0.9), u);
      const back = look.clone().sub(eye).normalize();
      const upward = b.set(-Math.sin(turn) * 0.05, 1, -Math.cos(turn) * 0.05).normalize();
      back.lerp(upward, u).normalize();
      look.copy(eye).add(back);
    }
    camera.position.copy(eye);
    camera.up.set(0, 1, 0);
    if (lift > 0) camera.up.set(Math.sin(turn) * smooth(0, 1, lift), 1 - smooth(0, 1, lift) * 0.999, Math.cos(turn) * smooth(0, 1, lift)).normalize();
    camera.lookAt(look);
    camera.fov = mix(mix(45, 58, d), mix(74, 84, portrait), smooth(0, 1, lift));
    camera.updateProjectionMatrix();
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 800 ? 2 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = smooth(1.25, 0.7, camera.aspect);
    flameUniforms.uPx.value = h * renderer.getPixelRatio();
  }

  const ray = new THREE.Raycaster();
  const pt = new THREE.Vector2();
  const dayAt = (e) => {
    const r = canvas.getBoundingClientRect();
    pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pt, camera);
    const hit = ray.intersectObject(stone)[0];
    const day = hit && days[hit.instanceId];
    return day >= 1 && day <= TOTAL ? day : null;
  };
  const click = (e) => {
    const day = dayAt(e);
    if (day) onPick?.(day);
  };
  canvas.addEventListener("click", click);
  resize();

  return {
    setSun,
    resize,
    /**
     * The year spells it: every flame flies off its step into the letters of `text`, laid out
     * in front of the camera. swarm(null) sends them home. Returns how long the flight takes.
     */
    swarm(text) {
      if (!text) {
        waiting = null;
        if (swarmGoal !== 0) fly(0);
        return;
      }
      // Already spelling something: fly home first, then spell the new answer.
      if (flameUniforms.uSwarm.value > 0.001 || swarmGoal === 1) {
        waiting = text;
        if (swarmGoal !== 0) fly(0);
        return;
      }
      lay(text);
      fly(1);
    },
    /** True while flames are in flight, so the caller keeps drawing. */
    busy: () => waiting !== null || performance.now() - swarmAt < swarmMs + 100,
    /** Light these days' lamps, in this order. An empty list puts them out. */
    pick(list) {
      const v = flameUniforms.uPick.value;
      for (let i = 0; i < PICKS; i++) v[i] = list[i] ?? -1;
      pickedAt = list.length ? performance.now() : -1;
    },
    render(state, time) {
      shared.uTime.value = time;
      flameUniforms.uPickAge.value = pickedAt < 0 ? 99 : (performance.now() - pickedAt) / 1000;
      flameUniforms.uAsking.value = smooth(0.1, 0.3, state.lift);
      const k = Math.min((performance.now() - swarmAt) / swarmMs, 1);
      flameUniforms.uSwarm.value = swarmFrom + (swarmGoal - swarmFrom) * k;
      if (waiting && k >= 1 && swarmGoal === 0) {
        lay(waiting);
        waiting = null;
        fly(1);
      }
      // Before the descent the finished year is alight. It goes dark as you enter, and you light it again.
      const lit = state.dive < 1 && state.day < 1 ? mix(366, 0, smooth(0.25, 0.95, state.dive)) : state.day;
      shared.uDay.value = state.lift > 0 ? 366 : lit;
      place(state);
      renderer.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener("click", click);
      // Free every geometry, material and texture in the scene, not only the large ones.
      const freed = new Set();
      const free = (x) => x && !freed.has(x) && (freed.add(x), x.dispose());
      scene.traverse((o) => {
        free(o.geometry);
        for (const m of [].concat(o.material || [])) {
          for (const v of Object.values(m)) if (v?.isTexture) free(v);
          free(m);
        }
      });
      water.dispose();
      box.dispose();
      renderer.dispose();
    },
  };
}
