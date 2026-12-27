import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function createSeededRandom(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function configureTilingTexture(tex, isColor = false) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Erzeugt eine maßgeschneiderte Luxus-Mall-IBL-Umgebung für PMREM
 * (kühles Tageslicht-Oberlicht, warme Sonnenstreifen, goldene Kronleuchter,
 * dezente Smaragd-Seitenreflexe & warmer Marmor-Boden-Bounce).
 */
export function createLuxuryMallEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#d8e6f2');

  const disposables = [];
  const addPanel = (w, h, color, intensity, pos, rot) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  // Heller Tageslicht-Oberlicht-Himmel & warme Sonnenstreifen
  addPanel(28, 36, '#eef7ff', 1.6, [0, 14, 0], [Math.PI / 2, 0, 0]);
  addPanel(10, 32, '#fff3d4', 1.75, [6, 13.6, 2], [Math.PI / 2, 0, 0]);

  // Warme goldene Kronleuchter-Lichtbänder seitlich oben
  addPanel(32, 2.2, '#facc15', 2.0, [-10, 9.5, 0], [0, Math.PI / 2, 0]);
  addPanel(32, 2.2, '#fde68a', 2.1, [10, 9.5, 0], [0, -Math.PI / 2, 0]);

  // Dezente smaragdgrüne & champagnerfarbene Mall-Seitenwände für satte Metall-Reflexionen
  addPanel(34, 12, '#1e4a38', 0.85, [-14, 4, 0], [0, Math.PI / 2, 0]);
  addPanel(34, 12, '#e8dfd0', 1.05, [14, 4, 0], [0, -Math.PI / 2, 0]);
  addPanel(28, 12, '#d8e8f5', 1.25, [0, 4, 16], [0, Math.PI, 0]);
  addPanel(28, 12, '#ece3d2', 0.95, [0, 4, -16], [0, 0, 0]);

  // Warmer Elfenbein-Marmor-Boden-Bounce unten
  addPanel(32, 36, '#d9cfbe', 0.9, [0, -6, 0], [-Math.PI / 2, 0, 0]);

  const envTex = pmrem.fromScene(envScene, 0.035).texture;
  for (let i = 0; i < disposables.length; i++) {
    disposables[i].dispose();
  }
  pmrem.dispose();
  return envTex;
}

/**
 * Prozeduraler Tageslicht-Sky-Dome mit warmem Horizont, klarem Zenit,
 * weichem Mie-Sonnen-Halo, Sonnenscheibe & dezenten Zirrus-Schleiern.
 */
