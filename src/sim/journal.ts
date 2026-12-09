export interface JournalEntry {
  id: string;
  title: string;
  source: string;
  fragmentThreshold: number;
  text: string;
}

export const FIELD_NOTES: JournalEntry[] = [
  { id: 'note-01', title: 'The first answer', source: 'Survey log 01', fragmentThreshold: 1, text: 'The first pulse came back warmer than it left. The crew blamed the damp air until the wall answered again, three beats after everyone had stopped listening.' },
  { id: 'note-02', title: 'A borrowed voice', source: 'Survey log 02', fragmentThreshold: 3, text: 'The relays do not repeat a sound. They remember its shape, then send it onward in a voice the next chamber can hear.' },
  { id: 'note-03', title: 'Moss map', source: 'Botany slip 04', fragmentThreshold: 5, text: 'Soft green growth follows the quietest stone. Walk slowly and its tiny cups close; rush past and the whole patch opens like rain on a drum.' },
  { id: 'note-04', title: 'The listener', source: 'Security memo 07', fragmentThreshold: 7, text: 'It crossed the chamber without looking at us. One dropped tool changed its course. We have stopped calling it blind.' },
  { id: 'note-05', title: 'Glass weather', source: 'Materials note 09', fragmentThreshold: 9, text: 'The violet plates hold a bright ring, then fracture under a second footfall. Their edges keep singing after they fall away.' },
  { id: 'note-06', title: 'High-water route', source: 'Tide chart 12', fragmentThreshold: 11, text: 'At flood, the eastern channel carries a low pulse farther than any relay. At slack water it barely reaches the first bend.' },
  { id: 'note-07', title: 'Three knocks', source: 'Personal note 15', fragmentThreshold: 13, text: 'Someone tapped from behind the sealed door: once for the crew, twice for the missing, once for the way out. Nobody remembers teaching that rhythm.' },
  { id: 'note-08', title: 'What the wardens follow', source: 'Security memo 18', fragmentThreshold: 15, text: 'Direct noise leaves the relay wardens still. Only a routed echo turns their heads. They guard the paths between chambers, not the chambers themselves.' },
  { id: 'note-09', title: 'A second footprint', source: 'Survey log 22', fragmentThreshold: 17, text: 'The prints beside mine are smaller and older than the dust around them. They stop at the exit, facing back toward the dark.' },
  { id: 'note-10', title: 'The loop', source: 'Circuit sketch 26', fragmentThreshold: 19, text: 'One relay fed its own echo until every stone rang. Break the loop and the chamber goes quiet; leave it closed and the sound becomes a warning.' },
  { id: 'note-11', title: 'Names in the wall', source: 'Field recording 31', fragmentThreshold: 21, text: 'There are names hidden under the hum. We can make out the first one only when the tide turns and the sentinels are asleep.' },
  { id: 'note-12', title: 'Leave a light', source: 'Final survey 36', fragmentThreshold: 23, text: 'The route home is open. I am leaving the fragments where the next listener can find them. The cave has been quiet for a long time.' },
];

export interface JournalProgress {
  found: number;
  total: number;
  unlocked: JournalEntry[];
  next: JournalEntry | null;
  remaining: number;
}

export function journalProgress(foundFragments: number): JournalProgress {
  const found = Number.isFinite(foundFragments) ? Math.max(0, Math.floor(foundFragments)) : 0;
  const unlocked = FIELD_NOTES.filter((entry) => found >= entry.fragmentThreshold);
  const next = FIELD_NOTES.find((entry) => found < entry.fragmentThreshold) ?? null;
  return { found, total: FIELD_NOTES.length, unlocked, next, remaining: next ? next.fragmentThreshold - found : 0 };
}
