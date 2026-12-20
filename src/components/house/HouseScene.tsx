import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import type { HouseItem } from '@/types'
import { HOUSE, ROOMS, TILE_PANELS, WALLS, type WallDef } from '@/data/house'
import { Furniture } from './Furniture'

const WALL_IN = '#EFD3AE' // pêssego das fotos
const WALL_OUT = '#E2C39B'
const DARK_WOOD = '#4A2F22'

/** Textura de piso cerâmico (lajotas de 40 cm com rejunte), gerada no navegador. */
function tileTexture(base: string, grout: string, px = 128) {
  const c = document.createElement('canvas')
  c.width = c.height = px
  const g = c.getContext('2d')!
  g.fillStyle = base
  g.fillRect(0, 0, px, px)
  // leve veio de mármore, como o piso das fotos
  g.strokeStyle = 'rgba(160,160,170,0.18)'
  g.lineWidth = 1.2
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(Math.random() * px, 0); g.bezierCurveTo(Math.random() * px, px / 3, Math.random() * px, px / 2, Math.random() * px, px); g.stroke() }
  g.fillStyle = grout
  g.fillRect(0, 0, px, 3)
  g.fillRect(0, 0, 3, px)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

function useTextures() {
  return useMemo(() => ({
    tile: tileTexture('#F4F3EF', '#C9C6BF'),
    wet: tileTexture('#ECEDEB', '#BDBDB8'),
    varanda: tileTexture('#E9E5DD', '#BBB4A8'),
    wall: tileTexture('#EEF0EF', '#C4C8C8', 96),
  }), [])
}

function Floor({ tex }: { tex: ReturnType<typeof useTextures> }) {
  return (
    <>
      {/* calçada / chão em volta */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HOUSE.width / 2, -0.02, HOUSE.depth / 2]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#E4E0EA" roughness={1} />
      </mesh>
      {ROOMS.map((r) => {
        const t = tex[r.floor].clone()
        t.repeat.set(r.w / 0.4, r.d / 0.4)
        t.needsUpdate = true
        return (
          <mesh key={r.id} rotation={[-Math.PI / 2, 0, 0]} position={[r.x + r.w / 2, 0, r.z + r.d / 2]} receiveShadow>
            <planeGeometry args={[r.w, r.d]} />
            <meshStandardMaterial map={t} roughness={0.55} />
          </mesh>
        )
      })}
    </>
  )
}

