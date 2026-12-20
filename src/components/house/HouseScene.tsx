import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, OrbitControls, RoundedBox } from '@react-three/drei'
import { EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import type { HouseItem } from '@/types'
import { HOUSE, ROOMS, TILE_PANELS, WALLS, type WallDef } from '@/data/house'
import { Furniture } from './Furniture'
import { asphaltTex, concreteTex, grassTex, plasterTex, skyTex, tileTex, woodTex } from './textures'

const WALL_IN = '#F2D9B8' // pêssego das fotos
const WALL_OUT = '#E8CBA3'
const DARK_WOOD = '#5A3828'
const TRIM = '#FBF7F0'
const GROUND = -0.16

function useTextures() {
  return useMemo(() => ({
    tile: tileTex('tile', '#F6F5F1', '#D3CFC7'),
    wet: tileTex('wet', '#EEEFED', '#C3C3BE', false),
    varanda: tileTex('varanda', '#E6DED1', '#BCB2A2', false),
    wall: tileTex('wall', '#F1F3F2', '#C9CDCD', false),
  }), [])
}

const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c }

/** Luz de ambiente "de estúdio" gerada na hora (reflexos suaves sem baixar nada). */
function Env() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.55
    return () => { scene.environment = null; env.dispose(); pm.dispose() }
  }, [gl, scene])
  return null
}

