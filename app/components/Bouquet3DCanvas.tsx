"use client";

import { useEffect, useRef } from "react";

type Vec3 = [number, number, number];
type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number,
];

interface CurvedPetal {
  kind: "petal";
  /** 4 control points: base, leftMid, tip, rightMid */
  verts: [Vec3, Vec3, Vec3, Vec3];
  baseColor: [number, number, number];
  tipColor: [number, number, number];
  alpha?: number;
  emissive?: number;
  spread: Vec3;
  layer: number;
  enterStart: number;
  enterEnd: number;
  phase: number;
}

interface WrapFace {
  kind: "wrap";
  verts: Vec3[];
  color: [number, number, number];
  edgeColor?: [number, number, number];
  alpha?: number;
  emissive?: number;
  spread: Vec3;
  layer: number;
  enterStart: number;
  enterEnd: number;
}

interface StemLine {
  kind: "line";
  a: Vec3;
  b: Vec3;
  width: number;
  color: [number, number, number];
  spread: Vec3;
  layer: number;
  enterStart: number;
  enterEnd: number;
}

interface DriftingPetal3D {
  pos: Vec3;
  vel: Vec3;
  rot: number;
  vRot: number;
  swayPhase: number;
  size: number;
  color: [number, number, number];
  alpha: number;
  decay: number;
}

type Primitive = CurvedPetal | WrapFace | StemLine;

export interface Bouquet3DController {
  reset: () => void;
}

export type BouquetVariant = "center" | "left" | "right";

interface Bouquet3DCanvasProps {
  progressRef: React.MutableRefObject<number>;
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
  controllerRef?: React.MutableRefObject<Bouquet3DController | null>;
  onInteract?: () => void;
  onTap?: () => void;
  variant?: BouquetVariant;
}

function mulMat3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],

    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],

    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

function rotYMat(angle: number): Mat3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}