/** Uma parede: pedaços sólidos entre portas/janelas, com bandeira em cima e peitoril embaixo. Cortada em `cut` (modo paredes baixas). */
function Wall({ w, cut }: { w: WallDef; cut: number }) {
  const [ax, az] = w.a, [bx, bz] = w.b
  const L = Math.hypot(bx - ax, bz - az)
  const dx = (bx - ax) / L, dz = (bz - az) / L
  const ang = -Math.atan2(dz, dx)
  const H = HOUSE.height, T = HOUSE.wall
  const pieces: { s0: number; s1: number; y0: number; y1: number }[] = []
  const ops = [...(w.openings ?? [])].sort((p, q) => p.at - q.at)
  let s = 0
  ops.forEach((o) => {
    if (o.at > s) pieces.push({ s0: s, s1: o.at, y0: 0, y1: H })
    if (o.bottom > 0) pieces.push({ s0: o.at, s1: o.at + o.w, y0: 0, y1: o.bottom })
    pieces.push({ s0: o.at, s1: o.at + o.w, y0: o.top, y1: H })
    s = o.at + o.w
  })
  if (s < L) pieces.push({ s0: s, s1: L, y0: 0, y1: H })
  const at = (sv: number): [number, number] => [ax + dx * sv, az + dz * sv]
  return (
    <group>
      {pieces.map((p, i) => {
        const y1 = Math.min(p.y1, cut)
        if (y1 <= p.y0 + 0.001) return null
        const [cx, cz] = at((p.s0 + p.s1) / 2)
        const ext = p.s0 === 0 || p.s1 === L ? T : 0 // fecha os cantos
        return (
          <mesh key={i} position={[cx, (p.y0 + y1) / 2, cz]} rotation={[0, ang, 0]} castShadow receiveShadow>
            <boxGeometry args={[p.s1 - p.s0 + ext, y1 - p.y0, T]} />
            <meshStandardMaterial color={w.exterior ? WALL_OUT : WALL_IN} roughness={0.95} />
          </mesh>
        )
      })}
      {/* tampa escura no corte, como no The Sims */}
      {cut < H && pieces.filter((p) => p.y1 >= cut && p.y0 < cut).map((p, i) => {
        const [cx, cz] = at((p.s0 + p.s1) / 2)
        return (
          <mesh key={`cap${i}`} position={[cx, cut + 0.006, cz]} rotation={[0, ang, 0]}>
            <boxGeometry args={[p.s1 - p.s0 + T, 0.012, T + 0.002]} />
            <meshStandardMaterial color="#3A3340" />
          </mesh>
        )
      })}
      {ops.map((o, i) => {
        const [hx, hz] = at(o.at)
        const [mx, mz] = at(o.at + o.w / 2)
        if (o.kind === 'door') {
          const hh = Math.min(o.top, cut)
          if (hh <= 0.05) return null
          return (
            <group key={`o${i}`} position={[hx, 0, hz]} rotation={[0, ang + (o.swing ?? 1) * 1.2, 0]}>
              <mesh position={[o.w / 2, hh / 2, 0]} castShadow>
                <boxGeometry args={[o.w, hh, 0.04]} />
                <meshStandardMaterial color={DARK_WOOD} roughness={0.7} />
              </mesh>
            </group>
          )
        }
        if (o.kind === 'window') {
          if (cut <= o.bottom + 0.05) return null
          const top = Math.min(o.top, cut)
          const slats = Math.max(1, Math.floor((top - o.bottom) / 0.12))
          return (
            <group key={`o${i}`} position={[mx, 0, mz]} rotation={[0, ang, 0]}>
              {Array.from({ length: slats }, (_, k) => (
                <mesh key={k} position={[0, o.bottom + 0.06 + k * 0.12, 0]} rotation={[0.5, 0, 0]}>
                  <boxGeometry args={[o.w, 0.09, 0.015]} />
                  <meshStandardMaterial color={DARK_WOOD} roughness={0.7} />
                </mesh>
              ))}
            </group>
          )
        }
        if (o.kind === 'balcao') {
          return (
            <mesh key={`o${i}`} position={[mx - 0.08 * Math.abs(dz), Math.min(o.bottom, cut) + 0.015, mz]} rotation={[0, ang, 0]} castShadow>
              <boxGeometry args={[o.w + 0.1, 0.03, T + 0.36]} />
              <meshStandardMaterial color="#2A2527" roughness={0.25} />
            </mesh>
          )
        }
        return null
      })}
    </group>
  )
}

