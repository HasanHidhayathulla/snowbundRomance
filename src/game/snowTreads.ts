/**
 * Lingering & Gradually Settling Snow Tread Mark System for Snowbound Hearts
 * Stamps unique embossed tire tracks behind all 4 wheels of the Heartplow
 * that linger on the snow surface and fade out smoothly as the snow settles.
 */

import * as THREE from 'three';

const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _up = new THREE.Vector3(0, 1, 0);
const _color = new THREE.Color();
const _white = new THREE.Color(0xffffff);

interface TreadMarkSlot {
  active: boolean;
  age: number;
  maxLife: number;
  x: number;
  z: number;
  rotation: number;
  baseWidth: number;
  baseLength: number;
  initialSettle: number;
}

const DECAL_ATLAS_OFFSETS: Record<string, [number, number]> = {
  heart: [0.0, 0.5],
  snowflake: [0.5, 0.5],
  flame: [0.0, 0.0],
  sparkles: [0.5, 0.0],
};

export class SnowTreadSystem {
  private maxMarks = 560;
  private marks: TreadMarkSlot[] = [];
  private cursor: number = 0;

  private mesh: THREE.InstancedMesh;
  private texture: THREE.CanvasTexture;
  private material: THREE.MeshStandardMaterial;

  private settleArray: Float32Array;
  private atlasArray: Float32Array;
  private settleAttr: THREE.InstancedBufferAttribute;
  private atlasAttr: THREE.InstancedBufferAttribute;

  constructor(scene: THREE.Scene, maxAnisotropy: number = 4) {
    this.texture = this.createSnowTreadAtlas(maxAnisotropy);

    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);

    this.settleArray = new Float32Array(this.maxMarks);
    this.atlasArray = new Float32Array(this.maxMarks * 2);
    this.settleArray.fill(1.0);

    this.settleAttr = new THREE.InstancedBufferAttribute(this.settleArray, 1);
    this.settleAttr.setUsage(THREE.DynamicDrawUsage);
    this.atlasAttr = new THREE.InstancedBufferAttribute(this.atlasArray, 2);
    this.atlasAttr.setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('aSettle', this.settleAttr);
    geo.setAttribute('aAtlasOffset', this.atlasAttr);

