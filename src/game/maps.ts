import { BOARD_CONFIG, FactionId, LEVELS_META, PhaseType, TerrainType, UNIT_DEFS, UnitId } from './config';
import { TilePos } from './types';

// Plantillas de mapas 12×8 (6 tipos + variantes de población y río)
// Códigos: . llanura, c colina, b bosque, r río, v vado, p poblado
const TEMPLATE_STRINGS: string[][] = [
  // 0: Costa y colina suave (Gadir / Levante)
  [
    '....bb......',
    '...b..cc....',
    '......c..b..',
    '..bb..p...b.',
    '....c..c....',
    '.....bb..c..',
    '..c.....b...',
    '......b.....',
  ],
  // 1: Dos colinas flanqueando el centro (Salinas / Cástulo / Helike)
  [
    '.....c......',
    '..b..cc..b..',
    '...c....c...',
    '.....bb.....',
    '..c..p...c..',
    '...b....b...',
    '....c..c....',
    '..b......b..',
  ],
  // 2: Río con dos vados (Betis / Guadarmena / Vinalopó)
  [
    '.....r..b...',
    '..b..r...c..',
    '.....v......',
    '..c..r..p...',
    '.....r...b..',
    '.....v..c...',
    '...b.r......',
    '.....r..b...',
  ],
  // 3: Torre y olivares (Turdetania / Akra Leuké)
  [
    '...bb...c...',
    '..b..c...b..',
    '....c.p..b..',
    '..b...c.....',
    '.....bb..c..',
    '..c..b..b...',
    '....c...c...',
    '..b....b....',
  ],
  // 4: Encrucijada boscosa con poblado (Carmo / Vinalopó / Bosque de teas)
  [
    '..b..c...b..',
    '..bb...bb...',
    '....c.c..b..',
    '..b..p...c..',
    '..c..b..bb..',
    '....c..c....',
    '..bb...b..b.',
    '.....c......',
  ],
  // 5: Paso minero y crestas (Sierra Morena / Estepa)
  [
    '..cc...cc...',
    '..c..b..c...',
    '....cc......',
    '..b..p..b...',
    '.....c...c..',
    '..c..b..cc..',
    '...b....c...',
    '....cc......',
  ],
  // 6: Garganta de sierra con río angosto (Buitres / Trinchera de fuego)
  [
    '..ccc.r..c..',
    '..c...r.cc..',
    '......v.....',
    '..b..p...b..',
    '......r..c..',
    '..c...v.bb..',
    '..cc..r.....',
    '...b..r..c..',
  ],
  // 7: Fortaleza / Helike (Colinas, vados y plaza central)
  [
    '..b..c.r..c.',
    '...c...v..b.',
    '..c..c.r.c..',
    '....b.p..b..',
    '....c.r..c..',
    '..b...v...c.',
    '...c..r.b...',
    '..b..c...c..',
  ],
];

const CHAR_TO_TERRAIN: Record<string, TerrainType> = {
  '.': 'llanura',
  c: 'colina',
  b: 'bosque',
  r: 'rio',
  v: 'vado',
  p: 'poblado',
};

export function generateBattleMap(
  level: number,
  phaseIndex: 0 | 1 | 2
): { terrain: TerrainType[][]; keyPoint: TilePos } {
  const meta = LEVELS_META[Math.max(0, Math.min(LEVELS_META.length - 1, level - 1))];
  const tplIdx = (meta.templateId + (phaseIndex === 0 ? 0 : phaseIndex === 1 ? 0 : 1)) % TEMPLATE_STRINGS.length;
  const rows = TEMPLATE_STRINGS[tplIdx];

  const terrain: TerrainType[][] = [];
  let keyPoint: TilePos = { x: 6, y: 3 };

  for (let y = 0; y < BOARD_CONFIG.ROWS; y++) {
    const rowStr = rows[y] || '............';
    const row: TerrainType[] = [];
    for (let x = 0; x < BOARD_CONFIG.COLS; x++) {
      const ch = rowStr[x] ?? '.';
      const t = CHAR_TO_TERRAIN[ch] ?? 'llanura';
      row.push(t);
      if (t === 'poblado') {
        keyPoint = { x, y };
      }
    }
    terrain.push(row);
  }

  // En fase 1 (escaramuza) suavizamos el río si coincide justo en zona de spawn
  // En fase 2 (posición) garantizamos un punto clave transitable y bien defendible
  if (phaseIndex === 1) {
    if (terrain[keyPoint.y][keyPoint.x] === 'rio') {
      terrain[keyPoint.y][keyPoint.x] = 'vado';
    }
    // Buscar vado o colina si el poblado no está bien centrado
    if (keyPoint.x < 4 || keyPoint.x > 8) {
      keyPoint = { x: 6, y: 3 };
      if (terrain[3][6] === 'rio') terrain[3][6] = 'vado';
    }
  }

  // Despejar zonas de despliegue (col 0-1 y col 10-11) de ríos para evitar bloqueos
  for (let y = 0; y < BOARD_CONFIG.ROWS; y++) {
    for (const x of [0, 1, 2, BOARD_CONFIG.COLS - 3, BOARD_CONFIG.COLS - 2, BOARD_CONFIG.COLS - 1]) {
      if (terrain[y][x] === 'rio') {
        terrain[y][x] = 'vado';
      }
    }
  }

  return { terrain, keyPoint };
}

