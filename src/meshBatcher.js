import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const TEXTURE_PROPS = [
  'map',
  'alphaMap',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'bumpMap',
  'aoMap',
  'envMap',
];

function isPlainMergeableMaterial(mat) {
  if (!mat || Array.isArray(mat)) return false;
  if (!(mat.isMeshStandardMaterial || mat.isMeshBasicMaterial)) return false;
  if (mat.vertexColors) return false;
  if (mat.isMeshPhysicalMaterial) return false;
  for (let i = 0; i < TEXTURE_PROPS.length; i++) {
    if (mat[TEXTURE_PROPS[i]]) return false;
  }
  return true;
}

function round2(v) {
  return Math.round((v ?? 0) * 100) / 100;
}

function quantizeStep(v, step = 0.15) {
  return Math.round((Math.round((v ?? 0) / step) * step) * 100) / 100;
}

function getPlainBucketKey(mat, castShadow, receiveShadow, noAO = false) {
  const isBasic = Boolean(mat.isMeshBasicMaterial);
  const r = isBasic ? 0 : quantizeStep(mat.roughness);
  const m = isBasic ? 0 : quantizeStep(mat.metalness);
  const emHex = isBasic || !mat.emissive ? '000000' : mat.emissive.getHexString();
  const ei = isBasic ? 0 : round2(mat.emissiveIntensity);
  const tr = mat.transparent ? 1 : 0;
  const op = round2(mat.opacity ?? 1);
  const side = mat.side ?? THREE.FrontSide;
  const dw = mat.depthWrite ? 1 : 0;
  const dt = mat.depthTest ? 1 : 0;
  const at = round2(mat.alphaTest ?? 0);
  const bl = mat.blending ?? THREE.NormalBlending;
  const fg = mat.fog === false ? 0 : 1;
  const fs = mat.flatShading ? 1 : 0;
  const tm = mat.toneMapped === false ? 0 : 1;
  const emi = isBasic ? 1 : round2(mat.envMapIntensity ?? 1);
  const cs = castShadow ? 1 : 0;
  const rs = receiveShadow ? 1 : 0;
  const nao = noAO ? 1 : 0;
  return `plain|${isBasic ? 'basic' : 'std'}|r:${r}|m:${m}|e:${emHex}|ei:${ei}|tr:${tr}|op:${op}|s:${side}|dw:${dw}|dt:${dt}|at:${at}|bl:${bl}|fg:${fg}|fs:${fs}|tm:${tm}|emi:${emi}|cs:${cs}|rs:${rs}|nao:${nao}`;
}

function buildMergedPlainMaterial(sourceMat) {
  const common = {
    color: '#ffffff',
    vertexColors: true,
    transparent: Boolean(sourceMat.transparent),
    opacity: sourceMat.opacity ?? 1,
    side: sourceMat.side ?? THREE.FrontSide,
    depthWrite: sourceMat.depthWrite,
    depthTest: sourceMat.depthTest,
    alphaTest: sourceMat.alphaTest ?? 0,
    blending: sourceMat.blending ?? THREE.NormalBlending,
    fog: sourceMat.fog !== false,
    toneMapped: sourceMat.toneMapped !== false,
  };
  if (sourceMat.isMeshBasicMaterial) {
    return new THREE.MeshBasicMaterial(common);
  }
  return new THREE.MeshStandardMaterial({
    ...common,
    roughness: quantizeStep(sourceMat.roughness),
    metalness: quantizeStep(sourceMat.metalness),
    flatShading: Boolean(sourceMat.flatShading),
    envMapIntensity: sourceMat.envMapIntensity ?? 1,
    emissive: sourceMat.emissive ? sourceMat.emissive.clone() : new THREE.Color(0x000000),
    emissiveIntensity: sourceMat.emissiveIntensity ?? 1,
  });
}

/**
 * Normalisiert eine BufferGeometry für mergeGeometries (non-indexed, Transform eingebacken,
 * konsistente Attribute, optional Vertex-Color).
 */
