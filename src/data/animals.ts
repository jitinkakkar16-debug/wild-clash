export type FactionId = 'sneaky' | 'horde' | 'acrobats' | 'titans';

export interface FactionMeta {
  id: FactionId;
  name: string;
  shortName: string;
  color: string;
  darkBg: string;
  border: string;
  glow: string;
  badgeBg: string;
  passive: string;
  shortPassive: string;
}

export const FACTIONS: Record<FactionId, FactionMeta> = {
  sneaky: {
    id: 'sneaky',
    name: 'The Sneaky',
    shortName: 'Sneaky',
    color: '#1d9e8e',
    darkBg: 'linear-gradient(155deg, #163d3a 0%, #0e2423 55%, #0a1717 100%)',
    border: '#2ab8a6',
    glow: 'rgba(29, 158, 142, 0.45)',
    badgeBg: 'rgba(29, 158, 142, 0.22)',
    passive: 'May move to another open location once during Round 3 planning (unless locked by Tar Pit).',
    shortPassive: 'Move once in R3',
  },
  horde: {
    id: 'horde',
    name: 'The Horde',
    shortName: 'Horde',
    color: '#d97706',
    darkBg: 'linear-gradient(155deg, #4a2d0f 0%, #2b1a09 55%, #170e06 100%)',
    border: '#f09a24',
    glow: 'rgba(217, 119, 6, 0.45)',
    badgeBg: 'rgba(217, 119, 6, 0.22)',
    passive: '+3 Power to any location where you have 2 or more Horde cards.',
    shortPassive: '2+ here: +3 Loc Power',
  },
  acrobats: {
    id: 'acrobats',
    name: 'The Acrobats',
    shortName: 'Acrobats',
    color: '#6366f1',
    darkBg: 'linear-gradient(155deg, #27285c 0%, #171738 55%, #0f1024 100%)',
    border: '#818cf8',
    glow: 'rgba(99, 102, 241, 0.45)',
    badgeBg: 'rgba(99, 102, 241, 0.22)',
    passive: 'On Reveal: Give +1 Power to all other allies at this location.',
    shortPassive: 'Reveal: +1 other allies',
  },
  titans: {
    id: 'titans',
    name: 'The Titans',
    shortName: 'Titans',
    color: '#dc4c3e',
    darkBg: 'linear-gradient(155deg, #4d1b18 0%, #2c100f 55%, #190a09 100%)',
    border: '#f0685b',
    glow: 'rgba(220, 76, 62, 0.45)',
    badgeBg: 'rgba(220, 76, 62, 0.22)',
    passive: 'Power cannot be reduced (still vulnerable to Lions/Gorillas Destroy).',
    shortPassive: "Power can't drop",
  },
};

export interface AnimalDef {
  id: string;
  name: string;
  faction: FactionId;
  basePower: number;
  baseCost: number;
  abilityType: 'on_reveal' | 'ongoing' | 'on_move';
  abilityText: string;
  shortAbility: string;
}