export function createSkyDome() {
  const geo = new THREE.SphereGeometry(12, 24, 16);
  const sunDir = new THREE.Vector3(16, 30, 14).normalize();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    depthFunc: THREE.LessEqualDepth,
    fog: false,
    uniforms: {
      uSunDir: { value: sunDir },
      uZenithColor: { value: new THREE.Color('#2b6cb0') },
      uMidColor: { value: new THREE.Color('#78b9eb') },
      uHorizonColor: { value: new THREE.Color('#e8e2d5') },
      uSunColor: { value: new THREE.Color('#fff8e1') },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        mat4 rotView = mat4(mat3(viewMatrix));
        vec4 clipPos = projectionMatrix * rotView * vec4(position, 1.0);
        gl_Position = clipPos.xyww;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uZenithColor, smoothstep(0.24, 0.92, h));

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        float mieHalo = pow(sunAmt, 8.0) * 0.12;
        float sunGlow = pow(sunAmt, 96.0) * 0.22;
        float sunDisc = smoothstep(0.9965, 0.9988, sunAmt) * 0.35;
        col += uSunColor * (mieHalo + sunGlow + sunDisc);

        float cirrusBand = smoothstep(0.08, 0.35, h) * (1.0 - smoothstep(0.42, 0.72, h));
        float wave = sin(dir.x * 11.0 + dir.z * 7.0) * 0.5 + 0.5;
        float wave2 = sin(dir.z * 16.0 - dir.x * 6.0) * 0.5 + 0.5;
        float wisp = cirrusBand * smoothstep(0.56, 0.92, wave * wave2) * 0.14;
        col = mix(col, vec3(0.99, 0.98, 0.96), wisp);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.noAO = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

/**
 * Erzeugt abgestimmte 512×512 PBR-Maps (Albedo, Roughness, Bump) für polierten Schachbrett-Marmor.
 */
export function createLuxuryMarblePBR(
  baseHex = '#d8d0c2',
  altHex = '#ebe5d8',
  veinHex = '#9e9585',
) {
  const size = 512;
  const rand = createSeededRandom(4021);

  const albedo = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const bump = makeCanvas(size, size);

  // Albedo: Schachbrett-Marmor
  albedo.ctx.fillStyle = baseHex;
  albedo.ctx.fillRect(0, 0, size, size);
  albedo.ctx.fillStyle = altHex;
  albedo.ctx.fillRect(0, 0, 256, 256);
  albedo.ctx.fillRect(256, 256, 256, 256);

  // Roughness: polierte Fliesen glatt (#1e1e1e–#2e2e2e)
  rough.ctx.fillStyle = '#222222';
  rough.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#2c2c2c';
  rough.ctx.fillRect(0, 0, 256, 256);
  rough.ctx.fillRect(256, 256, 256, 256);

  // Bump: plane Fliesenflächen
  bump.ctx.fillStyle = '#d8d8d8';
  bump.ctx.fillRect(0, 0, size, size);

  // Sanftes Marmor-Clouding
  for (let i = 0; i < 28; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 38 + rand() * 88;
    const grad = albedo.ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(255,252,245,0.08)' : 'rgba(130,118,100,0.07)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    albedo.ctx.fillStyle = grad;
    albedo.ctx.beginPath();
    albedo.ctx.arc(cx, cy, r, 0, Math.PI * 2);
    albedo.ctx.fill();
  }

  // Mehrschichtige Mineral-Adern + feine goldene/taupe Haarrisse
  for (let i = 0; i < 24; i++) {
    const sx = (i * 73 + rand() * 32) % size;
    const sy = (i * 41 + rand() * 32) % size;
    const c1x = sx + 35 + rand() * 50;
    const c1y = sy + (rand() - 0.5) * 60;
    const c2x = sx + 95 + rand() * 45;
    const c2y = sy + (rand() - 0.5) * 90;
    const ex = sx + 150 + rand() * 40;
    const ey = sy + (rand() - 0.5) * 80;

    albedo.ctx.strokeStyle = i % 5 === 0 ? '#c9a653' : veinHex;
    albedo.ctx.lineWidth = i % 5 === 0 ? 1.15 : 1.4 + rand() * 1.4;
    albedo.ctx.globalAlpha = i % 5 === 0 ? 0.24 : 0.28 + rand() * 0.14;
    albedo.ctx.beginPath();
    albedo.ctx.moveTo(sx, sy);
    albedo.ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
    albedo.ctx.stroke();

    rough.ctx.strokeStyle = '#4a4a4a';
    rough.ctx.lineWidth = 2.0;
    rough.ctx.globalAlpha = 0.55;
    rough.ctx.beginPath();
    rough.ctx.moveTo(sx, sy);
    rough.ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
    rough.ctx.stroke();

    bump.ctx.strokeStyle = '#c4c4c4';
    bump.ctx.lineWidth = 1.6;
    bump.ctx.globalAlpha = 0.35;
    bump.ctx.beginPath();
    bump.ctx.moveTo(sx, sy);
    bump.ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
    bump.ctx.stroke();
  }
  albedo.ctx.globalAlpha = 1;
  rough.ctx.globalAlpha = 1;
  bump.ctx.globalAlpha = 1;

  // Feine Fugen (matt & leicht vertieft)
  for (const [fx, fy] of [
    [0, 0],
    [256, 0],
    [0, 256],
    [256, 256],
  ]) {
    albedo.ctx.strokeStyle = 'rgba(130, 122, 108, 0.52)';
    albedo.ctx.lineWidth = 4;
    albedo.ctx.strokeRect(fx, fy, 256, 256);

    rough.ctx.strokeStyle = '#b8b8b8';
    rough.ctx.lineWidth = 5;
    rough.ctx.strokeRect(fx, fy, 256, 256);

    bump.ctx.strokeStyle = '#505050';
    bump.ctx.lineWidth = 5;
    bump.ctx.strokeRect(fx, fy, 256, 256);
  }

  // Edle Messing-Rauten-Inlays an den Fliesenecken
  for (const [cx, cy] of [
    [256, 256],
    [0, 0],
    [512, 0],
    [0, 512],
    [512, 512],
  ]) {
    albedo.ctx.fillStyle = '#c49a3c';
    albedo.ctx.beginPath();
    albedo.ctx.moveTo(cx, cy - 11);
    albedo.ctx.lineTo(cx + 11, cy);
    albedo.ctx.lineTo(cx, cy + 11);
    albedo.ctx.lineTo(cx - 11, cy);
    albedo.ctx.closePath();
    albedo.ctx.fill();

    rough.ctx.fillStyle = '#303030';
    rough.ctx.beginPath();
    rough.ctx.moveTo(cx, cy - 11);
    rough.ctx.lineTo(cx + 11, cy);
    rough.ctx.lineTo(cx, cy + 11);
    rough.ctx.lineTo(cx - 11, cy);
    rough.ctx.closePath();
    rough.ctx.fill();

    bump.ctx.fillStyle = '#e6e6e6';
    bump.ctx.beginPath();
    bump.ctx.moveTo(cx, cy - 11);
    bump.ctx.lineTo(cx + 11, cy);
    bump.ctx.lineTo(cx, cy + 11);
    bump.ctx.lineTo(cx - 11, cy);
    bump.ctx.closePath();
    bump.ctx.fill();
  }

  return {
    map: configureTilingTexture(new THREE.CanvasTexture(albedo.canvas), true),
    roughnessMap: configureTilingTexture(new THREE.CanvasTexture(rough.canvas), false),
    bumpMap: configureTilingTexture(new THREE.CanvasTexture(bump.canvas), false),
  };
}

/**
 * Erzeugt abgestimmte 512×512 PBR-Maps für warme Kalkstein-/Travertin-Wandpaneele.
 */
export function createArchitecturalWallPBR() {
  const size = 512;
  const rand = createSeededRandom(8842);

  const albedo = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const bump = makeCanvas(size, size);

  albedo.ctx.fillStyle = '#dfd8c9';
  albedo.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#b4b4b4';
  rough.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#c8c8c8';
  bump.ctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 2;
  const pw = size / cols;
  const ph = size / rows;
  const palette = ['#dfd8c9', '#d5cdbc', '#dcd4c4', '#e2dbcd'];

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : pw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * pw + offset;
      const y = r * ph;
      const shade = palette[Math.floor(rand() * palette.length)];
      albedo.ctx.fillStyle = shade;
      albedo.ctx.fillRect(x, y, pw, ph);

      const roughTone = 165 + Math.floor(rand() * 35);
      rough.ctx.fillStyle = `rgb(${roughTone},${roughTone},${roughTone})`;
      rough.ctx.fillRect(x, y, pw, ph);

      albedo.ctx.strokeStyle = 'rgba(116, 108, 94, 0.42)';
      albedo.ctx.lineWidth = 3;
      albedo.ctx.strokeRect(x, y, pw, ph);

      rough.ctx.strokeStyle = '#dcdcdc';
      rough.ctx.lineWidth = 4;
      rough.ctx.strokeRect(x, y, pw, ph);

      bump.ctx.strokeStyle = '#5a5a5a';
      bump.ctx.lineWidth = 4;
      bump.ctx.strokeRect(x, y, pw, ph);
    }
  }

  // Feine Travertin-Körnung & horizontale Porenlinien
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 3 + rand() * 14;
    const h = 1 + rand() * 2;
    albedo.ctx.fillStyle = i % 2 === 0 ? 'rgba(140,130,112,0.1)' : 'rgba(255,252,245,0.12)';
    albedo.ctx.fillRect(x, y, w, h);

    bump.ctx.fillStyle = i % 2 === 0 ? 'rgba(90,90,90,0.22)' : 'rgba(225,225,225,0.18)';
    bump.ctx.fillRect(x, y, w, h);
  }

  return {
    map: configureTilingTexture(new THREE.CanvasTexture(albedo.canvas), true),
    roughnessMap: configureTilingTexture(new THREE.CanvasTexture(rough.canvas), false),
    bumpMap: configureTilingTexture(new THREE.CanvasTexture(bump.canvas), false),
  };
}

