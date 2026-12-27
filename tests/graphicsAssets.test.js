import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createArchitecturalWallPBR,
  createAtriumDustMotes,
  createContactShadowTexture,
  createLuxuryMarblePBR,
  createSkyDome,
  createSunbeamShafts,
} from '../src/graphicsAssets.js';

describe('graphicsAssets', () => {
  let origDocument;

  beforeAll(() => {
    origDocument = globalThis.document;
    const fakeCtx = new Proxy(
      {},
      {
        get: (_, k) => {
          if (k === 'createLinearGradient' || k === 'createRadialGradient') {
            return () => ({ addColorStop() {} });
          }
          return () => {};
        },
      },
    );
    globalThis.document = {
      createElement: () => ({ width: 512, height: 512, getContext: () => fakeCtx }),
    };
  });

  afterAll(() => {
    globalThis.document = origDocument;
  });

  it('creates a sky dome with shader uniforms and noAO flag', () => {
    const dome = createSkyDome();
    expect(dome.isMesh).toBe(true);
    expect(dome.userData.noAO).toBe(true);
    expect(dome.material.isShaderMaterial).toBe(true);
    expect(dome.material.uniforms.uSunDir.value).toBeInstanceOf(THREE.Vector3);
    dome.geometry.dispose();
    dome.material.dispose();
  });

  it('creates tiling marble and architectural wall PBR texture sets', () => {
    const marble = createLuxuryMarblePBR();
    expect(marble.map.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(marble.roughnessMap.wrapS).toBe(THREE.RepeatWrapping);
    expect(marble.bumpMap.wrapT).toBe(THREE.RepeatWrapping);

    const wall = createArchitecturalWallPBR();
    expect(wall.map.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(wall.roughnessMap.colorSpace).toBe(THREE.NoColorSpace);
    expect(wall.bumpMap.colorSpace).toBe(THREE.NoColorSpace);
  });

  it('creates merged sunbeams, drifting dust motes and cached contact shadow texture', () => {
    const beams = createSunbeamShafts();
    expect(beams.isMesh).toBe(true);
    expect(beams.userData.noAO).toBe(true);
    expect(beams.material.blending).toBe(THREE.AdditiveBlending);

    const motes = createAtriumDustMotes();
    expect(motes.isPoints).toBe(true);
    expect(motes.userData.noAO).toBe(true);
    expect(motes.material.isShaderMaterial).toBe(true);
    motes.userData.update(0.5);
    expect(motes.material.uniforms.uTime.value).toBeCloseTo(0.5, 5);

    const shadowA = createContactShadowTexture();
    const shadowB = createContactShadowTexture();
    expect(shadowA).toBe(shadowB);
    expect(shadowA.isTexture).toBe(true);
  });
});