// Composición del ejército enemigo para cada nivel (1..20) y fase (0..2)
export function buildEnemyRoster(
  enemyFaction: FactionId,
  level: number,
  phaseIndex: 0 | 1 | 2
): { defId: UnitId; isCaptain: boolean }[] {
  const meta = LEVELS_META[Math.max(0, Math.min(LEVELS_META.length - 1, level - 1))];
  // Fase 1 algo menor, fase 2 media, fase 3 ejército completo (5 a 10 unidades)
  const targetCount = Math.max(
    4,
    Math.min(10, meta.enemyCountBase + (phaseIndex === 0 ? -1 : phaseIndex === 1 ? 0 : 0))
  );

  const roster: { defId: UnitId; isCaptain: boolean }[] = [];

  if (enemyFaction === 'cartago') {
    const captainId: UnitId =
      phaseIndex === 2 && level === 20
        ? 'amilcar'
        : level >= 12
        ? 'cab_pesada'
        : level >= 6
        ? 'inf_libio'
        : 'lanceros_car';

    if (phaseIndex === 2 || level === 20) {
      roster.push({ defId: captainId, isCaptain: true });
    } else if (level >= 15) {
      roster.push({ defId: 'amilcar', isCaptain: false });
    }

    const pool: UnitId[] = [
      'inf_libio',
      'inf_ibera',
      'honderos_bal',
      'lanceros_car',
      'cab_numida',
    ];
    if (level >= 4) pool.push('cab_pesada');
    if (level >= 8) pool.push('elefante');
    if (level >= 14) pool.push('elefante'); // Mayor presencia en el tramo final

    let i = 0;
    while (roster.length < targetCount) {
      const pick = pool[(level * 3 + i * 5 + phaseIndex) % pool.length];
      // Evitar exceso de elefantes en niveles tempranos
      if (pick === 'elefante' && roster.filter((u) => u.defId === 'elefante').length >= (level >= 16 ? 2 : 1)) {
        roster.push({ defId: 'lanceros_car', isCaptain: false });
      } else {
        roster.push({ defId: pick, isCaptain: false });
      }
      i++;
    }
  } else {
    // Enemigo íbero / oretano
    const captainId: UnitId =
      phaseIndex === 2 && level === 20
        ? 'orison'
        : level >= 12
        ? 'cab_ibera'
        : level >= 6
        ? 'escutarios'
        : 'falcata';

    if (phaseIndex === 2 || level === 20) {
      roster.push({ defId: captainId, isCaptain: true });
    } else if (level >= 15) {
      roster.push({ defId: 'orison', isCaptain: false });
    }

    const pool: UnitId[] = [
      'falcata',
      'caetratos',
      'escutarios',
      'honderos_ib',
      'lanceros_ib',
    ];
    if (level >= 4) pool.push('cab_ibera');
    if (level >= 7) pool.push('carro_fuego');
    if (level >= 15) pool.push('carro_fuego');

    let i = 0;
    while (roster.length < targetCount) {
      const pick = pool[(level * 2 + i * 7 + phaseIndex) % pool.length];
      if (pick === 'carro_fuego' && roster.filter((u) => u.defId === 'carro_fuego').length >= (level >= 16 ? 2 : 1)) {
        roster.push({ defId: 'falcata', isCaptain: false });
      } else {
        roster.push({ defId: pick, isCaptain: false });
      }
      i++;
    }
  }

  return roster.slice(0, targetCount);
}

// Posiciones ordenadas de despliegue para jugador (izquierda) y enemigo (derecha)
export function getSpawnPositions(side: 'player' | 'enemy', count: number, terrain: TerrainType[][]): TilePos[] {
  const candidates: TilePos[] = [];
  const xs = side === 'player' ? [1, 0, 2] : [BOARD_CONFIG.COLS - 2, BOARD_CONFIG.COLS - 1, BOARD_CONFIG.COLS - 3];
  const preferredYs = [3, 4, 2, 5, 1, 6, 0, 7];

  for (const x of xs) {
    for (const y of preferredYs) {
      if (terrain[y]?.[x] !== 'rio') {
        candidates.push({ x, y });
      }
    }
  }

  return candidates.slice(0, count);
}

export function getPhaseType(phaseIndex: 0 | 1 | 2): PhaseType {
  if (phaseIndex === 0) return 'escaramuza';
  if (phaseIndex === 1) return 'posicion';
  return 'batalla';
}

export function isEnemyGeneralUnit(defId: UnitId): boolean {
  return Boolean(UNIT_DEFS[defId].isGeneral);
}