/**
 * 5 diagonale volumetrische Sonnenstrahlen aus dem Glas-Oberlicht ins Atrium (1 einziges Mesh).
 */
export function createSunbeamShafts() {
  const zPositions = [-4, -15, -26, -37, -48];
  const baseGeo = new THREE.CylinderGeometry(0.85, 2.05, 16.5, 12, 1, true);
  const parts = [];
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, 0, -0.34));
  const scale = new THREE.Vector3(1, 1, 1);

  for (let i = 0; i < zPositions.length; i++) {
    pos.set(1.8 + (i % 2 === 0 ? 0.6 : -0.4), 7.1, zPositions[i]);
    mat4.compose(pos, quat, scale);
    const cloned = baseGeo.clone();
    cloned.applyMatrix4(mat4);
    parts.push(cloned);
  }
  baseGeo.dispose();

  const merged = mergeGeometries(parts, false);
  for (let i = 0; i < parts.length; i++) {
    parts[i].dispose();
  }
  merged?.computeBoundingSphere();

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#fff2cc') },
      uOpacity: { value: 0.026 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float verticalFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
        float edgeFade = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.35);
        float alpha = uOpacity * verticalFade * edgeFade;
        gl_FragColor = vec4(uColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(merged, mat);
  mesh.userData.noAO = true;
  mesh.renderOrder = 3;
  return mesh;
}