    this.material = new THREE.MeshStandardMaterial({
      map: this.texture,
      roughness: 0.92,
      metalness: 0.02,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.material.customProgramCacheKey = () => 'heartplow-snow-treads-v1';
    this.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute float aSettle;
attribute vec2 aAtlasOffset;
varying float vSettle;`
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv = vMapUv * 0.5 + aAtlasOffset;
#endif
vSettle = aSettle;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying float vSettle;`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
float settleProgress = clamp(vSettle, 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.97, 1.0), settleProgress * 0.72);
diffuseColor.a *= (1.0 - settleProgress);`
        );
    };

    this.mesh = new THREE.InstancedMesh(geo, this.material, this.maxMarks);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 2;

    for (let i = 0; i < this.maxMarks; i++) {
      this.marks.push({
        active: false,
        age: 0,
        maxLife: 8.5,
        x: 0,
        z: 0,
        rotation: 0,
        baseWidth: 0.48,
        baseLength: 0.54,
        initialSettle: 0,
      });
      _mat4.makeScale(0, 0, 0);
      this.mesh.setMatrixAt(i, _mat4);
      _color.setRGB(1, 1, 1);
      this.mesh.setColorAt(i, _color);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
  }

  /**
   * Procedural 2x2 atlas of unique embossed snow tread patterns matching tractor decals:
   * (0,0)=Heart Chevron, (1,0)=Snowflake Crest, (0,1)=Hearth Flame, (1,1)=Starlight Rib
   */
  private createSnowTreadAtlas(maxAnisotropy: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const drawChevronTreadBase = (ox: number, oy: number) => {
      ctx.save();
      ctx.translate(ox, oy);

      // Soft compressed snow bed beneath tire track
      const bedGrad = ctx.createLinearGradient(16, 0, 112, 0);
      bedGrad.addColorStop(0, 'rgba(148, 163, 184, 0)');
      bedGrad.addColorStop(0.18, 'rgba(100, 116, 139, 0.24)');
      bedGrad.addColorStop(0.5, 'rgba(71, 85, 105, 0.18)');
      bedGrad.addColorStop(0.82, 'rgba(100, 116, 139, 0.24)');
      bedGrad.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = bedGrad;
      ctx.fillRect(16, 8, 96, 112);

      // Staggered angled V-chevron tractor lugs on left & right shoulders
      const drawLug = (lx: number, ly: number, dir: number) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(dir * 0.42);

        // Raised sunlit snow rim pushed out around lug
        ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
        ctx.beginPath();
        ctx.roundRect(-17, -7, 34, 14, 4);
        ctx.fill();

        // Deep pressed glacial-slate cavity
        ctx.fillStyle = 'rgba(51, 65, 85, 0.86)';
        ctx.beginPath();
        ctx.roundRect(-14, -4.5, 28, 9, 3);
        ctx.fill();

        ctx.restore();
      };

      drawLug(32, 26, 1);
      drawLug(96, 36, -1);
      drawLug(32, 66, 1);
      drawLug(96, 76, -1);
      drawLug(32, 102, 1);

      ctx.restore();
    };

    // Tile 1 (Top-Left: heart) -> UV offset (0.0, 0.5)
    drawChevronTreadBase(0, 0);
    {
      const drawMiniHeart = (cx: number, cy: number, r: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        ctx.moveTo(0, r * 0.9);
        ctx.bezierCurveTo(r * 1.15, r * 0.15, r * 0.95, -r * 0.85, 0, -r * 0.28);
        ctx.bezierCurveTo(-r * 0.95, -r * 0.85, -r * 1.15, r * 0.15, 0, r * 0.9);
        ctx.closePath();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
        ctx.stroke();
        ctx.fillStyle = 'rgba(71, 85, 105, 0.88)';
        ctx.fill();
        ctx.restore();
      };
      drawMiniHeart(64, 34, 12);
      drawMiniHeart(64, 88, 12);
    }

    // Tile 2 (Top-Right: snowflake) -> UV offset (0.5, 0.5)
    drawChevronTreadBase(128, 0);
    {
      const drawSnowflakeCrest = (cx: number, cy: number, r: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass === 0 ? 'rgba(248, 250, 252, 0.92)' : 'rgba(56, 85, 118, 0.9)';
          ctx.lineWidth = pass === 0 ? 4.5 : 2.2;
          ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * -r, Math.sin(a) * -r);
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            ctx.stroke();
          }
        }
        ctx.restore();
      };
      drawSnowflakeCrest(128 + 64, 36, 12);
      drawSnowflakeCrest(128 + 64, 90, 12);
    }

    // Tile 3 (Bottom-Left: flame) -> UV offset (0.0, 0.0)
    drawChevronTreadBase(0, 128);
    {
      const drawFlameCrest = (cx: number, cy: number, r: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        ctx.moveTo(0, r);
        ctx.quadraticCurveTo(r * 0.95, 0, 0, -r);
        ctx.quadraticCurveTo(-r * 0.95, 0, 0, r);
        ctx.closePath();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(254, 243, 199, 0.9)';
        ctx.stroke();
        ctx.fillStyle = 'rgba(82, 71, 95, 0.88)';
        ctx.fill();
        ctx.restore();
      };
      drawFlameCrest(64, 128 + 36, 13);
      drawFlameCrest(64, 128 + 90, 13);
    }

    // Tile 4 (Bottom-Right: sparkles) -> UV offset (0.5, 0.0)
    drawChevronTreadBase(128, 128);
    {
      const drawStarCrest = (cx: number, cy: number, size: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * (size * 0.34), Math.sin(a + Math.PI / 4) * (size * 0.34));
        }
        ctx.closePath();
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.94)';
        ctx.stroke();
        ctx.fillStyle = 'rgba(67, 78, 108, 0.9)';
        ctx.fill();
        ctx.restore();
      };
      drawStarCrest(128 + 64, 128 + 36, 13);
      drawStarCrest(128 + 64, 128 + 90, 13);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  /**
   * Stamp a single tire tread mark at world position (x, z)
   */
  public stampMark(
    x: number,
    z: number,
    rotation: number,
    isRearWheel: boolean,
    decalId: string,
    snowDepth: number,
    snowTintHex: number
  ) {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxMarks;

    const slot = this.marks[idx];
    slot.active = true;
    slot.age = 0;
    slot.maxLife = isRearWheel ? 8.5 : 6.8;
    slot.x = x;
    slot.z = z;
    slot.rotation = rotation;
    slot.baseWidth = isRearWheel ? 0.52 : 0.34;
    slot.baseLength = isRearWheel ? 0.56 : 0.48;
    // Slightly higher initial contrast on untouched powder, softer snow-caked track on cleared lane
    slot.initialSettle = snowDepth > 0.25 ? 0.0 : 0.16;

    const tile = DECAL_ATLAS_OFFSETS[decalId] || DECAL_ATLAS_OFFSETS.heart;
    this.atlasArray[idx * 2 + 0] = tile[0];
    this.atlasArray[idx * 2 + 1] = tile[1];
    this.atlasAttr.needsUpdate = true;

    // Tint slightly toward the level's ambient snow hue so tracks feel native to the biome
    _color.setHex(snowTintHex).lerp(_white, 0.35);
    this.mesh.setColorAt(idx, _color);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    this.settleArray[idx] = slot.initialSettle;
    this.settleAttr.needsUpdate = true;

    _pos.set(x, 0.051, z);
    _quat.setFromAxisAngle(_up, rotation);
    _scale.set(slot.baseWidth, 1, slot.baseLength);
    _mat4.compose(_pos, _quat, _scale);
    this.mesh.setMatrixAt(idx, _mat4);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Stamp all 4 tractor wheel tread marks along its current pose
   */
  public stampVehicleTracks(
    posX: number,
    posZ: number,
    heading: number,
    steerAngle: number,
    decalId: string,
    snowTintHex: number,
    getSnowDepthAt: (wx: number, wz: number) => number
  ) {
    const cosH = Math.cos(heading);
    const sinH = Math.sin(heading);

    // Rear heavy lugged wheels at local (±0.85, -0.60)
    const rearLX = posX + (-0.85) * cosH + (-0.60) * sinH;
    const rearLZ = posZ - (-0.85) * sinH + (-0.60) * cosH;
    const rearRX = posX + (0.85) * cosH + (-0.60) * sinH;
    const rearRZ = posZ - (0.85) * sinH + (-0.60) * cosH;

    // Front steered wheels at local (±0.75, +0.85)
    const frontLX = posX + (-0.75) * cosH + (0.85) * sinH;
    const frontLZ = posZ - (-0.75) * sinH + (0.85) * cosH;
    const frontRX = posX + (0.75) * cosH + (0.85) * sinH;
    const frontRZ = posZ - (0.75) * sinH + (0.85) * cosH;

    const frontHeading = heading + steerAngle;

    this.stampMark(rearLX, rearLZ, heading, true, decalId, getSnowDepthAt(rearLX, rearLZ), snowTintHex);
    this.stampMark(rearRX, rearRZ, heading, true, decalId, getSnowDepthAt(rearRX, rearRZ), snowTintHex);
    this.stampMark(frontLX, frontLZ, frontHeading, false, decalId, getSnowDepthAt(frontLX, frontLZ), snowTintHex);
    this.stampMark(frontRX, frontRZ, frontHeading, false, decalId, getSnowDepthAt(frontRX, frontRZ), snowTintHex);
  }

  /**
   * Gradually settle and fade tread marks over time (faster during blizzards)
   */
  public update(dt: number, snowAccumulationRate: number = 0) {
    // Wind-blown snow fills in tracks noticeably faster during blizzards
    const settleSpeedMult = snowAccumulationRate > 0 ? 1.0 + snowAccumulationRate * 11.0 : 1.0;

    let anyUpdated = false;

    for (let i = 0; i < this.maxMarks; i++) {
      const m = this.marks[i];
      if (!m.active) continue;

      anyUpdated = true;
      m.age += dt * settleSpeedMult;

      if (m.age >= m.maxLife) {
        m.active = false;
        this.settleArray[i] = 1.0;
        _mat4.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, _mat4);
        continue;
      }

      const lifeT = m.age / m.maxLife;
      // Linger crisply for the first 32% of life, then smoothly settle as snow fills back in
      let settleFactor = 0.0;
      if (lifeT > 0.32) {
        const p = (lifeT - 0.32) / 0.68;
        settleFactor = p * p * (3 - 2 * p);
      }
      const totalSettle = Math.min(1.0, m.initialSettle + (1.0 - m.initialSettle) * settleFactor);
      this.settleArray[i] = totalSettle;

      // Subtle track softening: edges slump slightly wider and sink closer to snow surface
      const slumpWidth = m.baseWidth * (1.0 + settleFactor * 0.14);
      const yOffset = 0.051 - settleFactor * 0.009;
      _pos.set(m.x, yOffset, m.z);
      _quat.setFromAxisAngle(_up, m.rotation);
      _scale.set(slumpWidth, 1, m.baseLength);
      _mat4.compose(_pos, _quat, _scale);
      this.mesh.setMatrixAt(i, _mat4);
    }

    if (anyUpdated) {
      this.settleAttr.needsUpdate = true;
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public clear() {
    for (let i = 0; i < this.maxMarks; i++) {
      this.marks[i].active = false;
      this.settleArray[i] = 1.0;
      _mat4.makeScale(0, 0, 0);
      this.mesh.setMatrixAt(i, _mat4);
    }
    this.settleAttr.needsUpdate = true;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
  }
}