export function prepareGeometryForMerge(
  geometry,
  matrix = null,
  { color = null, preserveColor = false, stripUv = false } = {},
) {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  if (matrix) {
    geo.applyMatrix4(matrix);
  }
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }

  const posAttr = geo.attributes.position;
  const vertexCount = posAttr ? posAttr.count : 0;

  const allowed = new Set(['position', 'normal']);
  if (!stripUv) {
    allowed.add('uv');
    if (!geo.attributes.uv && vertexCount > 0) {
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(vertexCount * 2), 2));
    }
  }
  if (color || preserveColor) {
    allowed.add('color');
  }

  for (const attrName of Object.keys(geo.attributes)) {
    if (!allowed.has(attrName)) {
      geo.deleteAttribute(attrName);
    }
  }

  if (color && vertexCount > 0) {
    const col = color.isColor ? color : new THREE.Color(color);
    const colors = new Float32Array(vertexCount * 3);
    const cr = col.r;
    const cg = col.g;
    const cb = col.b;
    for (let i = 0; i < vertexCount; i++) {
      const o = i * 3;
      colors[o] = cr;
      colors[o + 1] = cg;
      colors[o + 2] = cb;
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  } else if (preserveColor && !geo.attributes.color && vertexCount > 0) {
    const colors = new Float32Array(vertexCount * 3);
    colors.fill(1);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }

  geo.morphAttributes = {};
  geo.clearGroups();
  return geo;
}

const _partMatrix = new THREE.Matrix4();
const _partPos = new THREE.Vector3();
const _partEuler = new THREE.Euler();
const _partQuat = new THREE.Quaternion();
const _partScale = new THREE.Vector3();

/**
 * Merged mehrere einfarbige Teile mit lokalen Transforms zu einer einzelnen BufferGeometry
 * mit linearen Vertex-Colors (für Character-Rigs & kompakte Props).
 */
export function mergeColoredParts(parts) {
  const prepared = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part || !part.geometry) continue;
    if (part.position) {
      _partPos.set(part.position[0] ?? 0, part.position[1] ?? 0, part.position[2] ?? 0);
    } else {
      _partPos.set(0, 0, 0);
    }
    if (part.rotation) {
      _partEuler.set(part.rotation[0] ?? 0, part.rotation[1] ?? 0, part.rotation[2] ?? 0);
      _partQuat.setFromEuler(_partEuler);
    } else {
      _partQuat.identity();
    }
    if (part.scale) {
      _partScale.set(part.scale[0] ?? 1, part.scale[1] ?? 1, part.scale[2] ?? 1);
    } else {
      _partScale.set(1, 1, 1);
    }
    _partMatrix.compose(_partPos, _partQuat, _partScale);
    const col = new THREE.Color(part.color ?? '#ffffff');
    prepared.push(prepareGeometryForMerge(part.geometry, _partMatrix, { color: col, stripUv: true }));
  }

  if (prepared.length === 0) return null;
  const merged = mergeGeometries(prepared, false);
  for (let i = 0; i < prepared.length; i++) {
    prepared[i].dispose();
  }
  if (merged) {
    merged.computeBoundingSphere();
  }
  return merged;
}

/**
 * Fasst statische Meshes unterhalb von `root` materialweise zusammen.
 * Ausgeschlossene Teilbäume (`exclude`), unsichtbare Nodes, `InstancedMesh`, `Sprite`,
 * Multi-Material-Meshes, negative Determinanten und (standardmäßig) transparente Meshes
 * bleiben unberührt.
 */
