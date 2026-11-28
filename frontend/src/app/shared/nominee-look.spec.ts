import { AWARD_TONES, awardTone } from './nominee-look';

describe('awardTone', () => {
  it('has 20 distinct tones', () => {
    expect(AWARD_TONES).toHaveLength(20);
    expect(new Set(AWARD_TONES).size).toBe(20);
  });

  it('gives the same id the same tone every time', () => {
    const id = '3f2b8c1e-7a4d-4e9b-9c1a-2d5e6f708192';
    expect(awardTone(id)).toBe(awardTone(id));
  });

  it('is pinned for known ids, so a hash change cannot silently recolor awards', () => {
    expect(awardTone('')).toBe('mint');
    expect(awardTone('a1')).toBe('slate');
  });

  it('spreads ids over most of the tones', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, i) => awardTone(`award-${i}`)));
    expect(seen.size).toBeGreaterThanOrEqual(18);
  });
});
