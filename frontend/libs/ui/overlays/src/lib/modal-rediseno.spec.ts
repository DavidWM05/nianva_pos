import { describe, expect, it } from 'vitest';
import { claseOverlay } from './overlay.types';

describe('ui-modal V1', () => {
  it('incluye el tamano XL', () => {
    expect(claseOverlay('ui-modal', 'xl', false)).toContain('ui-overlay--xl');
  });
});
