import * as THREE from 'three';
import { getSharedCashBundleMaterials } from './cashVisuals.js';
import { drawTintedUELogo, onUELogoReady } from './ueLogo.js';

/**
 * Authentische Kollektionen angelehnt an den offiziellen ueclothing.de-Store!
 */
export const UE_MERCH_DROPS = [
  {
    id: '868-black',
    base: '#18181b',
    ink: '#f8fafc',
    accent: '#d4a843',
    backText: '86830',
    subText: 'UE CLOTHING',
    isHoodie: true,
    pants: '#1c1917',
  },
  {
    id: '19deg-marine',
    base: '#1e3557',
    ink: '#f5f0e6',
    accent: '#93c5fd',
    backText: '19 DEGREES',
    subText: 'SEASON DROP',
    isHoodie: true,
    pants: '#1e293b',
  },
  {
    id: '19deg-forest',
    base: '#1c4532',
    ink: '#f7f3e8',
    accent: '#d4a843',
    backText: '19 DEGREES',
    subText: 'FOREST ED.',
    isHoodie: false,
    pants: '#1c1917',
  },
  {
    id: 'uenlimited-blue',
    base: '#4b6b88',
    ink: '#f8fafc',
    accent: '#cbd5e1',
    backText: 'UENLIMITED',
    subText: 'SEASON 09',
    isHoodie: true,
    pants: '#1e293b',
  },
  {
    id: 'ue-racing',
    base: '#eab308',
    ink: '#18181b',
    accent: '#dc2626',
    backText: 'UE RACING',
    subText: 'TEAM 868',
    isHoodie: false,
    stripe: '#18181b',
    pants: '#18181b',
  },
  {
    id: 'mother-earth',
    base: '#b87d84',
    ink: '#fdf8f6',
    accent: '#fde68a',
    backText: 'MOTHER EARTH',
    subText: 'UE CLOTHING',
    isHoodie: true,
    pants: '#292524',
  },
  {
    id: 'write-future',
    base: '#2d3138',
    ink: '#f5f0e6',
    accent: '#d4a843',
    backText: 'WRITE FUTURE',
    subText: 'COLLECTIVE',
    isHoodie: true,
    pants: '#171717',
  },
  {
    id: 'uetopia-cream',
    base: '#ebe3d2',
    ink: '#18181b',
    accent: '#14422f',
    backText: 'UETOPIA',
    subText: 'SEASON 08',
    isHoodie: false,
    pants: '#27272a',
  },
  {
    id: 'sunset-spezi',
    base: '#1c1330',
    ink: '#fef08a',
    accent: '#f97316',
    backText: 'GÖTTERTRUNK',
    subText: '868 EDITION',
    isHoodie: true,
    sunsetStripe: true,
    pants: '#18181b',
  },
];

// =========================================================================
// GETEILTE GEOMETRIEN & MATERIAL-CACHES (spart > 1.000 GPU-Buffer & ~350 Materialien!)
// =========================================================================
const merchTextureCache = new Map();
const merchTorsoMatCache = new Map();
const standardMatCache = new Map();
let cachedCapFrontTexture = null;
let sharedGeos = null;
let sharedMats = null;

function getSharedStandardMat(color, roughness = 0.55) {
  const key = `${color}|${roughness}`;
  let mat = standardMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color, roughness });
    standardMatCache.set(key, mat);
  }
  return mat;
}

function getBlackUECapFrontTexture() {
  if (cachedCapFrontTexture) return cachedCapFrontTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.clearRect(0, 0, 256, 128);
    drawTintedUELogo(ctx, 128, 66, 178, 96, '#ffffff', 0.98);
    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  cachedCapFrontTexture = tex;
  return tex;
}

