// The five scene modules are core's, byte for byte (frontend/public/plugins at a43b2549), and each one mounts, ticks
// and disposes against a stand-in THREE. A scene is { name, mount(ctx) } returning an optional { tick, dispose }.
import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './helpers.ts';
import { fakeCtx } from './fake.ts';

const SHA: Record<string, string> = {
  cube: 'e2220ec3e512c0cde09af8c5943781e05ce30024bd87754c45d5272fa7fc89a0',
  galaxy: '2c535a3981bcf3e796499907744f912c10844a5da66256cbc610838a999bfaf7',
  solar: '1a9df9c0bf9019d9805aa09ea39026d552b1185444e37fe169402ab36cd98382',
  torus: '6d639f8f2dc331309a5b766749184710995b0a46c07b1831347c39a5cfbdfe28',
  wave: '42f46f8a78291f6b294744e9a2016886e3bf590dbac28b89541b042cfb618e7b',
};
const sha = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
const core = process.env.ARRA_CORE ?? join(import.meta.dir, '../../arra-oracle-v3');

describe('scene files', () => {
  for (const [name, hash] of Object.entries(SHA)) {
    test(`${name}.mjs is core's file, byte for byte`, () => {
      expect(sha(join(root, `${name}.mjs`))).toBe(hash);
      const theirs = join(core, 'frontend/public/plugins', `${name}.mjs`);
      if (existsSync(theirs)) expect(sha(theirs)).toBe(hash);   // while core still carries it
    });

    test(`${name}.mjs mounts, ticks twice and disposes`, async () => {
      const mod = (await import(join(root, `${name}.mjs`))).default;
      expect(mod.name).toBe(name);
      const ctx = fakeCtx();
      const inst = mod.mount(ctx);
      expect(typeof inst.dispose).toBe('function');
      inst.tick?.(); inst.tick?.();
      inst.dispose();
    });
  }
});