export function batchStaticSubtree(
  root,
  {
    exclude = new Set(),
    excludeMaterials = new Set(),
    allowTransparent = false,
    freezeStatic = true,
  } = {},
) {
  if (!root) {
    return { mergedGroups: 0, mergedMeshes: 0, savedDrawCalls: 0 };
  }

  root.updateMatrixWorld(true);
  const rootInvMatrix = root.matrixWorld.clone().invert();
  const buckets = new Map();

  const walk = (node) => {
    if (!node || exclude.has(node) || (node !== root && node.visible === false)) return;
    if (node.isInstancedMesh || node.isSprite || node.isSkinnedMesh || node.isLight || node.isCamera) {
      return;
    }

    if (node.isMesh && node.geometry && node.material && !Array.isArray(node.material)) {
      const mat = node.material;
      if (
        !excludeMaterials.has(mat) &&
        (!mat.transparent || allowTransparent)
      ) {
        const relMatrix = rootInvMatrix.clone().multiply(node.matrixWorld);
        if (relMatrix.determinant() > 0) {
          const castShadow = Boolean(node.castShadow);
          const receiveShadow = Boolean(node.receiveShadow);
          const noAO = Boolean(node.userData?.noAO);
          let key;
          let isPlain = false;
          if (isPlainMergeableMaterial(mat)) {
            isPlain = true;
            key = getPlainBucketKey(mat, castShadow, receiveShadow, noAO);
          } else {
            key = `mat|${mat.uuid}|cs:${castShadow ? 1 : 0}|rs:${receiveShadow ? 1 : 0}|nao:${noAO ? 1 : 0}`;
          }
          let bucket = buckets.get(key);
          if (!bucket) {
            bucket = { isPlain, mat, castShadow, receiveShadow, noAO, entries: [] };
            buckets.set(key, bucket);
          }
          bucket.entries.push({ mesh: node, relMatrix });
        }
      }
      // Trotzdem in Kinder weiterlaufen, falls ein Mesh untergeordnete Meshes trägt
    }

    const children = node.children;
    for (let i = 0; i < children.length; i++) {
      walk(children[i]);
    }
  };

  walk(root);

  let mergedGroups = 0;
  let mergedMeshes = 0;
  let savedDrawCalls = 0;

  for (const bucket of buckets.values()) {
    if (bucket.entries.length < 2) continue;

    const prepared = [];
    let valid = true;
    const preserveColor = !bucket.isPlain && Boolean(bucket.mat.vertexColors);
    for (let i = 0; i < bucket.entries.length; i++) {
      const entry = bucket.entries[i];
      try {
        const g = prepareGeometryForMerge(entry.mesh.geometry, entry.relMatrix, {
          color: bucket.isPlain ? entry.mesh.material.color : null,
          preserveColor,
          stripUv: bucket.isPlain,
        });
        if (!g || !g.attributes.position || g.attributes.position.count === 0) {
          g?.dispose();
          valid = false;
          break;
        }
        prepared.push(g);
      } catch {
        valid = false;
        break;
      }
    }

    const mergedGeo = valid ? mergeGeometries(prepared, false) : null;
    for (let i = 0; i < prepared.length; i++) {
      prepared[i].dispose();
    }
    if (!mergedGeo) continue;

    mergedGeo.computeBoundingSphere();
    const mergedMat = bucket.isPlain ? buildMergedPlainMaterial(bucket.mat) : bucket.mat;
    const mergedMesh = new THREE.Mesh(mergedGeo, mergedMat);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    if (bucket.noAO) {
      mergedMesh.userData.noAO = true;
    }
    if (freezeStatic) {
      mergedMesh.updateMatrix();
      mergedMesh.matrixAutoUpdate = false;
    }

    for (let i = 0; i < bucket.entries.length; i++) {
      const srcMesh = bucket.entries[i].mesh;
      const parent = srcMesh.parent;
      if (parent && srcMesh.children.length > 0) {
        const remainingChildren = [...srcMesh.children];
        for (let ci = 0; ci < remainingChildren.length; ci++) {
          parent.attach(remainingChildren[ci]);
        }
      }
      parent?.remove(srcMesh);
    }

    root.add(mergedMesh);
    mergedGroups += 1;
    mergedMeshes += bucket.entries.length;
    savedDrawCalls += bucket.entries.length - 1;
  }

  return { mergedGroups, mergedMeshes, savedDrawCalls };
}

/**
 * Friert `matrixAutoUpdate` für alle statischen Nodes unterhalb von `root` ein.
 * Alle `exclude`-Nodes, deren Vorfahren-Kette bis `root` sowie deren Kinder bleiben beweglich.
 */
export function freezeStaticTransforms(root, exclude = new Set()) {
  if (!root) return;

  const dynamicAncestors = new Set();
  for (const node of exclude) {
    let cur = node;
    while (cur && cur !== root) {
      dynamicAncestors.add(cur);
      cur = cur.parent;
    }
    if (cur === root) {
      dynamicAncestors.add(root);
    }
  }

  root.updateMatrixWorld(true);

  const walk = (node) => {
    if (!node || exclude.has(node)) return;
    if (!dynamicAncestors.has(node)) {
      node.updateMatrix();
      node.matrixAutoUpdate = false;
    }
    const children = node.children;
    for (let i = 0; i < children.length; i++) {
      walk(children[i]);
    }
  };

  walk(root);
}
