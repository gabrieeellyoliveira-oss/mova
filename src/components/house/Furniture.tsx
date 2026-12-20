import { useMemo } from 'react'
import { Line, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import type { HouseItem } from '@/types'
import { KINDS } from '@/data/house'
import { fabricTex, rugTex, screenTex, woodTex } from './textures'

type V3 = [number, number, number]
type Surf = 'wood' | 'fabric' | 'plain'

function Mat({ c, rough = 0.8, metal = 0, surf = 'plain', emissive, emissiveIntensity = 0.6, map }: { c: string; rough?: number; metal?: number; surf?: Surf; emissive?: string; emissiveIntensity?: number; map?: THREE.Texture }) {
  const tex = map ?? (surf === 'wood' ? woodTex() : surf === 'fabric' ? fabricTex() : undefined)
  return <meshStandardMaterial color={c} map={tex ?? null} roughness={rough} metalness={metal} emissive={emissive ?? '#000000'} emissiveIntensity={emissive ? emissiveIntensity : 0} />
}

/** Caixa arredondada com a base em y (centro em x/z) — o que dá a cara de "jogo" aos móveis. */
function R({ p, s, c, r = 0.03, rough, metal, surf, rot }: { p: V3; s: V3; c: string; r?: number; rough?: number; metal?: number; surf?: Surf; rot?: V3 }) {
  const rad = Math.min(r, Math.min(...s) / 2 - 0.002)
  const pos: V3 = [p[0], p[1] + s[1] / 2, p[2]]
  if (rad < 0.004) {
    return (
      <mesh position={pos} rotation={rot} castShadow receiveShadow>
        <boxGeometry args={s} />
        <Mat c={c} rough={rough} metal={metal} surf={surf} />
      </mesh>
    )
  }
  return (
    <RoundedBox args={s} radius={rad} smoothness={3} position={pos} rotation={rot} castShadow receiveShadow>
      <Mat c={c} rough={rough} metal={metal} surf={surf} />
    </RoundedBox>
  )
}

function Cyl({ p, r, h, c, r2, seg = 24, metal, rough, rot }: { p: V3; r: number; h: number; c: string; r2?: number; seg?: number; metal?: number; rough?: number; rot?: V3 }) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} rotation={rot} castShadow receiveShadow>
      <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
      <Mat c={c} metal={metal} rough={rough} />
    </mesh>
  )
}

