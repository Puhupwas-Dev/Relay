export interface ChamberStory {
  title: string;
  logline: string;
  objective: string;
}

export const CHAMBER_STORY: Record<string, ChamberStory> = {
  'chamber-01': { title: 'The first signal', logline: 'A surveyor wakes beneath a forest that has learned to answer sound.', objective: 'Find the exit. The first relay accepts a mid-band echo and forwards it as high. Violet fragments record the route for the field archive.' },
  'chamber-02': { title: 'Two voices', logline: 'A second pulse answers from beyond a split in the root network.', objective: 'Use the low-to-mid relay chain to cross the divided gallery.' },
  'chamber-03': { title: 'The damp gallery', logline: 'Water softens every footfall, but carries every echo farther.', objective: 'Use moss and wet ground to manage sound range.' },
  'chamber-04': { title: 'A corner remembers', logline: 'The walls bend the signal back toward its source.', objective: 'Choose a band that can turn the corner and reach the distant relay.' },
  'chamber-05': { title: 'Twin vaults', logline: 'The same relay can change its route after it fires.', objective: 'Watch the glowing links and time your pulse around the patrol.' },
  'chamber-06': { title: 'The deep choir', logline: 'Several sentinels listen to different parts of the same song.', objective: 'Route the signal without drawing both listeners toward you.' },
  'chamber-07': { title: 'The sealed gate', logline: 'A locked root door hums with a frequency it recognizes.', objective: 'Wake the linked relay with the matching high band to open the way.' },
  'chamber-08': { title: 'A growing network', logline: 'The mycelium is rearranging its own connections.', objective: 'Follow the new relay route and activate the sound-powered door.' },
  'chamber-09': { title: 'The tidal choir', logline: 'A slow underground tide carries low notes farther as the basin floods.', objective: 'Watch the tide phase. Slack water shortens echoes, while a rising or flooded basin sends them farther through the channels.' },
  'chamber-10': { title: 'Switchback', logline: 'The flooded passage turns back on itself beneath the roots.', objective: 'Read the patrol and route each band through the wet corridor.' },
  'chamber-11': { title: 'The listening basin', logline: 'At the heart of the forest, every echo returns changed.', objective: 'Combine the learned bands, water paths, and door relay to escape.' },
  'chamber-12': { title: 'The shiverwalk', logline: 'Violet plates crack under every passing foot and vanish behind the listener.', objective: 'Choose a route across the brittle shelf, recover the field fragments, then leave no path for the patrol to follow.' },
};

export function storyForChamber(id: string, name: string): ChamberStory {
  return CHAMBER_STORY[id] ?? {
    title: 'A new drift',
    logline: 'A fresh path opens through the shifting mycelium.',
    objective: `Explore ${name}, route an echo, and find the exit.`,
  };
}
