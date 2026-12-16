import * as THREE from 'three';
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

// Cache für prozedurale Merch- & Cap-Texturen (vermeidet doppelte Canvas-Erzeugung!)
const merchTextureCache = new Map();
let cachedCapFrontTexture = null;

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
    // Saubere weiße ue-Stickerei auf transparentem Hintergrund für das schwarze Cap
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

    // Optionaler Racing- oder Sunset-Querstreifen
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

    // Bei Three.js CylinderGeometry: U = 0.0 / 1.0 ist +Z (Vorderseite!), U = 0.5 ist -Z (Rücken!)
    // Da die Naht bei +Z liegt, zeichnen wir die Brust mittig bei X=0/512 und verschieben offset.x = 0.5,
    // sodass U=0.5 (Canvas X=256) exakt die VORDERSEITE (+Z) ist und X=0/512 der RÜCKEN (-Z)!
    // -> Brust-Print bei X = 256 (Vorderseite):
    drawTintedUELogo(ctx, 256, 102, 118, 66, drop.ink, 0.98);
    ctx.fillStyle = drop.accent;
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(drop.subText || 'UE CLOTHING', 256, 152);

    // Känguru-Taschennaht bei Hoodies vorn unten
    if (drop.isHoodie) {
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 3;
      ctx.strokeRect(198, 178, 116, 54);
      // Kapuzenkordeln oben auf der Brust
      ctx.fillStyle = drop.ink;
      ctx.fillRect(242, 14, 4, 42);
      ctx.fillRect(266, 14, 4, 42);
    }

    // -> Backprint auf dem Rücken (wrapped an X=0 und X=512):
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
  tex.offset.x = 0.5; // macht Canvas-Mitte (X=256) exakt zur Vorderseite (+Z)!
  render();
  onUELogoReady(render);
  merchTextureCache.set(key, tex);
  return tex;
}

