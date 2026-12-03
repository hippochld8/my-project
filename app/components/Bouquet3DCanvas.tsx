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
  [242, 156, 180],
  [245, 191, 160],
  [247, 237, 226],
  [217, 79, 112],
  [234, 134, 158],
];

function buildBouquetGeometry(): Primitive[] {
  const prims: Primitive[] = [];

  const coneSegs = 18;
  const bottomY = 102;
  const waistY = 44;
  const topY = -18;
  const rBottom = 14;
  const rWaist = 21;
  const rTop = 64;

  const wrapDark: [number, number, number] = [38, 36, 46];
  const wrapFold: [number, number, number] = [52, 48, 60];
  const innerLinen: [number, number, number] = [232, 221, 208];
  const innerBlush: [number, number, number] = [212, 174, 178];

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

    const wrapSpread: Vec3 = [
      Math.sin(midA) * 14,
      24,
      Math.cos(midA) * 14,
    ];

    prims.push({
      kind: "wrap",
      verts: [pBot0, pBot1, pWaist1, pWaist0],
      color: wrapDark,
      spread: [0, 36, 0],
      layer: 0.15,
      enterStart: 0.02,
      enterEnd: 0.22,
    });

    prims.push({
      kind: "wrap",
      verts: [pWaist0, pWaist1, pTop1, pTop0],
      color: i % 2 === 0 ? wrapFold : wrapDark,
      edgeColor: [78, 72, 88],
      spread: wrapSpread,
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
      color: i % 3 === 0 ? innerBlush : innerLinen,
      spread: [Math.sin(midA) * 20, 14, Math.cos(midA) * 20],
      layer: 0.35,
      enterStart: 0.08,
      enterEnd: 0.28,
    });
  }

  const ribbonBase: [number, number, number] = [224, 158, 170];
  const ribbonLight: [number, number, number] = [244, 198, 206];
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
      emissive: 0.1,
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
      emissive: 0.08,
      spread: [side * 14, 34, 14],
      layer: 0.25,
      enterStart: 0.12,
      enterEnd: 0.3,
    });
  }

  const addRose = (
    center: Vec3,
    upDir: Vec3,
    scale: number,
    deepCol: [number, number, number],
    midCol: [number, number, number],
    tipCol: [number, number, number],
    flowerIdx: number,
    enterStart: number
  ) => {
    const basis = makeFlowerBasis(upDir);
    const dirNorm = normalize(upDir);
    const stemEnd = Math.min(0.95, enterStart + 0.18);

    prims.push({
      kind: "line",
      a: [center[0] * 0.22, waistY - 8, center[2] * 0.22],
      b: center,
      width: 2.3,
      color: [56, 94, 72],
      spread: [dirNorm[0] * 18, -36, dirNorm[2] * 18],
      layer: 0.4,
      enterStart,
      enterEnd: stemEnd,
    });

    const rings = [
      { count: 7, rBase: 3.5, rMid: 13.5, rTip: 19, hMid: 6.5, hTip: 11.5, w: 9.5, baseC: midCol, tipC: tipCol, layer: 0.92, spreadMult: 54, rotOff: 0.15, delay: 0.03 },
      { count: 6, rBase: 2.2, rMid: 9.5, rTip: 13.5, hMid: 9.5, hTip: 14.5, w: 7.2, baseC: deepCol, tipC: midCol, layer: 0.72, spreadMult: 40, rotOff: 0.65, delay: 0.015 },
      { count: 4, rBase: 1.0, rMid: 5.2, rTip: 7.5, hMid: 11.0, hTip: 15.0, w: 4.8, baseC: deepCol, tipC: deepCol, layer: 0.55, spreadMult: 28, rotOff: 1.15, delay: 0 },
    ];

    rings.forEach((ring, rIdx) => {
      for (let i = 0; i < ring.count; i++) {
        const a = (Math.PI * 2 * i) / ring.count + ring.rotOff + flowerIdx * 0.4;
        const ca = Math.cos(a);
        const sa = Math.sin(a);

        const pBase = localToWorld(center, basis, ca * ring.rBase * scale, 0, sa * ring.rBase * scale);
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

        const petalOut = localToWorld([0, 0, 0], basis, ca, 0.55, sa);
        const spread: Vec3 = [
          petalOut[0] * ring.spreadMult + dirNorm[0] * 22,
          petalOut[1] * ring.spreadMult - 34 - rIdx * 6,
          petalOut[2] * ring.spreadMult + dirNorm[2] * 22,
        ];

        const pStart = Math.min(0.84, enterStart + ring.delay + i * 0.004);
        const pEnd = Math.min(0.98, pStart + 0.16);

        prims.push({
          kind: "petal",
          verts: [pBase, pLeft, pTip, pRight],
          baseColor: ring.baseC,
          tipColor: ring.tipC,
          emissive: 0.14 + rIdx * 0.03,
          spread,
          layer: ring.layer,
          enterStart: pStart,
          enterEnd: pEnd,
          phase: flowerIdx * 1.1 + i * 0.7 + rIdx * 0.9,
        });
      }
    });
  };

  const addTulip = (
    center: Vec3,
    upDir: Vec3,
    scale: number,
    baseCol: [number, number, number],
    tipCol: [number, number, number],
    idx: number,
    enterStart: number
  ) => {
    const basis = makeFlowerBasis(upDir);
    const dirNorm = normalize(upDir);
    const stemEnd = Math.min(0.95, enterStart + 0.18);

    prims.push({
      kind: "line",
      a: [center[0] * 0.22, waistY - 10, center[2] * 0.22],
      b: center,
      width: 2.0,
      color: [64, 108, 80],
      spread: [dirNorm[0] * 20, -32, dirNorm[2] * 20],
      layer: 0.42,
      enterStart,
      enterEnd: stemEnd,
    });

    const count = 6;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + idx * 0.3;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const pBase = localToWorld(center, basis, ca * 1.8 * scale, 0, sa * 1.8 * scale);
      const pLeft = localToWorld(
        center,
        basis,
        (ca * 9.5 - sa * 6.5) * scale,
        10.5 * scale,
        (sa * 9.5 + ca * 6.5) * scale
      );
      const pTip = localToWorld(
        center,
        basis,
        ca * 7.5 * scale,
        20 * scale,
        sa * 7.5 * scale
      );
      const pRight = localToWorld(
        center,
        basis,
        (ca * 9.5 + sa * 6.5) * scale,
        10.5 * scale,
        (sa * 9.5 - ca * 6.5) * scale
      );

      const out = localToWorld([0, 0, 0], basis, ca, 0.45, sa);
      const pStart = Math.min(0.84, enterStart + 0.015 + i * 0.005);
      const pEnd = Math.min(0.98, pStart + 0.16);

      prims.push({
        kind: "petal",
        verts: [pBase, pLeft, pTip, pRight],
        baseColor: baseCol,
        tipColor: tipCol,
        emissive: 0.14,
        spread: [
          out[0] * 50 + dirNorm[0] * 24,
          out[1] * 44 - 30,
          out[2] * 50 + dirNorm[2] * 24,
        ],
        layer: 0.85,
        enterStart: pStart,
        enterEnd: pEnd,
        phase: idx * 1.5 + i * 0.8,
      });
    }
  };

  const addLeaf = (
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
    const pLeft = localToWorld(base, basis, leafW, length * 0.48, 3);
    const pTip = localToWorld(base, basis, 0, length, 5);
    const pRight = localToWorld(base, basis, -leafW, length * 0.48, 3);

    prims.push({
      kind: "petal",
      verts: [pBase, pLeft, pTip, pRight],
      baseColor: baseCol,
      tipColor: tipCol,
      emissive: 0.08,
      spread: [dirNorm[0] * 58, dirNorm[1] * 38 - 14, dirNorm[2] * 58],
      layer: 0.96,
      enterStart,
      enterEnd: Math.min(0.96, enterStart + 0.17),
      phase: idx * 0.9,
    });
  };

  const roses: Array<{
    pos: Vec3;
    dir: Vec3;
    scale: number;
    deep: [number, number, number];
    mid: [number, number, number];
    tip: [number, number, number];
  }> = [
    { pos: [0, -56, 3], dir: [0, -1, 0.12], scale: 1.15, deep: [196, 60, 94], mid: [228, 96, 130], tip: [252, 168, 190] },
    { pos: [-25, -46, 18], dir: [-0.36, -0.9, 0.3], scale: 1.04, deep: [218, 118, 146], mid: [242, 158, 182], tip: [255, 214, 224] },
    { pos: [26, -48, 16], dir: [0.36, -0.9, 0.26], scale: 1.06, deep: [222, 132, 102], mid: [246, 174, 142], tip: [255, 222, 200] },
    { pos: [2, -39, 32], dir: [0.04, -0.78, 0.62], scale: 1.05, deep: [222, 204, 186], mid: [244, 232, 218], tip: [255, 250, 242] },
    { pos: [-23, -50, -20], dir: [-0.34, -0.88, -0.32], scale: 1.0, deep: [198, 94, 128], mid: [232, 136, 166], tip: [252, 196, 214] },
    { pos: [23, -51, -19], dir: [0.34, -0.88, -0.3], scale: 1.02, deep: [214, 82, 116], mid: [240, 122, 152], tip: [255, 188, 204] },
    { pos: [0, -53, -31], dir: [0, -0.86, -0.48], scale: 0.96, deep: [226, 204, 184], mid: [246, 230, 212], tip: [255, 248, 238] },
  ];

  roses.forEach((r, idx) =>
    addRose(r.pos, r.dir, r.scale, r.deep, r.mid, r.tip, idx, 0.16 + idx * 0.058)
  );

  const tulips: Array<{
    pos: Vec3;
    dir: Vec3;
    scale: number;
    base: [number, number, number];
    tip: [number, number, number];
  }> = [
    { pos: [-45, -33, 10], dir: [-0.66, -0.72, 0.16], scale: 0.96, base: [236, 156, 108], tip: [255, 214, 162] },
    { pos: [45, -34, 8], dir: [0.66, -0.72, 0.14], scale: 0.96, base: [226, 104, 140], tip: [255, 178, 202] },
    { pos: [-38, -36, -18], dir: [-0.56, -0.74, -0.34], scale: 0.92, base: [234, 188, 124], tip: [255, 232, 180] },
    { pos: [38, -38, -20], dir: [0.56, -0.74, -0.34], scale: 0.92, base: [212, 138, 168], tip: [248, 198, 218] },
    { pos: [-21, -29, 36], dir: [-0.34, -0.68, 0.64], scale: 0.88, base: [236, 132, 124], tip: [255, 192, 182] },
    { pos: [21, -29, 34], dir: [0.34, -0.68, 0.64], scale: 0.88, base: [238, 168, 124], tip: [255, 218, 178] },
  ];

  tulips.forEach((t, idx) =>
    addTulip(t.pos, t.dir, t.scale, t.base, t.tip, idx, 0.55 + idx * 0.048)
  );

  const leafCount = 14;
  for (let i = 0; i < leafCount; i++) {
    const a = (Math.PI * 2 * i) / leafCount + 0.14;
    const base: Vec3 = [Math.sin(a) * 38, -20, Math.cos(a) * 38];
    const dir: Vec3 = [Math.sin(a) * 0.82, -0.58, Math.cos(a) * 0.82];
    const isLight = i % 2 === 0;
    addLeaf(
      base,
      dir,
      32 + (i % 3) * 6,
      10,
      isLight ? [58, 102, 76] : [44, 82, 60],
      isLight ? [96, 152, 118] : [76, 126, 96],
      i,
      0.24 + (i / leafCount) * 0.52
    );
  }

  return prims;
}

