// Multi-part PBR vehicle factory for Nitro Circuit 3D:
// 10 distinct vehicles tuned for crisp visuals and zero lag (zero external URLs).

import * as THREE from 'three';
import { makeNameplateSprite } from './racingTextures';

export type VehicleTypeId =
  | 'supercar'
  | 'flying'
  | 'monster'
  | 'f1'
  | 'cyber'
  | 'buggy'
  | 'hyperbike'
  | 'muscle'
  | 'rally'
  | 'spacepod';

export interface VehicleSpec {
  id: VehicleTypeId;
  name: string;
  emoji: string;
  tagline: string;
  topSpeed: number;     // base max speed units/s
  nitroSpeed: number;   // nitro max speed units/s
  accelRate: number;    // acceleration responsiveness
  turnRate: number;     // yaw steering agility
  grip: number;         // lateral grip recovery
  hoverHeight: number;  // vertical hover offset above track
  wheelRadius: number;  // visual wheel radius for spin math
  suspensionBounce: number;
  speedRating: number;  // 1..5 HUD display
  gripRating: number;   // 1..5 HUD display
  nitroRating: number;  // 1..5 HUD display
}

export const VEHICLE_SPECS: VehicleSpec[] = [
  {
    id: 'supercar',
    name: 'Supercar GT',
    emoji: '🏎️',
    tagline: 'Balanced aero & top speed',
    topSpeed: 76,
    nitroSpeed: 106,
    accelRate: 3.4,
    turnRate: 2.5,
    grip: 9.8,
    hoverHeight: 0,
    wheelRadius: 0.39,
    suspensionBounce: 0.0,
    speedRating: 4,
    gripRating: 4,
    nitroRating: 4,
  },
  {
    id: 'flying',
    name: 'Sky Hover Jet',
    emoji: '🛸',
    tagline: 'Flies above track · zero drag',
    topSpeed: 84,
    nitroSpeed: 122,
    accelRate: 4.2,
    turnRate: 2.75,
    grip: 7.4,
    hoverHeight: 1.65,
    wheelRadius: 0.35,
    suspensionBounce: 0.28,
    speedRating: 5,
    gripRating: 3,
    nitroRating: 5,
  },
  {
    id: 'monster',
    name: 'Monster Truck',
    emoji: '🚙',
    tagline: 'Huge tires · bouncy & tough',
    topSpeed: 68,
    nitroSpeed: 98,
    accelRate: 3.8,
    turnRate: 2.3,
    grip: 10.6,
    hoverHeight: 0.38,
    wheelRadius: 0.72,
    suspensionBounce: 0.14,
    speedRating: 3,
    gripRating: 5,
    nitroRating: 4,
  },
  {
    id: 'f1',
    name: 'Formula GP',
    emoji: '🏁',
    tagline: 'Razor corners · fastest grip',
    topSpeed: 80,
    nitroSpeed: 110,
    accelRate: 4.4,
    turnRate: 2.95,
    grip: 12.2,
    hoverHeight: 0,
    wheelRadius: 0.36,
    suspensionBounce: 0.0,
    speedRating: 5,
    gripRating: 5,
    nitroRating: 4,
  },
  {
    id: 'cyber',
    name: 'Cyber Pickup',
    emoji: '🛻',
    tagline: 'Armored wedge · huge nitro',
    topSpeed: 74,
    nitroSpeed: 114,
    accelRate: 3.6,
    turnRate: 2.35,
    grip: 9.2,
    hoverHeight: 0.08,
    wheelRadius: 0.5,
    suspensionBounce: 0.05,
    speedRating: 4,
    gripRating: 4,
    nitroRating: 5,
  },
  {
    id: 'buggy',
    name: 'Dune Buggy',
    emoji: '🏜️',
    tagline: 'Light roll-cage · playful drift',
    topSpeed: 72,
    nitroSpeed: 102,
    accelRate: 4.1,
    turnRate: 2.85,
    grip: 7.8,
    hoverHeight: 0.12,
    wheelRadius: 0.48,
    suspensionBounce: 0.1,
    speedRating: 3,
    gripRating: 3,
    nitroRating: 4,
  },
  {
    id: 'hyperbike',
    name: 'Neon Moto',
    emoji: '🏍️',
    tagline: 'Razor narrow · extreme speed',
    topSpeed: 86,
    nitroSpeed: 120,
    accelRate: 4.8,
    turnRate: 3.15,
    grip: 11.4,
    hoverHeight: 0,
    wheelRadius: 0.42,
    suspensionBounce: 0.02,
    speedRating: 5,
    gripRating: 4,
    nitroRating: 5,
  },
  {
    id: 'muscle',
    name: 'Muscle V8',
    emoji: '🔥',
    tagline: 'Hood blower · roaring drift',
    topSpeed: 79,
    nitroSpeed: 112,
    accelRate: 4.0,
    turnRate: 2.42,
    grip: 8.6,
    hoverHeight: 0,
    wheelRadius: 0.42,
    suspensionBounce: 0.03,
    speedRating: 4,
    gripRating: 3,
    nitroRating: 5,
  },
  {
    id: 'rally',
    name: 'Rally WRC',
    emoji: '⚡',
    tagline: 'AWD grip · tight apex turns',
    topSpeed: 75,
    nitroSpeed: 107,
    accelRate: 4.35,
    turnRate: 2.9,
    grip: 11.8,
    hoverHeight: 0.08,
    wheelRadius: 0.43,
    suspensionBounce: 0.06,
    speedRating: 4,
    gripRating: 5,
    nitroRating: 4,
  },
  {
    id: 'spacepod',
    name: 'Star Jet',
    emoji: '🚀',
    tagline: 'Delta wings · hyper hover',
    topSpeed: 88,
    nitroSpeed: 126,
    accelRate: 4.5,
    turnRate: 2.82,
    grip: 8.2,
    hoverHeight: 1.75,
    wheelRadius: 0.35,
    suspensionBounce: 0.24,
    speedRating: 5,
    gripRating: 4,
    nitroRating: 5,
  },
];

