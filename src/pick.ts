/** Index of the winner among `count` names. `random` returns a number in [0, 1). */
export function pickIndex(count: number, random: () => number): number {
  if (!Number.isInteger(count) || count < 1) throw new Error('Cannot pick from an empty list');
  return Math.min(Math.round(random() * (count - 1)), count - 1);
}

/** The winning name. Each name has an equal chance. */
export function pick(names: string[], random: () => number): string {
  return names[pickIndex(names.length, random)];
}
