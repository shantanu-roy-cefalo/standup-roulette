export function formatFooterText(version: string): string {
  const v = version.trim();
  return v === '' ? 'Standup Roulette' : `Standup Roulette v${v}`;
}
