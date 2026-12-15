import * as THREE from 'three';

/**
 * Baut einen höher detaillierten, rund modellierten 3D-Charakter mit sauberer
 * Skelett-Hierarchie (Hüfte -> Oberschenkel -> Knie -> Unterschenkel -> Schuh,
 * Schulter -> Oberarm -> Ellbogen -> Unterarm -> Hand).
 */
export function buildStylizedCharacter({
  shirtColor = '#38bdf8',
  pantsColor = '#1e293b',
  skinColor = '#f1c27d',
  shoeColor = '#f8fafc',
  hairColor = '#1e293b',
  hatColor = null,
  isAstronaut = false,
  isPolice = false,
  tieColor = null,
  hasBag = false,
  bagColor = '#facc15',
  carryCash = false,
}) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.45 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.4 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.6 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 });

  // Pelvis / Hip block
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.165, 0.16, 16), pantsMat);
  pelvis.position.y = 0.8;
  bodyGroup.add(pelvis);

  // Tapered rounded torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.175, 0.54, 18), shirtMat);
  torso.position.y = 1.13;
  bodyGroup.add(torso);

  // Rounded shoulder caps for organic silhouette
  const shoulderCapGeo = new THREE.SphereGeometry(0.095, 14, 10);
  for (const sx of [-0.21, 0.21]) {
    const cap = new THREE.Mesh(shoulderCapGeo, shirtMat);
    cap.position.set(sx, 1.34, 0);
    bodyGroup.add(cap);
  }

  // Collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.025, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.4;
  bodyGroup.add(collar);

  if (tieColor) {
    const tie = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.055, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: tieColor, metalness: 0.75, roughness: 0.25 }),
    );
    tie.position.set(0, 1.18, 0.2);
    tie.scale.set(1, 1, 0.35);
    bodyGroup.add(tie);
  }

  if (isPolice) {
    const hiVis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.225, 0.205, 0.13, 18),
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

  // Neck + Sculpted spherical head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.1, 12), skinMat);
  neck.position.y = 1.45;
  bodyGroup.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.y = 1.63;
  bodyGroup.add(headPivot);

  if (isAstronaut) {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 20, 16),
      new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.15, clearcoat: 0.9 }),
    );
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 18, 14, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.28, Math.PI * 0.42),
      new THREE.MeshPhysicalMaterial({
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

    // Eyes & tiny sculpted nose
    const eyeGeo = new THREE.SphereGeometry(0.022, 8, 8);
    for (const ex of [-0.062, 0.062]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(ex, 0.025, 0.162);
      headPivot.add(eye);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skinMat);
    nose.position.set(0, -0.01, 0.182);
    headPivot.add(nose);

    if (hatColor) {
      const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.42 });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.192, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hatMat,
      );
      dome.position.y = 0.02;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.026, 16), hatMat);
      brim.scale.set(0.92, 1, 1.15);
      brim.position.set(0, 0.045, 0.085);
      headPivot.add(dome, brim);
    } else {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        hairMat,
      );
      hair.position.set(0, 0.02, -0.015);
      headPivot.add(hair);
    }
  }

  // =========================================================================
  // HIERARCHICAL LEGS: HIP PIVOT -> THIGH -> KNEE PIVOT -> SHIN + SHOE
  // (Zero knee-pivoting! Hip swings leg, knee bends naturally backward only!)
  // =========================================================================
  function buildLeg(sideX) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(sideX, 0.76, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 6, 12), pantsMat);
    thigh.position.y = -0.18;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.37;
    hipPivot.add(kneePivot);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.22, 6, 12), pantsMat);
    shin.position.y = -0.18;
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.12, 6, 12), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.34, 0.055);
    kneePivot.add(shoe);

    bodyGroup.add(hipPivot);
    return { hipPivot, kneePivot };
  }

  const leftLeg = buildLeg(-0.11);
  const rightLeg = buildLeg(0.11);

  // =========================================================================
  // HIERARCHICAL ARMS: SHOULDER PIVOT -> UPPER ARM -> ELBOW PIVOT -> FOREARM
  // =========================================================================
  function buildArm(sideX, attachBag = false) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(sideX, 1.34, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.17, 6, 10), shirtMat);
    upperArm.position.y = -0.14;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.28;
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 6, 10), skinMat);
    forearm.position.y = -0.13;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), skinMat);
    hand.position.y = -0.25;
    elbowPivot.add(hand);

    if (attachBag) {
      const bagGroup = new THREE.Group();
      bagGroup.position.set(0.04, -0.31, 0.03);
      const bagBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.34, 0.14),
        new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.42 }),
      );
      bagBody.position.y = -0.22;
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.07, 0.015, 6, 14, Math.PI),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }),
      );
      handle.position.y = -0.05;
      bagGroup.add(bagBody, handle);
      elbowPivot.add(bagGroup);
    }

    bodyGroup.add(shoulderPivot);
    return { shoulderPivot, elbowPivot };
  }

  const leftArm = buildArm(-0.26, false);
  const rightArm = buildArm(0.26, hasBag);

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

    // Hold arms forward ready to carry bundles
    leftArm.shoulderPivot.rotation.x = -0.55;
    rightArm.shoulderPivot.rotation.x = -0.55;
    leftArm.elbowPivot.rotation.x = -0.75;
    rightArm.elbowPivot.rotation.x = -0.75;
  }

  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  root.userData = {
    bodyGroup,
    headPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cashStack,
    cashMat,
  };
  return root;
}

/**
 * Natürliche Lauf-Animation: Beine schwingen aus der Hüfte, Knie beugen sich
 * beim Nachziehen realistisch nach hinten (+X), Arme schwingen gegenläufig.
 */
export function animateCharacterWalk(root, phase, { holdingCash = false, intensity = 1 } = {}) {
  const { bodyGroup, leftLeg, rightLeg, leftArm, rightArm } = root.userData;
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  // Hip swings forward (-X) and backward (+X)
  leftLeg.hipPivot.rotation.x = -s * 0.56 * intensity;
  rightLeg.hipPivot.rotation.x = s * 0.56 * intensity;

  // Knees bend naturally backward (+X only!) during leg swing recovery
  leftLeg.kneePivot.rotation.x = Math.max(0, c) * 0.68 * intensity;
  rightLeg.kneePivot.rotation.x = Math.max(0, -c) * 0.68 * intensity;

  // Subtle vertical hip bounce on each footstep
  bodyGroup.position.y = Math.abs(s) * 0.032 * intensity;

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
