import { describe, expect, it } from 'vitest';
import { formatFooterText } from './footer';

describe('formatFooterText', () => {
  it('formats the app name and version', () => {
    expect(formatFooterText('1.2.3')).toBe('Standup Roulette v1.2.3');
  });

  it('trims whitespace around the version', () => {
    expect(formatFooterText(' 0.0.0 ')).toBe('Standup Roulette v0.0.0');
  });

  it('shows just the name when the version is empty', () => {
    expect(formatFooterText('')).toBe('Standup Roulette');
  });
});