/** O terreno: grama, calçada, meio-fio e a rua da frente; a casa fica sobre uma base, como no jogo. */
function Lot() {
  const grass = useMemo(() => rep(grassTex(), 14, 14), [])
  const walk = useMemo(() => rep(concreteTex(), 30, 2), [])
  const road = useMemo(() => rep(asphaltTex(), 12, 2), [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HOUSE.width / 2, GROUND - 0.01, 6]} receiveShadow>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial map={grass} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HOUSE.width / 2, GROUND, -1.5]} receiveShadow>
        <planeGeometry args={[60, 2.6]} />
        <meshStandardMaterial map={walk} roughness={0.95} />
      </mesh>
      <mesh position={[HOUSE.width / 2, GROUND - 0.02, -2.86]} receiveShadow castShadow>
        <boxGeometry args={[60, 0.08, 0.14]} />
        <meshStandardMaterial color="#C9C3B9" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HOUSE.width / 2, GROUND - 0.05, -6]} receiveShadow>
        <planeGeometry args={[60, 6.2]} />
        <meshStandardMaterial map={road} roughness={0.95} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-12 + i * 2.4, GROUND - 0.045, -6]}>
          <planeGeometry args={[1.2, 0.12]} />
          <meshStandardMaterial color="#F4E7B5" roughness={0.8} />
        </mesh>
      ))}
      {/* base da casa */}
      <mesh position={[HOUSE.width / 2, GROUND / 2 - 0.005, HOUSE.depth / 2]} castShadow receiveShadow>
        <boxGeometry args={[HOUSE.width + 0.16, -GROUND - 0.01, HOUSE.depth + 0.16]} />
        <meshStandardMaterial color="#D8D1C6" roughness={0.9} />
      </mesh>
      {/* degrau da entrada */}
      <mesh position={[7.0, GROUND / 2, HOUSE.depth + 0.3]} castShadow receiveShadow>
        <boxGeometry args={[1.0, -GROUND * 0.55, 0.45]} />
        <meshStandardMaterial color="#D8D1C6" roughness={0.9} />
      </mesh>
      {/* arbustos em volta */}
      {[[-0.5, 1.6, 0.42], [-0.55, 3.2, 0.36], [-0.5, 4.8, 0.44], [8.1, 1.4, 0.4], [8.15, 3.6, 0.46], [2.2, 6.6, 0.4], [4.3, 6.55, 0.36]].map(([x, z, r], i) => (
        <mesh key={i} position={[x, GROUND + r * 0.6, z]} scale={[1, 0.8, 1]} castShadow receiveShadow>
          <sphereGeometry args={[r, 18, 14]} />
          <meshStandardMaterial color={i % 2 ? '#7FAE62' : '#6A9C50'} roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

function Floor({ tex }: { tex: ReturnType<typeof useTextures> }) {
  const maps = useMemo(() => ROOMS.map((r) => { const size = r.floor === 'wet' ? 0.45 : 0.6; return rep(tex[r.floor], r.w / size, r.d / size) }), [tex])
  return (
    <>
      {ROOMS.map((r, i) => (
        <mesh key={r.id} rotation={[-Math.PI / 2, 0, 0]} position={[r.x + r.w / 2, 0, r.z + r.d / 2]} receiveShadow>
          <planeGeometry args={[r.w, r.d]} />
          <meshStandardMaterial map={maps[i]} roughness={0.35} />
        </mesh>
      ))}
    </>
  )
}

/** Uma parede: pedaços sólidos entre portas/janelas, com bandeira em cima e peitoril embaixo, rodapé e batentes. Cortada em `cut` (modo paredes baixas). */
function Wall({ w, cut }: { w: WallDef; cut: number }) {
  const [ax, az] = w.a, [bx, bz] = w.b
  const L = Math.hypot(bx - ax, bz - az)
  const dx = (bx - ax) / L, dz = (bz - az) / L
  const ang = -Math.atan2(dz, dx)
  const H = HOUSE.height, T = HOUSE.wall
  const plaster = useMemo(() => rep(plasterTex(), 3, 3), [])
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
  const wallColor = w.exterior ? WALL_OUT : WALL_IN
  return (
    <group>
      {pieces.map((p, i) => {
        const y1 = Math.min(p.y1, cut)
        if (y1 <= p.y0 + 0.001) return null
        const [cx, cz] = at((p.s0 + p.s1) / 2)
        const ext = p.s0 === 0 || p.s1 === L ? T : 0 // fecha os cantos
        return (
          <group key={i} position={[cx, 0, cz]} rotation={[0, ang, 0]}>
            <mesh position={[0, (p.y0 + y1) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[p.s1 - p.s0 + ext, y1 - p.y0, T]} />
              <meshStandardMaterial color={wallColor} map={plaster} roughness={0.95} />
            </mesh>
            {p.y0 === 0 && (
              <mesh position={[0, 0.045, 0]} receiveShadow>
                <boxGeometry args={[p.s1 - p.s0 + ext + 0.002, 0.09, T + 0.024]} />
                <meshStandardMaterial color={TRIM} roughness={0.6} />
              </mesh>
            )}
            {/* topo do corte, como no jogo */}
            {cut < H && p.y1 >= cut && p.y0 < cut && (
              <mesh position={[0, cut + 0.008, 0]}>
                <boxGeometry args={[p.s1 - p.s0 + ext + 0.004, 0.016, T + 0.006]} />
                <meshStandardMaterial color="#5B4A4E" roughness={0.8} />
              </mesh>
            )}
          </group>
        )
      })}
      {ops.map((o, i) => {
        const [hx, hz] = at(o.at)
        const [mx, mz] = at(o.at + o.w / 2)
        if (o.kind === 'door' || o.kind === 'pass') {
          const hh = Math.min(o.top, cut)
          if (hh <= 0.05) return null
          const frame = o.kind === 'door' ? DARK_WOOD : TRIM
          return (
            <group key={`o${i}`}>
              <group position={[mx, 0, mz]} rotation={[0, ang, 0]}>
                {[-1, 1].map((sx) => (
                  <mesh key={sx} position={[sx * (o.w / 2 - 0.03), hh / 2, 0]} castShadow>
                    <boxGeometry args={[0.06, hh, T + 0.04]} />
                    <meshStandardMaterial color={frame} roughness={0.6} />
                  </mesh>
                ))}
                {o.top <= cut && (
                  <mesh position={[0, o.top - 0.03, 0]} castShadow>
                    <boxGeometry args={[o.w, 0.06, T + 0.04]} />
                    <meshStandardMaterial color={frame} roughness={0.6} />
                  </mesh>
                )}
              </group>
              {o.kind === 'door' && (
                <group position={[hx + dx * 0.06, 0, hz + dz * 0.06]} rotation={[0, ang + (o.swing ?? 1) * 1.15, 0]}>
                  <RoundedBox args={[o.w - 0.12, Math.min(hh, 2.04) - 0.02, 0.04]} radius={0.012} smoothness={2} position={[(o.w - 0.12) / 2, (Math.min(hh, 2.04)) / 2, 0]} castShadow receiveShadow>
                    <meshStandardMaterial color={DARK_WOOD} map={woodTex()} roughness={0.55} />
                  </RoundedBox>
                  {hh > 1.1 && (
                    <mesh position={[o.w - 0.2, 1.0, 0.035]}>
                      <sphereGeometry args={[0.03, 14, 10]} />
                      <meshStandardMaterial color="#D9C08A" metalness={0.85} roughness={0.25} />
                    </mesh>
                  )}
                </group>
              )}
            </group>
          )
        }
        if (o.kind === 'window') {
          if (cut <= o.bottom + 0.05) return null
          const top = Math.min(o.top, cut)
          const slats = Math.max(1, Math.floor((top - o.bottom - 0.06) / 0.11))
          return (
            <group key={`o${i}`} position={[mx, 0, mz]} rotation={[0, ang, 0]}>
              <mesh position={[0, o.bottom - 0.02, 0]} castShadow>
                <boxGeometry args={[o.w + 0.12, 0.04, T + 0.08]} />
                <meshStandardMaterial color={TRIM} roughness={0.5} />
              </mesh>
              {[-1, 1].map((sx) => (
                <mesh key={sx} position={[sx * (o.w / 2 - 0.025), (o.bottom + top) / 2, 0]}>
                  <boxGeometry args={[0.05, top - o.bottom, T + 0.02]} />
                  <meshStandardMaterial color={DARK_WOOD} roughness={0.6} />
                </mesh>
              ))}
              <mesh position={[0, (o.bottom + top) / 2, -0.02]}>
                <boxGeometry args={[o.w - 0.05, top - o.bottom, 0.01]} />
                <meshStandardMaterial color="#BFDBEA" transparent opacity={0.35} roughness={0.05} metalness={0.2} />
              </mesh>
              {Array.from({ length: slats }, (_, k) => (
                <mesh key={k} position={[0, o.bottom + 0.08 + k * 0.11, 0.02]} rotation={[0.55, 0, 0]} castShadow>
                  <boxGeometry args={[o.w - 0.06, 0.09, 0.012]} />
                  <meshStandardMaterial color={DARK_WOOD} map={woodTex()} roughness={0.6} />
                </mesh>
              ))}
            </group>
          )
        }
        if (o.kind === 'balcao') {
          return (
            <RoundedBox key={`o${i}`} args={[o.w + 0.1, 0.035, T + 0.38]} radius={0.012} smoothness={2} position={[mx - 0.08 * Math.abs(dz), Math.min(o.bottom, cut) + 0.018, mz]} rotation={[0, ang, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#2E2A2C" roughness={0.18} metalness={0.1} />
            </RoundedBox>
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
      <Tree />
    </group>
  )
}

/** A árvore da frente: fica transparente quando a câmera está do lado da rua, para não tampar a casa. */
function Tree() {
  const mats = useRef<THREE.MeshStandardMaterial[]>([])
  useFrame(({ camera }) => {
    const o = camera.position.z < 0.5 ? 0.18 : 1
    mats.current.forEach((m) => { if (m && m.opacity !== o) { m.opacity = o; m.transparent = o < 1; m.depthWrite = o === 1; m.needsUpdate = true } })
  })
  return (
    <group position={[0, GROUND, 0]}>
      <mesh position={[1.4, 1.2, -1.6]} castShadow><cylinderGeometry args={[0.14, 0.2, 2.4, 10]} /><meshStandardMaterial ref={(m) => { if (m) mats.current[0] = m }} color="#6B4E3A" /></mesh>
      {[[1.4, 3.0, -1.6, 1.3], [0.6, 2.7, -1.3, 0.9], [2.2, 2.8, -1.4, 0.95], [1.5, 3.6, -1.9, 0.9]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow><sphereGeometry args={[r, 18, 14]} /><meshStandardMaterial ref={(m) => { if (m) mats.current[i + 1] = m }} color={i % 2 ? '#7FAE62' : '#6C9C52'} roughness={0.9} /></mesh>
      ))}
    </group>
  )
}

function TilePanels({ cut, tex }: { cut: number; tex: THREE.Texture }) {
  const maps = useMemo(() => TILE_PANELS.map((p) => { const L = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]); return rep(tex, L / 0.3, p.h / 0.3) }), [tex])
  return (
    <>
      {TILE_PANELS.map((p, i) => {
        const [ax, az] = p.a, [bx, bz] = p.b
        const L = Math.hypot(bx - ax, bz - az)
        const dx = (bx - ax) / L, dz = (bz - az) / L
        const nx = -dz * p.side, nz = dx * p.side
        const h = Math.min(p.h, cut)
        if (h <= 0.02) return null
        const t = maps[i]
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

/** Paredes externas do lado da câmera descem até o rodapé (o "corte" do jogo), para enxergar dentro. */
function useFacing(lowWalls: boolean) {
  const [facing, setFacing] = useState('')
  const center = useMemo(() => new THREE.Vector3(HOUSE.width / 2, 0, HOUSE.depth / 2), [])
  useFrame(({ camera }) => {
    if (!lowWalls) { if (facing) setFacing(''); return }
    const v = camera.position.clone().sub(center)
    const f = [v.x < -2 ? 'L' : '', v.x > 2 ? 'R' : '', v.z < -2 ? 'F' : '', v.z > 2 ? 'B' : ''].join('')
    if (f !== facing) setFacing(f)
  })
  return facing
}

function wallSide(w: WallDef) {
  if (!w.exterior) return ''
  if (w.a[0] === 0 && w.b[0] === 0) return 'L'
  if (w.a[0] === HOUSE.width && w.b[0] === HOUSE.width) return 'R'
  if (w.a[1] === 0 && w.b[1] === 0) return 'F'
  return w.a[1] === HOUSE.depth && w.b[1] === HOUSE.depth ? 'B' : ''
}

function Walls({ lowWalls }: { lowWalls: boolean }) {
  const facing = useFacing(lowWalls)
  const cut = lowWalls ? 0.95 : HOUSE.height
  return <>{WALLS.map((w, i) => { const side = wallSide(w); return <Wall key={i} w={w} cut={side && facing.includes(side) ? 0.14 : cut} /> })}</>
}

function CameraRig({ view, controls }: { view: 'iso' | 'top' | 'front'; controls: React.RefObject<OrbitImpl> }) {
  const { camera, size } = useThree()
  const far = size.width < 520 ? 1.55 : size.width < 900 ? 1.2 : 1
  useEffect(() => {
    const target = new THREE.Vector3(HOUSE.width / 2, 0, HOUSE.depth / 2)
    const pos = view === 'top' ? [HOUSE.width / 2, 14.5, HOUSE.depth / 2 + 0.01] : view === 'front' ? [HOUSE.width / 2 - 1.5, 6.5, -8.5] : [-3.4, 9.6, 12.4]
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
    <Canvas shadows="soft" dpr={[1, 1.75]} gl={{ antialias: false, powerPreference: 'high-performance' }} camera={{ fov: 32, near: 0.1, far: 120, position: [-1.2, 7.2, 10.2] }} onPointerMissed={() => onSelect(null)} style={{ touchAction: 'none' }}>
      <primitive attach="background" object={skyTex()} />
      <fog attach="fog" args={['#EEE8F6', 22, 55]} />
      <Env />
      <hemisphereLight args={['#DDEBFF', '#E9D9C2', 0.55]} />
      <directionalLight position={[-6, 12, 8]} intensity={2.4} color="#FFF0DA" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <directionalLight position={[8, 6, -6]} intensity={0.35} color="#D9D2FF" />
      <Lot />
      <Floor tex={tex} />
      <Walls lowWalls={lowWalls} />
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
      <OrbitControls ref={controls} enabled={!drag} target={[HOUSE.width / 2, 0, HOUSE.depth / 2]} maxPolarAngle={Math.PI / 2.15} minDistance={3} maxDistance={26} enableDamping />
      <CameraRig view={view} controls={controls} />
      <EffectComposer multisampling={0}>
        <N8AO halfRes aoRadius={0.4} intensity={1.8} distanceFalloff={0.35} color="#2A1E2E" />
        <SMAA />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  )
}

export default HouseScene
