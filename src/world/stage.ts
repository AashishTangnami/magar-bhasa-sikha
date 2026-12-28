import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DataTexture, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap,
  PerspectiveCamera, PointLight, Points, PointsMaterial, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import {
  DAYLIGHT, DAYLIGHT_SIZE, DayPart, L_AIR, L_AIR_POWER, L_EARTH, L_FIRE, L_FOG, L_GLOW, L_SKY_LOW, L_SKY_MID, L_SKY_TOP, L_STARS,
  L_SUN, L_SUN_POWER, L_SUN_X, L_SUN_Y, L_SUN_Z, blendDaylight,
} from './daylight';
import { MeshData } from './mesh-writer';
import { createPace, frameDue, pixelRatioFor, samplePace } from './quality';
import type { SetId, WorldSet } from './sets';

export interface StageOptions {
  readonly set: SetId;
  readonly part: DayPart;
  /** Draw single frames instead of animating (reduced motion or paused) */
  readonly still: boolean;
  readonly small: boolean;
  /** Called after each drawn frame with an anchor's position in % of the canvas; visible is false behind the camera */
  readonly onAnchor: (id: string, x: number, y: number) => void;
}

export interface Stage {
  /** Settles once the first picture is on the canvas; rejects if it cannot be drawn */
  readonly ready: Promise<void>;
  setSet: (id: SetId) => void;
  setPart: (part: DayPart) => void;
  setFocus: (anchor: string | null) => void;
  setStill: (still: boolean) => void;
  setRunning: (running: boolean) => void;
  resize: (width: number, height: number) => void;
  /** Pixels covered by interface, so the set is framed in what is left */
  setInsets: (top: number, bottom: number, left: number) => void;
  /** Turn the view; `amount` in radians */
  turn: (amount: number) => void;
  lean: (x: number, y: number) => void;
  /** Garments that are taken off */
  setHidden: (ids: readonly string[]) => void;
  /** Turns the person in focus: 0 faces us */
  setSpin: (radians: number) => void;
  dispose: () => void;
}

const geometryOf = (mesh: MeshData): BufferGeometry => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(mesh.positions, 3));
  g.setAttribute('normal', new BufferAttribute(mesh.normals, 3));
  g.setAttribute('color', new BufferAttribute(mesh.colors, 3));
  return g;
};

const MAX_TURN = 0.42;
/** Narrow and calm on wide screens, wider on tall ones so the ridge does not loom over the house */
const fovFor = (aspect: number): number => Math.min(50, Math.max(34, 34 + (1.25 - aspect) * 21));
const SMOKE = 16;
const DROPS = 22;

