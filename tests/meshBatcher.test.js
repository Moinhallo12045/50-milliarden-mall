import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  batchStaticSubtree,
  freezeStaticTransforms,
  mergeColoredParts,
} from '../src/meshBatcher.js';

describe('meshBatcher', () => {
  it('merges plain materials with matching shader state into one vertex-colored mesh', () => {
    const root = new THREE.Group();
    const m1 = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#ff0000', roughness: 0.5, metalness: 0.1 }),
    );
    const m2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
      new THREE.MeshStandardMaterial({ color: '#00ff00', roughness: 0.5, metalness: 0.1 }),
    );
    m2.position.set(2, 0, 0);
    const mDiffRough = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#0000ff', roughness: 0.9, metalness: 0.1 }),
    );
    root.add(m1, m2, mDiffRough);

    const res = batchStaticSubtree(root);
    expect(res.mergedGroups).toBe(1);
    expect(res.mergedMeshes).toBe(2);
    expect(res.savedDrawCalls).toBe(1);
    expect(root.children).toHaveLength(2);

    const merged = root.children.find((c) => c.material.vertexColors);
    expect(merged).toBeTruthy();
    expect(merged.geometry.attributes.color).toBeTruthy();
    expect(merged.matrixAutoUpdate).toBe(false);
  });

  it('respects exclude, excludeMaterials, transparent flag, multi-materials and InstancedMesh', () => {
    const root = new THREE.Group();
    const excludedGroup = new THREE.Group();
    const exMat = new THREE.MeshStandardMaterial({ color: '#aaaaaa', roughness: 0.5 });

    const exMeshA = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.5 }));
    const exMeshB = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#222222', roughness: 0.5 }));
    excludedGroup.add(exMeshA, exMeshB);

    const exMatA = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), exMat);
    const exMatB = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), exMat);

    const transA = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, transparent: true, opacity: 0.4 }),
    );
    const transB = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#eeeeee', roughness: 0.5, transparent: true, opacity: 0.4 }),
    );

    const multiMat = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      [exMat, exMat, exMat, exMat, exMat, exMat],
    );
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), exMat, 2);

    root.add(excludedGroup, exMatA, exMatB, transA, transB, multiMat, inst);

    const resDefault = batchStaticSubtree(root, {
      exclude: new Set([excludedGroup]),
      excludeMaterials: new Set([exMat]),
      allowTransparent: false,
    });
    expect(resDefault.savedDrawCalls).toBe(0);
    expect(excludedGroup.children).toHaveLength(2);
    expect(root.children).toContain(exMatA);
    expect(root.children).toContain(exMatB);
    expect(root.children).toContain(multiMat);
    expect(root.children).toContain(inst);

    const resTrans = batchStaticSubtree(root, {
      exclude: new Set([excludedGroup]),
      excludeMaterials: new Set([exMat]),
      allowTransparent: true,
    });
    expect(resTrans.mergedGroups).toBe(1);
    expect(resTrans.savedDrawCalls).toBe(1);
  });

  it('merges colored parts via mergeColoredParts with linear vertex colors', () => {
    const geo = mergeColoredParts([
      { geometry: new THREE.BoxGeometry(1, 1, 1), color: '#ff0000', position: [0, 0, 0] },
      { geometry: new THREE.SphereGeometry(0.5, 6, 4), color: '#00ff00', position: [0, 1, 0], rotation: [0, 0.5, 0] },
    ]);
    expect(geo).toBeTruthy();
    expect(geo.attributes.position.count).toBeGreaterThan(36);
    expect(geo.attributes.normal.count).toBe(geo.attributes.position.count);
    expect(geo.attributes.color.count).toBe(geo.attributes.position.count);
    expect(geo.boundingSphere).toBeTruthy();
    geo.dispose();
  });

  it('freezes static transforms while keeping excluded nodes and their ancestors dynamic', () => {
    const root = new THREE.Group();
    const staticChild = new THREE.Group();
    const staticLeaf = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    staticChild.add(staticLeaf);

    const dynamicBranch = new THREE.Group();
    const dynamicLeaf = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    dynamicBranch.add(dynamicLeaf);

    root.add(staticChild, dynamicBranch);
    freezeStaticTransforms(root, new Set([dynamicLeaf]));

    expect(staticChild.matrixAutoUpdate).toBe(false);
    expect(staticLeaf.matrixAutoUpdate).toBe(false);
    expect(root.matrixAutoUpdate).toBe(true);
    expect(dynamicBranch.matrixAutoUpdate).toBe(true);
    expect(dynamicLeaf.matrixAutoUpdate).toBe(true);
  });

  it('preserves vertexColors on shared materials, rescues unmerged children, batches hidden roots & keeps noAO/blending state', () => {
    // 1. Gemeinsames vertexColors-Material behält das color-Attribut (kein schwarzes Rendering)
    const vcRoot = new THREE.Group();
    const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
    const makeColoredBox = (r, g, b) => {
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const count = geo.attributes.position.count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        colors[i * 3] = r;
        colors[i * 3 + 1] = g;
        colors[i * 3 + 2] = b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return new THREE.Mesh(geo, vcMat);
    };
    vcRoot.add(makeColoredBox(1, 0, 0), makeColoredBox(0, 1, 0));
    const vcRes = batchStaticSubtree(vcRoot);
    expect(vcRes.mergedGroups).toBe(1);
    const mergedVc = vcRoot.children[0];
    expect(mergedVc.geometry.attributes.color).toBeTruthy();
    expect(mergedVc.geometry.attributes.color.getX(0)).toBeCloseTo(1, 4);

    // 2. Ungemergte/ausgeschlossene Kinder eines gebatchten Meshes bleiben im Scene-Graph erhalten
    const rescueRoot = new THREE.Group();
    const mA = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#ff0000', roughness: 0.5 }),
    );
    const mB = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#00ff00', roughness: 0.5 }),
    );
    const childLight = new THREE.PointLight('#ffffff', 1, 5);
    mA.add(childLight);
    rescueRoot.add(mA, mB);
    batchStaticSubtree(rescueRoot);
    let foundLight = false;
    rescueRoot.traverse((o) => {
      if (o === childLight) foundLight = true;
    });
    expect(foundLight).toBe(true);

    // 3. Verstecktes Root-Objekt (root.visible = false) wird trotzdem gebatcht; noAO & blending bleiben getrennt/erhalten
    const hiddenRoot = new THREE.Group();
    hiddenRoot.visible = false;
    const hA = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#aaaaaa', roughness: 0.5 }),
    );
    hA.userData.noAO = true;
    const hB = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#bbbbbb', roughness: 0.5 }),
    );
    hB.userData.noAO = true;
    const hAdditive = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({
        color: '#cccccc',
        roughness: 0.5,
        blending: THREE.AdditiveBlending,
      }),
    );
    hiddenRoot.add(hA, hB, hAdditive);
    const hiddenRes = batchStaticSubtree(hiddenRoot);
    expect(hiddenRes.mergedGroups).toBe(1);
    const mergedNoAo = hiddenRoot.children.find((c) => c.userData.noAO);
    expect(mergedNoAo).toBeTruthy();
    expect(hiddenRoot.children).toContain(hAdditive);
  });
});

