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
  'chamber-13': { title: 'The bellflower loom', logline: 'Resonant blossoms are threaded into a relay network beneath a glass canopy.', objective: 'Read the warden’s relay-bound hearing and collect the fragments along the outer root.' },
  'chamber-14': { title: 'The slackwater atlas', logline: 'A submerged map changes its reach with the level of the basin.', objective: 'Use the tide indicator to choose when to send a sound through the flooded channel.' },
  'chamber-15': { title: 'A hunter in the glass', logline: 'A long-sighted hunter patrols while a blind listener guards the lower path.', objective: 'Break the two sentinels’ line of sight and keep movement noise low.' },
  'chamber-16': { title: 'The broken viaduct', logline: 'A brittle shelf spans the gap between two still galleries.', objective: 'Cross the violet plates with a route that does not leave a bridge behind.' },
  'chamber-17': { title: 'Choir below the silt', logline: 'Two guardians listen to separate ranges as water climbs around the relay bed.', objective: 'Time a routed echo with the tide and avoid both the hunter and the warden.' },
  'chamber-18': { title: 'The patient listener', logline: 'A blind sentinel waits where the exposed root narrows to one careful crossing.', objective: 'Crouch for silent steps, then use a pulse to draw the listener away.' },
  'chamber-19': { title: 'Fracture garden', logline: 'A field of brittle growth breaks apart under the hunter’s searching gaze.', objective: 'Find a path that gathers both fragments and keeps the hunter facing away.' },
  'chamber-20': { title: 'A door made of rain', logline: 'The basin carries each note farther as the underground tide rises.', objective: 'Watch the rising and flood phases before routing your echo through the water.' },
  'chamber-21': { title: 'The amber pursuit', logline: 'Two echo hunters patrol the same open gallery from opposite ends.', objective: 'Use the relay chain to redirect their attention before crossing the exposed center.' },
  'chamber-22': { title: 'Archive of small echoes', logline: 'Fragments lie near two patrol routes where only brief quiet windows remain.', objective: 'Recover the archive fragments without making a sound that gives away your crossing.' },
  'chamber-23': { title: 'The long root', logline: 'A relay warden waits at the far end of a root that seems to keep the sound alive.', objective: 'Send a compatible note into the network and use the broken branch as cover.' },
  'chamber-24': { title: 'Last resonance', logline: 'A final hunter and warden guard a flooded route across a brittle island.', objective: 'Combine crouching, relay routing, fragment recovery, and tide timing to leave the basin.' },
  'world-01': {
    title: 'The Sunken Causeway',
    logline: 'Five flooded districts link the intake cisterns to the surface spire.',
    objective: 'Cross the Entry Cistern, Overgrown Nave, Tidal Aqueduct, and Warden Watchtower. Energize the relay chain to unseal the Deep Root Sanctum.',
  },
};

export function storyForChamber(id: string, name: string): ChamberStory {
  return CHAMBER_STORY[id] ?? {
    title: 'A new drift',
    logline: 'A fresh path opens through the shifting mycelium.',
    objective: `Explore ${name}, route an echo, and find the exit.`,
  };
}