export function getVehicleSpec(id: VehicleTypeId): VehicleSpec {
  return VEHICLE_SPECS.find((v) => v.id === id) ?? VEHICLE_SPECS[0];
}

export interface CarRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  wheels: THREE.Object3D[];
  frontLeftPivot: THREE.Group;
  frontRightPivot: THREE.Group;
  tailGlow: THREE.MeshStandardMaterial;
  nitroFlames: THREE.Mesh[];
  thrusters: THREE.Mesh[]; // hover glow rings for flying car
  vehicleType: VehicleTypeId;
}

function makeCommonMats(bodyHex: number, accentHex: number) {
  return {
    paintMat: new THREE.MeshStandardMaterial({
      color: bodyHex,
      roughness: 0.2,
      metalness: 0.72,
      envMapIntensity: 1.35,
    }),
    steelMat: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.88,
    }),
    carbonMat: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.46,
      metalness: 0.52,
    }),
    accentMat: new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.38,
      roughness: 0.24,
      metalness: 0.58,
    }),
    glassMat: new THREE.MeshStandardMaterial({
      color: 0x0a1020,
      roughness: 0.08,
      metalness: 0.78,
      envMapIntensity: 1.65,
    }),
    chromeMat: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.92,
    }),
    tireMat: new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.9,
      metalness: 0.04,
    }),
    discMat: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.38,
      metalness: 0.85,
    }),
    caliperMat: new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.28,
      metalness: 0.45,
    }),
    tailGlow: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.05,
    }),
    headMat: new THREE.MeshBasicMaterial({ color: 0xfefce8 }),
    drlMat: new THREE.MeshBasicMaterial({ color: 0xbae6fd }),
    nitroMat: new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.92,
    }),
    hoverGlowMat: new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.88,
    }),
  };
}

function makeWheelAssembly(
  radius: number,
  width: number,
  sideSign: number,
  mats: ReturnType<typeof makeCommonMats>,
  treaded = false
) {
  const steerGroup = new THREE.Group();
  const spinGroup = new THREE.Group();

  const wheelGeo = new THREE.CylinderGeometry(radius, radius, width, treaded ? 10 : 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(wheelGeo, mats.tireMat);

  const rimGeo = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 8);
  rimGeo.rotateZ(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, mats.carbonMat);

  const spokeGeo = new THREE.BoxGeometry(width + 0.04, radius * 1.12, Math.max(0.055, radius * 0.14));
  const spoke1 = new THREE.Mesh(spokeGeo, mats.chromeMat);
  const spoke2 = new THREE.Mesh(spokeGeo, mats.chromeMat);
  spoke2.rotation.x = Math.PI / 2;

  spinGroup.add(tire, rim, spoke1, spoke2);

  if (treaded) {
    const lugCount = 8;
    const lugGeo = new THREE.BoxGeometry(width * 0.9, radius * 0.16, radius * 0.2);
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, mats.tireMat);
      lug.position.set(0, Math.cos(a) * radius * 0.98, Math.sin(a) * radius * 0.98);
      lug.rotation.x = -a;
      spinGroup.add(lug);
    }
  } else {
    const discGeo = new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, 0.08, 8);
    discGeo.rotateZ(Math.PI / 2);
    spinGroup.add(new THREE.Mesh(discGeo, mats.discMat));
  }

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, radius * 0.44, radius * 0.34),
    mats.caliperMat
  );
  caliper.position.set(sideSign * 0.04, 0.06, -radius * 0.42);
  steerGroup.add(spinGroup, caliper);
  return { steerGroup, spinGroup };
}

function addNitroPair(
  parent: THREE.Object3D,
  mats: ReturnType<typeof makeCommonMats>,
  xOffset: number,
  y: number,
  z: number,
  radius = 0.16,
  length = 1.05
): THREE.Mesh[] {
  const flameGeo = new THREE.ConeGeometry(radius, length, 10);
  flameGeo.rotateX(-Math.PI / 2);
  const fL = new THREE.Mesh(flameGeo, mats.nitroMat);
  fL.position.set(-xOffset, y, z);
  fL.visible = false;
  const fR = new THREE.Mesh(flameGeo, mats.nitroMat);
  fR.position.set(xOffset, y, z);
  fR.visible = false;
  parent.add(fL, fR);
  return [fL, fR];
}

