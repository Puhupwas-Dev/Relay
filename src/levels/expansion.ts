import type { Band, LevelDefinition, SentinelArchetype } from '../sim/types.ts';

interface ChapterSpec {
  title: string;
  par: number;
  noise: number;
  interior: string[];
  guardian: SentinelArchetype;
  extraGuardian?: SentinelArchetype;
  tideCycle?: number;
}

const CHAPTERS: ChapterSpec[] = [
  {
    title: '13 · The Bellflower Loom', par: 20, noise: 14, guardian: 'warden',
    interior: ['..~....*...', '...#.......', '...........', '..#..##....', '.....^.....', '..*.....~..', '...........'],
  },
  {
    title: '14 · The Slackwater Atlas', par: 22, noise: 15, guardian: 'blind', tideCycle: 12,
    interior: ['..,,.......', '.....#.....', '...........', '###...#....', '......#....', '.....*.....', '...........'],
  },
  {
    title: '15 · A Hunter in the Glass', par: 18, noise: 13, guardian: 'hunter', extraGuardian: 'blind',
    interior: ['....*......', '..##.......', '...........', '....#..#...', '...~.......', '......,,...', '...........'],
  },
  {
    title: '16 · The Broken Viaduct', par: 21, noise: 14, guardian: 'listener',
    interior: ['~..........', '....#......', '...........', '..#.....#..', '......*....', '...^.......', '...........'],
  },
  {
    title: '17 · Choir Below the Silt', par: 24, noise: 16, guardian: 'warden', extraGuardian: 'hunter', tideCycle: 16,
    interior: ['...*.......', '#.........#', '...........', '..#...#....', '.....~.....', '....,,.....', '...........'],
  },
  {
    title: '18 · The Patient Listener', par: 20, noise: 14, guardian: 'blind',
    interior: ['..........~', '....##.....', '...........', '......#....', '.^.........', '.......*...', '...........'],
  },
  {
    title: '19 · Fracture Garden', par: 23, noise: 15, guardian: 'hunter',
    interior: ['.*.........', '.....#.....', '...........', '.#.....#...', '....^^.....', '..~........', '...........'],
  },
  {
    title: '20 · A Door Made of Rain', par: 25, noise: 17, guardian: 'warden', tideCycle: 20,
    interior: ['..,,.......', '..#........', '...........', '.....#.....', '.....*.....', '......,,...', '...........'],
  },
  {
    title: '21 · The Amber Pursuit', par: 19, noise: 13, guardian: 'hunter', extraGuardian: 'hunter',
    interior: ['.....*.....', '...#.......', '...........', '.......#...', '...^.......', '..........~', '...........'],
  },
  {
    title: '22 · Archive of Small Echoes', par: 22, noise: 15, guardian: 'listener', extraGuardian: 'blind',
    interior: ['.*.........', '..#..#.....', '...........', '......#....', '......~....', '..........*', '...........'],
  },
  {
    title: '23 · The Long Root', par: 26, noise: 17, guardian: 'warden',
    interior: ['..~........', '.....#.....', '...........', '...#.......', '.....^.....', '.......*...', '...........'],
  },
  {
    title: '24 · Last Resonance', par: 28, noise: 18, guardian: 'hunter', extraGuardian: 'warden', tideCycle: 12,
    interior: ['...*.......', '....#......', '...........', '...#...#...', '.....^.....', '..,,.......', '...........'],
  },
];

const RELAY_TUNINGS: [Band, Band, Band][] = [
  ['low', 'mid', 'high'],
  ['high', 'low', 'mid'],
  ['mid', 'high', 'low'],
];

function makeChamber(spec: ChapterSpec, index: number): LevelDefinition {
  const rows = [
    '#############',
    ...spec.interior.map((row, rowIndex) => `#${row}${rowIndex === 2 ? 'E' : '#'}`),
    '#############',
  ];
  const [firstBand, relayBand, exitBand] = RELAY_TUNINGS[index % RELAY_TUNINGS.length];
  const sentinels: LevelDefinition['sentinels'] = [
    { id: 's1', archetype: spec.guardian, hearing: exitBand, patrol: [{ x: 10, z: 3 }, { x: 9, z: 3 }], facing: { x: -1, z: 0 } },
  ];
  if (spec.extraGuardian) {
    sentinels.push({ id: 's2', archetype: spec.extraGuardian, hearing: firstBand, patrol: [{ x: 8, z: 6 }, { x: 9, z: 6 }], facing: { x: 1, z: 0 } });
  }

  return {
    id: `chamber-${String(index + 13).padStart(2, '0')}`,
    name: spec.title,
    parTurns: spec.par,
    noiseBudget: spec.noise,
    width: 13,
    height: 9,
    rows,
    playerStart: { x: 1, z: 7 },
    relays: [
      { id: 'r1', x: 2, z: 7, accepts: firstBand, emits: relayBand, links: ['r2'] },
      { id: 'r2', x: 9, z: 1, accepts: relayBand, emits: exitBand, links: [] },
    ],
    sentinels,
    relics: [{ x: 1, z: 1 }, { x: 11, z: 7 }],
    tideCycle: spec.tideCycle,
  };
}

export const EXPANSION_CHAMBERS: LevelDefinition[] = CHAPTERS.map(makeChamber);