/**
 * 140 warmgoldene, sanft driftende Staub-/Lichtpartikel im Atrium (1 THREE.Points, 100 % GPU-animiert).
 */
export function createAtriumDustMotes() {
  const count = 140;
  const rand = createSeededRandom(5591);
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * 20;
    positions[i * 3 + 1] = 1.5 + rand() * 11.3;
    positions[i * 3 + 2] = -48 + rand() * 54;
    speeds[i] = 0.08 + rand() * 0.16;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const sprite = makeCanvas(64, 64);
  const grad = sprite.ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 246, 214, 1)');
  grad.addColorStop(0.45, 'rgba(255, 232, 175, 0.5)');
  grad.addColorStop(1, 'rgba(255, 224, 150, 0)');
  sprite.ctx.fillStyle = grad;
  sprite.ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(sprite.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMap: { value: tex },
      uColor: { value: new THREE.Color('#fff1c9') },
      uOpacity: { value: 0.45 },
    },
    vertexShader: `
      attribute float aSpeed;
      attribute float aPhase;
      uniform float uTime;
      void main() {
        vec3 p = position;
        p.y = 1.5 + mod(p.y - 1.5 + aSpeed * uTime, 11.3);
        p.x += sin(uTime * 0.45 + aPhase) * 0.18;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(24.0 / max(-mvPosition.z, 1.0), 2.0, 14.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        vec4 texel = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(texel.rgb * uColor, texel.a * uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.userData.noAO = true;
  points.userData.update = (dt) => {
    mat.uniforms.uTime.value += dt;
  };

  return points;
}

let cachedContactShadowTex = null;

/**
 * Gecachte 128×128 weiche Kontakt-Schatten-Textur für geerdete NPCs & Bots.
 */
export function createContactShadowTexture() {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 18, 22, 0.55)');
  grad.addColorStop(0.55, 'rgba(15, 18, 22, 0.24)');
  grad.addColorStop(1, 'rgba(15, 18, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedContactShadowTex = tex;
  return tex;
}