/** O que já vem no apê (fotos): pia de inox, tanque, box, vaso, pia do banheiro, grade da varanda e a árvore da rua. */
function Fixtures({ cut }: { cut: number }) {
  const inox = <meshStandardMaterial color="#C7CBCF" metalness={0.75} roughness={0.3} />
  return (
    <group>
      {/* pia de inox com pés */}
      {[3.95, 5.05].map((x) => <mesh key={x} position={[x, 0.42, 5.7]}><boxGeometry args={[0.05, 0.84, 0.05]} />{inox}</mesh>)}
      <mesh position={[4.5, 0.87, 5.66]} castShadow><boxGeometry args={[1.2, 0.05, 0.56]} />{inox}</mesh>
      <mesh position={[4.3, 0.875, 5.66]}><boxGeometry args={[0.45, 0.052, 0.36]} /><meshStandardMaterial color="#8E949A" metalness={0.8} roughness={0.25} /></mesh>
      <mesh position={[4.5, 0.45, 5.66]}><boxGeometry args={[1.1, 0.04, 0.5]} /><meshStandardMaterial color="#B5B1AA" /></mesh>
      {/* tanque */}
      <mesh position={[6.0, 0.72, 5.7]} castShadow><boxGeometry args={[0.55, 0.28, 0.45]} /><meshStandardMaterial color="#3E4044" roughness={0.6} /></mesh>
      <mesh position={[6.0, 0.29, 5.78]}><boxGeometry args={[0.12, 0.58, 0.12]} /><meshStandardMaterial color="#D8D6D0" /></mesh>
      {/* banheiro: box de vidro, chuveiro, vaso com caixa alta, pia e espelho */}
      {cut > 0.3 && <>
        <mesh position={[7.25, Math.min(1.9, cut) / 2, 0.95]}><boxGeometry args={[0.6, Math.min(1.9, cut), 0.015]} /><meshStandardMaterial color="#BFD8E6" transparent opacity={0.35} roughness={0.05} /></mesh>
        <mesh position={[6.95, Math.min(1.9, cut) / 2, 0.5]}><boxGeometry args={[0.015, Math.min(1.9, cut), 0.9]} /><meshStandardMaterial color="#BFD8E6" transparent opacity={0.35} roughness={0.05} /></mesh>
      </>}
      {cut > 2 && <mesh position={[7.4, 2.0, 0.3]}><cylinderGeometry args={[0.09, 0.06, 0.06, 16]} /><meshStandardMaterial color="#F7F7F7" /></mesh>}
      <group position={[7.3, 0, 1.6]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.2, 0.05]} castShadow><cylinderGeometry args={[0.17, 0.13, 0.4, 20]} /><meshStandardMaterial color="#FAFAFA" roughness={0.2} /></mesh>
        <mesh position={[0, 0.41, 0.08]}><cylinderGeometry args={[0.19, 0.19, 0.03, 24]} /><meshStandardMaterial color="#FFFFFF" roughness={0.2} /></mesh>
        {cut > 1.2 && <mesh position={[0, Math.min(1.55, cut - 0.1), -0.18]}><boxGeometry args={[0.38, 0.32, 0.16]} /><meshStandardMaterial color="#FAFAFA" roughness={0.2} /></mesh>}
      </group>
      <mesh position={[6.6, 0.8, 1.35]} castShadow><boxGeometry args={[0.3, 0.12, 0.36]} /><meshStandardMaterial color="#FAFAFA" roughness={0.2} /></mesh>
      {cut > 1.3 && <mesh position={[6.47, Math.min(1.3, cut - 0.25), 1.35]}><boxGeometry args={[0.02, 0.4, 0.3]} /><meshStandardMaterial color="#CFE0EA" metalness={0.7} roughness={0.05} /></mesh>}
      {/* grade da varanda */}
      <mesh position={[1.6, 1.0, 0.02]}><boxGeometry args={[3.2, 0.04, 0.04]} /><meshStandardMaterial color="#26222A" /></mesh>
      {Array.from({ length: 27 }, (_, i) => (
        <mesh key={i} position={[0.06 + i * 0.12, 0.5, 0.02]}><boxGeometry args={[0.018, 1.0, 0.018]} /><meshStandardMaterial color="#26222A" /></mesh>
      ))}
      {/* a árvore da frente */}
      <mesh position={[1.4, 1.2, -1.6]} castShadow><cylinderGeometry args={[0.14, 0.2, 2.4, 10]} /><meshStandardMaterial color="#6B4E3A" /></mesh>
      {[[1.4, 3.0, -1.6, 1.3], [0.6, 2.7, -1.3, 0.9], [2.2, 2.8, -1.4, 0.95], [1.5, 3.6, -1.9, 0.9]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow><sphereGeometry args={[r, 14, 12]} /><meshStandardMaterial color={i % 2 ? '#7FAE62' : '#6C9C52'} roughness={0.9} /></mesh>
      ))}
    </group>
  )
}

function TilePanels({ cut, tex }: { cut: number; tex: THREE.Texture }) {
  return (
    <>
      {TILE_PANELS.map((p, i) => {
        const [ax, az] = p.a, [bx, bz] = p.b
        const L = Math.hypot(bx - ax, bz - az)
        const dx = (bx - ax) / L, dz = (bz - az) / L
        const nx = -dz * p.side, nz = dx * p.side
        const h = Math.min(p.h, cut)
        if (h <= 0.02) return null
        const t = tex.clone(); t.repeat.set(L / 0.3, h / 0.3); t.needsUpdate = true
        return (
          <mesh key={i} position={[(ax + bx) / 2 + nx * (HOUSE.wall / 2 + 0.004), h / 2, (az + bz) / 2 + nz * (HOUSE.wall / 2 + 0.004)]} rotation={[0, -Math.atan2(dz, dx) + (p.side === 1 ? 0 : Math.PI), 0]}>
            <planeGeometry args={[L - HOUSE.wall, h]} />
            <meshStandardMaterial map={t} roughness={0.35} />
          </mesh>
        )
      })}
    </>
  )
}