const SKY_VERTEX = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SKY_FRAGMENT = `
varying vec3 vDir;
uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 lamp; uniform vec3 lampDir; uniform float halo;
void main(){
  float h = clamp(vDir.y, 0.0, 1.0);
  vec3 c = mix(low, mid, smoothstep(0.0, 0.2, h));
  c = mix(c, top, smoothstep(0.14, 0.62, h));
  float d = max(dot(normalize(vDir), lampDir), 0.0);
  c += lamp * (pow(d, 90.0) * 0.32 + pow(d, 14.0) * 0.14) * halo;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const SHADE_VERTEX = `attribute vec3 disc; varying vec3 vDisc; void main(){ vDisc = disc; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SHADE_FRAGMENT = `varying vec3 vDisc; void main(){ float d = length(vDisc.xy); gl_FragColor = vec4(0.13,0.07,0.06, vDisc.z * pow(max(1.0 - d, 0.0), 1.6)); }`;

export function createStage(canvas: HTMLCanvasElement, options: StageOptions): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.5, 220);
  const fog = new Fog(0xffffff, 26, 118);
  scene.fog = fog;

  const sun = new DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(options.small ? 1024 : 2048);
  const shadowCamera = sun.shadow.camera;
  shadowCamera.left = -9;
  shadowCamera.right = 9;
  shadowCamera.top = 8;
  shadowCamera.bottom = -7;
  shadowCamera.near = 1;
  shadowCamera.far = 40;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  const air = new HemisphereLight(0xffffff, 0xffffff, 1);
  scene.add(sun, sun.target, air);

  /** Shadows reach as far as the place is wide, or only as far as the set asks */
  const spreadShadow = (set: WorldSet) => {
    const k = set.shadow?.reach ?? Math.max(1, set.view.width / 13);
    const [x, y, z] = set.shadow?.at ?? [0, 0, 0];
    sun.target.position.set(x, y, z);
    sun.shadow.normalBias = 0.03 * Math.min(1, k);
    shadowCamera.left = -9 * k;
    shadowCamera.right = 9 * k;
    shadowCamera.top = 8 * k;
    shadowCamera.bottom = -7 * k;
    shadowCamera.updateProjectionMatrix();
  };

  const sky = new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: {
      top: { value: new Color() }, mid: { value: new Color() }, low: { value: new Color() }, lamp: { value: new Color() },
      lampDir: { value: new Vector3() }, halo: { value: 1 },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
  });
  const dome = new Mesh(new SphereGeometry(150, 32, 20), sky);
  dome.frustumCulled = false;
  dome.renderOrder = 1; // after the land, so only the visible sky is shaded
  scene.add(dome);

  // Stars: fixed directions, one draw call
  const starAt = new Float32Array(320 * 3);
  let seed = 9;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 320; i++) {
    const a = random() * Math.PI * 2, e = 0.12 + random() * 1.2;
    starAt[i * 3] = Math.cos(e) * Math.sin(a) * 140;
    starAt[i * 3 + 1] = Math.sin(e) * 140;
    starAt[i * 3 + 2] = -Math.abs(Math.cos(e) * Math.cos(a)) * 140;
  }
  const starGeometry = new BufferGeometry();
  starGeometry.setAttribute('position', new BufferAttribute(starAt, 3));
  const starMaterial = new PointsMaterial({ color: 0xfff4dc, size: 2.1, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false });
  const stars = new Points(starGeometry, starMaterial);
  scene.add(stars);

  const discMaterial = new MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false });
  const disc = new Mesh(new SphereGeometry(1, 28, 18), discMaterial);
  scene.add(disc);

  const clay = new MeshLambertMaterial({ vertexColors: true });
  const lampGlow = new MeshBasicMaterial({ vertexColors: true });
  const riverMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.1, side: DoubleSide });
  const shadeMaterial = new ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: SHADE_VERTEX, fragmentShader: SHADE_FRAGMENT, polygonOffset: true, polygonOffsetFactor: -2 });

  const flameOuter = new MeshBasicMaterial({ color: 0xff8a2c, toneMapped: false, transparent: true, opacity: 0.7 });
  const flameInner = new MeshBasicMaterial({ color: 0xffd764, toneMapped: false });
  // A flame tongue: teardrop with its base at the origin, one unit tall
  const tongueShape = new LatheGeometry([[0, 0], [0.24, 0.08], [0.33, 0.24], [0.27, 0.46], [0.13, 0.74], [0, 1]].map(([r, y]) => new Vector2(r, y)), 12);
  const puff = new IcosahedronGeometry(1, 1);
  const smokeMaterial = new MeshLambertMaterial({ color: 0xf3ece2, transparent: true, opacity: 0.2, depthWrite: false });
  const dropMaterial = new MeshBasicMaterial({ color: 0xdff2fa, transparent: true, opacity: 0.85 });
  const smoke = new InstancedMesh(puff, smokeMaterial, SMOKE);
  const drops = new InstancedMesh(puff, dropMaterial, DROPS);
  smoke.frustumCulled = drops.frustumCulled = false;
  scene.add(smoke, drops);

  // Soft glow around the flames
  const glowPixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const d = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 31.5;
    glowPixels.set([255, 160, 70, Math.round(255 * Math.max(0, 1 - d) ** 2)], i * 4);
  }
  const glowTexture = new DataTexture(glowPixels, 64, 64);
  glowTexture.needsUpdate = true;
  const haloMaterial = new SpriteMaterial({ map: glowTexture, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: AdditiveBlending });
  const fireHalo = new Sprite(haloMaterial);
  fireHalo.visible = false;
  scene.add(fireHalo);

  const fireLight = new PointLight(0xffb478, 0, 9, 1.5);
  scene.add(fireLight);

  /* ---------------------------------------------------------------- */
  /* The current set                                                   */
  /* ---------------------------------------------------------------- */

  let world: WorldSet | undefined;
  let group = new Group();
  let actors: Mesh[] = [];
  let flames: Mesh[] = [];
  let anchorIds: string[] = [];
  /** For each actor: how far on it is (1 is worn) and how far it has been turned */
  let worn = new Float32Array(0);
  let spun = new Float32Array(0);
  let takenOff: ReadonlySet<string> = new Set();
  let wantSpin = 0;

  const clear = () => {
    scene.remove(group);
    group.traverse((node) => {
      if (node instanceof Mesh && node.geometry !== tongueShape) node.geometry.dispose();
    });
  };

  const show = (next: WorldSet) => {
    clear();
    world = next;
    group = new Group();
    const solid = new Mesh(geometryOf(world.solid), clay);
    solid.castShadow = solid.receiveShadow = true;
    solid.matrixAutoUpdate = false;
    solid.frustumCulled = false; // always in view; skips measuring every vertex
    group.add(solid, new Mesh(geometryOf(world.glow), lampGlow), new Mesh(geometryOf(world.water), riverMaterial));

    // Contact shadows as one mesh of soft discs
    const n = world.shades.length;
    const at = new Float32Array(n * 18), discs = new Float32Array(n * 18);
    const corners = [-1, 1, 1, 1, 1, -1, -1, 1, 1, -1, -1, -1];
    for (let i = 0; i < n; i++) {
      const [x, y, z, rx, rz, strength] = world.shades[i];
      for (let k = 0; k < 6; k++) {
        const cx = corners[k * 2], cz = corners[k * 2 + 1], o = i * 18 + k * 3;
        at[o] = x + cx * rx * 1.35;
        at[o + 1] = y;
        at[o + 2] = z + cz * rz * 1.35;
        discs[o] = cx;
        discs[o + 1] = cz;
        discs[o + 2] = strength;
      }
    }
    const shadeGeometry = new BufferGeometry();
    shadeGeometry.setAttribute('position', new BufferAttribute(at, 3));
    shadeGeometry.setAttribute('disc', new BufferAttribute(discs, 3));
    group.add(new Mesh(shadeGeometry, shadeMaterial));

    actors = world.actors.map((a) => {
      const mesh = new Mesh(geometryOf(a.mesh), clay);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.set(a.at[0], a.at[1], a.at[2]);
      mesh.rotation.y = a.turn;
      group.add(mesh);
      return mesh;
    });

    worn = new Float32Array(actors.length);
    spun = new Float32Array(actors.length);
    world.actors.forEach((a, i) => (worn[i] = a.id && takenOff.has(a.id) ? 0 : 1));

    flames = [];
    for (const [x, y, z, s] of world.fires) {
      for (let i = 0; i < 5; i++) {
        const tongue = new Mesh(tongueShape, i < 3 ? flameOuter : flameInner);
        const a = i * 2.1;
        const spread = i < 3 ? 0.13 : 0.03;
        tongue.position.set(x + Math.sin(a) * spread * s, y, z + Math.cos(a) * spread * s + (i >= 3 ? 0.08 : 0));
        tongue.userData.size = (i < 3 ? 0.5 - i * 0.07 : 0.3 - (i - 3) * 0.06) * s;
        flames.push(tongue);
        group.add(tongue);
      }
    }
    const fire = world.fires[0];
    fireHalo.visible = fire !== undefined;
    if (fire) {
      fireLight.position.set(fire[0], fire[1] + 1.15, fire[2] + 0.45);
      fireHalo.position.set(fire[0], fire[1] + 0.3, fire[2] + 0.2);
      fireHalo.scale.setScalar(2.3 * fire[3]);
    }
    disc.position.set(world.luminary.at[0], world.luminary.at[1], world.luminary.at[2]);
    disc.scale.setScalar(world.luminary.size);
    anchorIds = Object.keys(world.anchors);
    spreadShadow(world);
    scene.add(group);
    renderer.shadowMap.needsUpdate = true;
  };

  /* ---------------------------------------------------------------- */
  /* Light                                                             */
  /* ---------------------------------------------------------------- */

  let part = options.part;
  const light = new Float32Array(DAYLIGHT[part]);
  const from = new Float32Array(DAYLIGHT_SIZE);
  let lightT = 1;
  const applyLight = () => {
    const u = sky.uniforms;
    (u.top.value as Color).setRGB(light[L_SKY_TOP], light[L_SKY_TOP + 1], light[L_SKY_TOP + 2]);
    (u.mid.value as Color).setRGB(light[L_SKY_MID], light[L_SKY_MID + 1], light[L_SKY_MID + 2]);
    (u.low.value as Color).setRGB(light[L_SKY_LOW], light[L_SKY_LOW + 1], light[L_SKY_LOW + 2]);
    (u.lamp.value as Color).setRGB(light[L_SUN], light[L_SUN + 1], light[L_SUN + 2]);
    (u.lampDir.value as Vector3).copy(disc.position).normalize();
    fog.color.setRGB(light[L_FOG], light[L_FOG + 1], light[L_FOG + 2]);
    sun.color.setRGB(light[L_SUN], light[L_SUN + 1], light[L_SUN + 2]);
    sun.intensity = light[L_SUN_POWER];
    sun.position.set(light[L_SUN_X], light[L_SUN_Y], light[L_SUN_Z]).multiplyScalar(2).add(sun.target.position);
    air.color.setRGB(light[L_AIR], light[L_AIR + 1], light[L_AIR + 2]);
    air.groundColor.setRGB(light[L_EARTH], light[L_EARTH + 1], light[L_EARTH + 2]);
    air.intensity = light[L_AIR_POWER];
    haloMaterial.opacity = 0.1 + light[L_GLOW] * 0.32;
    lampGlow.color.setScalar(0.22 + light[L_GLOW] * 1.05);
    starMaterial.opacity = light[L_STARS];
    stars.visible = light[L_STARS] > 0.01;
    const night = light[L_STARS];
    if (world?.luminary.kind === 'moon') discMaterial.color.setRGB(0.96, 0.92, 0.8);
    else discMaterial.color.setRGB(1 - night * 0.08, 0.72 + night * 0.18, 0.36 + night * 0.42);
    renderer.shadowMap.needsUpdate = true;
  };

  /* ---------------------------------------------------------------- */
  /* Camera                                                            */
  /* ---------------------------------------------------------------- */

  let width = 1, height = 1;
  // Wanted and shown insets: top, bottom, left
  const wantInset = new Float32Array(3);
  const inset = new Float32Array(3);
  let framed = false;
  let wantTurn = 0, nowTurn = 0, leanX = 0, leanY = 0, nowLeanX = 0, nowLeanY = 0;
  let focus: string | null = null;
  let close = 0;
  const look = new Vector3();
  const wantLook = new Vector3();
  const spot = new Vector3();

  /** Moves the camera towards where it should be; returns how far it still had to go */
  const aim = (set: WorldSet, amount: number): number => {
    const blend = framed ? amount : 1;
    framed = true;
    let gap = 0;
    for (let i = 0; i < 3; i++) {
      const left = wantInset[i] - inset[i];
      gap += Math.abs(left) * 0.01;
      inset[i] += left * blend;
    }
    gap += Math.abs(leanX - nowLeanX) + Math.abs(leanY - nowLeanY);
    const top = inset[0], bottom = inset[1], left = inset[2];
    const view = (height > width && set.tall) || set.view;
    const { target, tilt, turn } = view;
    const free = Math.max(120, height - top - bottom);
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const halfV = half * (free / height);
    const halfH = half * (Math.max(160, width - left) / height);
    const far = Math.max(view.width / 2 / halfH, view.height / 2 / halfV);

    wantLook.set(target[0], target[1], target[2]);
    let wantClose = 0;
    const anchor = focus ? set.anchors[focus] : undefined;
    // Far things (sun, ridge, river) are looked at from where we stand; near things are approached
    if (anchor && anchor[2] > -8) {
      const near = set.near?.[focus!];
      // Pins sit above heads and beside feet; look at the body, not the pin
      wantLook.set(anchor[0], near === undefined ? anchor[1] * 0.55 + 0.45 : anchor[1], anchor[2]);
      wantClose = near === undefined ? 1 : (1 - near) / 0.42;
    }
    look.lerp(wantLook, blend);
    close += (wantClose - close) * blend;
    nowTurn += (wantTurn - nowTurn) * blend;
    nowLeanX += (leanX - nowLeanX) * blend;
    nowLeanY += (leanY - nowLeanY) * blend;

    const d = far * (1 - close * 0.42);
    const a = turn + nowTurn + nowLeanX * 0.07;
    const e = tilt + nowLeanY * 0.03;
    camera.position.set(look.x + Math.sin(a) * Math.cos(e) * d, look.y + Math.sin(e) * d, look.z + Math.cos(a) * Math.cos(e) * d);
    camera.lookAt(look);
    // Shift the picture so the set sits in the part of the canvas the interface leaves free
    camera.setViewOffset(width, height, -left / 2, (bottom - top) / 2, width, height);
    fog.near = d + 14;
    fog.far = d + 185;
    dome.position.copy(camera.position);
    stars.position.copy(camera.position);
    return gap + Math.abs(wantClose - close) + look.distanceTo(wantLook) + Math.abs(wantTurn - nowTurn);
  };

  /* ---------------------------------------------------------------- */
  /* Frames                                                            */
  /* ---------------------------------------------------------------- */

  let still = options.still;
  let running = true;
  let last = 0;
  let clock = 0;
  let queued = false;
  const matrix = new Matrix4();
  const hidden = new Matrix4().makeScale(0, 0, 0);

  /** Puts garments on, takes them off and turns the person in focus; true while something is still moving */
  const dress = (world: WorldSet, dt: number): boolean => {
    if (!world.near) return false;
    const step = still ? 1 : dt / 0.5, blend = still ? 1 : 1 - Math.exp(-dt * 5);
    let moving = false;
    for (let i = 0; i < actors.length; i++) {
      const a = world.actors[i];
      const want = a.id && takenOff.has(a.id) ? 0 : 1;
      if (worn[i] !== want) {
        worn[i] = want > worn[i] ? Math.min(1, worn[i] + step) : Math.max(0, worn[i] - step);
        moving = true;
      }
      const left = (Math.abs(a.at[0] - wantLook.x) < 0.5 ? wantSpin : 0) - spun[i];
      if (left !== 0) {
        spun[i] = Math.abs(left) < 0.002 ? spun[i] + left : spun[i] + left * blend;
        moving = true;
      }
    }
    if (moving) renderer.shadowMap.needsUpdate = true;
    return moving;
  };

  const animate = (world: WorldSet, t: number) => {
    for (let i = 0; i < actors.length; i++) {
      const a = world.actors[i], m = actors[i], p = t + a.phase * 2;
      if (a.motion === 'model' || a.motion === 'blink') {
        // Weight shifts slowly from foot to foot; cloth settles from above
        const off = (1 - worn[i]) ** 2;
        m.visible = a.motion === 'blink' ? !still && (p + 1) % 4.3 < 0.13 : worn[i] > 0.01;
        m.position.y = a.at[1] + off * 0.42;
        m.scale.set(1 + off * 0.3, 1 + Math.sin(p * 1.6) * 0.005, 1 + off * 0.3);
        m.rotation.y = a.turn + spun[i] + Math.sin(p * 0.42) * 0.07;
        m.rotation.z = Math.sin(p * 0.63) * 0.012;
      } else if (a.motion === 'breathe') {
        m.scale.y = 1 + Math.sin(p * 1.6) * 0.008;
        m.rotation.y = a.turn + Math.sin(p * 0.45) * 0.055;
        m.rotation.z = Math.sin(p * 0.7) * 0.01;
      } else if (a.motion === 'dance') {
        const beat = t * 2.6;
        m.rotation.y = a.turn + Math.sin(beat * 0.5) * 0.55;
        m.rotation.z = Math.sin(beat) * 0.07;
        m.position.y = a.at[1] + Math.abs(Math.sin(beat)) * 0.055;
        m.position.x = a.at[0] + Math.sin(beat * 0.5) * 0.16;
      } else if (a.motion === 'drum') {
        m.rotation.z = Math.sin(t * 5.2) * 0.035;
        m.rotation.x = Math.sin(t * 2.6) * 0.03;
      } else if (a.motion === 'wag') {
        m.rotation.y = a.turn + Math.sin(p * 1.1) * 0.09;
        m.rotation.x = Math.sin(p * 9) * 0.014;
      } else if (a.motion === 'wind') {
        m.rotation.y = a.turn + Math.sin(p * 1.3) * 0.22;
        m.rotation.z = Math.sin(p * 0.9) * 0.012;
      } else if (a.motion === 'peck') {
        const cycle = (p * 0.35) % 1;
        m.rotation.y = a.turn + Math.sin(p * 0.3) * 0.12;
        m.rotation.z = cycle > 0.72 ? -Math.sin(((cycle - 0.72) / 0.28) * Math.PI) * 0.22 : 0;
      }
    }
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i], s = f.userData.size as number;
      const lick = 1 + Math.sin(t * 9 + i * 2.3) * 0.16 + Math.sin(t * 14.7 + i) * 0.1;
      f.scale.set(s, s * 1.15 * lick, s);
      f.rotation.z = Math.sin(t * 6 + i * 1.9) * 0.09;
    }
    fireLight.intensity = light[L_FIRE] * (world.fires[0]?.[3] ?? 0) * (0.93 + Math.sin(t * 11) * 0.04 + Math.sin(t * 17.3) * 0.04);

    const fire = world.fires[0];
    for (let i = 0; i < SMOKE; i++) {
      if (!fire) {
        smoke.setMatrixAt(i, hidden);
        continue;
      }
      const k = (t * 0.11 + i / SMOKE) % 1;
      const s = 0.05 + k * 0.24 * (1 - k * 0.35);
      matrix.makeScale(s, s, s).setPosition(fire[0] + Math.sin(k * 5 + i) * 0.12 * k + k * 0.55, fire[1] + 0.75 + k * 2.6, fire[2] - k * 0.35);
      smoke.setMatrixAt(i, k > 0.93 ? hidden : matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;

    const spout = world.spouts[0];
    for (let i = 0; i < DROPS; i++) {
      if (!spout) {
        drops.setMatrixAt(i, hidden);
        continue;
      }
      const k = (t * 1.5 + i / DROPS) % 1;
      matrix.makeScale(0.032 + (i % 3) * 0.006, 0.075, 0.032).setPosition(spout[0] - k * 0.07, spout[1] - k * k * spout[3], spout[2] + k * 0.16);
      drops.setMatrixAt(i, matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };

  const report = (world: WorldSet) => {
    for (let i = 0; i < anchorIds.length; i++) {
      const p = world.anchors[anchorIds[i]];
      spot.set(p[0], p[1], p[2]).project(camera);
      options.onAnchor(anchorIds[i], (spot.x * 0.5 + 0.5) * 100, (0.5 - spot.y * 0.5) * 100);
    }
  };

  const pace = createPace();
  let level = 0;
  // Full speed while the view or the light is changing, 30 fps while the family just breathes
  let busy = true;
  const resizeCanvas = () => {
    renderer.setPixelRatio(pixelRatioFor(width, height, window.devicePixelRatio || 1, level));
    renderer.setSize(width, height, false);
  };

  const draw = (now: number) => {
    if (!world) return;
    const interval = last ? now - last : 0;
    if (!still && !frameDue(last, now, busy)) return;
    if (!still && !busy && interval) {
      const wanted = samplePace(pace, interval);
      if (wanted !== level) {
        level = wanted;
        resizeCanvas();
      }
    }
    const dt = Math.min(0.05, last ? interval / 1000 : 0.016);
    last = now;
    if (!still) clock += dt;
    if (lightT < 1) {
      lightT = still ? 1 : Math.min(1, lightT + dt / 1.4);
      blendDaylight(from, DAYLIGHT[part], lightT * lightT * (3 - 2 * lightT), light);
      applyLight();
    }
    const fresh = !framed; // aim() jumps straight there after a resize or a new place
    const going = aim(world, still ? 1 : 1 - Math.exp(-dt * 4.2)) > 0.004 || fresh;
    const moving = dress(world, dt) || going;
    animate(world, clock);
    renderer.render(scene, camera);
    // Pins only move when the camera does
    if (moving || busy || still) report(world);
    busy = moving || lightT < 1;
  };

  /** One frame on request while nothing is animating */
  const request = () => {
    if (!still || !running || queued) return;
    queued = true;
    requestAnimationFrame((now) => {
      queued = false;
      if (running) draw(now);
    });
  };
  const schedule = () => {
    last = 0;
    renderer.setAnimationLoop(running && !still ? draw : null);
    request();
  };

  /* ---------------------------------------------------------------- */
  /* Loading a place                                                   */
  /* ---------------------------------------------------------------- */

  let wantedSet = options.set;
  let gone = false;
  let settle: () => void;
  let fail: (reason: unknown) => void;
  const ready = new Promise<void>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });

  const receive = (next: WorldSet) => {
    if (gone || next.id !== wantedSet) return;
    const first = !world;
    show(next);
    applyLight();
    look.set(...next.view.target);
    close = 0;
    framed = false;
    busy = true;
    if (!first) {
      request();
      return;
    }
    // Shaders compile in the background; the first picture appears when they are done
    const begin = () => {
      if (gone) return;
      draw(performance.now());
      schedule();
      settle();
    };
    aim(next, 1);
    renderer.compileAsync(scene, camera).then(begin, fail);
  };

  // Villages are built off the main thread, so the page never stops responding
  const worker = new Worker(new URL('./set-worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<WorldSet>) => receive(e.data);
  let workerFailed = false;
  const build = (id: SetId) => {
    if (workerFailed) import('./sets').then(({ buildSet }) => receive(buildSet(id))).catch(fail);
    else worker.postMessage(id);
  };
  worker.onerror = () => {
    workerFailed = true;
    if (!gone) build(wantedSet);
  };
  build(wantedSet);

  return {
    ready,
    setSet: (id) => {
      if (wantedSet === id) return;
      wantedSet = id;
      build(id);
    },
    setPart: (next) => {
      if (next === part) return;
      from.set(light);
      part = next;
      lightT = 0;
      busy = true;
      request();
    },
    setFocus: (anchor) => {
      focus = anchor;
      busy = true;
      request();
    },
    setStill: (next) => {
      if (next === still) return;
      still = next;
      schedule();
    },
    setRunning: (next) => {
      if (next === running) return;
      running = next;
      schedule();
    },
    resize: (w, h) => {
      if (w < 2 || h < 2 || (w === width && h === height)) return;
      width = w;
      height = h;
      framed = false;
      busy = true;
      resizeCanvas();
      camera.aspect = w / h;
      camera.fov = fovFor(w / h);
      request();
    },
    setInsets: (top, bottom, left) => {
      wantInset[0] = top;
      wantInset[1] = bottom;
      wantInset[2] = left;
      busy = true;
      request();
    },
    turn: (amount) => {
      // Among garments, dragging turns the person; elsewhere it turns our view
      if (world?.near) wantSpin -= amount * 2.2;
      else wantTurn = Math.max(-MAX_TURN, Math.min(MAX_TURN, wantTurn + amount));
      busy = true;
      request();
    },
    lean: (x, y) => {
      leanX = x;
      leanY = y;
      busy = true;
    },
    setHidden: (ids) => {
      takenOff = new Set(ids);
      busy = true;
      request();
    },
    setSpin: (radians) => {
      // The nearest full turn, so nobody whirls round to get back
      wantSpin = radians + Math.round((wantSpin - radians) / (Math.PI * 2)) * Math.PI * 2;
      busy = true;
      request();
    },
    dispose: () => {
      renderer.setAnimationLoop(null);
      running = false;
      gone = true;
      worker.terminate();
      clear();
      for (const g of [dome.geometry, disc.geometry, starGeometry, puff, tongueShape]) g.dispose();
      for (const m of [sky, starMaterial, discMaterial, clay, lampGlow, riverMaterial, shadeMaterial, haloMaterial, flameOuter, flameInner, smokeMaterial, dropMaterial]) m.dispose();
      glowTexture.dispose();
      smoke.dispose();
      drops.dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