export function createRaceCarMesh(
  bodyHex: number,
  accentHex: number,
  nameplate?: { text: string; css: string },
  vehicleType: VehicleTypeId = 'supercar'
): CarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const mats = makeCommonMats(bodyHex, accentHex);
  let wheels: THREE.Object3D[] = [];
  let frontLeftPivot = new THREE.Group();
  let frontRightPivot = new THREE.Group();
  let nitroFlames: THREE.Mesh[] = [];
  const thrusters: THREE.Mesh[] = [];

  if (vehicleType === 'flying') {
    // === SKY HOVER JET / FLYING CAR ===
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 4.35), mats.paintMat);
    hull.position.set(0, 0.72, 0);
    hull.castShadow = true;
    bodyPivot.add(hull);

    // Tapered jet nosecone
    const noseGeo = new THREE.ConeGeometry(0.95, 1.6, 4);
    noseGeo.rotateY(Math.PI / 4);
    noseGeo.rotateX(Math.PI / 2);
    const nose = new THREE.Mesh(noseGeo, mats.paintMat);
    nose.scale.set(1.3, 0.42, 1.0);
    nose.position.set(0, 0.68, 2.75);
    bodyPivot.add(nose);

    // Glowing panoramic bubble canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.86, 18, 12), mats.glassMat);
    canopy.scale.set(0.96, 0.56, 1.65);
    canopy.position.set(0, 1.02, 0.12);
    bodyPivot.add(canopy);

    // Swept aerodynamic gull wings
    const wingGeo = new THREE.BoxGeometry(2.15, 0.1, 1.55);
    const wL = new THREE.Mesh(wingGeo, mats.carbonMat);
    wL.position.set(-1.75, 0.66, -0.35);
    wL.rotation.set(0.05, 0.28, -0.14);
    const wR = new THREE.Mesh(wingGeo, mats.carbonMat);
    wR.position.set(1.75, 0.66, -0.35);
    wR.rotation.set(0.05, -0.28, 0.14);
    bodyPivot.add(wL, wR);

    // Glowing wingtip accent fins
    const finGeo = new THREE.BoxGeometry(0.12, 0.72, 0.92);
    const finL = new THREE.Mesh(finGeo, mats.accentMat);
    finL.position.set(-2.72, 0.94, -0.68);
    finL.rotation.z = 0.24;
    const finR = new THREE.Mesh(finGeo, mats.accentMat);
    finR.position.set(2.72, 0.94, -0.68);
    finR.rotation.z = -0.24;
    bodyPivot.add(finL, finR);

    // Twin vertical tail stabilizers
    const tailGeo = new THREE.BoxGeometry(0.1, 0.78, 1.15);
    const tL = new THREE.Mesh(tailGeo, mats.paintMat);
    tL.position.set(-0.72, 1.24, -1.85);
    tL.rotation.z = 0.28;
    const tR = new THREE.Mesh(tailGeo, mats.paintMat);
    tR.position.set(0.72, 1.24, -1.85);
    tR.rotation.z = -0.28;
    bodyPivot.add(tL, tR);

    // Rear turbine nozzles + LED tail bar
    const nozGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.55, 16);
    nozGeo.rotateX(Math.PI / 2);
    const nL = new THREE.Mesh(nozGeo, mats.chromeMat);
    nL.position.set(-0.55, 0.68, -2.28);
    const nR = new THREE.Mesh(nozGeo, mats.chromeMat);
    nR.position.set(0.55, 0.68, -2.28);
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.08), mats.tailGlow);
    tailBar.position.set(0, 0.85, -2.2);
    const hlBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), mats.drlMat);
    hlBar.position.set(0, 0.62, 2.2);
    bodyPivot.add(nL, nR, tailBar, hlBar);

    // Four glowing vertical anti-gravity hover thruster rings
    const ringGeo = new THREE.TorusGeometry(0.42, 0.08, 8, 18);
    ringGeo.rotateX(Math.PI / 2);
    const discGeo = new THREE.CircleGeometry(0.36, 16);
    discGeo.rotateX(Math.PI / 2);
    const podPositions = [
      [-1.12, 0.38, 1.25],
      [1.12, 0.38, 1.25],
      [-1.25, 0.38, -1.15],
      [1.25, 0.38, -1.15],
    ];
    for (const [px, py, pz] of podPositions) {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.28, 14), mats.carbonMat);
      housing.position.set(px, py + 0.12, pz);
      const ring = new THREE.Mesh(ringGeo, mats.accentMat);
      ring.position.set(px, py, pz);
      const glow = new THREE.Mesh(discGeo, mats.hoverGlowMat);
      glow.position.set(px, py - 0.03, pz);
      bodyPivot.add(housing, ring, glow);
      thrusters.push(glow);
    }

    nitroFlames = addNitroPair(bodyPivot, mats, 0.55, 0.68, -3.05, 0.28, 1.65);
  } else if (vehicleType === 'monster') {
    // === MONSTER TRUCK ===
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 3.8), mats.carbonMat);
    chassis.position.set(0, 1.18, 0);
    bodyPivot.add(chassis);

    // Heavy lifted pickup body
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 4.15), mats.paintMat);
    body.position.set(0, 1.72, 0);
    body.castShadow = true;
    bodyPivot.add(body);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.74, 1.9), mats.paintMat);
    cab.position.set(0, 2.38, 0.12);
    cab.castShadow = true;
    bodyPivot.add(cab);

    // Windshield & side glass
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.52, 1.76), mats.glassMat);
    glass.position.set(0, 2.4, 0.14);
    bodyPivot.add(glass);

    // Roof LED light bar
    const barFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.22), mats.carbonMat);
    barFrame.position.set(0, 2.82, 0.78);
    const barLed = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 0.08), mats.headMat);
    barLed.position.set(0, 2.82, 0.89);
    bodyPivot.add(barFrame, barLed);

    // Rear bed roll bar + chrome stacks
    const rollBar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.14), mats.chromeMat);
    rollBar.position.set(0, 2.55, -0.92);
    const stackGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.1, 10);
    const sL = new THREE.Mesh(stackGeo, mats.chromeMat);
    sL.position.set(-0.78, 2.28, -0.98);
    const sR = new THREE.Mesh(stackGeo, mats.chromeMat);
    sR.position.set(0.78, 2.28, -0.98);
    bodyPivot.add(rollBar, sL, sR);

    // Front bull bar + stripe + headlights/tail bar
    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.44, 0.24), mats.chromeMat);
    bullBar.position.set(0, 1.56, 2.2);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 4.18), mats.accentMat);
    stripe.position.set(0, 2.1, 0);
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.1), mats.headMat);
    hlL.position.set(-0.72, 1.76, 2.09);
    const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.1), mats.headMat);
    hlR.position.set(0.72, 1.76, 2.09);
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.1), mats.tailGlow);
    tailBar.position.set(0, 1.76, -2.09);
    bodyPivot.add(bullBar, stripe, hlL, hlR, tailBar);

    // Tall suspension coil struts connecting body to axles
    const strutGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.92, 8);
    for (const [sx, sz] of [[-0.95, 1.38], [0.95, 1.38], [-0.95, -1.38], [0.95, -1.38]]) {
      const strut = new THREE.Mesh(strutGeo, mats.accentMat);
      strut.position.set(sx, 0.96, sz);
      bodyPivot.add(strut);
    }

    nitroFlames = addNitroPair(bodyPivot, mats, 0.78, 2.88, -1.3, 0.22, 1.25);

    const wFL = makeWheelAssembly(0.72, 0.62, -1, mats, true);
    wFL.steerGroup.position.set(-1.38, 0.72, 1.38);
    const wFR = makeWheelAssembly(0.72, 0.62, 1, mats, true);
    wFR.steerGroup.position.set(1.38, 0.72, 1.38);
    const wRL = makeWheelAssembly(0.72, 0.62, -1, mats, true);
    wRL.steerGroup.position.set(-1.38, 0.72, -1.38);
    const wRR = makeWheelAssembly(0.72, 0.62, 1, mats, true);
    wRR.steerGroup.position.set(1.38, 0.72, -1.38);
    frontLeftPivot = wFL.steerGroup;
    frontRightPivot = wFR.steerGroup;
    wheels = [wFL.spinGroup, wFR.spinGroup, wRL.spinGroup, wRR.spinGroup];
    group.add(wFL.steerGroup, wFR.steerGroup, wRL.steerGroup, wRR.steerGroup);
  } else if (vehicleType === 'f1') {
    // === FORMULA GP OPEN-WHEEL RACER ===
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 4.2), mats.carbonMat);
    floor.position.set(0, 0.2, -0.15);
    bodyPivot.add(floor);

    // Narrow sculpted monocoque + nosecone
    const mono = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 3.1), mats.paintMat);
    mono.position.set(0, 0.44, -0.2);
    mono.castShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 1.6), mats.paintMat);
    nose.position.set(0, 0.36, 1.8);
    nose.rotation.x = 0.08;
    bodyPivot.add(mono, nose);

    // Wide sculpted sidepods
    const podGeo = new THREE.BoxGeometry(0.56, 0.34, 1.9);
    const pL = new THREE.Mesh(podGeo, mats.paintMat);
    pL.position.set(-0.7, 0.4, -0.25);
    const pR = new THREE.Mesh(podGeo, mats.paintMat);
    pR.position.set(0.7, 0.4, -0.25);
    bodyPivot.add(pL, pR);

    // Airbox & halo cockpit
    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 1.05), mats.accentMat);
    airbox.position.set(0, 0.82, -0.78);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 16, Math.PI), mats.carbonMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.72, 0.18);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), mats.accentMat);
    helmet.position.set(0, 0.72, -0.05);
    bodyPivot.add(airbox, halo, helmet);

    // Wide front wing & towering rear wing
    const fWing = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.07, 0.48), mats.accentMat);
    fWing.position.set(0, 0.2, 2.38);
    const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.08, 0.52), mats.paintMat);
    rWing.position.set(0, 1.15, -2.08);
    const rPylon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.3), mats.carbonMat);
    rPylon.position.set(0, 0.82, -2.02);
    const rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.08), mats.tailGlow);
    rainLight.position.set(0, 0.36, -2.26);
    bodyPivot.add(fWing, rWing, rPylon, rainLight);

    nitroFlames = addNitroPair(bodyPivot, mats, 0.18, 0.36, -2.75, 0.16, 1.2);

    const wFL = makeWheelAssembly(0.36, 0.34, -1, mats);
    wFL.steerGroup.position.set(-1.12, 0.36, 1.56);
    const wFR = makeWheelAssembly(0.36, 0.34, 1, mats);
    wFR.steerGroup.position.set(1.12, 0.36, 1.56);
    const wRL = makeWheelAssembly(0.4, 0.48, -1, mats);
    wRL.steerGroup.position.set(-1.16, 0.4, -1.42);
    const wRR = makeWheelAssembly(0.4, 0.48, 1, mats);
    wRR.steerGroup.position.set(1.16, 0.4, -1.42);
    frontLeftPivot = wFL.steerGroup;
    frontRightPivot = wFR.steerGroup;
    wheels = [wFL.spinGroup, wFR.spinGroup, wRL.spinGroup, wRR.spinGroup];
    group.add(wFL.steerGroup, wFR.steerGroup, wRL.steerGroup, wRR.steerGroup);
  } else if (vehicleType === 'cyber') {
    // === CYBER PICKUP (Sharp Angular Armored Wedge) ===
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.72, 4.78), mats.steelMat);
    lower.position.set(0, 0.88, 0);
    lower.castShadow = true;
    bodyPivot.add(lower);

    // Triangular armored wedge roofline
    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(-2.38, 0.36);
    wedgeShape.lineTo(0.45, 1.06);
    wedgeShape.lineTo(2.38, 0.34);
    wedgeShape.closePath();
    const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
      depth: 2.04,
      bevelEnabled: false,
    });
    wedgeGeo.rotateY(Math.PI / 2);
    wedgeGeo.translate(-1.02, 0.88, 0);
    const wedge = new THREE.Mesh(wedgeGeo, mats.steelMat);
    wedge.castShadow = true;
    bodyPivot.add(wedge);

    // Tinted angular glass strip
    const roofGlass = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 1.65), mats.glassMat);
    roofGlass.position.set(0, 1.6, 0.92);
    roofGlass.rotation.x = 0.32;
    bodyPivot.add(roofGlass);

    // Signature full-width cyan front blade & red rear LED bar
    const frontBlade = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 0.1), mats.drlMat);
    frontBlade.position.set(0, 1.12, 2.41);
    const rearBlade = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.1), mats.tailGlow);
    rearBlade.position.set(0, 1.16, -2.41);
    const trimAccent = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.12, 4.5), mats.accentMat);
    trimAccent.position.set(0, 0.52, 0);
    bodyPivot.add(frontBlade, rearBlade, trimAccent);

    nitroFlames = addNitroPair(bodyPivot, mats, 0.52, 0.55, -2.95, 0.24, 1.45);

    const wFL = makeWheelAssembly(0.5, 0.38, -1, mats, true);
    wFL.steerGroup.position.set(-1.12, 0.5, 1.5);
    const wFR = makeWheelAssembly(0.5, 0.38, 1, mats, true);
    wFR.steerGroup.position.set(1.12, 0.5, 1.5);
    const wRL = makeWheelAssembly(0.5, 0.38, -1, mats, true);
    wRL.steerGroup.position.set(-1.12, 0.5, -1.46);
    const wRR = makeWheelAssembly(0.5, 0.38, 1, mats, true);
    wRR.steerGroup.position.set(1.12, 0.5, -1.46);
    frontLeftPivot = wFL.steerGroup;
    frontRightPivot = wFR.steerGroup;
    wheels = [wFL.spinGroup, wFR.spinGroup, wRL.spinGroup, wRR.spinGroup];
    group.add(wFL.steerGroup, wFR.steerGroup, wRL.steerGroup, wRR.steerGroup);
  } else if (vehicleType === 'buggy') {
    // === DUNE BUGGY ===
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.42, 3.65), mats.paintMat);
    tub.position.set(0, 0.68, 0);
    tub.castShadow = true;
    bodyPivot.add(tub);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 1.3), mats.accentMat);
    hood.position.set(0, 0.86, 1.15);
    hood.rotation.x = 0.22;
    bodyPivot.add(hood);

    // Tubular exposed roll cage
    const barGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.45, 8);
    const bFL = new THREE.Mesh(barGeo, mats.chromeMat);
    bFL.position.set(-0.62, 1.25, 0.45);
    bFL.rotation.x = -0.35;
    const bFR = new THREE.Mesh(barGeo, mats.chromeMat);
    bFR.position.set(0.62, 1.25, 0.45);
    bFR.rotation.x = -0.35;
    const bRL = new THREE.Mesh(barGeo, mats.chromeMat);
    bRL.position.set(-0.62, 1.25, -0.85);
    bRL.rotation.x = 0.35;
    const bRR = new THREE.Mesh(barGeo, mats.chromeMat);
    bRR.position.set(0.62, 1.25, -0.85);
    bRR.rotation.x = 0.35;
    const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 1.28), mats.carbonMat);
    roofPlate.position.set(0, 1.82, -0.2);
    bodyPivot.add(bFL, bFR, bRL, bRR, roofPlate);

    // Dual rally roof headlights + rear engine block
    const lampL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), mats.headMat);
    lampL.rotation.x = Math.PI / 2;
    lampL.position.set(-0.34, 1.92, 0.44);
    const lampR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), mats.headMat);
    lampR.rotation.x = Math.PI / 2;
    lampR.position.set(0.34, 1.92, 0.44);
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.48, 0.85), mats.chromeMat);
    engine.position.set(0, 1.0, -1.45);
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.08), mats.tailGlow);
    tailBar.position.set(0, 0.82, -1.86);
    bodyPivot.add(lampL, lampR, engine, tailBar);

    nitroFlames = addNitroPair(bodyPivot, mats, 0.34, 0.92, -2.4, 0.18, 1.15);

    const wFL = makeWheelAssembly(0.42, 0.32, -1, mats, true);
    wFL.steerGroup.position.set(-1.05, 0.42, 1.38);
    const wFR = makeWheelAssembly(0.42, 0.32, 1, mats, true);
    wFR.steerGroup.position.set(1.05, 0.42, 1.38);
    const wRL = makeWheelAssembly(0.54, 0.48, -1, mats, true);
    wRL.steerGroup.position.set(-1.12, 0.54, -1.28);
    const wRR = makeWheelAssembly(0.54, 0.48, 1, mats, true);
    wRR.steerGroup.position.set(1.12, 0.54, -1.28);
    frontLeftPivot = wFL.steerGroup;
    frontRightPivot = wFR.steerGroup;
    wheels = [wFL.spinGroup, wFR.spinGroup, wRL.spinGroup, wRR.spinGroup];
    group.add(wFL.steerGroup, wFR.steerGroup, wRL.steerGroup, wRR.steerGroup);
  } else if (vehicleType === 'hyperbike') {
    // === NEON MOTO (Lightweight futuristic bike) ===
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.52, 2.55), mats.paintMat);
    spine.position.set(0, 0.82, -0.05);
    spine.castShadow = true;
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 1.05), mats.paintMat);
    fairing.position.set(0, 0.96, 1.15);
    fairing.rotation.x = 0.34;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.72), mats.glassMat);
    visor.position.set(0, 1.24, 0.95);
    visor.rotation.x = 0.48;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 1.15), mats.carbonMat);
    seat.position.set(0, 1.04, -0.52);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.72), mats.paintMat);
    tail.position.set(0, 1.14, -1.25);
    tail.rotation.x = -0.22;
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), mats.headMat);
    hl.position.set(0, 0.94, 1.66);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.08), mats.tailGlow);
    tl.position.set(0, 1.2, -1.62);
    const stripGeo = new THREE.BoxGeometry(0.78, 0.08, 1.85);
    const strip = new THREE.Mesh(stripGeo, mats.accentMat);
    strip.position.set(0, 0.78, 0.05);
    bodyPivot.add(spine, fairing, visor, seat, tail, hl, tl, strip);

    nitroFlames = addNitroPair(bodyPivot, mats, 0.24, 0.8, -1.9, 0.14, 1.05);

    const wF = makeWheelAssembly(0.48, 0.28, -1, mats);
    wF.steerGroup.position.set(0, 0.48, 1.38);
    const wR = makeWheelAssembly(0.5, 0.38, 1, mats);
    wR.steerGroup.position.set(0, 0.5, -1.32);
    const glowRingGeo = new THREE.TorusGeometry(0.36, 0.045, 6, 14);
    glowRingGeo.rotateY(Math.PI / 2);
    const rF = new THREE.Mesh(glowRingGeo, mats.hoverGlowMat);
    const rR = new THREE.Mesh(glowRingGeo, mats.hoverGlowMat);
    wF.spinGroup.add(rF);
    wR.spinGroup.add(rR);
    frontLeftPivot = wF.steerGroup;
    frontRightPivot = new THREE.Group();
    wheels = [wF.spinGroup, wR.spinGroup];
    group.add(wF.steerGroup, wR.steerGroup);
  } else if (vehicleType === 'muscle') {
    // === MUSCLE V8 (Classic wide-body + chrome supercharger blower) ===
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.22, 4.66), mats.carbonMat);
    chassis.position.set(0, 0.36, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.52, 4.46), mats.paintMat);
    body.position.set(0, 0.68, -0.02);
    body.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.44, 1.72), mats.glassMat);
    cabin.position.set(0, 1.08, -0.18);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 1.35), mats.paintMat);
    roof.position.set(0, 1.31, -0.2);
    // Chrome hood blower intake
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.72), mats.chromeMat);
    blower.position.set(0, 1.08, 1.24);
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.18), mats.tailGlow);
    scoop.position.set(0, 1.18, 1.6);
    // Dual racing stripes
    const sGeo = new THREE.BoxGeometry(0.24, 0.03, 4.42);
    const sL = new THREE.Mesh(sGeo, mats.accentMat);
    sL.position.set(-0.22, 0.95, -0.02);
    const sR = new THREE.Mesh(sGeo, mats.accentMat);
    sR.position.set(0.22, 0.95, -0.02);
    // Rear ducktail lip & lights
    const lip = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.18, 0.26), mats.carbonMat);
    lip.position.set(0, 0.98, -2.22);
    const hlGeo = new THREE.BoxGeometry(0.36, 0.18, 0.08);
    const hlL = new THREE.Mesh(hlGeo, mats.headMat);
    hlL.position.set(-0.72, 0.68, 2.22);
    const hlR = new THREE.Mesh(hlGeo, mats.headMat);
    hlR.position.set(0.72, 0.68, 2.22);
    const tlGeo = new THREE.BoxGeometry(0.68, 0.14, 0.08);
    const tlL = new THREE.Mesh(tlGeo, mats.tailGlow);
    tlL.position.set(-0.62, 0.72, -2.26);
    const tlR = new THREE.Mesh(tlGeo, mats.tailGlow);
    tlR.position.set(0.62, 0.72, -2.26);
    bodyPivot.add(chassis, body, cabin, roof, blower, scoop, sL, sR, lip, hlL, hlR, tlL, tlR);

    nitroFlames = addNitroPair(bodyPivot, mats, 0.44, 0.44, -2.8, 0.18, 1.15);

    const wFL = makeWheelAssembly(0.41, 0.3, -1, mats);
    wFL.steerGroup.position.set(-1.08, 0.41, 1.44);
    const wFR = makeWheelAssembly(0.41, 0.3, 1, mats);
    wFR.steerGroup.position.set(1.08, 0.41, 1.44);
    const wRL = makeWheelAssembly(0.46, 0.42, -1, mats);
    wRL.steerGroup.position.set(-1.12, 0.46, -1.42);
    const wRR = makeWheelAssembly(0.46, 0.42, 1, mats);
    wRR.steerGroup.position.set(1.12, 0.46, -1.42);
    frontLeftPivot = wFL.steerGroup;
    frontRightPivot = wFR.steerGroup;
    wheels = [wFL.spinGroup, wFR.spinGroup, wRL.spinGroup, wRR.spinGroup];
    group.add(wFL.steerGroup, wFR.steerGroup, wRL.steerGroup, wRR.steerGroup);
  } else if (vehicleType === 'rally') {
    // === RALLY WRC (Wide hatch, roof scoop, quad fog lights, high wing) ===
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.56, 4.18), mats.paintMat);
    body.position.set(0, 0.68, 0);
    body.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 2.15), mats.glassMat);
    cabin.position.set(0, 1.16, -0.18);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.1, 1.98), mats.paintMat);
    roof.position.set(0, 1.43, -0.18);
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.54), mats.carbonMat);
    scoop.position.set(0, 1.54, 0.36);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.1, 0.48), mats.accentMat);
    wing.position.set(0, 1.52, -1.96);
    const endGeo = new THREE.BoxGeometry(0.08, 0.46, 0.54);
    const eL = new THREE.Mesh(endGeo, mats.carbonMat);
    eL.position.set(-1.02, 1.38, -1.96);
    const eR = new THREE.Mesh(endGeo, mats.carbonMat);
    eR.position.set(1.02, 1.38, -1.96);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 0.08), mats.tailGlow);
    bar.position.set(0, 0.78, -2.11);
    const podGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.12, 8);
    podGeo.rotateX(Math.PI / 2);
    for (const px of [-0.52, -0.18, 0.18, 0.52]) {
      const lamp = new THREE.Mesh(podGeo, mats.headMat);
      lamp.position.set(px, 0.72, 2.13);
      bodyPivot.add(lamp);
    }
    bodyPivot.add(body, cabin, roof, scoop, wing, eL, eR, bar);

    nitroFlames = addNitroPair(bodyPivot, mats, 0.34, 0.44, -2.62, 0.16, 1.0);

    const wFL = makeWheelAssembly(0.43, 0.34, -1, mats, true);
    wFL.steerGroup.position.set(-1.08, 0.43, 1.36);
    const wFR = makeWheelAssembly(0.43, 0.34, 1, mats, true);
    wFR.steerGroup.position.set(1.08, 0.43, 1.36);
    const wRL = makeWheelAssembly(0.43, 0.34, -1, mats, true);
    wRL.steerGroup.position.set(-1.08, 0.43, -1.36);
    const wRR = makeWheelAssembly(0.43, 0.34, 1, mats, true);
    wRR.steerGroup.position.set(1.08, 0.43, -1.36);
    frontLeftPivot = wFL.steerGroup;
    frontRightPivot = wFR.steerGroup;
    wheels = [wFL.spinGroup, wFR.spinGroup, wRL.spinGroup, wRR.spinGroup];
    group.add(wFL.steerGroup, wFR.steerGroup, wRL.steerGroup, wRR.steerGroup);
  } else if (vehicleType === 'spacepod') {
    // === STAR JET (Twin-prong hovering sci-fi pod racer) ===
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.44, 3.6), mats.paintMat);
    core.position.set(0, 0.76, -0.35);
    core.castShadow = true;
    const prongGeo = new THREE.BoxGeometry(0.42, 0.3, 2.55);
    const prL = new THREE.Mesh(prongGeo, mats.paintMat);
    prL.position.set(-0.78, 0.72, 1.75);
    const prR = new THREE.Mesh(prongGeo, mats.paintMat);
    prR.position.set(0.78, 0.72, 1.75);
    const tipGeo = new THREE.BoxGeometry(0.28, 0.14, 0.6);
    const tL = new THREE.Mesh(tipGeo, mats.hoverGlowMat);
    tL.position.set(-0.78, 0.72, 3.05);
    const tR = new THREE.Mesh(tipGeo, mats.hoverGlowMat);
    tR.position.set(0.78, 0.72, 3.05);
    const wingGeo = new THREE.BoxGeometry(1.9, 0.1, 1.45);
    const wL = new THREE.Mesh(wingGeo, mats.accentMat);
    wL.position.set(-1.35, 0.7, -0.95);
    wL.rotation.z = 0.22;
    const wR = new THREE.Mesh(wingGeo, mats.accentMat);
    wR.position.set(1.35, 0.7, -0.95);
    wR.rotation.z = -0.22;
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.78, 12, 8), mats.glassMat);
    canopy.scale.set(0.95, 0.54, 1.55);
    canopy.position.set(0, 1.04, 0.12);
    const ringGeo = new THREE.CylinderGeometry(0.46, 0.36, 0.16, 10);
    for (const [tx, tz] of [
      [-0.78, 1.6],
      [0.78, 1.6],
      [0, -1.6],
    ]) {
      const th = new THREE.Mesh(ringGeo, mats.hoverGlowMat);
      th.position.set(tx, 0.38, tz);
      thrusters.push(th);
      bodyPivot.add(th);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.12), mats.tailGlow);
    tail.position.set(0, 0.76, -2.18);
    bodyPivot.add(core, prL, prR, tL, tR, wL, wR, canopy, tail);

    nitroFlames = addNitroPair(bodyPivot, mats, 0.42, 0.74, -2.8, 0.2, 1.35);
  } else {
    // === SUPERCAR GT (Default) ===
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.2, 4.52), mats.carbonMat);
    chassis.position.set(0, 0.32, 0);
    chassis.castShadow = true;
    bodyPivot.add(chassis);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.07, 0.62), mats.accentMat);
    splitter.position.set(0, 0.24, 2.16);
    bodyPivot.add(splitter);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.42, 4.02), mats.paintMat);
    body.position.set(0, 0.58, -0.05);
    body.castShadow = true;
    bodyPivot.add(body);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 1.24), mats.paintMat);
    nose.position.set(0, 0.49, 1.84);
    nose.rotation.x = 0.16;
    nose.castShadow = true;
    bodyPivot.add(nose);

    const fenderGeo = new THREE.BoxGeometry(0.32, 0.32, 1.18);
    const fFL = new THREE.Mesh(fenderGeo, mats.paintMat);
    fFL.position.set(-0.92, 0.64, 1.32);
    const fFR = new THREE.Mesh(fenderGeo, mats.paintMat);
    fFR.position.set(0.92, 0.64, 1.32);
    const fRL = new THREE.Mesh(fenderGeo, mats.paintMat);
    fRL.position.set(-0.96, 0.68, -1.32);
    const fRR = new THREE.Mesh(fenderGeo, mats.paintMat);
    fRR.position.set(0.96, 0.68, -1.32);
    bodyPivot.add(fFL, fFR, fRL, fRR);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 3.88), mats.accentMat);
    stripe.position.set(0, 0.8, 0.04);
    bodyPivot.add(stripe);

    const canopyBase = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.34, 1.75), mats.glassMat);
    canopyBase.position.set(0, 0.94, -0.08);
    canopyBase.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.72), mats.glassMat);
    windshield.position.set(0, 0.92, 0.92);
    windshield.rotation.x = 0.52;
    bodyPivot.add(canopyBase, windshield);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.07, 0.5), mats.paintMat);
    wing.position.set(0, 1.24, -1.96);
    wing.castShadow = true;
    const pylonGeo = new THREE.BoxGeometry(0.07, 0.48, 0.24);
    const pL = new THREE.Mesh(pylonGeo, mats.carbonMat);
    pL.position.set(-0.56, 1.0, -1.9);
    const pR = new THREE.Mesh(pylonGeo, mats.carbonMat);
    pR.position.set(0.56, 1.0, -1.9);
    bodyPivot.add(wing, pL, pR);

    const hlGeo = new THREE.BoxGeometry(0.4, 0.09, 0.08);
    const hlL = new THREE.Mesh(hlGeo, mats.headMat);
    hlL.position.set(-0.68, 0.56, 2.08);
    const hlR = new THREE.Mesh(hlGeo, mats.headMat);
    hlR.position.set(0.68, 0.56, 2.08);
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.11, 0.08), mats.tailGlow);
    tailBar.position.set(0, 0.66, -2.08);
    bodyPivot.add(hlL, hlR, tailBar);

    nitroFlames = addNitroPair(bodyPivot, mats, 0.36, 0.38, -2.74, 0.16, 1.05);

    const wFL = makeWheelAssembly(0.39, 0.3, -1, mats);
    wFL.steerGroup.position.set(-1.05, 0.39, 1.38);
    const wFR = makeWheelAssembly(0.39, 0.3, 1, mats);
    wFR.steerGroup.position.set(1.05, 0.39, 1.38);
    const wRL = makeWheelAssembly(0.39, 0.3, -1, mats);
    wRL.steerGroup.position.set(-1.06, 0.39, -1.35);
    const wRR = makeWheelAssembly(0.39, 0.3, 1, mats);
    wRR.steerGroup.position.set(1.06, 0.39, -1.35);
    frontLeftPivot = wFL.steerGroup;
    frontRightPivot = wFR.steerGroup;
    wheels = [wFL.spinGroup, wFR.spinGroup, wRL.spinGroup, wRR.spinGroup];
    group.add(wFL.steerGroup, wFR.steerGroup, wRL.steerGroup, wRR.steerGroup);
  }

  if (nameplate) {
    const sprite = makeNameplateSprite(nameplate.text, nameplate.css);
    if (vehicleType === 'monster') sprite.position.y += 1.25;
    if (vehicleType === 'flying' || vehicleType === 'spacepod') sprite.position.y += 0.95;
    if (vehicleType === 'hyperbike') sprite.position.y += 0.35;
    group.add(sprite);
  }

  return {
    group,
    bodyPivot,
    wheels,
    frontLeftPivot,
    frontRightPivot,
    tailGlow: mats.tailGlow,
    nitroFlames,
    thrusters,
    vehicleType,
  };
}

export function disposeObject3D(obj: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
      seenGeo.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        if (!seenMat.has(m)) {
          seenMat.add(m);
          m.dispose();
        }
      }
    }
  });
}
