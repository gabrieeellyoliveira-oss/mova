import type { HouseItem, HouseItemKind } from '@/types'
import { uid, nowISO } from '@/utils/id'

/**
 * Apê da Aldeota (A Predial, cód. 13813) em metros, montado a partir das 13 fotos do anúncio (45 m²).
 * O anúncio não tem planta: a posição dos cômodos é estimada e deve ser conferida na visita.
 * x = da esquerda (lado da sala) para a direita; z = da rua (varanda) para os fundos (entrada).
 */
export const HOUSE = { width: 7.6, depth: 6, height: 2.6, wall: 0.12 }

export interface RoomDef { id: string; name: string; x: number; z: number; w: number; d: number; floor: 'tile' | 'varanda' | 'wet' }
export const ROOMS: RoomDef[] = [
  { id: 'varanda', name: 'Varanda', x: 0, z: 0, w: 3.2, d: 1, floor: 'varanda' },
  { id: 'sala', name: 'Sala', x: 0, z: 1, w: 3.2, d: 5, floor: 'tile' },
  { id: 'quarto', name: 'Quarto', x: 3.2, z: 0, w: 3.2, d: 3, floor: 'tile' },
  { id: 'cozinha', name: 'Cozinha', x: 3.2, z: 3, w: 3.2, d: 3, floor: 'wet' },
  { id: 'banheiro', name: 'Banheiro', x: 6.4, z: 0, w: 1.2, d: 2.2, floor: 'wet' },
  { id: 'corredor', name: 'Corredor', x: 6.4, z: 2.2, w: 1.2, d: 3.8, floor: 'tile' },
]

export type OpeningKind = 'door' | 'window' | 'pass' | 'balcao'
export interface Opening { at: number; w: number; bottom: number; top: number; kind: OpeningKind; swing?: 1 | -1 }
export interface WallDef { a: [number, number]; b: [number, number]; openings?: Opening[]; tiles?: number; exterior?: boolean }

const door = (at: number, w = 0.8, swing: 1 | -1 = 1): Opening => ({ at, w, bottom: 0, top: 2.1, kind: 'door', swing })
const win = (at: number, w = 0.9, bottom = 1, top = 2.1): Opening => ({ at, w, bottom, top, kind: 'window' })

/** Paredes: segmentos de a até b, com portas/janelas medidas a partir de a. `tiles` = altura do azulejo. */
export const WALLS: WallDef[] = [
  // fachada (rua): a varanda é aberta, com grade
  { a: [3.2, 0], b: [6.4, 0], openings: [win(1.1, 1.0)], exterior: true },
  { a: [6.4, 0], b: [7.6, 0], openings: [win(0.35, 0.5, 1.7, 2.15)], exterior: true, tiles: 1.6 },
  // lateral esquerda e direita, fundos
  { a: [0, 0], b: [0, 6], exterior: true },
  { a: [7.6, 0], b: [7.6, 6], exterior: true },
  { a: [0, 6], b: [7.6, 6], openings: [door(6.6, 0.8, 1)], exterior: true, tiles: 0 },
  // sala ↔ varanda: porta de madeira e janela de venezianas (fotos da sala)
  { a: [0, 1], b: [3.2, 1], openings: [door(0.5, 0.8), win(1.85, 0.8)] },
  // sala ↔ quarto e cozinha (passagem + balcão de granito)
  { a: [3.2, 0], b: [3.2, 6], openings: [{ at: 3.3, w: 0.7, bottom: 0, top: 2.1, kind: 'pass' }, { at: 4.0, w: 1.2, bottom: 1.05, top: 2.1, kind: 'balcao' }] },
  // quarto ↔ cozinha
  { a: [3.2, 3], b: [6.4, 3] },
  // banheiro/quarto/cozinha ↔ corredor
  { a: [6.4, 0], b: [6.4, 6], openings: [door(2.25, 0.7, -1), { at: 3.6, w: 0.8, bottom: 0, top: 2.1, kind: 'pass' }], tiles: 0 },
  { a: [6.4, 2.2], b: [7.6, 2.2], openings: [door(0.2, 0.7)] },
]

/** Azulejo das áreas molhadas (cozinha, área e banheiro), como nas fotos. */
export const TILE_PANELS: { a: [number, number]; b: [number, number]; side: 1 | -1; h: number }[] = [
  { a: [3.2, 6], b: [6.4, 6], side: -1, h: 1.5 },
  { a: [6.4, 3], b: [6.4, 6], side: -1, h: 1.5 },
  { a: [6.4, 0], b: [7.6, 0], side: 1, h: 2.1 },
  { a: [7.6, 0], b: [7.6, 2.2], side: -1, h: 2.1 },
  { a: [6.4, 0], b: [6.4, 2.2], side: 1, h: 2.1 },
  { a: [6.4, 2.2], b: [7.6, 2.2], side: -1, h: 2.1 },
]

