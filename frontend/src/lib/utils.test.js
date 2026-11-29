import { describe, it, expect } from 'vitest';
import { formatFileSize } from './utils.js';
import { DEMO_SCENARIOS } from '../features/vendors/demoScenarios.js';

describe('Frontend utilities and demo scenarios', () => {
  it('formats byte sizes cleanly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(1048576)).toBe('1.00 MB');
  });

  it('provides all 4 required demo scenarios', () => {
    const ids = DEMO_SCENARIOS.map((s) => s.id);
    expect(ids).toEqual(['normal', 'missing_doc', 'name_mismatch', 'duplicate']);
  });
});