const DEFAULT_ROT: Mat3 = mulMat3(rotXMat(0.24), rotYMat(-0.22));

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

    const geometry = buildBouquetGeometry();
    const lightDir = normalize([0.36, -0.68, 0.64]);
    const driftingPetals: DriftingPetal3D[] = [];

    let width = canvas.clientWidth || 360;
    let height = canvas.clientHeight || 360;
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
      // so vertical scrolling down to the message NEVER gets trapped on mobile
      const canTouchRotate = targetScroll >= 0.78;
      hitZone.style.pointerEvents = canTouchRotate ? "auto" : "none";

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + smoothTiltX * 8;
      const cy =
        height * 0.53 +
        smoothTiltY * 7 +
        (reducedMotion ? 0 : Math.sin(tSec * 1.25) * 3);
      // Sweet-spot bouquet scale: slightly smaller than previous, centered cleanly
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
          const shade = Math.min(1.16, 0.5 + ndl * 0.52 + (item.emissive ?? 0));

          const [br, bg, bb] = shadeRgb(item.baseColor, shade * 0.92);
          const [tr, tg, tb] = shadeRgb(item.tipColor, shade * 1.04);
          const alpha = (item.alpha ?? 0.97) * Math.min(1, localP * 1.45);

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
              ctx.strokeStyle = `rgba(${Math.min(255, tr + 16)}, ${Math.min(255, tg + 16)}, ${Math.min(255, tb + 16)}, ${(0.16 * alpha).toFixed(3)})`;
              ctx.lineWidth = 0.55;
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
          const shade = Math.min(1.14, 0.48 + ndl * 0.54 + (item.emissive ?? 0));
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
                ctx.strokeStyle = `rgba(${item.edgeColor[0]}, ${item.edgeColor[1]}, ${item.edgeColor[2]}, ${(0.22 * alpha).toFixed(3)})`;
                ctx.lineWidth = 0.6;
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
      {/* Visual 3D Canvas: pointer-events-none so outer margins never block page scroll */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none block h-full w-full select-none"
        aria-hidden="true"
      />

      {/* Centered compact touch target right over the bouquet; leaves side & bottom scroll lanes free */}
      <div
        ref={hitZoneRef}
        role="application"
        aria-label="Buket bunga 3D interaktif, geser untuk memutar, cubit untuk zoom, atau ketuk untuk hembusan kelopak"
        className="absolute translate-y-2 h-[240px] w-[215px] rounded-full touch-none select-none cursor-grab active:cursor-grabbing sm:h-[280px] sm:w-[255px]"
        style={{ pointerEvents: "none" }}
      />
    </div>
  );
}
