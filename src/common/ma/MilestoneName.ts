export const milestoneNames = [
  // Tharsis
  'Terraformer',
  'Mayor',
  'Gardener',
  'Planner',
  'Builder',

  // Elysium
  'Generalist',
  'Specialist',
  'Ecologist',
  'Tycoon',
  'Legend',

  // Hellas
  'Diversifier',
  'Tactician',
  'Polar Explorer',
  'Energizer',
  'Rim Settler',

  // Venus
  'Hoverlord',

  // Ares
  'Networker',

  // The Moon
  'One Giant Step',
  'Lunarchitect',

  // Amazonis Planitia
  'Minimalist',
  'Terran',
  'Tropicalist',

  // Arabia Terra
  'Economizer',
  'Land Specialist',
  'Martian',

  // Terra Cimmeria
  'T. Collector',
  'Firestarter',
  'Terra Pioneer',
  'T. Spacefarer',
  'Gambler',

  // Terra Cimmeria Nova
  'Architect',
  'Coastguard', // Also Modular
  'C. Forester',

  // Vastitas Borealis
  'V. Electrician',
  'Smith',
  'Irrigator',
  'Capitalist',

  // Vastitas Borealis Nova
  'Agronomist',
  'Engineer',
  'V. Spacefarer',
  'Geologist',
  'Farmer', // And modular

  // Underworld
  'Tunneler',
  'Risktaker',

  // Ares Extreme
  'Purifier',

  // Modular
  'Briber',
  'Builder7',
  'Forester',
  'Fundraiser',
  'Hydrologist',
  'Landshaper',
  'Legend4',
  'Lobbyist',
  'Merchant',
  'Merchant3',
  'Metallurgist', // Same as Smith
  'Philantropist',
  'Pioneer',
  'Planetologist',
  'Producer',
  'Researcher',
  'Spacefarer',
  'Sponsor',
  'Tactician4',
  'Terraformer29',
  'Thawer',
  'Trader',
  'Tycoon10',
] as const;

export type MilestoneName = typeof milestoneNames[number];

const MILESTONE_RENAMES = new Map<string, MilestoneName>([
  // When renaming an award add the old name here (like the example below), and add a TODO (like the example below)
  // And remember to add a test in spec.ts.

  // TODO(yournamehere): remove after YYYY-MM-DD
  // ['Electrician', 'V. Electrician'],

  // TODO(kberg): remove after 2027-01-25
  ['Spacefarer4', 'Spacefarer'],

  // TODO(kberg): remove after 2027-01-25
  ['Terran5', 'Terran'],

  // TODO(kberg): remove after 2027-01-25
  ['Tradesman', 'Trader'],
]);

export function maybeRenamedMilestone(name: string): MilestoneName {
  const renamed = MILESTONE_RENAMES.get(name);
  return renamed ?? (name as MilestoneName);
}