function getMerchTorsoTexture(drop) {
  const key = drop.id;
  if (merchTextureCache.has(key)) return merchTextureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.fillStyle = drop.base;
    ctx.fillRect(0, 0, 512, 256);

    if (drop.stripe) {
      ctx.fillStyle = drop.stripe;
      ctx.fillRect(0, 96, 512, 28);
      ctx.fillStyle = drop.accent;
      ctx.fillRect(0, 124, 512, 8);
    } else if (drop.sunsetStripe) {
      const cols = ['#fde047', '#f97316', '#e11d48', '#db2777', '#7e22ce'];
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, 90 + i * 10, 512, 10);
      });
    }

    drawTintedUELogo(ctx, 256, 102, 118, 66, drop.ink, 0.98);
    ctx.fillStyle = drop.accent;
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(drop.subText || 'UE CLOTHING', 256, 152);

    if (drop.isHoodie) {
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 3;
      ctx.strokeRect(198, 178, 116, 54);
      ctx.fillStyle = drop.ink;
      ctx.fillRect(242, 14, 4, 42);
      ctx.fillRect(266, 14, 4, 42);
    }

    for (const bx of [0, 512]) {
      drawTintedUELogo(ctx, bx, 86, 126, 70, drop.ink, 0.92);
      ctx.fillStyle = drop.ink;
      ctx.font = '900 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(drop.backText, bx, 142);
    }

    tex.needsUpdate = true;
  }

  tex.wrapS = THREE.RepeatWrapping;
  tex.offset.x = 0.5;
  render();
  onUELogoReady(render);
  merchTextureCache.set(key, tex);
  return tex;
}

function getMerchTorsoMaterial(drop) {
  let mat = merchTorsoMatCache.get(drop.id);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      map: getMerchTorsoTexture(drop),
      roughness: 0.52,
    });
    merchTorsoMatCache.set(drop.id, mat);
  }
  return mat;
}

function getSharedGeos() {
  if (sharedGeos) return sharedGeos;
  sharedGeos = {
    pelvis: new THREE.CylinderGeometry(0.185, 0.175, 0.19, 14),
    torso: new THREE.CylinderGeometry(0.225, 0.195, 0.56, 18),
    shoulderCap: new THREE.SphereGeometry(0.098, 10, 8),
    collar: new THREE.TorusGeometry(0.092, 0.028, 6, 14),
    hood: new THREE.SphereGeometry(0.145, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    patch: new THREE.PlaneGeometry(0.22, 0.13),
    patchBg: new THREE.BoxGeometry(0.25, 0.16, 0.02),
    hiVis: new THREE.CylinderGeometry(0.23, 0.21, 0.13, 14),
    neck: new THREE.CylinderGeometry(0.064, 0.074, 0.11, 10),
    helmet: new THREE.SphereGeometry(0.23, 14, 12),
    visor: new THREE.SphereGeometry(
      0.2,
      14,
      10,
      -Math.PI * 0.35,
      Math.PI * 0.7,
      Math.PI * 0.28,
      Math.PI * 0.42,
    ),
    head: new THREE.SphereGeometry(0.18, 14, 12),
    eyeWhite: new THREE.SphereGeometry(0.026, 8, 6),
    pupil: new THREE.SphereGeometry(0.015, 6, 6),
    nose: new THREE.SphereGeometry(0.022, 6, 6),
    capDome: new THREE.SphereGeometry(0.186, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
    policeBrim: new THREE.CylinderGeometry(0.185, 0.185, 0.02, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
    ueVisor: new THREE.CylinderGeometry(0.18, 0.182, 0.018, 14, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
    topBtn: new THREE.SphereGeometry(0.02, 6, 6),
    capLogo: new THREE.PlaneGeometry(0.135, 0.075),
    backHair: new THREE.SphereGeometry(0.183, 12, 8, Math.PI * 1.05, Math.PI * 0.9, Math.PI * 0.35, Math.PI * 0.38),
    hair: new THREE.SphereGeometry(0.188, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hipJoint: new THREE.SphereGeometry(0.08, 10, 8),
    thigh: new THREE.CapsuleGeometry(0.078, 0.25, 6, 10),
    kneeJoint: new THREE.SphereGeometry(0.074, 10, 8),
    shin: new THREE.CapsuleGeometry(0.068, 0.24, 6, 10),
    shoe: new THREE.CapsuleGeometry(0.066, 0.125, 6, 10),
    upperArm: new THREE.CapsuleGeometry(0.06, 0.18, 5, 10),
    elbowJoint: new THREE.SphereGeometry(0.055, 8, 6),
    forearm: new THREE.CapsuleGeometry(0.052, 0.17, 5, 10),
    hand: new THREE.SphereGeometry(0.054, 8, 6),
    bagBody: new THREE.BoxGeometry(0.3, 0.36, 0.15),
    bagCuff: new THREE.BoxGeometry(0.315, 0.055, 0.162),
    bagHandle: new THREE.TorusGeometry(0.074, 0.015, 5, 12, Math.PI),
    cashBundle: new THREE.BoxGeometry(0.26, 0.056, 0.145),
  };
  return sharedGeos;
}

function getSharedMats() {
  if (sharedMats) return sharedMats;
  sharedMats = {
    eyeWhite: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 }),
    pupil: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15 }),
    blackCap: new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.55 }),
    policeCap: new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.4 }),
    policeBrim: new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.3 }),
    hiVis: new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#eab308',
      emissiveIntensity: 0.75,
      roughness: 0.35,
    }),
    helmet: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.14, metalness: 0.25 }),
    visor: new THREE.MeshStandardMaterial({
      color: '#facc15',
      metalness: 0.92,
      roughness: 0.08,
      emissive: '#a16207',
      emissiveIntensity: 0.35,
    }),
    patchBg: new THREE.MeshStandardMaterial({ color: '#14422f', roughness: 0.4 }),
    capLogo: new THREE.MeshBasicMaterial({
      map: getBlackUECapFrontTexture(),
      transparent: true,
      depthWrite: false,
    }),
    astronautPatch: new THREE.MeshBasicMaterial({
      map: getBlackUECapFrontTexture(),
      transparent: true,
    }),
    bagWhite: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 }),
  };
  return sharedMats;
}