export interface KindDef { label: string; emoji: string; w: number; d: number; h: number; y?: number; color: string; match: RegExp }

/** Tipos de móvel: medidas padrão (m), cor e como reconhecer pelo nome/link. */
export const KINDS: Record<HouseItemKind, KindDef> = {
  sofa: { label: 'Sofá', emoji: '🛋️', w: 1.9, d: 0.9, h: 0.85, color: '#B9A6D9', match: /sof[aá]|estofado/i },
  poltrona: { label: 'Poltrona', emoji: '🪑', w: 0.8, d: 0.8, h: 0.85, color: '#A8CA96', match: /poltrona/i },
  rack: { label: 'Rack', emoji: '🗄️', w: 1.4, d: 0.4, h: 0.5, color: '#C89B6D', match: /rack|painel/i },
  tv: { label: 'TV', emoji: '📺', w: 1.12, d: 0.08, h: 0.7, y: 0.5, color: '#141217', match: /\btv\b|televis|smart ?tv/i },
  mesa: { label: 'Mesa', emoji: '🍽️', w: 1.0, d: 0.7, h: 0.75, color: '#C89B6D', match: /mesa(?!.*cadeira)/i },
  mesa4: { label: 'Mesa + 4 cadeiras', emoji: '🍽️', w: 0.9, d: 0.9, h: 0.75, color: '#C89B6D', match: /mesa.*(cadeira|4 lugares)/i },
  cadeira: { label: 'Cadeira', emoji: '🪑', w: 0.45, d: 0.5, h: 0.85, color: '#C89B6D', match: /cadeira/i },
  banqueta: { label: 'Banqueta', emoji: '🪑', w: 0.38, d: 0.38, h: 0.65, color: '#C89B6D', match: /banqueta/i },
  cama: { label: 'Cama', emoji: '🛏️', w: 1.38, d: 1.88, h: 0.95, color: '#DCD1F4', match: /\bcama\b|colch[aã]o|box ba[uú]/i },
  guardaroupa: { label: 'Guarda-roupa', emoji: '🚪', w: 1.6, d: 0.55, h: 2.1, color: '#EDE3D2', match: /guarda.?roupa|roupeiro/i },
  criado: { label: 'Criado-mudo', emoji: '🪴', w: 0.45, d: 0.4, h: 0.55, color: '#C89B6D', match: /criado|cabeceira/i },
  comoda: { label: 'Cômoda', emoji: '🗄️', w: 0.9, d: 0.45, h: 0.9, color: '#EDE3D2', match: /c[oô]moda|sapateira/i },
  escrivaninha: { label: 'Escrivaninha', emoji: '💻', w: 1.0, d: 0.5, h: 0.75, color: '#EDE3D2', match: /escrivaninha|mesa.*(computador|escrit)/i },
  estante: { label: 'Estante', emoji: '📚', w: 0.8, d: 0.3, h: 1.8, color: '#C89B6D', match: /estante/i },
  geladeira: { label: 'Geladeira', emoji: '🧊', w: 0.7, d: 0.7, h: 1.75, color: '#F4F4F2', match: /geladeira|refrigerador/i },
  fogao: { label: 'Fogão', emoji: '🔥', w: 0.55, d: 0.6, h: 0.85, color: '#F4F4F2', match: /fog[aã]o|cooktop/i },
  microondas: { label: 'Micro-ondas', emoji: '📦', w: 0.5, d: 0.38, h: 0.3, y: 1.05, color: '#F4F4F2', match: /micro.?ondas|air ?fryer|fritadeira/i },
  maquina: { label: 'Máquina de lavar', emoji: '🧺', w: 0.6, d: 0.65, h: 0.95, color: '#F4F4F2', match: /m[aá]quina.*lavar|lavadora|lava e seca/i },
  aereo: { label: 'Armário aéreo', emoji: '🗄️', w: 1.2, d: 0.33, h: 0.6, y: 1.5, color: '#EDE3D2', match: /a[eé]reo|arm[aá]rio.*cozinha/i },
  tapete: { label: 'Tapete', emoji: '🟫', w: 2.0, d: 1.5, h: 0.015, color: '#E8D8C3', match: /tapete/i },
  luminaria: { label: 'Luminária', emoji: '💡', w: 0.35, d: 0.35, h: 1.6, color: '#FAF1DF', match: /lumin[aá]ria|abajur|lustre/i },
  planta: { label: 'Planta', emoji: '🪴', w: 0.4, d: 0.4, h: 0.8, color: '#6E9E5A', match: /planta|vaso/i },
  ventilador: { label: 'Ventilador', emoji: '🌀', w: 0.4, d: 0.35, h: 1.2, color: '#F4F4F2', match: /ventilador/i },
  espelho: { label: 'Espelho', emoji: '🪞', w: 0.6, d: 0.04, h: 1.6, color: '#C89B6D', match: /espelho/i },
  gato: { label: 'Playground de gato', emoji: '🐈', w: 1.6, d: 0.3, h: 1.5, y: 0.7, color: '#C99A66', match: /gato|\bpet\b|playground/i },
  cesto: { label: 'Cesto de roupa', emoji: '🧺', w: 0.42, d: 0.42, h: 0.6, color: '#D9C3A0', match: /cesto|roupa suja/i },
  prateleira: { label: 'Prateleiras', emoji: '📚', w: 0.6, d: 0.2, h: 0.55, y: 1.15, color: '#C99A66', match: /prateleira|nicho/i },
  outro: { label: 'Outro', emoji: '📦', w: 0.6, d: 0.6, h: 0.6, color: '#C3AEEC', match: /$^/ },
}

