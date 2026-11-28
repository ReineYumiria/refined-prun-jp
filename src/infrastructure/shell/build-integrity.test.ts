import { describe, expect, it } from 'vitest';
import { validateBuild, versionComesFromManifest } from '../../../scripts/check-build.mjs';

function fixture() {
  const manifest = {
    manifest_version: 3,
    name: 'Refined PrUn JP',
    version: '1.1.0',
    icons: { 16: 'icons/jp.png' },
    action: { default_icon: 'icons/jp.png' },
    content_scripts: [{ js: ['refined-prun-prepare.js', 'refined-prun-startup.js'] }],
  };
  const startup = 'const config = { version: chrome.runtime.getManifest().version };';
  const files = new Map(
    [
      'refined-prun.js',
      'refined-prun.css',
      'refined-prun-prepare.js',
      'refined-prun-recovery.js',
      'json/fallback-fio-responses/allplanets.json',
      'icons/jp.png',
    ].map(x => [x, 'content']),
  );
  files.set('refined-prun-startup.js', startup);
  return { manifest, startup, files };
}
describe('build integrity validation', () => {
  it('accepts consistent manifests and manifest-derived runtime versions', () => {
    const { manifest, files, startup } = fixture();
    expect(validateBuild(manifest, manifest, files, startup)).toEqual([]);
  });
  it('detects intentional version mismatch in memory', () => {
    const { manifest, files, startup } = fixture();
    expect(validateBuild(manifest, { ...manifest, version: '1.0.0' }, files, startup)).toContain(
      'public/dist manifest version mismatch',
    );
  });
  it.each(['name', 'version', 'manifest_version'])(
    'rejects missing required manifest field %s',
    field => {
      const { manifest, files, startup } = fixture();
      const broken = { ...manifest };
      delete broken[field as keyof typeof broken];
      expect(validateBuild(manifest, broken, files, startup).length).toBeGreaterThan(0);
    },
  );
  it.each([
    'refined-prun.js',
    'refined-prun.css',
    'refined-prun-prepare.js',
    'refined-prun-recovery.js',
    'refined-prun-startup.js',
    'icons/jp.png',
    'json/fallback-fio-responses/allplanets.json',
  ])('detects missing required output %s', file => {
    const { manifest, files, startup } = fixture();
    files.delete(file);
    expect(validateBuild(manifest, manifest, files, startup)).toContain(
      `Missing or unsafe required file: ${file}`,
    );
  });
  it('checks additional manifest content script references', () => {
    const { manifest, files, startup } = fixture();
    manifest.content_scripts[0].js.push('missing.js');
    expect(validateBuild(manifest, manifest, files, startup)).toContain(
      'Missing or unsafe required file: missing.js',
    );
  });
  it('checks imported chunks', () => {
    const { manifest, files, startup } = fixture();
    files.set('refined-prun.js', "import './missing.js';");
    expect(validateBuild(manifest, manifest, files, startup)).toContain(
      'Missing module: missing.js',
    );
  });
  it.each(['const config={version:"1.0.0"};', 'const config={version:packageJson.version};'])(
    'rejects a runtime version from another source',
    source => {
      expect(versionComesFromManifest(source)).toBe(false);
      const { manifest, files, startup } = fixture();
      files.set('refined-prun-startup.js', source);
      expect(validateBuild(manifest, manifest, files, startup)).toContain(
        'Runtime version must come from chrome.runtime.getManifest().version',
      );
      expect(validateBuild(manifest, manifest, fixture().files, source).length).toBeGreaterThan(0);
    },
  );
  it('rejects empty and unsafe manifest references', () => {
    const { manifest, files, startup } = fixture();
    manifest.icons[16] = '../secret';
    expect(validateBuild(manifest, manifest, files, startup)).toContain(
      'Missing or unsafe required file: ../secret',
    );
    manifest.icons[16] = 'icons/jp.png';
    files.set('icons/jp.png', '');
    expect(validateBuild(manifest, manifest, files, startup)).toContain(
      'Missing or unsafe required file: icons/jp.png',
    );
  });
});