/**
 * Baut einen detaillierten 3D-Charakter mit geteilten Geometrien & Materialien:
 * - nahtlose Gelenkkugeln an Hüften, Knien & Ellbogen (KEINE Knie-Lücken!)
 * - hoch sitzendes schwarzes ue-Cap mit weißem ue-Logo (Augen 100 % frei!)
 * - authentisches ue-clothing-Streetwear-Merch (Einzelmaterial-Torso = 3× weniger Draw Calls!)
 */
export function buildStylizedCharacter({
  merchDrop = null,
  shirtColor = '#18181b',
  pantsColor = null,
  skinColor = '#f1c27d',
  shoeColor = '#f8fafc',
  hairColor = '#1e293b',
  wearUECap = true,
  isAstronaut = false,
  isPolice = false,
  hasBag = false,
  allowDynamicBag = false,
  bagColor = '#d4a843',
  carryCash = false,
}) {
  const geos = getSharedGeos();
  const mats = getSharedMats();

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const activeDrop = isPolice || isAstronaut ? null : merchDrop;
  const sleeveColor = activeDrop ? activeDrop.base : shirtColor;
  const finalPantsColor = pantsColor || activeDrop?.pants || '#1c1917';

  const torsoMat = activeDrop
    ? getMerchTorsoMaterial(activeDrop)
    : getSharedStandardMat(sleeveColor, 0.48);

  const sleeveMat = getSharedStandardMat(sleeveColor, 0.52);
  const pantsMat = getSharedStandardMat(finalPantsColor, 0.65);
  const skinMat = getSharedStandardMat(skinColor, 0.55);
  const shoeMat = getSharedStandardMat(shoeColor, 0.38);
  const hairMat = getSharedStandardMat(hairColor, 0.6);

  // Becken / Hüfte
  const pelvis = new THREE.Mesh(geos.pelvis, pantsMat);
  pelvis.position.y = 0.8;
  bodyGroup.add(pelvis);

  // Oberkörper: Einzelmaterial statt 3er-Array -> spart 2 Draw Calls pro Charakter (~74 DCs gesamt)!
  const torso = new THREE.Mesh(geos.torso, torsoMat);
  torso.position.y = 1.13;
  bodyGroup.add(torso);

  // Abgerundete Schultern
  for (const sx of [-0.215, 0.215]) {
    const cap = new THREE.Mesh(geos.shoulderCap, sleeveMat);
    cap.position.set(sx, 1.34, 0);
    bodyGroup.add(cap);
  }

  // Kragen & 3D-Hoodie-Kapuze
  const collar = new THREE.Mesh(geos.collar, sleeveMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.405;
  bodyGroup.add(collar);

  if (activeDrop?.isHoodie) {
    const hood = new THREE.Mesh(geos.hood, sleeveMat);
    hood.position.set(0, 1.37, -0.145);
    hood.rotation.x = -0.85;
    hood.scale.set(1.12, 0.85, 1.0);
    bodyGroup.add(hood);
  }

  if (isAstronaut) {
    const patch = new THREE.Mesh(geos.patch, mats.astronautPatch);
    patch.position.set(0, 1.22, 0.215);
    const patchBg = new THREE.Mesh(geos.patchBg, mats.patchBg);
    patchBg.position.set(0, 1.22, 0.202);
    bodyGroup.add(patchBg, patch);
  }

  if (isPolice) {
    const hiVis = new THREE.Mesh(geos.hiVis, mats.hiVis);
    hiVis.position.y = 1.14;
    bodyGroup.add(hiVis);
  }

  // Hals & Kopf
  const neck = new THREE.Mesh(geos.neck, skinMat);
  neck.position.y = 1.455;
  bodyGroup.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.y = 1.635;
  bodyGroup.add(headPivot);

  if (isAstronaut) {
    const helmet = new THREE.Mesh(geos.helmet, mats.helmet);
    const visor = new THREE.Mesh(geos.visor, mats.visor);
    visor.rotation.y = Math.PI / 2;
    visor.position.z = 0.04;
    headPivot.add(helmet, visor);
  } else {
    const head = new THREE.Mesh(geos.head, skinMat);
    headPivot.add(head);

    for (const ex of [-0.064, 0.064]) {
      const white = new THREE.Mesh(geos.eyeWhite, mats.eyeWhite);
      white.position.set(ex, 0.008, 0.16);
      const pupil = new THREE.Mesh(geos.pupil, mats.pupil);
      pupil.position.set(ex, 0.008, 0.178);
      headPivot.add(white, pupil);
    }
    const nose = new THREE.Mesh(geos.nose, skinMat);
    nose.position.set(0, -0.028, 0.182);
    headPivot.add(nose);

    if (isPolice) {
      const dome = new THREE.Mesh(geos.capDome, mats.policeCap);
      dome.position.y = 0.068;
      const brim = new THREE.Mesh(geos.policeBrim, mats.policeBrim);
      brim.scale.set(0.95, 1, 1.3);
      brim.position.set(0, 0.088, 0.075);
      brim.rotation.x = -0.14;
      headPivot.add(dome, brim);
    } else if (wearUECap) {
      const dome = new THREE.Mesh(geos.capDome, mats.blackCap);
      dome.position.y = 0.066;

      const visor = new THREE.Mesh(geos.ueVisor, mats.blackCap);
      visor.scale.set(0.96, 1, 1.38);
      visor.position.set(0, 0.082, 0.085);
      visor.rotation.x = -0.16;

      const topBtn = new THREE.Mesh(geos.topBtn, mats.blackCap);
      topBtn.position.y = 0.252;

      const capLogo = new THREE.Mesh(geos.capLogo, mats.capLogo);
      capLogo.position.set(0, 0.145, 0.175);
      capLogo.rotation.x = -0.22;

      const backHair = new THREE.Mesh(geos.backHair, hairMat);
      headPivot.add(backHair, dome, visor, topBtn, capLogo);
    } else {
      const hair = new THREE.Mesh(geos.hair, hairMat);
      hair.position.set(0, 0.035, -0.015);
      headPivot.add(hair);
    }
  }

  function buildLeg(sideX) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(sideX, 0.76, 0);

    const hipJoint = new THREE.Mesh(geos.hipJoint, pantsMat);
    hipPivot.add(hipJoint);

    const thigh = new THREE.Mesh(geos.thigh, pantsMat);
    thigh.position.y = -0.185;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.365;
    hipPivot.add(kneePivot);

    const kneeJoint = new THREE.Mesh(geos.kneeJoint, pantsMat);
    kneePivot.add(kneeJoint);

    const shin = new THREE.Mesh(geos.shin, pantsMat);
    shin.position.y = -0.175;
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(geos.shoe, shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.34, 0.055);
    kneePivot.add(shoe);

    bodyGroup.add(hipPivot);
    return { hipPivot, kneePivot };
  }

  const leftLeg = buildLeg(-0.11);
  const rightLeg = buildLeg(0.11);

  const isLongSleeve = Boolean(activeDrop?.isHoodie || isAstronaut || isPolice);
  const forearmMat = isLongSleeve ? sleeveMat : skinMat;

  let bagGroup = null;
  let bagBodyMat = null;

  function buildArm(sideX, attachBag = false) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(sideX, 1.34, 0);

    const upperArm = new THREE.Mesh(geos.upperArm, sleeveMat);
    upperArm.position.y = -0.14;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.275;
    shoulderPivot.add(elbowPivot);

    const elbowJoint = new THREE.Mesh(geos.elbowJoint, forearmMat);
    elbowPivot.add(elbowJoint);

    const forearm = new THREE.Mesh(geos.forearm, forearmMat);
    forearm.position.y = -0.125;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(geos.hand, skinMat);
    hand.position.y = -0.25;
    elbowPivot.add(hand);

    if (attachBag) {
      bagGroup = new THREE.Group();
      bagGroup.position.set(0.04, -0.31, 0.03);
      bagBodyMat = new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.4 });
      const bagBody = new THREE.Mesh(geos.bagBody, bagBodyMat);
      bagBody.position.y = -0.22;
      const bagCuff = new THREE.Mesh(geos.bagCuff, mats.bagWhite);
      bagCuff.position.y = -0.055;
      const handle = new THREE.Mesh(geos.bagHandle, mats.bagWhite);
      handle.position.y = -0.03;
      bagGroup.add(bagBody, bagCuff, handle);
      bagGroup.visible = Boolean(hasBag);
      elbowPivot.add(bagGroup);
    }

    bodyGroup.add(shoulderPivot);
    return { shoulderPivot, elbowPivot };
  }

  const leftArm = buildArm(-0.26, false);
  const rightArm = buildArm(0.26, hasBag || allowDynamicBag);

  let cashStack = null;
  if (carryCash) {
    // 8 gepackte Geldbündel (2 nebeneinander × 4 Lagen) statt einem gestretchten Block!
    const BOT_MAX_BUNDLES = 8;
    cashStack = new THREE.InstancedMesh(
      geos.cashBundle,
      getSharedCashBundleMaterials(0),
      BOT_MAX_BUNDLES,
    );
    const bd = new THREE.Object3D();
    let idx = 0;
    for (let layer = 0; layer < 4; layer++) {
      for (const bx of [-0.14, 0.14]) {
        bd.position.set(bx, -0.06 + layer * 0.059, 0);
        bd.rotation.set(0, (layer % 2 ? 0.05 : -0.04) * (bx < 0 ? 1 : -1), 0);
        bd.updateMatrix();
        cashStack.setMatrixAt(idx++, bd.matrix);
      }
    }
    cashStack.instanceMatrix.needsUpdate = true;
    cashStack.count = 0;
    cashStack.position.set(0, 1.02, 0.38);
    cashStack.visible = false;
    bodyGroup.add(cashStack);

    leftArm.shoulderPivot.rotation.x = -0.55;
    rightArm.shoulderPivot.rotation.x = -0.55;
    leftArm.elbowPivot.rotation.x = -0.75;
    rightArm.elbowPivot.rotation.x = -0.75;
  }

  // Nur Torso wirft Schatten (schlanke Shadow-Map!)
  torso.castShadow = true;
  torso.receiveShadow = true;

  root.userData = {
    bodyGroup,
    headPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cashStack,
    bagGroup,
    bagBodyMat,
    setBag(visible, colorHex = null) {
      if (!bagGroup) return;
      bagGroup.visible = Boolean(visible);
      if (colorHex && bagBodyMat) {
        bagBodyMat.color.set(colorHex);
      }
    },
  };
  return root;
}