/** Tipo provável pelo nome (ou link) do produto. */
export function guessKind(text: string): HouseItemKind {
  const t = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const order: HouseItemKind[] = ['gato', 'cesto', 'mesa4', 'banqueta', 'poltrona', 'sofa', 'rack', 'tv', 'guardaroupa', 'criado', 'cama', 'geladeira', 'fogao', 'microondas', 'maquina', 'aereo', 'escrivaninha', 'comoda', 'prateleira', 'estante', 'tapete', 'luminaria', 'ventilador', 'espelho', 'planta', 'cadeira', 'mesa']
  return order.find((k) => KINDS[k].match.test(t) || KINDS[k].match.test(text)) ?? 'outro'
}

/** Nome do produto tirado do link (Shopee, Mercado Livre, Magalu e afins usam o nome no endereço). */
export function nameFromLink(url: string): string {
  try {
    const u = new URL(url.trim())
    const seg = decodeURIComponent(u.pathname.split('/').filter(Boolean).sort((a, b) => b.length - a.length)[0] ?? '')
    const clean = seg.replace(/-i\.\d+\.\d+$/, '').replace(/\.(html?|aspx)$/, '').replace(/^MLB-?\d+-?/, '').replace(/_JM$/, '').replace(/[-_]+/g, ' ').replace(/\b(?=[a-z]*\d)[a-z0-9]{10,}\b/gi, '').replace(/\s+/g, ' ').trim()
    return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : ''
  } catch { return '' }
}

export const roomAt = (x: number, z: number) => ROOMS.find((r) => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d)

const item = (name: string, kind: HouseItemKind, x: number, z: number, rot: number, extra: Partial<HouseItem> = {}): HouseItem => ({
  id: uid(), createdAt: nowISO(), name, kind, x, z, rot, color: KINDS[kind].color, status: 'planejado', ...extra,
})

/** Primeira montagem (tudo "planejado", transparente): os itens das caixinhas do enxoval e o básico de cada cômodo. */
export const seedHouseItems = (): HouseItem[] => [
  item('Rack para TV pés palito', 'rack', 0.27, 2.4, 90),
  item('Smart TV 50" 4K', 'tv', 0.12, 2.4, 90),
  item('Sofá 3 lugares (jogo 2 + 3)', 'sofa', 2.68, 2.35, -90, { w: 1.9 }),
  item('Sofá 2 lugares (jogo 2 + 3)', 'sofa', 1.25, 3.95, 180, { w: 1.5, d: 0.85 }),
  item('Tapete da sala', 'tapete', 1.45, 2.4, 90, { w: 1.8, d: 1.3 }),
  item('Mesa de cozinha com 4 cadeiras', 'mesa4', 1.25, 5.15, 0),
  item('Planta', 'planta', 0.35, 1.4, 0),
  item('Cama de casal', 'cama', 4.2, 1.5, 90),
  item('Criado-mudo', 'criado', 3.5, 0.45, 90),
  item('Guarda-roupa', 'guardaroupa', 6.05, 1.15, -90),
  item('Geladeira', 'geladeira', 6.0, 3.45, 0),
  item('Fogão 4 bocas', 'fogao', 5.42, 5.63, 180),
  item('Máquina de lavar', 'maquina', 6.03, 4.95, -90),
  item('Armário aéreo', 'aereo', 4.5, 5.77, 180),
  item('Kit de panelas (Shopee)', 'outro', 4.2, 5.7, 0, { w: 0.3, d: 0.3, h: 0.15, y: 0.92, color: '#9C9C9C' }),
  item('Cadeira da varanda', 'cadeira', 2.6, 0.5, 180),
]