/**
 * Baut einen höher detaillierten 3D-Charakter mit:
 * - nahtlosen Gelenkkugeln an Hüften, Knien & Ellbogen (KEINE Knie-Lücken mehr!)
 * - hoch sitzendem schwarzem ue-Cap mit weißem ue-Logo (Augen 100 % frei & sichtbar!)
 * - authentischem ue-clothing-Streetwear-Merch (Hoodies & Tees mit Front-/Backprint)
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
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const activeDrop = isPolice || isAstronaut ? null : merchDrop;
  const sleeveColor = activeDrop ? activeDrop.base : shirtColor;
  const finalPantsColor = pantsColor || activeDrop?.pants || '#1c1917';

  const torsoMat = activeDrop
    ? new THREE.MeshStandardMaterial({
        map: getMerchTorsoTexture(activeDrop),
        roughness: 0.52,
      })
    : new THREE.MeshStandardMaterial({ color: sleeveColor, roughness: 0.48 });

  const sleeveMat = new THREE.MeshStandardMaterial({ color: sleeveColor, roughness: 0.52 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: finalPantsColor, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.38 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.6 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15 });

  // Becken / Hüfte (überlappt sauber mit Oberkörper & Oberschenkeln!)
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.175, 0.19, 18), pantsMat);
  pelvis.position.y = 0.8;
  bodyGroup.add(pelvis);

  // Oberkörper (leicht oversized Streetwear-Silhouette mit Merch-Textur)
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.225, 0.195, 0.56, 22),
    [torsoMat, sleeveMat, sleeveMat],
  );
  torso.position.y = 1.13;
  bodyGroup.add(torso);

  // Abgerundete Schultern
  const shoulderCapGeo = new THREE.SphereGeometry(0.098, 14, 10);
  for (const sx of [-0.215, 0.215]) {
    const cap = new THREE.Mesh(shoulderCapGeo, sleeveMat);
    cap.position.set(sx, 1.34, 0);
    bodyGroup.add(cap);
  }

  // Kragen & 3D-Hoodie-Kapuze im Nacken bei Hoodie-Drops!
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.092, 0.028, 8, 18),
    sleeveMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.405;
  bodyGroup.add(collar);

  if (activeDrop?.isHoodie) {
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      sleeveMat,
    );
    hood.position.set(0, 1.37, -0.145);
    hood.rotation.x = -0.85;
    hood.scale.set(1.12, 0.85, 1.0);
    bodyGroup.add(hood);
  }

  if (isAstronaut) {
    // Weißes ue-Logo-Missions-Patch auf dem Raumanzug!
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.13),
      new THREE.MeshBasicMaterial({ map: getBlackUECapFrontTexture(), transparent: true }),
    );
    patch.position.set(0, 1.22, 0.215);
    // Dunkler Patch-Hintergrund, damit das weiße ue-Logo kontrastreich knallt
    const patchBg = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.16, 0.02),
      new THREE.MeshStandardMaterial({ color: '#14422f', roughness: 0.4 }),
    );
    patchBg.position.set(0, 1.22, 0.202);
    bodyGroup.add(patchBg, patch);
  }

  if (isPolice) {
    const hiVis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.21, 0.13, 18),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.75,
        roughness: 0.35,
      }),
    );
    hiVis.position.y = 1.14;
    bodyGroup.add(hiVis);
  }

  // Hals & Kopf
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.074, 0.11, 12), skinMat);
  neck.position.y = 1.455;
  bodyGroup.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.y = 1.635;
  bodyGroup.add(headPivot);

  if (isAstronaut) {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 18, 14),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.14, metalness: 0.25 }),
    );
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.2,
        16,
        12,
        -Math.PI * 0.35,
        Math.PI * 0.7,
        Math.PI * 0.28,
        Math.PI * 0.42,
      ),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        metalness: 0.92,
        roughness: 0.08,
        emissive: '#a16207',
        emissiveIntensity: 0.35,
      }),
    );
    visor.rotation.y = Math.PI / 2;
    visor.position.z = 0.04;
    headPivot.add(helmet, visor);
  } else {
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), skinMat);
    headPivot.add(head);

    // Deutlich sichtbare Augen (mit Weiß & Pupille!) + Nase — sauber UNTERHALB der Cap-Krempe!
    const eyeWhiteGeo = new THREE.SphereGeometry(0.026, 10, 8);
    const pupilGeo = new THREE.SphereGeometry(0.015, 8, 8);
    for (const ex of [-0.064, 0.064]) {
      const white = new THREE.Mesh(eyeWhiteGeo, eyeWhiteMat);
      white.position.set(ex, 0.008, 0.16);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(ex, 0.008, 0.178);
      headPivot.add(white, pupil);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), skinMat);
    nose.position.set(0, -0.028, 0.182);
    headPivot.add(nose);

    if (isPolice) {
      // Polizei-Schirmmütze hoch über den Augen
      const capMat = new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.4 });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.186, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
        capMat,
      );
      dome.position.y = 0.068;
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.185, 0.185, 0.02, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
        new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.3 }),
      );
      brim.scale.set(0.95, 1, 1.3);
      brim.position.set(0, 0.088, 0.075);
      brim.rotation.x = -0.14;
      headPivot.add(dome, brim);
    } else if (wearUECap) {
      // Schwarzes ue-Cap: sitzt sauber HOCH über der Stirn (Augen 100 % frei!) mit weißem ue-Logo!
      const blackCapMat = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.55 });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.186, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
        blackCapMat,
      );
      dome.position.y = 0.066;

      // Vorwärts gerichteter, leicht nach oben gewölbter Baseball-Schirm (nur vorne, deckt Augen NIE ab!)
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.182, 0.018, 18, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
        blackCapMat,
      );
      visor.scale.set(0.96, 1, 1.38);
      visor.position.set(0, 0.082, 0.085);
      visor.rotation.x = -0.16;

      // Kleiner Cap-Knopf ganz oben
      const topBtn = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), blackCapMat);
      topBtn.position.y = 0.252;

      // Gesticktes weißes ue-Logo mittig auf der Cap-Front!
      const capLogo = new THREE.Mesh(
        new THREE.PlaneGeometry(0.135, 0.075),
        new THREE.MeshBasicMaterial({
          map: getBlackUECapFrontTexture(),
          transparent: true,
          depthWrite: false,
        }),
      );
      capLogo.position.set(0, 0.145, 0.175);
      capLogo.rotation.x = -0.22;

      // Haare unter dem Cap sauber am Hinterkopf (-Z: phi = 1.05π..1.95π, niemals im Gesicht!)
      const backHair = new THREE.Mesh(
        new THREE.SphereGeometry(0.183, 14, 10, Math.PI * 1.05, Math.PI * 0.9, Math.PI * 0.35, Math.PI * 0.38),
        hairMat,
      );
      headPivot.add(backHair, dome, visor, topBtn, capLogo);
    } else {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.188, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        hairMat,
      );
      hair.position.set(0, 0.035, -0.015);
      headPivot.add(hair);
    }
  }

  // =========================================================================
  // NAHTLOSE HIERARCHISCHE BEINE: HÜFTE -> OBERSCHENKEL -> KNIEKUGEL -> UNTERSCHENKEL -> SCHUH
  // (Kein sichtbarer Luftspalt bei den Knien — auch nicht beim starken Beugen!)
  // =========================================================================
  function buildLeg(sideX) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(sideX, 0.76, 0);

    // Hüft-Gelenkkugel
    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), pantsMat);
    hipPivot.add(hipJoint);

    // Längerer, sauber überlappender Oberschenkel
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.25, 8, 14), pantsMat);
    thigh.position.y = -0.185;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.365;
    hipPivot.add(kneePivot);

    // Runde Knie-Gelenkkugel schließt das Kniegelenk 100 % nahtlos!
    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), pantsMat);
    kneePivot.add(kneeJoint);

    // Nahtlos im Knie sitzender Unterschenkel
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 8, 14), pantsMat);
    shin.position.y = -0.175;
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.125, 8, 12), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.34, 0.055);
    kneePivot.add(shoe);

    bodyGroup.add(hipPivot);
    return { hipPivot, kneePivot };
  }

  const leftLeg = buildLeg(-0.11);
  const rightLeg = buildLeg(0.11);

  // =========================================================================
  // NAHTLOSE ARME: SCHULTER -> OBERARM -> ELLBOGENKUGEL -> UNTERARM -> HAND
  // =========================================================================
  const isLongSleeve = Boolean(activeDrop?.isHoodie || isAstronaut || isPolice);
  const forearmMat = isLongSleeve ? sleeveMat : skinMat;

  let bagGroup = null;
  let bagBodyMat = null;

  function buildArm(sideX, attachBag = false) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(sideX, 1.34, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 6, 12), sleeveMat);
    upperArm.position.y = -0.14;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.275;
    shoulderPivot.add(elbowPivot);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), forearmMat);
    elbowPivot.add(elbowJoint);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.17, 6, 12), forearmMat);
    forearm.position.y = -0.125;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), skinMat);
    hand.position.y = -0.25;
    elbowPivot.add(hand);

    if (attachBag) {
      bagGroup = new THREE.Group();
      bagGroup.position.set(0.04, -0.31, 0.03);
      bagBodyMat = new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.4 });
      const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.15), bagBodyMat);
      bagBody.position.y = -0.22;
      // Eleganter oberer Tüten-Umschlag + Henkel
      const bagCuff = new THREE.Mesh(
        new THREE.BoxGeometry(0.315, 0.055, 0.162),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 }),
      );
      bagCuff.position.y = -0.055;
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.074, 0.015, 6, 14, Math.PI),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }),
      );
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
  let cashMat = null;
  if (carryCash) {
    cashMat = new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#16a34a',
      emissiveIntensity: 0.3,
      roughness: 0.35,
    });
    cashStack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.28), cashMat);
    cashStack.position.set(0, 1.08, 0.38);
    cashStack.visible = false;
    bodyGroup.add(cashStack);

    leftArm.shoulderPivot.rotation.x = -0.55;
    rightArm.shoulderPivot.rotation.x = -0.55;
    leftArm.elbowPivot.rotation.x = -0.75;
    rightArm.elbowPivot.rotation.x = -0.75;
  }

  // Performance-Optimierung: Nur der Torso wirft den Schatten (statt ~30 Detail-Meshes pro Figur = ~700 Draw Calls gespart!)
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
    cashMat,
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
 * Natürliche Lauf-Animation: Beine schwingen aus der Hüfte, Knie beugen sich
 * nahtlos nach hinten (+X), Arme schwingen gegenläufig.
 */
export function animateCharacterWalk(root, phase, { holdingCash = false, intensity = 1 } = {}) {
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

export function relaxCharacterLimbs(root, { holdingCash = false } = {}) {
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
