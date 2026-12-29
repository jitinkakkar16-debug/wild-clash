export type LocationId =
  | 'tar_pit'
  | 'echo_canyon'
  | 'canopy_ridge'
  | 'silent_gorge'
  | 'highland_ledge'
  | 'scavenger_pit';

export interface LocationDef {
  id: LocationId;
  name: string;
  effect: string;
  shortEffect: string;
  accent: string;
  bgGradient: string;
  borderColor: string;
}

export const LOCATIONS: LocationDef[] = [
  {
    id: 'tar_pit',
    name: 'Tar Pit',
    effect: 'Cards here cannot move and have -1 Power (Titans ignore the -1).',
    shortEffect: 'No move · -1 Pwr',
    accent: '#9c7a4c',
    bgGradient: 'linear-gradient(160deg, #2d241c 0%, #17120e 100%)',
    borderColor: '#7a5d38',
  },
  {
    id: 'echo_canyon',
    name: 'Echo Canyon',
    effect: 'The first card each player reveals here gets +3 Power.',
    shortEffect: '1st revealed +3',
    accent: '#d97757',
    bgGradient: 'linear-gradient(160deg, #3c221b 0%, #1b110e 100%)',
    borderColor: '#b05a40',
  },
  {
    id: 'canopy_ridge',
    name: 'Canopy Ridge',
    effect: 'All Cost 1 and 2 cards here get +2 Power.',
    shortEffect: 'Cost 1–2: +2 Pwr',
    accent: '#4da368',
    bgGradient: 'linear-gradient(160deg, #1b3626 0%, #0e1b13 100%)',
    borderColor: '#3a7d50',
  },
  {
    id: 'silent_gorge',
    name: 'Silent Gorge',
    effect: 'On Reveal abilities do not trigger here (Ongoing & faction passives still work).',
    shortEffect: 'No On Reveal',
    accent: '#7d8fa3',
    bgGradient: 'linear-gradient(160deg, #1f2b36 0%, #10161c 100%)',
    borderColor: '#56687a',
  },
  {
    id: 'highland_ledge',
    name: 'Highland Ledge',
    effect: 'After Round 3 resolves, move 1 random card on each side here to another open location.',
    shortEffect: 'End R3: move 1',
    accent: '#5ea3b8',
    bgGradient: 'linear-gradient(160deg, #1c313b 0%, #0e181e 100%)',
    borderColor: '#43798c',
  },
  {
    id: 'scavenger_pit',
    name: 'Scavenger Pit',
    effect: 'At the start of Round 4, add 1 random card from the Discard Pile to each player’s hand at -1 Cost (min 1).',
    shortEffect: 'R4: +1 Discard -1C',
    accent: '#b8944f',
    bgGradient: 'linear-gradient(160deg, #332a17 0%, #19140c 100%)',
    borderColor: '#8f723b',
  },
];

export const LOCATIONS_BY_ID: Record<LocationId, LocationDef> = Object.fromEntries(
  LOCATIONS.map((l) => [l.id, l])
) as Record<LocationId, LocationDef>;
