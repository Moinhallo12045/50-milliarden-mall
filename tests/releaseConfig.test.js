import { describe, expect, it } from 'vitest';
import packageConfig from '../package.json' with { type: 'json' };

describe('Desktop release configuration', () => {
  it('disables unused auto-update manifests that require signing keys', () => {
    expect(packageConfig.build.updateManifest).toBe(false);
  });
});
