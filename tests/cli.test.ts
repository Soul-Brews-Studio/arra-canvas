// `canvas-plugins`: stdout, stderr and the exit code are core's (src/cli/commands/canvas-plugins.ts at a43b2549),
// recorded in tests/golden/cli.json for every flag set in tests/urls.ts.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { canvasPlugins } from '../index.ts';
import { root } from './helpers.ts';
import { CLI_ARGS } from './urls.ts';

const golden = JSON.parse(readFileSync(join(root, 'tests/golden/cli.json'), 'utf8')) as Record<string, { code: number; stdout: string; stderr: string }>;

describe('canvas-plugins', () => {
  test('there is a golden for every flag set', () => {
    expect(Object.keys(golden).sort()).toEqual(CLI_ARGS.map((a) => JSON.stringify(a)).sort());
  });

  for (const args of CLI_ARGS) {
    test(`canvas-plugins ${args.join(' ') || '(no flags)'}`, () => {
      const want = golden[JSON.stringify(args)]!;
      // core's runner passes the command word first; a runner that does not is fine too
      for (const argv of [['canvas-plugins', ...args], args]) {
        const got = canvasPlugins({ source: 'cli', args: argv }) as any;
        expect({ code: got.exitCode, stdout: got.output, stderr: got.stderr }).toEqual({ code: want.code, stdout: want.stdout, stderr: want.stderr });
        expect(got.ok).toBe(want.code === 0);
      }
    });
  }

  test('a failure carries its message as `error` (the loader answers { ok:false, error })', () => {
    expect((canvasPlugins({ args: ['--kind', 'bad'] }) as any).error).toBe('--kind must be one of: three, react');
  });
});
