import { describe, it, expect } from 'vitest';
import { DAY_PARTS, DAYLIGHT, DAYLIGHT_SIZE, blendDaylight, dayPartAt } from './daylight';

describe('daylight', () => {
  it('follows the clock', () => {
    expect(dayPartAt(6)).toBe('dawn');
    expect(dayPartAt(12)).toBe('day');
    expect(dayPartAt(18)).toBe('dusk');
    expect(dayPartAt(23)).toBe('night');
    expect(dayPartAt(2)).toBe('night');
  });
  it('is one flat buffer per part of the day', () => {
    for (const part of DAY_PARTS) {
      expect(DAYLIGHT[part]).toBeInstanceOf(Float32Array);
      expect(DAYLIGHT[part]).toHaveLength(DAYLIGHT_SIZE);
    }
  });
  it('blends into the given buffer', () => {
    const out = new Float32Array(DAYLIGHT_SIZE);
    expect(blendDaylight(DAYLIGHT.day, DAYLIGHT.night, 0, out)).toBe(out);
    expect([...out]).toEqual([...DAYLIGHT.day]);
    blendDaylight(DAYLIGHT.day, DAYLIGHT.night, 1, out);
    expect([...out]).toEqual([...DAYLIGHT.night]);
  });
});