describe('scene performance budgets', () => {
  let origDocument;
  let origImage;
  let origWindow;

  beforeAll(() => {
    origDocument = globalThis.document;
    origImage = globalThis.Image;
    origWindow = globalThis.window;
    const fakeCtx = new Proxy(
      {},
      {
        get: (_, k) => {
          if (k === 'measureText') return () => ({ width: 50 });
          if (k === 'createLinearGradient' || k === 'createRadialGradient') {
            return () => ({ addColorStop() {} });
          }
          return () => {};
        },
      },
    );
    globalThis.document = {
      createElement: () => ({ width: 256, height: 256, getContext: () => fakeCtx }),
    };
    globalThis.Image = class {
      set src(_) {}
    };
    globalThis.window = { devicePixelRatio: 1 };
  });

  afterAll(() => {
    globalThis.document = origDocument;
    globalThis.Image = origImage;
    globalThis.window = origWindow;
  });

  it('stays well under draw call, triangle and shadow caster budgets', async () => {
    const { buildMallWorld } = await import('../src/world.js');
    const { createAutomationSystem } = await import('../src/automation.js');
    const { createNPCManager } = await import('../src/npcs.js');
    const { createBotManager } = await import('../src/bots.js');

    const scene = new THREE.Scene();
    buildMallWorld(scene);
    createAutomationSystem(scene);
    createNPCManager(scene);
    const bots = createBotManager(scene);
    bots.syncCount(12);

    let visibleDrawCalls = 0;
    let visibleTris = 0;
    let shadowCasters = 0;
    let approxTris = 0;

    scene.traverse((o) => {
      if (!o.isMesh && !o.isSprite) return;
      let vis = true;
      for (let p = o; p; p = p.parent) {
        if (!p.visible) {
          vis = false;
          break;
        }
      }
      if (vis) {
        visibleDrawCalls += Array.isArray(o.material) ? o.material.length : 1;
        if (o.castShadow) shadowCasters += 1;
      }
      if (o.geometry) {
        const count = o.geometry.index
          ? o.geometry.index.count
          : (o.geometry.attributes.position?.count ?? 0);
        const tris = (count / 3) * (o.isInstancedMesh ? o.count : 1);
        approxTris += tris;
        if (vis) visibleTris += tris;
      }
    });

    expect(visibleDrawCalls).toBeLessThan(900);
    expect(visibleTris).toBeLessThan(250000);
    // Gesamt-Szene inkl. ausgeblendetem 8-Polizisten-Verfolgungs-Pool, Rolltreppen-Absperrungen, Wand-Deko & Ladenschildern
    expect(approxTris).toBeLessThan(282000);
    expect(shadowCasters).toBeLessThan(70);
  });
});
