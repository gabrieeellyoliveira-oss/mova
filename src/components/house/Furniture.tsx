import { createContext, useContext, type ReactNode } from 'react'
import type { HouseItem } from '@/types'
import { KINDS } from '@/data/house'

/** Planejado = transparente ("fantasma"); comprado = sólido. */
const Ghost = createContext(false)

function Mat({ c, rough = 0.8, metal = 0, emissive }: { c: string; rough?: number; metal?: number; emissive?: string }) {
  const ghost = useContext(Ghost)
  return <meshStandardMaterial color={c} roughness={rough} metalness={metal} transparent={ghost} opacity={ghost ? 0.42 : 1} depthWrite={!ghost} emissive={emissive ?? '#000000'} emissiveIntensity={emissive ? 0.25 : 0} />
}

/** Caixa com o canto de baixo em y (centro em x/z). */
function B({ p, s, c, rough, metal }: { p: [number, number, number]; s: [number, number, number]; c: string; rough?: number; metal?: number }) {
  return (
    <mesh position={[p[0], p[1] + s[1] / 2, p[2]]} castShadow receiveShadow>
      <boxGeometry args={s} />
      <Mat c={c} rough={rough} metal={metal} />
    </mesh>
  )
}

function Cyl({ p, r, h, c, r2, seg = 20, metal }: { p: [number, number, number]; r: number; h: number; c: string; r2?: number; seg?: number; metal?: number }) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} castShadow>
      <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
      <Mat c={c} metal={metal} />
    </mesh>
  )
}

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)))
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('')}`
}
const WOOD = '#B98A5E'
const INK = '#141217'

function Legs({ w, d, h, c = WOOD, inset = 0.06, r = 0.02 }: { w: number; d: number; h: number; c?: string; inset?: number; r?: number }) {
  const xs = [-w / 2 + inset, w / 2 - inset], zs = [-d / 2 + inset, d / 2 - inset]
  return <>{xs.flatMap((x) => zs.map((z) => <Cyl key={`${x}${z}`} p={[x, 0, z]} r={r} h={h} c={c} />))}</>
}

function Chair({ c, x = 0, z = 0, rot = 0 }: { c: string; x?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <Legs w={0.42} d={0.42} h={0.45} c={shade(c, 0.85)} />
      <B p={[0, 0.45, 0]} s={[0.44, 0.04, 0.44]} c={c} />
      <B p={[0, 0.49, -0.2]} s={[0.44, 0.4, 0.04]} c={c} />
    </group>
  )
}

/** Modelos simples de cada tipo, no estilo "The Sims" (blocos com cantos e cores chapadas). Frente para +z. */
function Model({ it }: { it: HouseItem }) {
  const k = KINDS[it.kind]
  const w = it.w ?? k.w, d = it.d ?? k.d, h = it.h ?? k.h, c = it.color
  switch (it.kind) {
    case 'sofa':
    case 'poltrona': {
      const seats = Math.max(1, Math.round((w - 0.36) / 0.6))
      const cw = (w - 0.36) / seats
      return (
        <>
          <Legs w={w} d={d} h={0.08} c={INK} r={0.025} />
          <B p={[0, 0.08, 0.04]} s={[w, 0.3, d - 0.08]} c={shade(c, 0.9)} />
          <B p={[0, 0.08, -d / 2 + 0.1]} s={[w, h - 0.08, 0.2]} c={c} />
          <B p={[-w / 2 + 0.09, 0.08, 0.02]} s={[0.18, 0.55, d - 0.04]} c={c} />
          <B p={[w / 2 - 0.09, 0.08, 0.02]} s={[0.18, 0.55, d - 0.04]} c={c} />
          {Array.from({ length: seats }, (_, i) => (
            <B key={i} p={[-w / 2 + 0.18 + cw * (i + 0.5), 0.38, 0.08]} s={[cw - 0.03, 0.12, d - 0.3]} c={shade(c, 1.08)} />
          ))}
          {Array.from({ length: seats }, (_, i) => (
            <B key={`b${i}`} p={[-w / 2 + 0.18 + cw * (i + 0.5), 0.45, -d / 2 + 0.27]} s={[cw - 0.05, 0.34, 0.12]} c={shade(c, 1.12)} />
          ))}
        </>
      )
    }
    case 'rack':
      return (
        <>
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} p={[sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.06)]} r={0.018} r2={0.012} h={0.16} c={shade(c, 0.7)} />))}
          <B p={[0, 0.16, 0]} s={[w, h - 0.16, d]} c={c} />
          <B p={[-w / 4, 0.2, d / 2 + 0.003]} s={[w / 2 - 0.06, h - 0.26, 0.01]} c={shade(c, 0.85)} />
          <B p={[w / 4, 0.2, d / 2 + 0.003]} s={[w / 2 - 0.06, h - 0.26, 0.01]} c={shade(c, 1.1)} />
        </>
      )
    case 'tv':
      return (
        <>
          <B p={[0, 0, 0]} s={[0.35, 0.02, 0.18]} c={INK} />
          <B p={[0, 0.02, 0]} s={[0.05, 0.08, 0.04]} c={INK} />
          <B p={[0, 0.08, 0]} s={[w, h - 0.08, 0.05]} c={INK} rough={0.3} />
          <mesh position={[0, 0.08 + (h - 0.08) / 2, 0.027]}>
            <planeGeometry args={[w - 0.04, h - 0.12]} />
            <meshStandardMaterial color="#2C2850" emissive="#5B4B9A" emissiveIntensity={0.35} roughness={0.2} />
          </mesh>
        </>
      )
    case 'mesa':
    case 'escrivaninha':
      return (<><Legs w={w} d={d} h={h - 0.04} c={shade(c, 0.8)} /><B p={[0, h - 0.04, 0]} s={[w, 0.04, d]} c={c} /></>)
    case 'mesa4':
      return (
        <>
          <Legs w={w} d={d} h={h - 0.04} c={shade(c, 0.8)} />
          <B p={[0, h - 0.04, 0]} s={[w, 0.04, d]} c={c} />
          <Chair c={c} z={-d / 2 - 0.12} rot={0} />
          <Chair c={c} z={d / 2 + 0.12} rot={Math.PI} />
          <Chair c={c} x={-w / 2 - 0.12} rot={Math.PI / 2} />
          <Chair c={c} x={w / 2 + 0.12} rot={-Math.PI / 2} />
        </>
      )
    case 'cadeira':
      return <Chair c={c} />
    case 'banqueta':
      return (<><Legs w={0.32} d={0.32} h={h - 0.05} c={INK} r={0.012} /><Cyl p={[0, h - 0.05, 0]} r={0.19} h={0.05} c={c} /></>)
    case 'cama':
      return (
        <>
          <B p={[0, 0, 0]} s={[w, 0.3, d]} c="#EFE9DF" />
          <B p={[0, 0.3, 0.02]} s={[w - 0.04, 0.22, d - 0.06]} c="#FBF8F2" />
          <B p={[0, 0, -d / 2 - 0.04]} s={[w + 0.08, h, 0.08]} c={WOOD} />
          <B p={[-w / 4, 0.52, -d / 2 + 0.22]} s={[w / 2 - 0.1, 0.1, 0.32]} c="#FFFFFF" />
          <B p={[w / 4, 0.52, -d / 2 + 0.22]} s={[w / 2 - 0.1, 0.1, 0.32]} c="#FFFFFF" />
          <B p={[0, 0.52, 0.25]} s={[w + 0.02, 0.05, d * 0.62]} c={c} />
        </>
      )
    case 'guardaroupa':
    case 'comoda': {
      const doors = it.kind === 'comoda' ? 1 : Math.max(2, Math.round(w / 0.5))
      return (
        <>
          <B p={[0, 0, 0]} s={[w, h, d]} c={c} />
          {it.kind === 'comoda'
            ? [0.15, 0.42, 0.69].map((y) => <B key={y} p={[0, y, d / 2 + 0.005]} s={[w - 0.08, 0.22, 0.01]} c={shade(c, 0.93)} />)
            : Array.from({ length: doors }, (_, i) => <B key={i} p={[-w / 2 + (w / doors) * (i + 0.5), 0.06, d / 2 + 0.005]} s={[w / doors - 0.02, h - 0.12, 0.01]} c={shade(c, i % 2 ? 0.95 : 1.02)} />)}
          {it.kind !== 'comoda' && Array.from({ length: doors - 1 }, (_, i) => <B key={`h${i}`} p={[-w / 2 + (w / doors) * (i + 1), h / 2 - 0.15, d / 2 + 0.02]} s={[0.02, 0.3, 0.02]} c="#8A8A8A" metal={0.6} />)}
        </>
      )
    }
    case 'criado':
      return (
        <>
          <Legs w={w} d={d} h={0.12} c={shade(c, 0.7)} r={0.015} />
          <B p={[0, 0.12, 0]} s={[w, h - 0.12, d]} c={c} />
          <B p={[0, h - 0.2, d / 2 + 0.005]} s={[w - 0.06, 0.12, 0.01]} c={shade(c, 0.85)} />
          <Cyl p={[0.08, h, -0.05]} r={0.06} r2={0.04} h={0.08} c="#FAF1DF" />
          <Cyl p={[0.08, h + 0.08, -0.05]} r={0.1} r2={0.07} h={0.14} c="#FFF6E0" />
        </>
      )
    case 'estante':
      return (
        <>
          <B p={[-w / 2 + 0.015, 0, 0]} s={[0.03, h, d]} c={c} />
          <B p={[w / 2 - 0.015, 0, 0]} s={[0.03, h, d]} c={c} />
          {[0, 0.45, 0.9, 1.35, h - 0.03].map((y) => <B key={y} p={[0, y, 0]} s={[w, 0.03, d]} c={c} />)}
          <B p={[-0.15, 0.48, 0]} s={[0.25, 0.22, 0.2]} c="#C3AEEC" />
          <B p={[0.15, 0.93, 0]} s={[0.2, 0.25, 0.2]} c="#A8CA96" />
        </>
      )
    case 'geladeira':
      return (
        <>
          <B p={[0, 0, 0]} s={[w, h, d]} c={c} rough={0.35} metal={0.15} />
          <B p={[0, h * 0.62, d / 2 + 0.004]} s={[w - 0.02, 0.01, 0.01]} c="#BDBDBD" />
          <B p={[-w / 2 + 0.07, h * 0.7, d / 2 + 0.02]} s={[0.025, 0.3, 0.03]} c="#9E9E9E" metal={0.6} />
          <B p={[-w / 2 + 0.07, h * 0.3, d / 2 + 0.02]} s={[0.025, 0.4, 0.03]} c="#9E9E9E" metal={0.6} />
        </>
      )
    case 'fogao':
      return (
        <>
          <B p={[0, 0, 0]} s={[w, h - 0.02, d]} c={c} rough={0.4} />
          <B p={[0, h - 0.02, 0]} s={[w, 0.02, d]} c="#1D1B20" rough={0.3} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => <Cyl key={`${sx}${sz}`} p={[sx * w * 0.22, h, sz * d * 0.2]} r={0.06} h={0.02} c="#3A3A3A" />)}
          <B p={[0, 0.15, d / 2 + 0.004]} s={[w - 0.12, 0.38, 0.01]} c="#2A2830" rough={0.2} />
          <B p={[0, h - 0.13, -d / 2 - 0.02]} s={[w, 0.12, 0.04]} c={c} />
        </>
      )
    case 'microondas':
      return (<><B p={[0, 0, 0]} s={[w, h, d]} c={c} /><B p={[-0.06, 0.05, d / 2 + 0.004]} s={[w * 0.6, h - 0.1, 0.01]} c="#1D1B20" rough={0.2} /></>)
    case 'maquina':
      return (
        <>
          <B p={[0, 0, 0]} s={[w, h, d]} c={c} rough={0.4} />
          <mesh position={[0, h * 0.45, d / 2 + 0.006]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.01, 32]} />
            <meshStandardMaterial color="#3E4D63" roughness={0.15} />
          </mesh>
          <B p={[0, h - 0.12, d / 2 + 0.004]} s={[w - 0.1, 0.08, 0.01]} c="#D9D9D9" />
        </>
      )
    case 'aereo': {
      const n = Math.max(2, Math.round(w / 0.4))
      return (
        <>
          <B p={[0, 0, 0]} s={[w, h, d]} c={c} />
          {Array.from({ length: n }, (_, i) => <B key={i} p={[-w / 2 + (w / n) * (i + 0.5), 0.03, d / 2 + 0.005]} s={[w / n - 0.02, h - 0.06, 0.01]} c={shade(c, i % 2 ? 0.96 : 1.03)} />)}
        </>
      )
    }
    case 'tapete':
      return <B p={[0, 0, 0]} s={[w, Math.max(h, 0.012), d]} c={c} rough={1} />
    case 'luminaria':
      return (<><Cyl p={[0, 0, 0]} r={0.13} h={0.03} c={INK} /><Cyl p={[0, 0.03, 0]} r={0.012} h={h - 0.3} c={INK} /><Cyl p={[0, h - 0.32, 0]} r={0.18} r2={0.1} h={0.3} c={c} /></>)
    case 'planta':
      return (
        <>
          <Cyl p={[0, 0, 0]} r={w * 0.32} r2={w * 0.4} h={h * 0.35} c="#C9785A" />
          <mesh position={[0, h * 0.68, 0]} castShadow><sphereGeometry args={[w * 0.5, 14, 12]} /><Mat c={c} /></mesh>
          <mesh position={[w * 0.18, h * 0.88, 0.05]} castShadow><sphereGeometry args={[w * 0.3, 12, 10]} /><Mat c={shade(c, 1.15)} /></mesh>
        </>
      )
    case 'ventilador':
      return (
        <>
          <Cyl p={[0, 0, 0]} r={0.16} h={0.04} c={c} />
          <Cyl p={[0, 0.04, 0]} r={0.02} h={h - 0.3} c={c} />
          <mesh position={[0, h - 0.18, 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.08, 24]} /><Mat c={c} /></mesh>
        </>
      )
    case 'espelho':
      return (<><B p={[0, 0, 0]} s={[w, h, Math.max(d, 0.03)]} c={c} /><B p={[0, 0.04, 0.02]} s={[w - 0.08, h - 0.08, 0.005]} c="#CFE0EA" rough={0.05} metal={0.8} /></>)
    default:
      return <B p={[0, 0, 0]} s={[w, h, d]} c={c} />
  }
}

export function Furniture({ it, selected, onDown }: { it: HouseItem; selected: boolean; onDown?: (e: { stopPropagation: () => void }) => void; children?: ReactNode }) {
  const k = KINDS[it.kind]
  const w = it.w ?? k.w, d = it.d ?? k.d
  const extra = it.kind === 'mesa4' ? 0.9 : 0
  return (
    <group position={[it.x, it.y ?? k.y ?? 0, it.z]} rotation={[0, (it.rot * Math.PI) / 180, 0]} onPointerDown={onDown}>
      <Ghost.Provider value={it.status !== 'comprado'}>
        <Model it={it} />
      </Ghost.Provider>
      {selected && (
        <mesh position={[0, 0.01 - (it.y ?? k.y ?? 0), 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w + extra + 0.16, d + extra + 0.16]} />
          <meshBasicMaterial color="#C3AEEC" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}