/**
 * Gibt pro-Instanz-Materialien (Tüte / Bot-Cash) sauber frei ohne geteilte Ressourcen zu zerstören.
 */
export function disposeCharacterInstance(root) {
  if (!root?.userData) return;
  if (root.userData.bagBodyMat) {
    root.userData.bagBodyMat.dispose();
    root.userData.bagBodyMat = null;
  }
}

/**
 * Natürliche Lauf-Animation ohne Per-Frame-Objekt-Allokation.
 */
export function animateCharacterWalk(root, phase, holdingCashOrOpts = false, intensityArg = 1) {
  let holdingCash = false;
  let intensity = intensityArg;
  if (typeof holdingCashOrOpts === 'object' && holdingCashOrOpts !== null) {
    holdingCash = Boolean(holdingCashOrOpts.holdingCash);
    intensity = holdingCashOrOpts.intensity ?? 1;
  } else {
    holdingCash = Boolean(holdingCashOrOpts);
  }

  const { bodyGroup, leftLeg, rightLeg, leftArm, rightArm } = root.userData;
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  leftLeg.hipPivot.rotation.x = -s * 0.56 * intensity;
  rightLeg.hipPivot.rotation.x = s * 0.56 * intensity;

  leftLeg.kneePivot.rotation.x = Math.max(0, c) * 0.68 * intensity;
  rightLeg.kneePivot.rotation.x = Math.max(0, -c) * 0.68 * intensity;

  bodyGroup.position.y = Math.abs(s) * 0.03 * intensity;

  if (holdingCash) {
    leftArm.shoulderPivot.rotation.x = -0.52 + s * 0.08 * intensity;
    rightArm.shoulderPivot.rotation.x = -0.52 - s * 0.08 * intensity;
    leftArm.elbowPivot.rotation.x = -0.78;
    rightArm.elbowPivot.rotation.x = -0.78;
  } else {
    leftArm.shoulderPivot.rotation.x = s * 0.44 * intensity;
    rightArm.shoulderPivot.rotation.x = -s * 0.44 * intensity;
    leftArm.elbowPivot.rotation.x = -0.18 - Math.max(0, -s) * 0.28 * intensity;
    rightArm.elbowPivot.rotation.x = -0.18 - Math.max(0, s) * 0.28 * intensity;
  }
}

export function relaxCharacterLimbs(root, holdingCashOrOpts = false) {
  const holdingCash =
    typeof holdingCashOrOpts === 'object' && holdingCashOrOpts !== null
      ? Boolean(holdingCashOrOpts.holdingCash)
      : Boolean(holdingCashOrOpts);

  const { bodyGroup, leftLeg, rightLeg, leftArm, rightArm } = root.userData;
  const damp = 0.82;

  leftLeg.hipPivot.rotation.x *= damp;
  rightLeg.hipPivot.rotation.x *= damp;
  leftLeg.kneePivot.rotation.x *= damp;
  rightLeg.kneePivot.rotation.x *= damp;
  bodyGroup.position.y *= damp;

  if (holdingCash) {
    leftArm.shoulderPivot.rotation.x = -0.52;
    rightArm.shoulderPivot.rotation.x = -0.52;
    leftArm.elbowPivot.rotation.x = -0.78;
    rightArm.elbowPivot.rotation.x = -0.78;
  } else {
    leftArm.shoulderPivot.rotation.x *= damp;
    rightArm.shoulderPivot.rotation.x *= damp;
    leftArm.elbowPivot.rotation.x = -0.12;
    rightArm.elbowPivot.rotation.x = -0.12;
  }
}
