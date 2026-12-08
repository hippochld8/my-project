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

interface Bouquet3DCanvasProps {
  progressRef: React.MutableRefObject<number>;
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
  controllerRef: React.MutableRefObject<Bouquet3DController | null>;
  onInteract?: () => void;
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

function transformVec(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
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

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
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

function shadeRgb(
  col: [number, number, number],
  factor: number
): [number, number, number] {
  return [
    Math.min(255, Math.max(0, Math.round(col[0] * factor))),
    Math.min(255, Math.max(0, Math.round(col[1] * factor))),
    Math.min(255, Math.max(0, Math.round(col[2] * factor))),
  ];
}

const BREEZE_PETAL_COLORS: Array<[number, number, number]> = [
  [255, 214, 72], // Sunlit sunflower yellow
  [244, 178, 44], // Warm honey gold
  [255, 252, 242], // Baby's breath white
  [238, 224, 188], // Soft dandelion seed cream
  [144, 178, 134], // Soft sage leaf
];

function buildSunflowerBouquetGeometry(): Primitive[] {
  const prims: Primitive[] = [];

  const coneSegs = 18;
  const bottomY = 102;
  const waistY = 44;
  const topY = -16;
  const rBottom = 14;
  const rWaist = 21;
  const rTop = 62;

  // Sleek pearl-ivory wrapping paper with twilight-slate inner lining (Joyride contrast)
  const wrapOuter: [number, number, number] = [232, 228, 222];
  const wrapFold: [number, number, number] = [212, 208, 206];
  const innerCream: [number, number, number] = [252, 249, 244];
  const innerSage: [number, number, number] = [176, 194, 224];

  for (let i = 0; i < coneSegs; i++) {
    const a0 = (Math.PI * 2 * i) / coneSegs;
    const a1 = (Math.PI * 2 * (i + 1)) / coneSegs;
    const midA = (a0 + a1) * 0.5;

    const back0 = Math.max(0, -Math.cos(a0)) * 28 + Math.sin(a0 * 3) * 3;
    const back1 = Math.max(0, -Math.cos(a1)) * 28 + Math.sin(a1 * 3) * 3;

    const pBot0: Vec3 = [Math.sin(a0) * rBottom, bottomY, Math.cos(a0) * rBottom];
    const pBot1: Vec3 = [Math.sin(a1) * rBottom, bottomY, Math.cos(a1) * rBottom];
    const pWaist0: Vec3 = [Math.sin(a0) * rWaist, waistY, Math.cos(a0) * rWaist];
    const pWaist1: Vec3 = [Math.sin(a1) * rWaist, waistY, Math.cos(a1) * rWaist];
    const pTop0: Vec3 = [
      Math.sin(a0) * (rTop + back0 * 0.22),
      topY - back0,
      Math.cos(a0) * (rTop + back0 * 0.22),
    ];
    const pTop1: Vec3 = [
      Math.sin(a1) * (rTop + back1 * 0.22),
      topY - back1,
      Math.cos(a1) * (rTop + back1 * 0.22),
    ];

    prims.push({
      kind: "wrap",
      verts: [pBot0, pBot1, pWaist1, pWaist0],
      color: wrapFold,
      edgeColor: [158, 134, 108],
      spread: [0, 36, 0],
      layer: 0.15,
      enterStart: 0.02,
      enterEnd: 0.22,
    });

    prims.push({
      kind: "wrap",
      verts: [pWaist0, pWaist1, pTop1, pTop0],
      color: i % 2 === 0 ? wrapOuter : wrapFold,
      edgeColor: [168, 144, 118],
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
      color: i % 3 === 0 ? innerSage : innerCream,
      spread: [Math.sin(midA) * 20, 14, Math.cos(midA) * 20],
      layer: 0.35,
      enterStart: 0.08,
      enterEnd: 0.28,
    });
  }

  // Sunset coral-amber satin ribbon & bow (Joyride accent)
  const ribbonBase: [number, number, number] = [228, 114, 88];
  const ribbonLight: [number, number, number] = [255, 178, 134];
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
      emissive: 0.12,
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
      emissive: 0.12,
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
      emissive: 0.1,
      spread: [side * 14, 34, 14],
      layer: 0.25,
      enterStart: 0.12,
      enterEnd: 0.3,
    });
  }

  // Sculpted 3D Mini Sunflower (dark cocoa-espresso domed disk + 2 layered rings of golden petals)
  const addMiniSunflower = (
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
      a: [center[0] * 0.2, waistY - 10, center[2] * 0.2],
      b: center,
      width: 2.6,
      color: [94, 134, 86],
      spread: [dirNorm[0] * 18, -32, dirNorm[2] * 18],
      layer: 0.4,
      enterStart,
      enterEnd: stemEnd,
    });

    // Outer golden petal ring (8 slightly wider sunlit petals)
    const outerCount = 8;
    for (let i = 0; i < outerCount; i++) {
      const a = (Math.PI * 2 * i) / outerCount + idx * 0.4;
      const ca = Math.cos(a);
      const sa = Math.sin(a);

      const pBase = localToWorld(center, basis, ca * 6.5 * scale, 0.2 * scale, sa * 6.5 * scale);
      const pLeft = localToWorld(
        center,
        basis,
        (ca * 14.5 - sa * 4.2) * scale,
        1.0 * scale,
        (sa * 14.5 + ca * 4.2) * scale
      );
      const pTip = localToWorld(
        center,
        basis,
        ca * 22.8 * scale,
        -1.6 * scale,
        sa * 22.8 * scale
      );
      const pRight = localToWorld(
        center,
        basis,
        (ca * 14.5 + sa * 4.2) * scale,
        1.0 * scale,
        (sa * 14.5 - ca * 4.2) * scale
      );

      const out = localToWorld([0, 0, 0], basis, ca, 0.25, sa);
      const pStart = Math.min(0.84, enterStart + 0.015 + i * 0.004);
      const pEnd = Math.min(0.98, pStart + 0.15);

      prims.push({
        kind: "petal",
        verts: [pBase, pLeft, pTip, pRight],
        baseColor: [224, 146, 22],
        tipColor: [255, 214, 68],
        emissive: 0.16,
        spread: [
          out[0] * 42 + dirNorm[0] * 18,
          out[1] * 30 - 26,
          out[2] * 42 + dirNorm[2] * 18,
        ],
        layer: 0.76,
        enterStart: pStart,
        enterEnd: pEnd,
        phase: idx * 1.1 + i * 0.7,
      });
    }

    // Inner bright golden petal ring (8 offset petals angled slightly upward)
    for (let i = 0; i < outerCount; i++) {
      const a = (Math.PI * 2 * i) / outerCount + Math.PI / outerCount + idx * 0.4;
      const ca = Math.cos(a);
      const sa = Math.sin(a);

      const pBase = localToWorld(center, basis, ca * 6.2 * scale, 1.4 * scale, sa * 6.2 * scale);
      const pLeft = localToWorld(
        center,
        basis,
        (ca * 13.0 - sa * 3.6) * scale,
        3.2 * scale,
        (sa * 13.0 + ca * 3.6) * scale
      );
      const pTip = localToWorld(
        center,
        basis,
        ca * 20.2 * scale,
        1.8 * scale,
        sa * 20.2 * scale
      );
      const pRight = localToWorld(
        center,
        basis,
        (ca * 13.0 + sa * 3.6) * scale,
        3.2 * scale,
        (sa * 13.0 - ca * 3.6) * scale
      );

      const out = localToWorld([0, 0, 0], basis, ca, 0.35, sa);
      const pStart = Math.min(0.85, enterStart + 0.025 + i * 0.004);
      const pEnd = Math.min(0.99, pStart + 0.15);

      prims.push({
        kind: "petal",
        verts: [pBase, pLeft, pTip, pRight],
        baseColor: [238, 168, 30],
        tipColor: [255, 226, 98],
        emissive: 0.2,
        spread: [
          out[0] * 36 + dirNorm[0] * 18,
          out[1] * 28 - 28,
          out[2] * 36 + dirNorm[2] * 18,
        ],
        layer: 0.82,
        enterStart: pStart,
        enterEnd: pEnd,
        phase: idx * 1.1 + i * 0.7 + 1.2,
      });
    }

    // Domed warm espresso-cocoa center disk (6 3D facets)
    const domeSegs = 6;
    for (let i = 0; i < domeSegs; i++) {
      const a0 = (Math.PI * 2 * i) / domeSegs + idx * 0.3;
      const a1 = (Math.PI * 2 * (i + 1)) / domeSegs + idx * 0.3;
      const midA = (a0 + a1) * 0.5;

      const pApex = localToWorld(center, basis, 0, 6.2 * scale, 0);
      const pLeft = localToWorld(
        center,
        basis,
        Math.cos(a0) * 7.6 * scale,
        3.2 * scale,
        Math.sin(a0) * 7.6 * scale
      );
      const pEdge = localToWorld(
        center,
        basis,
        Math.cos(midA) * 8.4 * scale,
        1.0 * scale,
        Math.sin(midA) * 8.4 * scale
      );
      const pRight = localToWorld(
        center,
        basis,
        Math.cos(a1) * 7.6 * scale,
        3.2 * scale,
        Math.sin(a1) * 7.6 * scale
      );

      prims.push({
        kind: "petal",
        verts: [pEdge, pLeft, pApex, pRight],
        baseColor: [74, 46, 26],
        tipColor: [118, 76, 40],
        emissive: 0.08,
        spread: [dirNorm[0] * 22, -28, dirNorm[2] * 22],
        layer: 0.9,
        enterStart: Math.min(0.86, enterStart + 0.032),
        enterEnd: Math.min(0.99, enterStart + 0.17),
        phase: idx * 1.3 + i,
      });
    }
  };

  // Delicate airy Baby's Breath (Gypsophila) sprigs with tiny creamy-white florets
  const addBabysBreath = (
    base: Vec3,
    upDir: Vec3,
    length: number,
    idx: number,
    enterStart: number
  ) => {
    const basis = makeFlowerBasis(upDir);
    const dirNorm = normalize(upDir);
    const tipPos = localToWorld(base, basis, 0, length, 0);
    const stemEnd = Math.min(0.94, enterStart + 0.16);

    prims.push({
      kind: "line",
      a: [base[0] * 0.22, waistY - 10, base[2] * 0.22],
      b: tipPos,
      width: 1.3,
      color: [118, 150, 114],
      spread: [dirNorm[0] * 16, -34, dirNorm[2] * 16],
      layer: 0.45,
      enterStart,
      enterEnd: stemEnd,
    });

    // 5 dainty starry white clusters branching off the upper sprig
    for (let b = 0; b < 5; b++) {
      const a = (Math.PI * 2 * b) / 5 + idx * 0.85;
      const frac = 0.58 + (b / 5) * 0.42;
      const rad = b === 4 ? 1.5 : 8.5 + (b % 2) * 3.5;
      const budCenter = localToWorld(
        base,
        basis,
        Math.cos(a) * rad,
        length * frac,
        Math.sin(a) * rad
      );

      // Fine twig to the bud
      const branchBase = localToWorld(base, basis, 0, length * (frac - 0.18), 0);
      prims.push({
        kind: "line",
        a: branchBase,
        b: budCenter,
        width: 1.0,
        color: [126, 158, 122],
        spread: [dirNorm[0] * 20, -32, dirNorm[2] * 20],
        layer: 0.6,
        enterStart: Math.min(0.84, enterStart + 0.02),
        enterEnd: Math.min(0.98, enterStart + 0.16),
      });

      // Tiny 3-petal starry white puff
      for (let p = 0; p < 3; p++) {
        const pa = (Math.PI * 2 * p) / 3 + a;
        const pca = Math.cos(pa);
        const psa = Math.sin(pa);
        const pBase = budCenter;
        const pLeft = localToWorld(budCenter, basis, (pca * 3.0 - psa * 2.2), 1.6, (psa * 3.0 + pca * 2.2));
        const pTip = localToWorld(budCenter, basis, pca * 5.2, 1.0, psa * 5.2);
        const pRight = localToWorld(budCenter, basis, (pca * 3.0 + psa * 2.2), 1.6, (psa * 3.0 - pca * 2.2));

        prims.push({
          kind: "petal",
          verts: [pBase, pLeft, pTip, pRight],
          baseColor: [242, 238, 226],
          tipColor: [255, 255, 252],
          emissive: 0.24,
          spread: [
            dirNorm[0] * 24 + pca * 14,
            -30,
            dirNorm[2] * 24 + psa * 14,
          ],
          layer: 0.88,
          enterStart: Math.min(0.85, enterStart + 0.025 + b * 0.006),
          enterEnd: Math.min(0.99, enterStart + 0.16 + b * 0.006),
          phase: idx * 1.1 + b * 0.6 + p,
        });
      }
    }
  };

  // Broad sage-green sunflower foliage leaves
  const addSunflowerLeaf = (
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
      emissive: 0.08,
      spread: [dirNorm[0] * 50, dirNorm[1] * 32 - 14, dirNorm[2] * 50],
      layer: 0.92,
      enterStart,
      enterEnd: Math.min(0.96, enterStart + 0.16),
      phase: idx * 0.85,
    });
  };

  // 11 Mini Sunflowers arranged in a full, balanced 3D dome
  const sunflowerSpecs: Array<{ pos: Vec3; dir: Vec3; scale: number }> = [
    { pos: [0, -56, 4], dir: [0, -1, 0.12], scale: 1.1 },
    { pos: [-24, -48, 16], dir: [-0.32, -0.9, 0.28], scale: 1.02 },
    { pos: [25, -49, 15], dir: [0.34, -0.9, 0.26], scale: 1.02 },
    { pos: [1, -38, 32], dir: [0.02, -0.76, 0.64], scale: 1.0 },
    { pos: [-20, -52, -18], dir: [-0.28, -0.9, -0.32], scale: 0.96 },
    { pos: [22, -51, -18], dir: [0.3, -0.9, -0.3], scale: 0.96 },
    { pos: [-42, -34, 4], dir: [-0.62, -0.76, 0.12], scale: 0.92 },
    { pos: [42, -35, 4], dir: [0.62, -0.76, 0.1], scale: 0.92 },
    { pos: [-25, -28, 34], dir: [-0.38, -0.66, 0.64], scale: 0.88 },
    { pos: [25, -29, 33], dir: [0.38, -0.66, 0.64], scale: 0.88 },
    { pos: [0, -52, -30], dir: [0, -0.84, -0.54], scale: 0.92 },
  ];

  sunflowerSpecs.forEach((s, idx) =>
    addMiniSunflower(s.pos, s.dir, s.scale, idx, 0.14 + idx * 0.05)
  );

  // 14 Baby's Breath sprigs weaving softly around and above the sunflowers
  const babySpecs: Array<{ base: Vec3; dir: Vec3; length: number }> = [
    { base: [-12, -44, -6], dir: [-0.18, -0.96, -0.12], length: 42 },
    { base: [13, -45, -7], dir: [0.18, -0.96, -0.12], length: 44 },
    { base: [0, -40, -22], dir: [0, -0.92, -0.38], length: 42 },
    { base: [-32, -36, -8], dir: [-0.46, -0.86, -0.16], length: 38 },
    { base: [33, -37, -8], dir: [0.46, -0.86, -0.16], length: 38 },
    { base: [-14, -34, 24], dir: [-0.24, -0.84, 0.46], length: 34 },
    { base: [15, -34, 23], dir: [0.24, -0.84, 0.46], length: 34 },
    { base: [-44, -26, 18], dir: [-0.62, -0.7, 0.34], length: 34 },
    { base: [44, -27, 17], dir: [0.62, -0.7, 0.32], length: 34 },
    { base: [-30, -36, -24], dir: [-0.42, -0.82, -0.38], length: 36 },
    { base: [30, -36, -24], dir: [0.42, -0.82, -0.38], length: 36 },
    { base: [0, -28, 38], dir: [0, -0.66, 0.74], length: 30 },
    { base: [-38, -28, -2], dir: [-0.64, -0.76, -0.06], length: 34 },
    { base: [38, -28, -2], dir: [0.64, -0.76, -0.06], length: 34 },
  ];

  babySpecs.forEach((b, idx) =>
    addBabysBreath(b.base, b.dir, b.length, idx, 0.18 + idx * 0.044)
  );

  // Broad sage-green leaves around the perimeter
  const leafCount = 14;
  for (let i = 0; i < leafCount; i++) {
    const a = (Math.PI * 2 * i) / leafCount + 0.14;
    const base: Vec3 = [Math.sin(a) * 34, -18, Math.cos(a) * 34];
    const dir: Vec3 = [Math.sin(a) * 0.72, -0.68, Math.cos(a) * 0.72];
    const isLight = i % 2 === 0;
    addSunflowerLeaf(
      base,
      dir,
      38 + (i % 3) * 6,
      9.0,
      isLight ? [82, 122, 82] : [68, 106, 70],
      isLight ? [126, 166, 118] : [104, 144, 100],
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
}: Bouquet3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitZoneRef = useRef<HTMLDivElement | null>(null);
  const onInteractRef = useRef(onInteract);

  useEffect(() => {
    onInteractRef.current = onInteract;
  }, [onInteract]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hitZone = hitZoneRef.current;
    if (!canvas || !hitZone) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const geometry = buildSunflowerBouquetGeometry();
    const lightDir = normalize([0.36, -0.68, 0.64]);
    const driftingPetals: DriftingPetal3D[] = [];

    let width = canvas.clientWidth || 360;
    let height = canvas.clientHeight || 410;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(280, rect.width);
      height = Math.max(280, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rotMat: Mat3 = [...DEFAULT_ROT] as Mat3;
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

    controllerRef.current = {
      reset: () => {
        rotMat = [...DEFAULT_ROT] as Mat3;
        velX = 0;
        velY = 0;
        targetZoom = 1;
        rippleStart = performance.now();
      },
    };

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
      hitZone.setPointerCapture(e.pointerId);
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
        if (elapsed < 280 && movedDist < 12 && distFromDown < 12) {
          rippleStart = performance.now();
          spawnBreezePetals();
          markInteracted();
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

    interface RenderItem {
      z: number;
      draw: () => void;
    }

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      const tSec = (now - startTime) / 1000;
      const targetScroll = Math.max(0, Math.min(1, progressRef.current));

      smoothScroll += (targetScroll - smoothScroll) * 0.12;
      smoothTiltX += (parallaxRef.current.x - smoothTiltX) * 0.08;
      smoothTiltY += (parallaxRef.current.y - smoothTiltY) * 0.08;
      zoom += (targetZoom - zoom) * 0.14;

      if (pointers.size === 0) {
        if (Math.abs(velX) > 0.0002 || Math.abs(velY) > 0.0002) {
          rotMat = mulMat3(rotYMat(velY), rotMat);
          rotMat = mulMat3(rotXMat(velX), rotMat);
          velX *= 0.93;
          velY *= 0.93;
        } else if (!reducedMotion) {
          rotMat = mulMat3(rotYMat(0.0036), rotMat);
        }
      }

      const rippleElapsed = (now - rippleStart) / 1000;

      const scrollTilt = (1 - smoothScroll) * 0.24;
      const scrollYaw = (1 - smoothScroll) * -0.32;
      const viewMat = mulMat3(
        rotXMat(-smoothTiltY * 0.14 + scrollTilt),
        mulMat3(rotYMat(smoothTiltX * 0.2 + scrollYaw), rotMat)
      );

      // Enable full 360-degree touch rotation only once scrolled near the bouquet
      const canTouchRotate = targetScroll >= 0.78;
      hitZone.style.pointerEvents = canTouchRotate ? "auto" : "none";

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + smoothTiltX * 8;
      const cy =
        height * 0.53 +
        smoothTiltY * 7 +
        (reducedMotion ? 0 : Math.sin(tSec * 1.25) * 3);
      const scaleFactor = (Math.min(width, height) / 246) * zoom;
      const fov = 570;
      const camZ = 500;

      const project = (p: Vec3) => {
        const zDepth = camZ - p[2];
        const persp = fov / Math.max(100, zDepth);
        return {
          x: cx + p[0] * persp * scaleFactor,
          y: cy + p[1] * persp * scaleFactor,
          scale: persp * scaleFactor,
        };
      };

      const renderQueue: RenderItem[] = [];

      for (let i = 0; i < geometry.length; i++) {
        const item = geometry[i];

        const rawLocal = reducedMotion
          ? 1
          : (smoothScroll - item.enterStart) /
            Math.max(0.01, item.enterEnd - item.enterStart);
        const localP = Math.max(0, Math.min(1, rawLocal));
        if (localP <= 0.005) continue;

        const easedLocal = 1 - Math.pow(1 - localP, 3);
        const itemScatter = 1 - easedLocal;

        let rippleOffset = 0;
        if (rippleElapsed >= 0 && rippleElapsed < 1.35 && !reducedMotion) {
          const wave = rippleElapsed * 2.4 - item.layer * 0.85;
          if (wave > 0 && wave < Math.PI) {
            rippleOffset = Math.sin(wave) * Math.exp(-rippleElapsed * 1.6) * 0.28;
          }
        }

        const tiltLayerShiftX = smoothTiltX * item.layer * 10;
        const tiltLayerShiftY = smoothTiltY * item.layer * 8;
        const totalSpread = itemScatter + rippleOffset;

        const applyParallax = (v: Vec3, extraBreath = 0): Vec3 => [
          v[0] + item.spread[0] * totalSpread + tiltLayerShiftX,
          v[1] + item.spread[1] * totalSpread + tiltLayerShiftY + extraBreath,
          v[2] + item.spread[2] * totalSpread,
        ];

        if (item.kind === "petal") {
          const breath = reducedMotion
            ? 0
            : Math.sin(tSec * 1.6 + item.phase) * 1.2 * item.layer;
          const tv = item.verts.map((v) =>
            transformVec(viewMat, applyParallax(v, breath))
          );

          const avgZ = (tv[0][2] + tv[1][2] + tv[2][2] + tv[3][2]) * 0.25;
          const e1 = sub(tv[1], tv[0]);
          const e2 = sub(tv[2], tv[0]);
          const n = normalize(cross(e1, e2));
          const ndl = Math.abs(dot(n, lightDir));
          const shade = Math.min(1.08, 0.72 + ndl * 0.34 + (item.emissive ?? 0) * 0.4);

          const [br, bg, bb] = shadeRgb(item.baseColor, shade * 0.94);
          const [tr, tg, tb] = shadeRgb(item.tipColor, shade * 1.02);
          const alpha = (item.alpha ?? 0.98) * Math.min(1, localP * 1.45);

          const p0 = project(tv[0]);
          const p1 = project(tv[1]);
          const p2 = project(tv[2]);
          const p3 = project(tv[3]);

          renderQueue.push({
            z: avgZ,
            draw: () => {
              const grad = ctx.createLinearGradient(p0.x, p0.y, p2.x, p2.y);
              grad.addColorStop(0, `rgba(${br}, ${bg}, ${bb}, ${alpha})`);
              grad.addColorStop(1, `rgba(${tr}, ${tg}, ${tb}, ${alpha})`);

              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
              ctx.quadraticCurveTo(p3.x, p3.y, p0.x, p0.y);
              ctx.closePath();
              ctx.fillStyle = grad;
              ctx.fill();
              ctx.strokeStyle = `rgba(${Math.max(0, br - 28)}, ${Math.max(0, bg - 28)}, ${Math.max(0, bb - 24)}, ${(0.18 * alpha).toFixed(3)})`;
              ctx.lineWidth = 0.6;
              ctx.stroke();
            },
          });
        } else if (item.kind === "wrap") {
          const tv = item.verts.map((v) =>
            transformVec(viewMat, applyParallax(v))
          );
          let avgZ = 0;
          for (let k = 0; k < tv.length; k++) avgZ += tv[k][2];
          avgZ /= tv.length;

          const e1 = sub(tv[1], tv[0]);
          const e2 = sub(tv[2], tv[0]);
          const n = normalize(cross(e1, e2));
          const ndl = Math.abs(dot(n, lightDir));
          const shade = Math.min(1.06, 0.74 + ndl * 0.3 + (item.emissive ?? 0) * 0.3);
          const [r, g, b] = shadeRgb(item.color, shade);
          const alpha = (item.alpha ?? 0.98) * Math.min(1, localP * 1.45);
          const projected = tv.map(project);

          renderQueue.push({
            z: avgZ,
            draw: () => {
              ctx.beginPath();
              ctx.moveTo(projected[0].x, projected[0].y);
              for (let k = 1; k < projected.length; k++) {
                ctx.lineTo(projected[k].x, projected[k].y);
              }
              ctx.closePath();
              ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
              ctx.fill();
              if (item.edgeColor) {
                ctx.strokeStyle = `rgba(${item.edgeColor[0]}, ${item.edgeColor[1]}, ${item.edgeColor[2]}, ${(0.28 * alpha).toFixed(3)})`;
                ctx.lineWidth = 0.65;
                ctx.stroke();
              }
            },
          });
        } else {
          const ta = transformVec(viewMat, applyParallax(item.a));
          const tb = transformVec(viewMat, applyParallax(item.b));
          const avgZ = (ta[2] + tb[2]) * 0.5;
          const pa = project(ta);
          const pb = project(tb);
          const [r, g, b] = item.color;
          const lineAlpha = Math.min(1, localP * 1.5);

          renderQueue.push({
            z: avgZ,
            draw: () => {
              ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${lineAlpha.toFixed(3)})`;
              ctx.lineWidth = Math.max(1, item.width * pa.scale);
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(pa.x, pa.y);
              ctx.lineTo(pb.x, pb.y);
              ctx.stroke();
            },
          });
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

        const tp = transformVec(viewMat, dp.pos);
        const pp = project(tp);
        const sz = Math.max(1.5, dp.size * pp.scale);
        const [r, g, b] = dp.color;
        const a = dp.alpha;
        const rot = dp.rot;

        renderQueue.push({
          z: tp[2],
          draw: () => {
            ctx.save();
            ctx.translate(pp.x, pp.y);
            ctx.rotate(rot);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(0, -sz);
            ctx.quadraticCurveTo(sz * 0.85, -sz * 0.1, 0, sz);
            ctx.quadraticCurveTo(-sz * 0.85, -sz * 0.1, 0, -sz);
            ctx.fill();
            ctx.restore();
          },
        });
      }

      renderQueue.sort((a, b) => a.z - b.z);
      for (let i = 0; i < renderQueue.length; i++) {
        renderQueue[i].draw();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      controllerRef.current = null;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      hitZone.removeEventListener("pointerdown", handlePointerDown);
      hitZone.removeEventListener("pointermove", handlePointerMove);
      hitZone.removeEventListener("pointerup", handlePointerEnd);
      hitZone.removeEventListener("pointercancel", handlePointerEnd);
    };
  }, [progressRef, parallaxRef, controllerRef]);

  return (
    <div className="relative mx-auto flex h-[410px] w-full max-w-[440px] items-center justify-center sm:h-[470px] sm:max-w-[490px]">
      <canvas
        ref={canvasRef}
        className="pointer-events-none block h-full w-full select-none"
        aria-hidden="true"
      />

      <div
        ref={hitZoneRef}
        role="application"
        aria-label="Buket bunga matahari mini dan baby's breath 3D interaktif, geser untuk memutar, cubit untuk zoom, atau ketuk untuk hembusan kelopak"
        className="absolute translate-y-2 h-[240px] w-[215px] rounded-full touch-none select-none cursor-grab active:cursor-grabbing sm:h-[280px] sm:w-[255px]"
        style={{ pointerEvents: "none" }}
      />
    </div>
  );
}