export const ANIMALS: AnimalDef[] = [
  // THE SNEAKY
  {
    id: 'snake',
    name: 'Snake',
    faction: 'sneaky',
    basePower: 1,
    baseCost: 1,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: Give 1 random enemy here -1 Power.',
    shortAbility: '1 enemy -1',
  },
  {
    id: 'fox',
    name: 'Fox',
    faction: 'sneaky',
    basePower: 2,
    baseCost: 1,
    abilityType: 'ongoing',
    abilityText: 'Ongoing: Gains +2 Power each time this moves.',
    shortAbility: '+2 on move',
  },
  {
    id: 'leopard',
    name: 'Leopard',
    faction: 'sneaky',
    basePower: 3,
    baseCost: 2,
    abilityType: 'on_move',
    abilityText: 'When this moves: Move 1 random other ally here to a random open location and give it +1 Power.',
    shortAbility: 'Move: carry ally +1',
  },
  {
    id: 'crocodile',
    name: 'Crocodile',
    faction: 'sneaky',
    basePower: 2,
    baseCost: 3,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: Gains +4 Power if an enemy card is here.',
    shortAbility: '+4 if enemy here',
  },
  {
    id: 'octopus',
    name: 'Octopus',
    faction: 'sneaky',
    basePower: 5,
    baseCost: 4,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: Move 1 random enemy (Cost 2 or less) to another open location and give it -1 Power.',
    shortAbility: 'Push ≤2 enemy -1',
  },

  // THE HORDE
  {
    id: 'wolves',
    name: 'Wolves',
    faction: 'horde',
    basePower: 2,
    baseCost: 1,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: Swap with the lowest-cost Horde card in your hand (its On Reveal does not trigger).',
    shortAbility: 'Swap w/ Horde',
  },
  {
    id: 'hyenas',
    name: 'Hyenas',
    faction: 'horde',
    basePower: 1,
    baseCost: 1,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: Summon an exact copy of this card at this location (copying its current Power, buffs, debuffs, and modifiers; if space allows).',
    shortAbility: 'Exact copy here',
  },
  {
    id: 'elephants',
    name: 'Elephants',
    faction: 'horde',
    basePower: 2,
    baseCost: 2,
    abilityType: 'ongoing',
    abilityText: 'Ongoing: +1 Power for each other card here (both sides).',
    shortAbility: '+1 / other card',
  },
  {
    id: 'wild_boars',
    name: 'Wild Boars',
    faction: 'horde',
    basePower: 2,
    baseCost: 2,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: Give all your other Horde cards anywhere +1 Power.',
    shortAbility: 'Other Horde +1',
  },
  {
    id: 'buffaloes',
    name: 'Buffaloes',
    faction: 'horde',
    basePower: 0,
    baseCost: 4,
    abilityType: 'ongoing',
    abilityText: 'Ongoing: Double your total Power at this location.',
    shortAbility: '2× Loc Power',
  },

  // THE ACROBATS
  {
    id: 'monkeys',
    name: 'Monkeys',
    faction: 'acrobats',
    basePower: 3,
    baseCost: 1,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: -1 Power for each enemy card here.',
    shortAbility: '-1 / enemy here',
  },
  {
    id: 'squirrels',
    name: 'Squirrels',
    faction: 'acrobats',
    basePower: 2,
    baseCost: 2,
    abilityType: 'ongoing',
    abilityText: 'Ongoing: +1 Power for each other ally with more than its base Power.',
    shortAbility: '+1 / buffed ally',
  },
  {
    id: 'mountain_goats',
    name: 'Mountain Goats',
    faction: 'acrobats',
    basePower: 4,
    baseCost: 3,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: Replace this location with an unused location from the reserve.',
    shortAbility: 'Swap location',
  },
  {
    id: 'lynxes',
    name: 'Lynxes',
    faction: 'acrobats',
    basePower: 5,
    baseCost: 4,
    abilityType: 'ongoing',
    abilityText: 'Ongoing: Enemy On Reveal abilities cannot trigger here.',
    shortAbility: 'Block enemy Reveal',
  },
  {
    id: 'raccoons',
    name: 'Raccoons',
    faction: 'acrobats',
    basePower: 6,
    baseCost: 4,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: -2 Power per enemy Acrobat here, +1 Power per other enemy here.',
    shortAbility: '-2 Acro / +1 other',
  },

  // THE TITANS
  {
    id: 'lions',
    name: 'Lions',
    faction: 'titans',
    basePower: 2,
    baseCost: 2,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: Destroy the lowest-cost enemy here (max Cost 2).',
    shortAbility: 'Destroy ≤2 enemy',
  },
  {
    id: 'tigers',
    name: 'Tigers',
    faction: 'titans',
    basePower: 2,
    baseCost: 2,
    abilityType: 'ongoing',
    abilityText: 'Ongoing: Enemy cards here cannot gain Power.',
    shortAbility: 'Block enemy buffs',
  },
  {
    id: 'gorillas',
    name: 'Gorillas',
    faction: 'titans',
    basePower: 6,
    baseCost: 2,
    abilityType: 'on_reveal',
    abilityText: 'On Reveal: Destroy 1 random other ally here (if possible).',
    shortAbility: 'Destroy 1 ally',
  },
  {
    id: 'rhinoceroses',
    name: 'Rhinoceroses',
    faction: 'titans',
    basePower: 5,
    baseCost: 3,
    abilityType: 'ongoing',
    abilityText: 'Ongoing: Whenever an enemy moves away from here, move this to follow (if space allows).',
    shortAbility: 'Follow moving foe',
  },
  {
    id: 'hippopotamuses',
    name: 'Hippopotamuses',
    faction: 'titans',
    basePower: 10,
    baseCost: 5,
    abilityType: 'ongoing',
    abilityText: 'Ongoing: Costs 2 less if 2+ other Titans are in play (either side).',
    shortAbility: '-2 cost w/ 2 Titans',
  },
];

export const ANIMALS_BY_ID: Record<string, AnimalDef> = Object.fromEntries(
  ANIMALS.map((a) => [a.id, a])
);

const PORTRAIT_MODULES = import.meta.glob<string>('/src/assets/animals/*.png', {
  eager: true,
  import: 'default',
});

export function getPortraitUrl(animalId: string): string | null {
  return PORTRAIT_MODULES[`/src/assets/animals/${animalId}.png`] ?? null;
}