function rotXMat(angle: number): Mat3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [1, 0, 0, 0, c, -s, 0, s, c];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function makeFlowerBasis(upDir: Vec3): { right: Vec3; up: Vec3; fwd: Vec3 } {
  const up = normalize(upDir);
  const ref: Vec3 = Math.abs(up[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const right = normalize(cross(ref, up));
  const fwd = cross(up, right);
  return { right, up, fwd };
}

function localToWorld(
  origin: Vec3,
  basis: { right: Vec3; up: Vec3; fwd: Vec3 },
  lx: number,
  ly: number,
  lz: number
): Vec3 {
  return [
    origin[0] + basis.right[0] * lx + basis.up[0] * ly + basis.fwd[0] * lz,
    origin[1] + basis.right[1] * lx + basis.up[1] * ly + basis.fwd[1] * lz,
    origin[2] + basis.right[2] * lx + basis.up[2] * ly + basis.fwd[2] * lz,
  ];
}

const BREEZE_PETAL_COLORS: Array<[number, number, number]> = [
  [136, 178, 252], // Periwinkle hydrangea blue
  [172, 204, 255], // Soft sky hydrangea
  [255, 148, 118], // Sunset coral rose
  [255, 196, 158], // Warm peach rose
  [255, 242, 224], // Champagne cream highlight
];

interface BouquetPalette {
  wrapOuter: [number, number, number];
  wrapFold: [number, number, number];
  innerA: [number, number, number];
  innerB: [number, number, number];
  ribbonBase: [number, number, number];
  ribbonLight: [number, number, number];
  hydrangeaBase: [[number, number, number], [number, number, number], [number, number, number]];
  hydrangeaTip: [[number, number, number], [number, number, number], [number, number, number]];
  rosePalette: Array<{
    deep: [number, number, number];
    mid: [number, number, number];
    tip: [number, number, number];
  }>;
}

const BOUQUET_PALETTES: Record<BouquetVariant, BouquetPalette> = {
  center: {
    wrapOuter: [36, 48, 76],
    wrapFold: [26, 36, 60],
    innerA: [246, 232, 218],
    innerB: [166, 190, 236],
    ribbonBase: [238, 162, 134],
    ribbonLight: [255, 214, 192],
    hydrangeaBase: [
      [88, 124, 214],
      [126, 168, 246],
      [108, 146, 232],
    ],
    hydrangeaTip: [
      [154, 188, 255],
      [214, 230, 255],
      [184, 210, 255],
    ],
    rosePalette: [
      { deep: [216, 94, 78], mid: [248, 146, 118], tip: [255, 212, 188] },
      { deep: [228, 134, 102], mid: [252, 178, 146], tip: [255, 228, 208] },
      { deep: [208, 88, 86], mid: [244, 138, 126], tip: [255, 204, 192] },
      { deep: [226, 158, 126], mid: [248, 198, 172], tip: [255, 238, 224] },
      { deep: [224, 114, 92], mid: [250, 162, 136], tip: [255, 220, 202] },
      { deep: [232, 152, 118], mid: [252, 192, 164], tip: [255, 234, 218] },
      { deep: [214, 98, 84], mid: [246, 148, 124], tip: [255, 212, 194] },
    ],
  },
  left: {
    wrapOuter: [78, 54, 76],
    wrapFold: [58, 38, 58],
    innerA: [250, 236, 240],
    innerB: [216, 188, 236],
    ribbonBase: [240, 168, 188],
    ribbonLight: [255, 216, 228],
    hydrangeaBase: [
      [154, 128, 214],
      [194, 172, 244],
      [174, 150, 230],
    ],
    hydrangeaTip: [
      [212, 196, 255],
      [242, 234, 255],
      [226, 214, 255],
    ],
    rosePalette: [
      { deep: [216, 102, 134], mid: [246, 154, 178], tip: [255, 218, 230] },
      { deep: [228, 136, 156], mid: [250, 184, 198], tip: [255, 232, 238] },
      { deep: [204, 94, 128], mid: [238, 146, 174], tip: [255, 212, 226] },
      { deep: [232, 166, 176], mid: [250, 204, 212], tip: [255, 240, 242] },
      { deep: [220, 116, 146], mid: [248, 168, 190], tip: [255, 224, 234] },
      { deep: [228, 148, 168], mid: [252, 192, 208], tip: [255, 236, 242] },
      { deep: [210, 104, 136], mid: [244, 156, 182], tip: [255, 218, 230] },
    ],
  },
  right: {
    wrapOuter: [44, 70, 74],
    wrapFold: [32, 52, 56],
    innerA: [252, 242, 222],
    innerB: [178, 212, 226],
    ribbonBase: [238, 192, 128],
    ribbonLight: [255, 228, 182],
    hydrangeaBase: [
      [108, 162, 216],
      [148, 196, 242],
      [126, 178, 230],
    ],
    hydrangeaTip: [
      [182, 218, 255],
      [226, 242, 255],
      [204, 230, 255],
    ],
    rosePalette: [
      { deep: [222, 156, 78], mid: [250, 198, 124], tip: [255, 236, 196] },
      { deep: [230, 172, 98], mid: [252, 212, 150], tip: [255, 242, 212] },
      { deep: [218, 134, 88], mid: [248, 182, 134], tip: [255, 228, 200] },
      { deep: [234, 188, 120], mid: [252, 222, 172], tip: [255, 246, 224] },
      { deep: [224, 148, 86], mid: [250, 194, 134], tip: [255, 234, 202] },
      { deep: [232, 178, 108], mid: [254, 216, 160], tip: [255, 244, 216] },
      { deep: [218, 146, 82], mid: [248, 192, 128], tip: [255, 232, 198] },
    ],
  },
};

function buildJoyrideBouquetGeometry(variant: BouquetVariant = "center"): Primitive[] {
  const prims: Primitive[] = [];
  const pal = BOUQUET_PALETTES[variant];

  const coneSegs = variant === "center" ? 18 : 14;
  const bottomY = 102;
  const waistY = 44;
  const topY = -16;
  const rBottom = 14;
  const rWaist = 21;
  const rTop = 63;

  const wrapOuter = pal.wrapOuter;
  const wrapFold = pal.wrapFold;
  const innerChampagne = pal.innerA;
  const innerPeriwinkle = pal.innerB;

  for (let i = 0; i < coneSegs; i++) {
    const a0 = (Math.PI * 2 * i) / coneSegs;
    const a1 = (Math.PI * 2 * (i + 1)) / coneSegs;
    const midA = (a0 + a1) * 0.5;

    const back0 = Math.max(0, -Math.cos(a0)) * 30 + Math.sin(a0 * 3) * 3;
    const back1 = Math.max(0, -Math.cos(a1)) * 30 + Math.sin(a1 * 3) * 3;

    const pBot0: Vec3 = [Math.sin(a0) * rBottom, bottomY, Math.cos(a0) * rBottom];
    const pBot1: Vec3 = [Math.sin(a1) * rBottom, bottomY, Math.cos(a1) * rBottom];
    const pWaist0: Vec3 = [Math.sin(a0) * rWaist, waistY, Math.cos(a0) * rWaist];
    const pWaist1: Vec3 = [Math.sin(a1) * rWaist, waistY, Math.cos(a1) * rWaist];
    const pTop0: Vec3 = [
      Math.sin(a0) * (rTop + back0 * 0.24),
      topY - back0,
      Math.cos(a0) * (rTop + back0 * 0.24),
    ];
    const pTop1: Vec3 = [
      Math.sin(a1) * (rTop + back1 * 0.24),
      topY - back1,
      Math.cos(a1) * (rTop + back1 * 0.24),
    ];

    prims.push({
      kind: "wrap",
      verts: [pBot0, pBot1, pWaist1, pWaist0],
      color: wrapFold,
      edgeColor: [98, 122, 168],
      spread: [0, 36, 0],
      layer: 0.15,
      enterStart: 0.02,
      enterEnd: 0.22,
    });

    prims.push({
      kind: "wrap",
      verts: [pWaist0, pWaist1, pTop1, pTop0],
      color: i % 2 === 0 ? wrapOuter : wrapFold,
      edgeColor: [112, 138, 186],
      spread: [Math.sin(midA) * 14, 24, Math.cos(midA) * 14],
      layer: 0.25,
      enterStart: 0.05,
      enterEnd: 0.26,
    });

    const rIn = rTop * 0.91;
    const pIn0: Vec3 = [
      Math.sin(a0) * rIn,
      topY - back0 * 0.88 - 5,
      Math.cos(a0) * rIn,
    ];
    const pIn1: Vec3 = [
      Math.sin(a1) * rIn,
      topY - back1 * 0.88 - 5,
      Math.cos(a1) * rIn,
    ];
    const pMid0: Vec3 = [
      Math.sin(a0) * (rWaist * 0.9),
      waistY - 10,
      Math.cos(a0) * (rWaist * 0.9),
    ];
    const pMid1: Vec3 = [
      Math.sin(a1) * (rWaist * 0.9),
      waistY - 10,
      Math.cos(a1) * (rWaist * 0.9),
    ];

    prims.push({
      kind: "wrap",
      verts: [pMid0, pMid1, pIn1, pIn0],
      color: i % 3 === 0 ? innerPeriwinkle : innerChampagne,
      spread: [Math.sin(midA) * 20, 14, Math.cos(midA) * 20],
      layer: 0.35,
      enterStart: 0.08,
      enterEnd: 0.28,
    });
  }

  // Satin ribbon & bow
  const ribbonBase = pal.ribbonBase;
  const ribbonLight = pal.ribbonLight;
  const bandR = rWaist + 2;

  for (let i = 0; i < coneSegs; i++) {
    const a0 = (Math.PI * 2 * i) / coneSegs;
    const a1 = (Math.PI * 2 * (i + 1)) / coneSegs;
    prims.push({
      kind: "wrap",
      verts: [
        [Math.sin(a0) * bandR, waistY - 4.5, Math.cos(a0) * bandR],
        [Math.sin(a1) * bandR, waistY - 4.5, Math.cos(a1) * bandR],
        [Math.sin(a1) * bandR, waistY + 5, Math.cos(a1) * bandR],
        [Math.sin(a0) * bandR, waistY + 5, Math.cos(a0) * bandR],
      ],
      color: ribbonBase,
      emissive: 0.14,
      spread: [0, 26, 0],
      layer: 0.2,
      enterStart: 0.1,
      enterEnd: 0.28,
    });
  }

  const bowZ = bandR + 2;
  for (const side of [-1, 1] as const) {
    prims.push({
      kind: "petal",
      verts: [
        [0, waistY, bowZ],
        [side * 16, waistY - 14, bowZ + 8],
        [side * 28, waistY + 1, bowZ + 5],
        [side * 16, waistY + 11, bowZ + 4],
      ],
      baseColor: ribbonBase,
      tipColor: ribbonLight,
      emissive: 0.14,
      spread: [side * 26, 22, 16],
      layer: 0.3,
      enterStart: 0.12,
      enterEnd: 0.3,
      phase: side * 1.2,
    });
    prims.push({
      kind: "wrap",
      verts: [
        [side * 2, waistY + 4, bowZ + 1],
        [side * 8, waistY + 5, bowZ + 2],
        [side * 16, waistY + 40, bowZ + 9],
        [side * 9, waistY + 38, bowZ + 8],
      ],
      color: ribbonBase,
      emissive: 0.12,
      spread: [side * 14, 34, 14],
      layer: 0.25,
      enterStart: 0.12,
      enterEnd: 0.3,
    });
  }

  // Sculpted 3D Sunset Garden Rose (3 layered cupped whorls: tight core + mid + lush outer)
  const addSunsetRose = (
    center: Vec3,
    upDir: Vec3,
    scale: number,
    deepCol: [number, number, number],
    midCol: [number, number, number],
    tipCol: [number, number, number],
    idx: number,
    enterStart: number
  ) => {
    const basis = makeFlowerBasis(upDir);
    const dirNorm = normalize(upDir);
    const stemEnd = Math.min(0.94, enterStart + 0.16);

    prims.push({
      kind: "line",
      a: [center[0] * 0.2, waistY - 10, center[2] * 0.2],
      b: center,
      width: 2.3,
      color: [96, 134, 126],
      spread: [dirNorm[0] * 18, -32, dirNorm[2] * 18],
      layer: 0.4,
      enterStart,
      enterEnd: stemEnd,
    });

    const rings = [
      { count: 4, rBase: 2.0, rMid: 6.8, rTip: 5.2, hMid: 9.0, hTip: 14.5, w: 4.8, baseC: deepCol, tipC: midCol, layer: 0.72 },
      { count: 5, rBase: 3.4, rMid: 11.4, rTip: 10.6, hMid: 8.4, hTip: 14.2, w: 7.0, baseC: midCol, tipC: tipCol, layer: 0.82 },
      { count: 6, rBase: 4.8, rMid: 15.8, rTip: 17.5, hMid: 6.8, hTip: 10.4, w: 8.6, baseC: midCol, tipC: tipCol, layer: 0.9 },
    ];

    rings.forEach((ring, rIdx) => {
      for (let i = 0; i < ring.count; i++) {
        const a = (Math.PI * 2 * i) / ring.count + rIdx * 0.65 + idx * 0.45;
        const ca = Math.cos(a);
        const sa = Math.sin(a);

        const pBase = localToWorld(center, basis, ca * ring.rBase * scale, 0.5 * scale, sa * ring.rBase * scale);
        const pLeft = localToWorld(
          center,
          basis,
          (ca * ring.rMid - sa * ring.w) * scale,
          ring.hMid * scale,
          (sa * ring.rMid + ca * ring.w) * scale
        );
        const pTip = localToWorld(
          center,
          basis,
          ca * ring.rTip * scale,
          ring.hTip * scale,
          sa * ring.rTip * scale
        );
        const pRight = localToWorld(
          center,
          basis,
          (ca * ring.rMid + sa * ring.w) * scale,
          ring.hMid * scale,
          (sa * ring.rMid - ca * ring.w) * scale
        );

        const out = localToWorld([0, 0, 0], basis, ca, 0.38, sa);
        const pStart = Math.min(0.84, enterStart + 0.012 + rIdx * 0.012 + i * 0.003);
        const pEnd = Math.min(0.98, pStart + 0.15);

        prims.push({
          kind: "petal",
          verts: [pBase, pLeft, pTip, pRight],
          baseColor: ring.baseC,
          tipColor: ring.tipC,
          emissive: 0.16,
          spread: [
            out[0] * (32 + rIdx * 8) + dirNorm[0] * 18,
            out[1] * 26 - 28,
            out[2] * (32 + rIdx * 8) + dirNorm[2] * 18,
          ],
          layer: ring.layer,
          enterStart: pStart,
          enterEnd: pEnd,
          phase: idx * 1.2 + rIdx * 0.8 + i * 0.6,
        });
      }
    });
  };

  // Sculpted 3D Blue-Periwinkle Hydrangea Cluster (dome of 11 delicate 4-petal sky-blue florets)
  const addHydrangeaCluster = (
    center: Vec3,
    upDir: Vec3,
    scale: number,
    idx: number,
    enterStart: number
  ) => {
    const basis = makeFlowerBasis(upDir);
    const dirNorm = normalize(upDir);
    const stemEnd = Math.min(0.94, enterStart + 0.16);

    prims.push({
      kind: "line",
      a: [center[0] * 0.22, waistY - 10, center[2] * 0.22],
      b: center,
      width: 2.1,
      color: [98, 136, 134],
      spread: [dirNorm[0] * 18, -32, dirNorm[2] * 18],
      layer: 0.42,
      enterStart,
      enterEnd: stemEnd,
    });

    // Center bouquet uses 7 lush florets; side bouquets render ONCE at crisp DPR=2 with 7 florets too (0% runtime CPU!)
    const floretOffsets: Array<[number, number, number]> = [
      [0, 12, 0],
      [9.5, 9, 4.5],
      [-9.5, 9, 4.5],
      [5, 9, -9],
      [-5, 9, -9],
      [12, 4, 7],
      [-12, 4, 7],
    ];
    const floretScale = scale * 1.15;

    floretOffsets.forEach(([ox, oy, oz], fIdx) => {
      const fCenter = localToWorld(center, basis, ox * scale, oy * scale, oz * scale);
      const localNormal = normalize([ox, oy + 8, oz]);
      const fBasis = makeFlowerBasis(
        localToWorld([0, 0, 0], basis, localNormal[0], localNormal[1], localNormal[2])
      );
      const colIdx = (fIdx + idx) % 3;
      const baseCol = pal.hydrangeaBase[colIdx];
      const tipCol = pal.hydrangeaTip[colIdx];

      for (let p = 0; p < 4; p++) {
        const a = (Math.PI * 2 * p) / 4 + fIdx * 0.45;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const pBase = fCenter;
        const pLeft = localToWorld(fCenter, fBasis, (ca * 3.8 - sa * 3.2) * floretScale, 1.4 * floretScale, (sa * 3.8 + ca * 3.2) * floretScale);
        const pTip = localToWorld(fCenter, fBasis, ca * 7.2 * floretScale, 0.8 * floretScale, sa * 7.2 * floretScale);
        const pRight = localToWorld(fCenter, fBasis, (ca * 3.8 + sa * 3.2) * floretScale, 1.4 * floretScale, (sa * 3.8 - ca * 3.2) * floretScale);

        const pStart = Math.min(0.85, enterStart + 0.015 + fIdx * 0.005);
        const pEnd = Math.min(0.99, pStart + 0.14);

        prims.push({
          kind: "petal",
          verts: [pBase, pLeft, pTip, pRight],
          baseColor: baseCol,
          tipColor: tipCol,
          emissive: 0.22,
          spread: [
            dirNorm[0] * 24 + ox * 1.4,
            -28 + oy * 0.8,
            dirNorm[2] * 24 + oz * 1.4,
          ],
          layer: 0.86,
          enterStart: pStart,
          enterEnd: pEnd,
          phase: idx * 1.3 + fIdx * 0.5 + p,
        });
      }
    });
  };

  // Silver-blue Eucalyptus foliage leaves
  const addEucalyptusLeaf = (
    base: Vec3,
    dir: Vec3,
    length: number,
    leafW: number,
    baseCol: [number, number, number],
    tipCol: [number, number, number],
    idx: number,
    enterStart: number
  ) => {
    const basis = makeFlowerBasis(dir);
    const dirNorm = normalize(dir);
    const pBase = base;
    const pLeft = localToWorld(base, basis, leafW, length * 0.42, 4);
    const pTip = localToWorld(base, basis, 0, length, 8);
    const pRight = localToWorld(base, basis, -leafW, length * 0.42, 4);

    prims.push({
      kind: "petal",
      verts: [pBase, pLeft, pTip, pRight],
      baseColor: baseCol,
      tipColor: tipCol,
      emissive: 0.1,
      spread: [dirNorm[0] * 50, dirNorm[1] * 32 - 14, dirNorm[2] * 50],
      layer: 0.92,
      enterStart,
      enterEnd: Math.min(0.96, enterStart + 0.16),
      phase: idx * 0.85,
    });
  };

  // 7 Lush Garden Roses
  const roseLayout: Array<{ pos: Vec3; dir: Vec3; scale: number }> = [
    { pos: [0, -54, 6], dir: [0, -1, 0.14], scale: 1.12 },
    { pos: [-26, -44, 18], dir: [-0.36, -0.88, 0.3], scale: 1.0 },
    { pos: [26, -45, 16], dir: [0.36, -0.88, 0.28], scale: 1.0 },
    { pos: [2, -34, 34], dir: [0.04, -0.74, 0.66], scale: 0.98 },
    { pos: [-22, -48, -20], dir: [-0.3, -0.88, -0.34], scale: 0.96 },
    { pos: [24, -48, -18], dir: [0.32, -0.88, -0.32], scale: 0.96 },
    { pos: [0, -48, -32], dir: [0, -0.82, -0.56], scale: 0.94 },
  ];

  roseLayout.forEach((r, idx) => {
    const rc = pal.rosePalette[idx % pal.rosePalette.length];
    addSunsetRose(r.pos, r.dir, r.scale, rc.deep, rc.mid, rc.tip, idx, 0.14 + idx * 0.055);
  });

  // 7 Dreamy Sky-Blue / Periwinkle Hydrangea Domes nestled around the sunset roses
  const hydrangeaSpecs: Array<{ pos: Vec3; dir: Vec3; scale: number }> = [
    { pos: [-18, -50, 2], dir: [-0.26, -0.94, 0.06], scale: 1.05 },
    { pos: [19, -50, 2], dir: [0.26, -0.94, 0.06], scale: 1.05 },
    { pos: [-38, -34, 6], dir: [-0.58, -0.78, 0.14], scale: 0.96 },
    { pos: [38, -34, 6], dir: [0.58, -0.78, 0.14], scale: 0.96 },
    { pos: [-20, -28, 32], dir: [-0.32, -0.68, 0.64], scale: 0.92 },
    { pos: [20, -28, 32], dir: [0.32, -0.68, 0.64], scale: 0.92 },
    { pos: [0, -54, -14], dir: [0, -0.94, -0.3], scale: 1.0 },
  ];

  hydrangeaSpecs.forEach((h, idx) =>
    addHydrangeaCluster(h.pos, h.dir, h.scale, idx, 0.18 + idx * 0.06)
  );

  // Silver-blue eucalyptus foliage framing the bouquet
  const leafCount = 14;
  for (let i = 0; i < leafCount; i++) {
    const a = (Math.PI * 2 * i) / leafCount + 0.14;
    const base: Vec3 = [Math.sin(a) * 34, -18, Math.cos(a) * 34];
    const dir: Vec3 = [Math.sin(a) * 0.72, -0.68, Math.cos(a) * 0.72];
    const isLight = i % 2 === 0;
    addEucalyptusLeaf(
      base,
      dir,
      40 + (i % 3) * 6,
      8.2,
      isLight ? [76, 114, 116] : [62, 96, 102],
      isLight ? [126, 164, 168] : [104, 142, 148],
      i,
      0.22 + (i / leafCount) * 0.52
    );
  }

  return prims;
}

const DEFAULT_ROT: Mat3 = mulMat3(rotXMat(0.22), rotYMat(-0.2));

export default function Bouquet3DCanvas({
  progressRef,
  parallaxRef,
  controllerRef,
  onInteract,
  onTap,
  variant = "center",
}: Bouquet3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitZoneRef = useRef<HTMLDivElement | null>(null);
  const onInteractRef = useRef(onInteract);
  const onTapRef = useRef(onTap);
  const isSide = false;

  useEffect(() => {
    onInteractRef.current = onInteract;
    onTapRef.current = onTap;
  }, [onInteract, onTap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hitZone = hitZoneRef.current;
    if (!canvas || !hitZone) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const geometry = buildJoyrideBouquetGeometry(variant);
    const lightDir = normalize([0.36, -0.68, 0.64]);
    const driftingPetals: DriftingPetal3D[] = [];

    let width = canvas.clientWidth || (isSide ? 260 : 360);
    let height = canvas.clientHeight || (isSide ? 310 : 410);
    const maxDpr = isSide ? 1.5 : 1.25;
    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    let lastCanTouchRotate = false;

    const resize = () => {
      width = Math.max(180, canvas.clientWidth || (isSide ? 220 : 320));
      height = Math.max(220, canvas.clientHeight || (isSide ? 280 : 390));
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const initialRot: Mat3 =
      variant === "left"
        ? mulMat3(rotXMat(0.22), rotYMat(0.32))
        : variant === "right"
          ? mulMat3(rotXMat(0.22), rotYMat(-0.38))
          : ([...DEFAULT_ROT] as Mat3);

    let rotMat: Mat3 = [...initialRot] as Mat3;
    let velX = 0;
    let velY = 0;
    let zoom = 1;
    let targetZoom = 1;
    let rippleStart = -9999;
    let smoothTiltX = 0;
    let smoothTiltY = 0;
    let smoothScroll = 0;
    let interacted = false;

    const pointers = new Map<number, { x: number; y: number }>();
    let lastSingleX = 0;
    let lastSingleY = 0;
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let movedDist = 0;
    let lastPinchDist = 0;

    const spawnBreezePetals = () => {
      if (reducedMotion) return;
      for (let i = 0; i < 16; i++) {
        const theta = Math.random() * Math.PI * 2;
        const speed = 1.0 + Math.random() * 1.9;
        driftingPetals.push({
          pos: [
            (Math.random() - 0.5) * 54,
            -46 + (Math.random() - 0.5) * 30,
            (Math.random() - 0.5) * 54,
          ],
          vel: [
            Math.cos(theta) * speed + 0.35,
            -0.9 - Math.random() * 1.5,
            Math.sin(theta) * speed,
          ],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.1,
          swayPhase: Math.random() * Math.PI * 2,
          size: 4.5 + Math.random() * 3.5,
          color:
            BREEZE_PETAL_COLORS[
              Math.floor(Math.random() * BREEZE_PETAL_COLORS.length)
            ],
          alpha: 0.92,
          decay: 0.0085 + Math.random() * 0.006,
        });
      }
      if (driftingPetals.length > 52) {
        driftingPetals.splice(0, driftingPetals.length - 52);
      }
    };

    if (controllerRef) {
      controllerRef.current = {
        reset: () => {
          rotMat = [...initialRot] as Mat3;
          velX = 0;
          velY = 0;
          targetZoom = 1;
          rippleStart = performance.now();
        },
      };
    }

    const getPinchDist = () => {
      const pts = Array.from(pointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    };

    const markInteracted = () => {
      if (!interacted) {
        interacted = true;
        onInteractRef.current?.();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.stopPropagation();
      if (e.pointerType === "mouse") {
        hitZone.setPointerCapture(e.pointerId);
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        lastSingleX = e.clientX;
        lastSingleY = e.clientY;
        downX = e.clientX;
        downY = e.clientY;
        downTime = performance.now();
        movedDist = 0;
        velX = 0;
        velY = 0;
      } else if (pointers.size === 2) {
        lastPinchDist = getPinchDist();
        movedDist = 999;
        markInteracted();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        const dx = e.clientX - lastSingleX;
        const dy = e.clientY - lastSingleY;
        lastSingleX = e.clientX;
        lastSingleY = e.clientY;
        movedDist += Math.hypot(dx, dy);

        if (movedDist > 6) {
          markInteracted();
        }

        const sensitivity = 0.01;
        const ry = dx * sensitivity;
        const rx = -dy * sensitivity;

        rotMat = mulMat3(rotYMat(ry), rotMat);
        rotMat = mulMat3(rotXMat(rx), rotMat);

        velY = ry;
        velX = rx;
      } else if (pointers.size === 2) {
        const dist = getPinchDist();
        if (lastPinchDist > 0 && dist > 0) {
          const factor = dist / lastPinchDist;
          targetZoom = Math.max(0.8, Math.min(1.32, targetZoom * factor));
        }
        lastPinchDist = dist;
      }
    };

    const handlePointerEnd = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);

      if (pointers.size === 0) {
        const elapsed = performance.now() - downTime;
        const distFromDown = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (
          e.type === "pointerup" &&
          elapsed < 280 &&
          movedDist < 12 &&
          distFromDown < 12
        ) {
          rippleStart = performance.now();
          spawnBreezePetals();
          markInteracted();
          onTapRef.current?.();
        }
      } else if (pointers.size === 1) {
        const remaining = Array.from(pointers.values())[0];
        lastSingleX = remaining.x;
        lastSingleY = remaining.y;
      }
    };

    hitZone.addEventListener("pointerdown", handlePointerDown);
    hitZone.addEventListener("pointermove", handlePointerMove);
    hitZone.addEventListener("pointerup", handlePointerEnd);
    hitZone.addEventListener("pointercancel", handlePointerEnd);

    // Zero-allocation flat render slot pool (no per-frame closures or temporary arrays)
    interface RenderSlot {
      kind: 0 | 1 | 2 | 3; // 0=curved petal, 1=quad/floret, 2=stem line, 3=drifting petal
      z: number;
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      x3: number;
      y3: number;
      r: number;
      g: number;
      b: number;
      a: number;
      hasEdge: boolean;
      er: number;
      eg: number;
      eb: number;
      ea: number;
      lw: number;
    }

    const slotCapacity = geometry.length + 56;
    const slotPool: RenderSlot[] = Array.from({ length: slotCapacity }, () => ({
      kind: 0,
      z: 0,
      x0: 0,
      y0: 0,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      x3: 0,
      y3: 0,
      r: 0,
      g: 0,
      b: 0,
      a: 1,
      hasEdge: false,
      er: 0,
      eg: 0,
      eb: 0,
      ea: 0,
      lw: 1,
    }));
    const activeSlots: RenderSlot[] = [];

    const lx = lightDir[0];
    const ly = lightDir[1];
    const lz = lightDir[2];

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      // Side bouquets draw ONCE at full bloom (0% runtime CPU); center runs native 60fps
      if (!isSide) {
        rafId = window.requestAnimationFrame(render);
      }

      const targetScroll = isSide
        ? 1
        : Math.max(0, Math.min(1, progressRef.current));

      const tSec = (now - startTime) / 1000;

      smoothScroll = isSide
        ? 1
        : smoothScroll + (targetScroll - smoothScroll) * 0.25;
      smoothTiltX += (parallaxRef.current.x - smoothTiltX) * 0.1;
      smoothTiltY += (parallaxRef.current.y - smoothTiltY) * 0.1;
      zoom += (targetZoom - zoom) * 0.14;

      if (!isSide && pointers.size === 0) {
        if (Math.abs(velX) > 0.0002 || Math.abs(velY) > 0.0002) {
          rotMat = mulMat3(rotYMat(velY), rotMat);
          rotMat = mulMat3(rotXMat(velX), rotMat);
          velX *= 0.93;
          velY *= 0.93;
        } else if (!reducedMotion) {
          rotMat = mulMat3(rotYMat(0.0034), rotMat);
        }
      }

      const canTouchRotate = !isSide && targetScroll >= 0.78;
      if (canTouchRotate !== lastCanTouchRotate) {
        lastCanTouchRotate = canTouchRotate;
        hitZone.style.pointerEvents = canTouchRotate ? "auto" : "none";
      }

      if (!isSide && !reducedMotion && smoothScroll < 0.025 && targetScroll < 0.025) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      const rippleElapsed = (now - rippleStart) / 1000;
      const hasRipple =
        !isSide && rippleElapsed >= 0 && rippleElapsed < 1.35 && !reducedMotion;

      const scrollTilt = (1 - smoothScroll) * 0.24;
      const scrollYaw = (1 - smoothScroll) * -0.32;
      const m = mulMat3(
        rotXMat(-smoothTiltY * 0.14 + scrollTilt),
        mulMat3(rotYMat(smoothTiltX * 0.2 + scrollYaw), rotMat)
      );
      const m0 = m[0], m1 = m[1], m2 = m[2];
      const m3 = m[3], m4 = m[4], m5 = m[5];
      const m6 = m[6], m7 = m[7], m8 = m[8];

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + smoothTiltX * 8;
      const cy =
        height * 0.53 +
        smoothTiltY * 7 +
        (reducedMotion ? 0 : Math.sin(tSec * 1.25) * 3);
      const scaleFactor = (Math.min(width, height) / 246) * zoom;
      const fov = 570;
      const camZ = 500;

      let activeCount = 0;

      for (let i = 0; i < geometry.length; i++) {
        const item = geometry[i];

        const rawLocal = reducedMotion
          ? 1
          : (smoothScroll - item.enterStart) /
            Math.max(0.01, item.enterEnd - item.enterStart);
        const localP = rawLocal <= 0 ? 0 : rawLocal >= 1 ? 1 : rawLocal;
        if (localP <= 0.005) continue;

        const invP = 1 - localP;
        let totalSpread = invP * invP * invP;
        if (hasRipple) {
          const wave = rippleElapsed * 2.4 - item.layer * 0.85;
          if (wave > 0 && wave < Math.PI) {
            totalSpread += Math.sin(wave) * Math.exp(-rippleElapsed * 1.6) * 0.28;
          }
        }

        const offX = item.spread[0] * totalSpread + smoothTiltX * item.layer * 10;
        const offY = item.spread[1] * totalSpread + smoothTiltY * item.layer * 8;
        const offZ = item.spread[2] * totalSpread;

        const slot = slotPool[activeCount++];

        if (item.kind === "petal") {
          const breath =
            reducedMotion || isSide
              ? 0
              : Math.sin(tSec * 1.6 + item.phase) * 1.1 * item.layer;
          const by = offY + breath;

          const v0 = item.verts[0];
          const v1 = item.verts[1];
          const v2 = item.verts[2];
          const v3 = item.verts[3];

          const a0x = v0[0] + offX, a0y = v0[1] + by, a0z = v0[2] + offZ;
          const a1x = v1[0] + offX, a1y = v1[1] + by, a1z = v1[2] + offZ;
          const a2x = v2[0] + offX, a2y = v2[1] + by, a2z = v2[2] + offZ;
          const a3x = v3[0] + offX, a3y = v3[1] + by, a3z = v3[2] + offZ;

          const t0x = m0 * a0x + m1 * a0y + m2 * a0z;
          const t0y = m3 * a0x + m4 * a0y + m5 * a0z;
          const t0z = m6 * a0x + m7 * a0y + m8 * a0z;

          const t1x = m0 * a1x + m1 * a1y + m2 * a1z;
          const t1y = m3 * a1x + m4 * a1y + m5 * a1z;
          const t1z = m6 * a1x + m7 * a1y + m8 * a1z;

          const t2x = m0 * a2x + m1 * a2y + m2 * a2z;
          const t2y = m3 * a2x + m4 * a2y + m5 * a2z;
          const t2z = m6 * a2x + m7 * a2y + m8 * a2z;

          const t3x = m0 * a3x + m1 * a3y + m2 * a3z;
          const t3y = m3 * a3x + m4 * a3y + m5 * a3z;
          const t3z = m6 * a3x + m7 * a3y + m8 * a3z;

          const e1x = t1x - t0x, e1y = t1y - t0y, e1z = t1z - t0z;
          const e2x = t2x - t0x, e2y = t2y - t0y, e2z = t2z - t0z;
          const nx = e1y * e2z - e1z * e2y;
          const ny = e1z * e2x - e1x * e2z;
          const nz = e1x * e2y - e1y * e2x;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const ndl = Math.abs((nx * lx + ny * ly + nz * lz) / nLen);
          const shade = Math.min(
            1.08,
            0.72 + ndl * 0.34 + (item.emissive ?? 0) * 0.4
          );
          const mix = 0.42 + ndl * 0.36;

          const p0s = (fov / Math.max(100, camZ - t0z)) * scaleFactor;
          const p1s = (fov / Math.max(100, camZ - t1z)) * scaleFactor;
          const p2s = (fov / Math.max(100, camZ - t2z)) * scaleFactor;
          const p3s = (fov / Math.max(100, camZ - t3z)) * scaleFactor;

          // Straight polygon for tiny hydrangea florets (3x faster), smooth curves for roses
          slot.kind = item.layer === 0.86 || isSide ? 1 : 0;
          slot.z = (t0z + t1z + t2z + t3z) * 0.25;
          slot.x0 = cx + t0x * p0s;
          slot.y0 = cy + t0y * p0s;
          slot.x1 = cx + t1x * p1s;
          slot.y1 = cy + t1y * p1s;
          slot.x2 = cx + t2x * p2s;
          slot.y2 = cy + t2y * p2s;
          slot.x3 = cx + t3x * p3s;
          slot.y3 = cy + t3y * p3s;
          slot.r = Math.min(
            255,
            Math.round(
              (item.baseColor[0] * (1 - mix) + item.tipColor[0] * mix) * shade
            )
          );
          slot.g = Math.min(
            255,
            Math.round(
              (item.baseColor[1] * (1 - mix) + item.tipColor[1] * mix) * shade
            )
          );
          slot.b = Math.min(
            255,
            Math.round(
              (item.baseColor[2] * (1 - mix) + item.tipColor[2] * mix) * shade
            )
          );
          slot.a = (item.alpha ?? 0.98) * Math.min(1, localP * 1.45);
          slot.hasEdge = false;
        } else if (item.kind === "wrap") {
          const v0 = item.verts[0];
          const v1 = item.verts[1];
          const v2 = item.verts[2];
          const v3 = item.verts[3];

          const a0x = v0[0] + offX, a0y = v0[1] + offY, a0z = v0[2] + offZ;
          const a1x = v1[0] + offX, a1y = v1[1] + offY, a1z = v1[2] + offZ;
          const a2x = v2[0] + offX, a2y = v2[1] + offY, a2z = v2[2] + offZ;
          const a3x = v3[0] + offX, a3y = v3[1] + offY, a3z = v3[2] + offZ;

          const t0x = m0 * a0x + m1 * a0y + m2 * a0z;
          const t0y = m3 * a0x + m4 * a0y + m5 * a0z;
          const t0z = m6 * a0x + m7 * a0y + m8 * a0z;

          const t1x = m0 * a1x + m1 * a1y + m2 * a1z;
          const t1y = m3 * a1x + m4 * a1y + m5 * a1z;
          const t1z = m6 * a1x + m7 * a1y + m8 * a1z;

          const t2x = m0 * a2x + m1 * a2y + m2 * a2z;
          const t2y = m3 * a2x + m4 * a2y + m5 * a2z;
          const t2z = m6 * a2x + m7 * a2y + m8 * a2z;

          const t3x = m0 * a3x + m1 * a3y + m2 * a3z;
          const t3y = m3 * a3x + m4 * a3y + m5 * a3z;
          const t3z = m6 * a3x + m7 * a3y + m8 * a3z;

          const e1x = t1x - t0x, e1y = t1y - t0y, e1z = t1z - t0z;
          const e2x = t2x - t0x, e2y = t2y - t0y, e2z = t2z - t0z;
          const nx = e1y * e2z - e1z * e2y;
          const ny = e1z * e2x - e1x * e2z;
          const nz = e1x * e2y - e1y * e2x;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const ndl = Math.abs((nx * lx + ny * ly + nz * lz) / nLen);
          const shade = Math.min(
            1.06,
            0.74 + ndl * 0.3 + (item.emissive ?? 0) * 0.3
          );

          const p0s = (fov / Math.max(100, camZ - t0z)) * scaleFactor;
          const p1s = (fov / Math.max(100, camZ - t1z)) * scaleFactor;
          const p2s = (fov / Math.max(100, camZ - t2z)) * scaleFactor;
          const p3s = (fov / Math.max(100, camZ - t3z)) * scaleFactor;

          const alpha = (item.alpha ?? 0.98) * Math.min(1, localP * 1.45);
          slot.kind = 1;
          slot.z = (t0z + t1z + t2z + t3z) * 0.25;
          slot.x0 = cx + t0x * p0s;
          slot.y0 = cy + t0y * p0s;
          slot.x1 = cx + t1x * p1s;
          slot.y1 = cy + t1y * p1s;
          slot.x2 = cx + t2x * p2s;
          slot.y2 = cy + t2y * p2s;
          slot.x3 = cx + t3x * p3s;
          slot.y3 = cy + t3y * p3s;
          slot.r = Math.min(255, Math.round(item.color[0] * shade));
          slot.g = Math.min(255, Math.round(item.color[1] * shade));
          slot.b = Math.min(255, Math.round(item.color[2] * shade));
          slot.a = alpha;
          slot.hasEdge = Boolean(item.edgeColor);
          if (item.edgeColor) {
            slot.er = item.edgeColor[0];
            slot.eg = item.edgeColor[1];
            slot.eb = item.edgeColor[2];
            slot.ea = 0.28 * alpha;
            slot.lw = 0.65;
          }
        } else {
          const ax = item.a[0] + offX, ay = item.a[1] + offY, az = item.a[2] + offZ;
          const bx = item.b[0] + offX, by = item.b[1] + offY, bz = item.b[2] + offZ;

          const tax = m0 * ax + m1 * ay + m2 * az;
          const tay = m3 * ax + m4 * ay + m5 * az;
          const taz = m6 * ax + m7 * ay + m8 * az;

          const tbx = m0 * bx + m1 * by + m2 * bz;
          const tby = m3 * bx + m4 * by + m5 * bz;
          const tbz = m6 * bx + m7 * by + m8 * bz;

          const pas = (fov / Math.max(100, camZ - taz)) * scaleFactor;
          const pbs = (fov / Math.max(100, camZ - tbz)) * scaleFactor;

          slot.kind = 2;
          slot.z = (taz + tbz) * 0.5;
          slot.x0 = cx + tax * pas;
          slot.y0 = cy + tay * pas;
          slot.x1 = cx + tbx * pbs;
          slot.y1 = cy + tby * pbs;
          slot.r = item.color[0];
          slot.g = item.color[1];
          slot.b = item.color[2];
          slot.a = Math.min(1, localP * 1.5);
          slot.lw = Math.max(1, item.width * pas);
          slot.hasEdge = false;
        }
      }

      for (let i = driftingPetals.length - 1; i >= 0; i--) {
        const dp = driftingPetals[i];
        dp.pos[0] += dp.vel[0] + Math.sin(tSec * 2.2 + dp.swayPhase) * 0.35;
        dp.pos[1] += dp.vel[1];
        dp.pos[2] += dp.vel[2];
        dp.vel[0] *= 0.985;
        dp.vel[2] *= 0.985;
        dp.vel[1] += 0.032;
        dp.rot += dp.vRot;
        dp.alpha -= dp.decay;

        if (dp.alpha <= 0.02) {
          driftingPetals.splice(i, 1);
          continue;
        }
        if (activeCount >= slotCapacity) continue;

        const px = dp.pos[0], py = dp.pos[1], pz = dp.pos[2];
        const tpx = m0 * px + m1 * py + m2 * pz;
        const tpy = m3 * px + m4 * py + m5 * pz;
        const tpz = m6 * px + m7 * py + m8 * pz;
        const pps = (fov / Math.max(100, camZ - tpz)) * scaleFactor;

        const slot = slotPool[activeCount++];
        slot.kind = 3;
        slot.z = tpz;
        slot.x0 = cx + tpx * pps;
        slot.y0 = cy + tpy * pps;
        slot.x1 = Math.max(1.5, dp.size * pps);
        slot.y1 = dp.rot;
        slot.r = dp.color[0];
        slot.g = dp.color[1];
        slot.b = dp.color[2];
        slot.a = dp.alpha;
        slot.hasEdge = false;
      }

      activeSlots.length = activeCount;
      for (let i = 0; i < activeCount; i++) {
        activeSlots[i] = slotPool[i];
      }
      activeSlots.sort((a, b) => a.z - b.z);

      ctx.lineCap = "round";
      for (let i = 0; i < activeCount; i++) {
        const s = activeSlots[i];
        ctx.globalAlpha = s.a;
        if (s.kind === 0) {
          ctx.beginPath();
          ctx.moveTo(s.x0, s.y0);
          ctx.quadraticCurveTo(s.x1, s.y1, s.x2, s.y2);
          ctx.quadraticCurveTo(s.x3, s.y3, s.x0, s.y0);
          ctx.fillStyle = `rgb(${s.r},${s.g},${s.b})`;
          ctx.fill();
        } else if (s.kind === 1) {
          ctx.beginPath();
          ctx.moveTo(s.x0, s.y0);
          ctx.lineTo(s.x1, s.y1);
          ctx.lineTo(s.x2, s.y2);
          ctx.lineTo(s.x3, s.y3);
          ctx.fillStyle = `rgb(${s.r},${s.g},${s.b})`;
          ctx.fill();
          if (s.hasEdge) {
            ctx.closePath();
            ctx.globalAlpha = s.ea;
            ctx.strokeStyle = `rgb(${s.er},${s.eg},${s.eb})`;
            ctx.lineWidth = s.lw;
            ctx.stroke();
          }
        } else if (s.kind === 2) {
          ctx.strokeStyle = `rgb(${s.r},${s.g},${s.b})`;
          ctx.lineWidth = s.lw;
          ctx.beginPath();
          ctx.moveTo(s.x0, s.y0);
          ctx.lineTo(s.x1, s.y1);
          ctx.stroke();
        } else {
          ctx.save();
          ctx.translate(s.x0, s.y0);
          ctx.rotate(s.y1);
          ctx.fillStyle = `rgb(${s.r},${s.g},${s.b})`;
          ctx.beginPath();
          ctx.moveTo(0, -s.x1);
          ctx.quadraticCurveTo(s.x1 * 0.85, -s.x1 * 0.1, 0, s.x1);
          ctx.quadraticCurveTo(-s.x1 * 0.85, -s.x1 * 0.1, 0, -s.x1);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    };

    if (isSide) {
      render(performance.now());
    } else {
      rafId = window.requestAnimationFrame(render);
    }

    const handleResize = () => {
      resize();
      if (isSide) render(performance.now());
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(canvas);

    return () => {
      if (controllerRef) {
        controllerRef.current = null;
      }
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      hitZone.removeEventListener("pointerdown", handlePointerDown);
      hitZone.removeEventListener("pointermove", handlePointerMove);
      hitZone.removeEventListener("pointerup", handlePointerEnd);
      hitZone.removeEventListener("pointercancel", handlePointerEnd);
    };
  }, [progressRef, parallaxRef, controllerRef, variant, isSide]);

  return (
    <div
      className={
        isSide
          ? "relative flex h-[280px] w-[220px] shrink-0 items-center justify-center sm:h-[350px] sm:w-[270px] md:h-[380px] md:w-[300px]"
          : "relative mx-auto flex h-[390px] w-[320px] shrink-0 items-center justify-center sm:h-[460px] sm:w-[410px]"
      }
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none block h-full w-full select-none"
        aria-hidden="true"
      />

      <div
        ref={hitZoneRef}
        role={isSide ? undefined : "application"}
        aria-label={
          isSide
            ? undefined
            : "Buket bunga hydrangea biru dan mawar sunset 3D interaktif, geser untuk memutar, cubit untuk zoom, atau ketuk untuk hembusan kelopak"
        }
        aria-hidden={isSide ? true : undefined}
        className="absolute translate-y-2 h-[260px] w-[240px] rounded-full touch-pan-y select-none cursor-grab active:cursor-grabbing sm:h-[300px] sm:w-[270px]"
        style={{ pointerEvents: "none" }}
      />
    </div>
  );
}
