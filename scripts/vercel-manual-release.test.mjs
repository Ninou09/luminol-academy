import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const apps = ['web', 'portal', 'admin'];

describe('Vercel manual releases', () => {
  it.each(apps)(
    '%s keeps automatic Git deployment disabled but builds manual production and main releases',
    (app) => {
      const config = JSON.parse(
        readFileSync(`apps/${app}/vercel.json`, 'utf8'),
      );
      expect(config.git.deploymentEnabled).toBe(false);
      // Reproduce a release after a staging build of the exact same SHA.
      // Turbo would return 0 (nothing changed), which cancels the production build.
      for (const [environment, ref] of [
        ['production', 'main'],
        ['production', 'release-manual'],
        ['preview', 'main'],
      ]) {
        const result = spawnSync(
          'sh',
          ['-c', `turbo() { return 0; }; ${config.ignoreCommand}`],
          {
            env: {
              ...process.env,
              VERCEL_ENV: environment,
              VERCEL_GIT_COMMIT_REF: ref,
              VERCEL_GIT_PREVIOUS_SHA:
                'bf168681ac0f7d201b98bf0479334289499c2ae2',
            },
          },
        );
        expect(result.status).toBe(1);
      }
      const unaffected = spawnSync(
        'sh',
        ['-c', `turbo() { return 0; }; ${config.ignoreCommand}`],
        {
          env: {
            ...process.env,
            VERCEL_ENV: 'preview',
            VERCEL_GIT_COMMIT_REF: 'preview-example',
            VERCEL_GIT_PREVIOUS_SHA: 'bf168681ac0f7d201b98bf0479334289499c2ae2',
          },
        },
      );
      expect(unaffected.status).toBe(0);
    },
  );
});
