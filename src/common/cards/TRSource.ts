export const TR_SOURCES = [
  'oxygen',
  'temperature',
  'oceans',
  'tr',
  'venus',
  'moonHabitat',
  'moonMining',
  'moonLogistic',
] as const;

// TRSource represents the ways an action will gain TR. This is used
// exclusively to compute tax when Reds are in power.
export type TRSource = Partial<{
  oxygen: number,
  temperature: number,
  oceans: number,
  tr: number,
  venus: number,
  moonHabitat: number,
  moonMining: number,
  moonLogistic: number,
}>

function add(a: TRSource | undefined, b: TRSource): TRSource {
  if (!a) {
    return b;
  }
  const c = {...a};
  for (const key of TR_SOURCES) {
    if (b[key]) {
      c[key] = (c[key] ?? 0) + b[key];
    }
  }
  return c;
}

export const TRSource = {
  add,
} as const;