function Ball({ p, s, c, rough = 0.85 }: { p: V3; s: V3; c: string; rough?: number }) {
  return (
    <mesh position={p} scale={s} castShadow receiveShadow>
      <sphereGeometry args={[1, 20, 16]} />
      <Mat c={c} rough={rough} />
    </mesh>
  )
}

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)))
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('')}`
}
const WOOD = '#C08F62'
const INK = '#1C1A1F'
const METAL = '#B9BDC2'
const LAV = '#C3AEEC'
const SAGE = '#A8CA96'

/** Pés palito (levemente inclinados) ou retos. */
function Legs({ w, d, h, c = WOOD, inset = 0.07, r = 0.022, splay = 0 }: { w: number; d: number; h: number; c?: string; inset?: number; r?: number; splay?: number }) {
  const xs = [-w / 2 + inset, w / 2 - inset], zs = [-d / 2 + inset, d / 2 - inset]
  return (
    <>
      {xs.flatMap((x) => zs.map((z) => (
        <Cyl key={`${x}${z}`} p={[x, 0, z]} r={r * 0.65} r2={r} h={h} c={c} rough={0.6} rot={[Math.sign(z) * splay, 0, -Math.sign(x) * splay]} />
      )))}
    </>
  )
}

function Chair({ c, x = 0, z = 0, rot = 0 }: { c: string; x?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <Legs w={0.42} d={0.42} h={0.44} c={shade(c, 0.8)} r={0.02} splay={0.06} />
      <R p={[0, 0.43, 0]} s={[0.44, 0.05, 0.43]} c={c} r={0.02} surf="wood" />
      <R p={[0, 0.48, 0.02]} s={[0.4, 0.04, 0.37]} c="#F3EBDD" r={0.018} surf="fabric" />
      {[-0.17, 0.17].map((sx) => <R key={sx} p={[sx, 0.46, -0.19]} s={[0.035, 0.42, 0.035]} c={shade(c, 0.85)} r={0.012} surf="wood" />)}
      <R p={[0, 0.72, -0.2]} s={[0.42, 0.14, 0.035]} c={c} r={0.015} surf="wood" />
    </group>
  )
}

function Plant({ s = 1, c = '#6E9E5A' }: { s?: number; c?: string }) {
  const leaves = [0, 1.1, 2.2, 3.3, 4.4, 5.5]
  return (
    <group scale={s}>
      <Cyl p={[0, 0, 0]} r={0.12} r2={0.15} h={0.26} c="#C9785A" rough={0.9} />
      <Cyl p={[0, 0.26, 0]} r={0.155} h={0.03} c="#B86A4E" rough={0.9} />
      <Cyl p={[0, 0.25, 0]} r={0.13} h={0.03} c="#5A4232" />
      {leaves.map((a, i) => (
        <group key={i} position={[0, 0.3, 0]} rotation={[0, a, 0]}>
          <Ball p={[0.13, 0.22 + (i % 3) * 0.06, 0]} s={[0.16, 0.05, 0.07]} c={i % 2 ? shade(c, 1.15) : c} />
        </group>
      ))}
      <Ball p={[0, 0.58, 0]} s={[0.13, 0.17, 0.13]} c={shade(c, 0.9)} />
    </group>
  )
}

/** Mesa de tampo branco sobre pés de pallet (ripas de madeira crua). */
function PalletTable({ w, d, h, c }: { w: number; d: number; h: number; c: string }) {
  const raw = '#C9A57A'
  return (
    <>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (w / 2 - 0.1), 0, 0]}>
          {[0.02, (h - 0.04) / 2, h - 0.1].map((y) => <R key={y} p={[0, y, 0]} s={[0.16, 0.05, d - 0.04]} c={raw} r={0.006} surf="wood" />)}
          {[-1, 0, 1].map((sz) => <R key={sz} p={[0, 0, sz * (d / 2 - 0.08)]} s={[0.12, h - 0.05, 0.08]} c={shade(raw, 0.92)} r={0.006} surf="wood" />)}
        </group>
      ))}
      <R p={[0, h - 0.05, 0]} s={[w, 0.05, d]} c={c} r={0.015} rough={0.5} />
    </>
  )
}

/** Kit playground de gato na parede: casinha com rosto de gato, nichos com almofada preta e ponte de corda. */
function CatWall({ w, c }: { w: number; c: string }) {
  const felt = '#2B2830'
  const shelves: [number, number][] = [[0.15, 0.95], [0.55, 0.62], [-0.3, 0.55], [0.62, 0.2], [-0.62, 0.15], [0.1, 0.35]]
  const sx = w / 1.6
  const hx = -0.52 * sx, hy = 0.95
  const bridge = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8
    return { x: (-0.45 + t * 0.85) * sx, y: 0.32 - Math.sin(t * Math.PI) * 0.16 }
  })
  return (
    <group position={[0, 0, -0.15]}>
      {/* casinha */}
      <R p={[hx, hy, 0.17]} s={[0.36, 0.34, 0.34]} c={c} r={0.015} surf="wood" />
      <mesh position={[hx, hy + 0.16, 0.341]}>
        <circleGeometry args={[0.1, 28]} />
        <meshStandardMaterial color="#1F1A1E" />
      </mesh>
      {[-1, 1].map((e) => (
        <mesh key={e} position={[hx + e * 0.065, hy + 0.255, 0.341]} rotation={[0, 0, e * -0.15]}>
          <circleGeometry args={[0.045, 3]} />
          <meshStandardMaterial color="#1F1A1E" />
        </mesh>
      ))}
      {/* nichos */}
      {shelves.map(([x, y], i) => (
        <group key={i} position={[x * sx, y, 0]}>
          <R p={[0, 0, 0.13]} s={[0.3, 0.03, 0.26]} c={c} r={0.008} surf="wood" />
          <R p={[0, 0.03, 0.13]} s={[0.27, 0.02, 0.23]} c={felt} r={0.008} surf="fabric" />
          <R p={[0, -0.12, 0.015]} s={[0.04, 0.12, 0.03]} c={shade(c, 0.85)} r={0.006} />
        </group>
      ))}
      {/* ponte de corda */}
      {bridge.map((b, i) => <R key={i} p={[b.x, b.y, 0.13]} s={[0.07, 0.022, 0.22]} c={i % 2 ? '#3A3436' : '#2B2830'} r={0.006} />)}
      {[-1, 1].map((e) => bridge.slice(0, -1).map((b, i) => {
        const n = bridge[i + 1]
        const len = Math.hypot(n.x - b.x, n.y - b.y)
        return (
          <mesh key={`${e}${i}`} position={[(b.x + n.x) / 2, (b.y + n.y) / 2 + 0.02, 0.13 + e * 0.1]} rotation={[0, 0, Math.atan2(n.y - b.y, n.x - b.x)]}>
            <boxGeometry args={[len, 0.01, 0.01]} />
            <meshStandardMaterial color="#D9C3A0" />
          </mesh>
        )
      }))}
    </group>
  )
}

/** Modelos de cada tipo, arredondados e com textura (frente para +z). */
function Model({ it }: { it: HouseItem }) {
  const k = KINDS[it.kind]
  const w = it.w ?? k.w, d = it.d ?? k.d, h = it.h ?? k.h, c = it.color
  switch (it.kind) {
    case 'sofa':
    case 'poltrona': {
      const arm = 0.17
      const seats = Math.max(1, Math.round((w - arm * 2) / 0.62))
      const cw = (w - arm * 2) / seats
      const accents = [LAV, SAGE, '#F3EBDD']
      return (
        <>
          <Legs w={w - 0.1} d={d - 0.1} h={0.1} c={WOOD} r={0.02} splay={0.12} />
          <R p={[0, 0.1, 0.02]} s={[w, 0.24, d - 0.04]} c={shade(c, 0.88)} r={0.05} surf="fabric" />
          <R p={[0, 0.1, -d / 2 + 0.11]} s={[w, h - 0.1, 0.22]} c={c} r={0.08} surf="fabric" />
          {[-1, 1].map((sx) => <R key={sx} p={[sx * (w / 2 - arm / 2), 0.1, 0.02]} s={[arm, 0.5, d - 0.04]} c={c} r={0.08} surf="fabric" />)}
          {Array.from({ length: seats }, (_, i) => (
            <R key={i} p={[-w / 2 + arm + cw * (i + 0.5), 0.33, 0.07]} s={[cw - 0.02, 0.14, d - 0.3]} c={shade(c, 1.06)} r={0.06} surf="fabric" />
          ))}
          {Array.from({ length: seats }, (_, i) => (
            <R key={`b${i}`} p={[-w / 2 + arm + cw * (i + 0.5), 0.45, -d / 2 + 0.3]} s={[cw - 0.04, 0.36, 0.16]} c={shade(c, 1.1)} r={0.07} surf="fabric" rot={[-0.16, 0, 0]} />
          ))}
          {seats > 1 && [-1, 1].map((sx, i) => (
            <R key={`p${sx}`} p={[sx * (w / 2 - arm - 0.2), 0.47, -d / 2 + 0.42]} s={[0.36, 0.3, 0.12]} c={accents[i]} r={0.06} surf="fabric" rot={[-0.3, sx * 0.25, sx * 0.1]} />
          ))}
        </>
      )
    }
    case 'rack': {
      const n = Math.max(2, Math.round(w / 0.45))
      return (
        <>
          <Legs w={w - 0.04} d={d - 0.04} h={0.17} c={shade(c, 0.75)} r={0.02} splay={0.12} />
          <R p={[0, 0.16, 0]} s={[w, h - 0.16, d]} c={c} r={0.025} surf="wood" />
          {Array.from({ length: n }, (_, i) => (
            <group key={i} position={[-w / 2 + (w / n) * (i + 0.5), 0, d / 2]}>
              <R p={[0, 0.2, 0.004]} s={[w / n - 0.03, h - 0.25, 0.012]} c={i % 2 ? shade(c, 0.92) : shade(c, 1.04)} r={0.006} surf="wood" />
              <R p={[0, h - 0.12, 0.02]} s={[0.1, 0.018, 0.02]} c="#2A2730" r={0.006} metal={0.4} rough={0.4} />
            </group>
          ))}
          <group position={[w / 2 - 0.16, h, -0.03]}><Plant s={0.45} /></group>
          {[0, 1, 2].map((i) => <R key={i} p={[-w / 2 + 0.12 + i * 0.045, h, 0]} s={[0.035, 0.2 - i * 0.02, 0.15]} c={[LAV, '#E8B3BD', SAGE][i]} r={0.006} />)}
        </>
      )
    }
    case 'tv':
      return (
        <>
          <R p={[0, 0, 0]} s={[0.4, 0.02, 0.2]} c={INK} r={0.008} metal={0.3} rough={0.4} />
          <R p={[0, 0.02, -0.01]} s={[0.06, 0.08, 0.03]} c={INK} r={0.01} />
          <R p={[0, 0.08, 0]} s={[w, h - 0.08, 0.045]} c={INK} r={0.015} rough={0.35} />
          <mesh position={[0, 0.08 + (h - 0.08) / 2, 0.0235]}>
            <planeGeometry args={[w - 0.035, h - 0.115]} />
            <meshStandardMaterial map={screenTex()} emissiveMap={screenTex()} emissive="#FFFFFF" emissiveIntensity={0.55} roughness={0.15} />
          </mesh>
        </>
      )
    case 'mesa':
    case 'escrivaninha':
      if (/pal+et/i.test(it.name)) return <PalletTable w={w} d={d} h={h} c={c} />
      return (
        <>
          <Legs w={w} d={d} h={h - 0.035} c={shade(c, 0.85)} r={0.025} splay={0.05} />
          <R p={[0, h - 0.035, 0]} s={[w, 0.035, d]} c={c} r={0.015} surf="wood" />
          {it.kind === 'escrivaninha' && <R p={[0.2, h, -0.05]} s={[0.34, 0.02, 0.24]} c="#3A3640" r={0.008} />}
        </>
      )
    case 'mesa4':
      return (
        <>
          <Cyl p={[0, 0, 0]} r={0.24} h={0.03} c={shade(c, 0.8)} />
          <Cyl p={[0, 0.03, 0]} r={0.05} r2={0.04} h={h - 0.07} c={shade(c, 0.85)} />
          <R p={[0, h - 0.04, 0]} s={[w, 0.04, d]} c={c} r={0.018} surf="wood" />
          <Cyl p={[0, h, 0]} r={0.08} r2={0.12} h={0.05} c="#F3EBDD" rough={0.3} />
          {[[-0.03, 0.03, '#E7A65A'], [0.04, 0.01, '#D8574A'], [0.0, -0.04, '#9FC26F']].map(([x, z, col]) => <Ball key={col as string} p={[x as number, h + 0.07, z as number]} s={[0.035, 0.035, 0.035]} c={col as string} />)}
          <Chair c={c} z={-d / 2 - 0.08} rot={0} />
          <Chair c={c} z={d / 2 + 0.08} rot={Math.PI} />
          <Chair c={c} x={-w / 2 - 0.08} rot={Math.PI / 2} />
          <Chair c={c} x={w / 2 + 0.08} rot={-Math.PI / 2} />
        </>
      )
    case 'cadeira':
      return <Chair c={c} />
    case 'banqueta':
      return (<><Legs w={0.32} d={0.32} h={h - 0.05} c={INK} r={0.014} splay={0.06} /><Cyl p={[0, h - 0.06, 0]} r={0.19} r2={0.18} h={0.06} c={c} rough={0.6} /></>)
    case 'cama':
      return (
        <>
          <R p={[0, 0.06, 0]} s={[w, 0.26, d]} c={WOOD} r={0.03} surf="wood" />
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} p={[sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08)]} r={0.025} h={0.07} c={shade(WOOD, 0.7)} />))}
          <R p={[0, 0.3, 0.01]} s={[w - 0.05, 0.2, d - 0.06]} c="#FBF8F2" r={0.06} surf="fabric" />
          <R p={[0, 0.06, -d / 2 - 0.05]} s={[w + 0.1, h, 0.1]} c={shade(c, 0.92)} r={0.05} surf="fabric" />
          {[-1, 1].map((sx) => <R key={sx} p={[sx * w / 4, 0.48, -d / 2 + 0.24]} s={[w / 2 - 0.12, 0.13, 0.36]} c="#FFFFFF" r={0.06} surf="fabric" rot={[-0.2, 0, 0]} />)}
          <R p={[0, 0.44, 0.22]} s={[w + 0.04, 0.1, d * 0.66]} c={c} r={0.05} surf="fabric" />
          <R p={[0, 0.5, d / 2 - 0.3]} s={[w + 0.06, 0.06, 0.34]} c={shade(c, 0.78)} r={0.03} surf="fabric" />
        </>
      )
    case 'guardaroupa':
    case 'comoda': {
      const isC = it.kind === 'comoda'
      const doors = isC ? 1 : Math.max(2, Math.round(w / 0.5))
      return (
        <>
          <R p={[0, 0.04, 0]} s={[w - 0.06, 0.06, d - 0.06]} c={shade(c, 0.6)} r={0.01} />
          <R p={[0, 0.08, 0]} s={[w, h - 0.08, d]} c={c} r={0.02} surf="wood" />
          {isC
            ? [0.14, 0.4, 0.66].map((y) => (
              <group key={y}>
                <R p={[0, y, d / 2 + 0.004]} s={[w - 0.06, 0.23, 0.014]} c={shade(c, 0.96)} r={0.006} surf="wood" />
                <R p={[0, y + 0.1, d / 2 + 0.02]} s={[0.16, 0.018, 0.02]} c={METAL} r={0.006} metal={0.8} rough={0.3} />
              </group>
            ))
            : Array.from({ length: doors }, (_, i) => (
              <group key={i}>
                <R p={[-w / 2 + (w / doors) * (i + 0.5), 0.1, d / 2 + 0.004]} s={[w / doors - 0.015, h - 0.18, 0.014]} c={shade(c, i % 2 ? 0.96 : 1.02)} r={0.006} surf="wood" />
                <R p={[-w / 2 + (w / doors) * (i + 0.5) + (i % 2 ? -1 : 1) * (w / doors / 2 - 0.05), h / 2 - 0.2, d / 2 + 0.022]} s={[0.018, 0.4, 0.02]} c={METAL} r={0.008} metal={0.8} rough={0.3} />
              </group>
            ))}
          {isC && <group position={[w / 2 - 0.15, h, 0]}><Plant s={0.4} /></group>}
        </>
      )
    }
    case 'criado':
      return (
        <>
          <Legs w={w} d={d} h={0.14} c={shade(c, 0.75)} r={0.016} splay={0.1} />
          <R p={[0, 0.13, 0]} s={[w, h - 0.13, d]} c={c} r={0.02} surf="wood" />
          <R p={[0, h - 0.2, d / 2 + 0.004]} s={[w - 0.05, 0.14, 0.012]} c={shade(c, 0.94)} r={0.005} surf="wood" />
          <Ball p={[0, h - 0.13, d / 2 + 0.02]} s={[0.018, 0.018, 0.018]} c={METAL} />
          <Cyl p={[0.08, h, -0.04]} r={0.06} r2={0.045} h={0.16} c="#F3EBDD" rough={0.4} />
          <mesh position={[0.08, h + 0.24, -0.04]} castShadow>
            <cylinderGeometry args={[0.07, 0.11, 0.14, 24, 1, true]} />
            <meshStandardMaterial color="#FFF3DA" emissive="#FFE2A8" emissiveIntensity={0.5} side={THREE.DoubleSide} />
          </mesh>
          <R p={[-0.09, h, 0.02]} s={[0.15, 0.03, 0.2]} c={LAV} r={0.006} />
        </>
      )
    case 'estante': {
      const shelves = [0.02, 0.45, 0.9, 1.35, h - 0.03]
      const books = ['#C3AEEC', '#A8CA96', '#E8B3BD', '#702335', '#F3EBDD', '#5B7DB1', '#E9B872']
      return (
        <>
          {[-1, 1].map((sx) => <R key={sx} p={[sx * (w / 2 - 0.015), 0, 0]} s={[0.03, h, d]} c={c} r={0.008} surf="wood" />)}
          <R p={[0, 0, -d / 2 + 0.005]} s={[w, h, 0.01]} c={shade(c, 0.85)} r={0} surf="wood" />
          {shelves.map((y) => <R key={y} p={[0, y, 0]} s={[w - 0.02, 0.03, d]} c={c} r={0.008} surf="wood" />)}
          {shelves.slice(0, 3).map((y, j) => Array.from({ length: 5 + j }, (_, i) => (
            <R key={`${j}-${i}`} p={[-w / 2 + 0.08 + i * 0.055, y + 0.03, 0]} s={[0.045, 0.22 + ((i * 7 + j) % 3) * 0.03, d * 0.7]} c={books[(i + j * 2) % books.length]} r={0.005} />
          )))}
          <group position={[w / 4, 1.38, 0]}><Plant s={0.35} /></group>
        </>
      )
    }
    case 'geladeira':
      return (
        <>
          <R p={[0, 0.02, 0]} s={[w, h - 0.02, d]} c={c} r={0.05} rough={0.3} metal={0.15} />
          <mesh position={[0, h * 0.64, d / 2 + 0.002]}><boxGeometry args={[w - 0.04, 0.008, 0.01]} /><meshStandardMaterial color="#9C9EA3" /></mesh>
          <R p={[-w / 2 + 0.07, h * 0.7, d / 2 + 0.03]} s={[0.025, 0.32, 0.03]} c={METAL} r={0.01} metal={0.8} rough={0.25} />
          <R p={[-w / 2 + 0.07, h * 0.28, d / 2 + 0.03]} s={[0.025, 0.42, 0.03]} c={METAL} r={0.01} metal={0.8} rough={0.25} />
          {[[0.1, 0.92, LAV], [0.16, 0.82, SAGE]].map(([x, y, col]) => <R key={col as string} p={[x as number, h * (y as number), d / 2 + 0.006]} s={[0.07, 0.07, 0.012]} c={col as string} r={0.006} />)}
        </>
      )
    case 'fogao':
      return (
        <>
          <R p={[0, 0.03, 0]} s={[w, h - 0.05, d]} c={c} r={0.025} rough={0.35} metal={0.1} />
          <R p={[0, h - 0.025, 0]} s={[w, 0.025, d]} c="#1D1B20" r={0.01} rough={0.25} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
            <group key={`${sx}${sz}`}>
              <Cyl p={[sx * w * 0.23, h, sz * d * 0.2]} r={0.065} h={0.012} c="#3A3A3E" metal={0.5} rough={0.4} />
              <Cyl p={[sx * w * 0.23, h + 0.012, sz * d * 0.2]} r={0.03} h={0.01} c="#111" />
            </group>
          ))}
          <R p={[0, 0.12, d / 2 + 0.002]} s={[w - 0.1, 0.42, 0.014]} c="#2A2830" r={0.01} rough={0.1} metal={0.2} />
          <R p={[0, 0.58, d / 2 + 0.02]} s={[w - 0.16, 0.02, 0.025]} c={METAL} r={0.008} metal={0.8} rough={0.25} />
          {[-0.18, -0.06, 0.06, 0.18].map((x) => <Cyl key={x} p={[x * (w / 0.55), h - 0.13, d / 2 + 0.005]} r={0.022} h={0.03} c="#2A2830" rot={[Math.PI / 2, 0, 0]} />)}
        </>
      )
    case 'microondas':
      return (
        <>
          <R p={[0, 0, 0]} s={[w, h, d]} c={c} r={0.025} rough={0.35} />
          <R p={[-0.06, 0.04, d / 2 + 0.002]} s={[w * 0.62, h - 0.08, 0.012]} c="#1D1B20" r={0.01} rough={0.1} />
          <R p={[w / 2 - 0.08, 0.06, d / 2 + 0.004]} s={[0.08, h - 0.12, 0.01]} c="#D9D9DC" r={0.004} />
        </>
      )
    case 'maquina':
      return (
        <>
          <R p={[0, 0, 0]} s={[w, h, d]} c={c} r={0.04} rough={0.35} />
          <R p={[0, h - 0.14, d / 2 + 0.002]} s={[w - 0.08, 0.1, 0.012]} c="#E2E2E6" r={0.01} />
          <Cyl p={[w / 2 - 0.12, h - 0.115, d / 2]} r={0.03} h={0.03} c={METAL} metal={0.7} rot={[Math.PI / 2, 0, 0]} />
          <mesh position={[0, h * 0.44, d / 2 + 0.012]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.2, 0.03, 12, 40]} />
            <meshStandardMaterial color={METAL} metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, h * 0.44, d / 2 + 0.008]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.01, 40]} />
            <meshStandardMaterial color="#5E7FA3" roughness={0.05} metalness={0.3} />
          </mesh>
        </>
      )
    case 'aereo': {
      const n = Math.max(2, Math.round(w / 0.4))
      return (
        <>
          <R p={[0, 0, 0]} s={[w, h, d]} c={c} r={0.02} surf="wood" />
          {Array.from({ length: n }, (_, i) => (
            <group key={i}>
              <R p={[-w / 2 + (w / n) * (i + 0.5), 0.02, d / 2 + 0.004]} s={[w / n - 0.015, h - 0.04, 0.014]} c={shade(c, i % 2 ? 0.97 : 1.02)} r={0.006} surf="wood" />
              <R p={[-w / 2 + (w / n) * (i + 0.5) + (i % 2 ? -1 : 1) * (w / n / 2 - 0.05), 0.05, d / 2 + 0.022]} s={[0.1, 0.018, 0.02]} c={METAL} r={0.008} metal={0.8} rough={0.3} />
            </group>
          ))}
        </>
      )
    }
    case 'tapete':
      return (
        <mesh position={[0, 0.008, 0]} receiveShadow>
          <boxGeometry args={[w, Math.max(h, 0.016), d]} />
          <meshStandardMaterial map={rugTex(c)} roughness={1} />
        </mesh>
      )
    case 'luminaria':
      return (
        <>
          <Cyl p={[0, 0, 0]} r={0.14} h={0.03} c={INK} metal={0.4} rough={0.4} />
          <Cyl p={[0, 0.03, 0]} r={0.012} h={h - 0.3} c={INK} metal={0.5} rough={0.3} />
          <mesh position={[0, h - 0.17, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.19, 0.3, 28, 1, true]} />
            <meshStandardMaterial color={c} emissive="#FFE2A8" emissiveIntensity={0.45} side={THREE.DoubleSide} />
          </mesh>
          <pointLight position={[0, h - 0.2, 0]} intensity={0.6} distance={2.2} color="#FFD9A0" />
        </>
      )
    case 'planta':
      return <Plant s={Math.max(0.6, h / 0.8)} c={c} />
    case 'ventilador':
      return (
        <>
          <Cyl p={[0, 0, 0]} r={0.17} r2={0.15} h={0.05} c={c} rough={0.4} />
          <Cyl p={[0, 0.05, 0]} r={0.022} h={h - 0.3} c={c} rough={0.4} />
          <R p={[0, h - 0.3, -0.06]} s={[0.12, 0.14, 0.14]} c={c} r={0.05} />
          <mesh position={[0, h - 0.17, 0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.2, 0.012, 8, 40]} />
            <Mat c={c} rough={0.4} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, h - 0.17, 0.05]} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
              <boxGeometry args={[0.06, 0.32, 0.01]} />
              <meshStandardMaterial color={LAV} transparent opacity={0.8} />
            </mesh>
          ))}
        </>
      )
    case 'espelho':
      return (
        <>
          <R p={[0, 0, 0]} s={[w, h, Math.max(d, 0.03)]} c={c} r={Math.min(w, h) * 0.45} surf="wood" />
          <R p={[0, 0.04, 0.012]} s={[w - 0.07, h - 0.08, 0.008]} c="#DCEAF2" r={Math.min(w, h) * 0.42} rough={0.03} metal={0.9} />
        </>
      )
    case 'gato':
      return <CatWall w={w} c={c} />
    case 'cesto':
      return (
        <>
          <Cyl p={[0, 0, 0]} r={w * 0.42} r2={w * 0.5} h={h - 0.05} c={c} rough={1} seg={28} />
          {[0.12, 0.28, 0.44].map((y) => <Cyl key={y} p={[0, y * (h / 0.6), 0]} r={w * 0.445 + y * 0.09} h={0.025} c={shade(c, 0.82)} seg={28} />)}
          <Cyl p={[0, h - 0.05, 0]} r={w * 0.52} r2={w * 0.5} h={0.04} c={shade(c, 1.05)} seg={28} />
          <Cyl p={[0, h - 0.01, 0]} r={0.05} h={0.03} c={shade(c, 0.75)} />
        </>
      )
    case 'prateleira': {
      const ys = [0, h / 2, h - 0.03].slice(0, Math.max(2, Math.min(3, Math.round(h / 0.25))))
      const books = [LAV, SAGE, '#E8B3BD', '#702335']
      return (
        <>
          {ys.map((y, j) => (
            <group key={y}>
              <R p={[0, y, 0]} s={[w, 0.03, d]} c={c} r={0.008} surf="wood" />
              {j === 0 && [0, 1, 2, 3].map((i) => <R key={i} p={[-w / 2 + 0.07 + i * 0.045, 0.03, 0]} s={[0.04, 0.17 + (i % 2) * 0.03, d * 0.75]} c={books[i]} r={0.004} />)}
              {j === 1 && <group position={[w / 4, y + 0.03, 0]}><Plant s={0.32} /></group>}
              {j === 2 && <Cyl p={[-w / 5, y + 0.03, 0]} r={0.05} r2={0.04} h={0.12} c="#F3EBDD" rough={0.3} />}
            </group>
          ))}
        </>
      )
    }
    default: {
      // caixa genérica: a "encomenda" com fita, para o que não tem modelo
      return (
        <>
          <R p={[0, 0, 0]} s={[w, h, d]} c={c} r={Math.min(w, h, d) * 0.12} rough={0.6} />
          <R p={[0, h - 0.004, 0]} s={[w * 0.2, 0.008, d + 0.004]} c={shade(c, 0.8)} r={0} />
        </>
      )
    }
  }
}

/** Contorno no chão: lilás tracejado = ainda é plano; sólido = selecionado. */
function Footprint({ w, d, y, dashed, color }: { w: number; d: number; y: number; dashed: boolean; color: string }) {
  const pts = useMemo(() => {
    const x = w / 2 + 0.06, z = d / 2 + 0.06
    return [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [-x, 0, -z]] as V3[]
  }, [w, d])
  return <Line points={pts} position={[0, 0.012 - y, 0]} color={color} lineWidth={dashed ? 2 : 3.5} dashed={dashed} dashSize={0.12} gapSize={0.08} />
}

export function Furniture({ it, selected, onDown }: { it: HouseItem; selected: boolean; onDown?: (e: { stopPropagation: () => void }) => void }) {
  const k = KINDS[it.kind]
  const w = it.w ?? k.w, d = it.d ?? k.d
  const extra = it.kind === 'mesa4' ? 0.9 : 0
  const y = it.y ?? k.y ?? 0
  const planned = it.status !== 'comprado'
  return (
    <group position={[it.x, y, it.z]} rotation={[0, (it.rot * Math.PI) / 180, 0]} onPointerDown={onDown}>
      <group position={[0, selected ? 0.04 : 0, 0]}>
        <Model it={it} />
      </group>
      {selected && (
        <mesh position={[0, 0.008 - y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w + extra + 0.12, d + extra + 0.12]} />
          <meshBasicMaterial color={LAV} transparent opacity={0.35} depthWrite={false} />
        </mesh>
      )}
      {(selected || planned) && <Footprint w={w + extra} d={d + extra} y={y} dashed={!selected} color={selected ? '#7B5CC4' : '#9C82DA'} />}
    </group>
  )
}