function CameraRig({ view, controls }: { view: 'iso' | 'top' | 'front'; controls: React.RefObject<OrbitImpl> }) {
  const { camera, size } = useThree()
  const far = size.width < 520 ? 1.55 : size.width < 900 ? 1.2 : 1
  useEffect(() => {
    const target = new THREE.Vector3(HOUSE.width / 2, 0, HOUSE.depth / 2)
    const pos = view === 'top' ? [HOUSE.width / 2, 11.5, HOUSE.depth / 2 + 0.01] : view === 'front' ? [HOUSE.width / 2 - 1, 5.5, -6.5] : [-1.2, 7.2, 10.2]
    const t = [HOUSE.width / 2, 0, HOUSE.depth / 2]
    camera.position.set(t[0] + (pos[0] - t[0]) * far, t[1] + (pos[1] - t[1]) * far, t[2] + (pos[2] - t[2]) * far)
    camera.lookAt(target)
    controls.current?.target.copy(target)
    controls.current?.update()
  }, [view, camera, controls, far])
  return null
}

export interface SceneProps {
  items: HouseItem[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onMove: (id: string, x: number, z: number) => void
  lowWalls: boolean
  showPlanned: boolean
  view: 'iso' | 'top' | 'front'
}

export function HouseScene({ items, selectedId, onSelect, onMove, lowWalls, showPlanned, view }: SceneProps) {
  const tex = useTextures()
  const controls = useRef<OrbitImpl>(null)
  const [drag, setDrag] = useState<{ id: string; dx: number; dz: number } | null>(null)
  const [temp, setTemp] = useState<{ id: string; x: number; z: number } | null>(null)
  const cut = lowWalls ? 0.95 : HOUSE.height

  useEffect(() => {
    if (!drag) return
    const up = () => {
      if (temp && temp.id === drag.id) onMove(temp.id, temp.x, temp.z)
      setDrag(null)
      setTemp(null)
    }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [drag, temp, onMove])

  const snap = (v: number) => Math.round(v / 0.05) * 0.05
  const onFloorMove = (e: ThreeEvent<PointerEvent>) => {
    if (!drag) return
    const x = Math.min(HOUSE.width, Math.max(0, snap(e.point.x - drag.dx)))
    const z = Math.min(HOUSE.depth, Math.max(-0.5, snap(e.point.z - drag.dz)))
    setTemp({ id: drag.id, x, z })
  }

  const visible = items.filter((i) => showPlanned || i.status === 'comprado')

  return (
    <Canvas shadows dpr={[1, 2]} camera={{ fov: 40, near: 0.1, far: 100, position: [-1.2, 7.2, 10.2] }} onPointerMissed={() => onSelect(null)} style={{ touchAction: 'none' }}>
      <color attach="background" args={['#F1EFF4']} />
      <hemisphereLight args={['#FFFFFF', '#D9D2E6', 0.85]} />
      <directionalLight position={[-4, 10, -3]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0005} />
      <ambientLight intensity={0.35} />
      <Floor tex={tex} />
      {WALLS.map((w, i) => <Wall key={i} w={w} cut={cut} />)}
      <TilePanels cut={cut} tex={tex.wall} />
      <Fixtures cut={cut} />
      {ROOMS.map((r) => (
        <Html key={r.id} position={[r.x + r.w / 2, 0.05, r.z + (r.id === 'varanda' ? 0.5 : 0.35)]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <span className="whitespace-nowrap rounded-full border border-ink/20 bg-quente/85 px-2 py-0.5 text-[10px] font-semibold text-ink">{r.name}</span>
        </Html>
      ))}
      {visible.map((it) => {
        const t = temp && temp.id === it.id ? temp : null
        return (
          <Furniture
            key={it.id}
            it={t ? { ...it, x: t.x, z: t.z } : it}
            selected={selectedId === it.id}
            onDown={(e) => {
              e.stopPropagation()
              const ev = e as unknown as ThreeEvent<PointerEvent>
              onSelect(it.id)
              setDrag({ id: it.id, dx: ev.point.x - it.x, dz: ev.point.z - it.z })
            }}
          />
        )
      })}
      {/* plano invisível para arrastar os móveis pelo chão */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HOUSE.width / 2, 0.001, HOUSE.depth / 2]} onPointerMove={onFloorMove} onPointerDown={() => { if (!drag) onSelect(null) }}>
        <planeGeometry args={[40, 40]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <OrbitControls ref={controls} enabled={!drag} target={[HOUSE.width / 2, 0, HOUSE.depth / 2]} maxPolarAngle={Math.PI / 2.15} minDistance={3} maxDistance={22} enableDamping />
      <CameraRig view={view} controls={controls} />
    </Canvas>
  )
}

export default HouseScene
