// The URLs whose answers are pinned to core's (tests/golden/answers.json, recorded by scripts/record-golden.ts).
export const GOLDEN_URLS = [
  '/api/canvas/plugins',
  '/api/canvas/plugins?kind=three',
  '/api/canvas/plugins?kind=react',
  '/api/canvas/plugins?kind=THREE',
  '/api/canvas/plugins?kind=%20react%20',
  '/api/canvas/plugins?kind=',
  '/api/canvas/plugins?kind=bad',
  '/api/canvas/plugins/cube',
  '/api/canvas/plugins/wave',
  '/api/canvas/plugins/planets',
  '/api/canvas/plugins/missing',
  '/api/canvas/registry',
  '/api/canvas/registry?kind=react',
  '/api/canvas/registry?kind=bad',
  '/api/plugins/canvas',
  '/api/plugins/canvas?kind=three',
  '/api/plugins/canvas?kind=bad',
  '/api/plugins/canvas/galaxy',
  '/api/plugins/canvas/missing',
  '/api/plugins?kind=canvas',
] as const;

/** Flag sets for `canvas-plugins` (core prints a table or JSON, errors go to stderr, exit 1). */
export const CLI_ARGS: string[][] = [
  [], ['--json'], ['--kind', 'three'], ['--kind=react'], ['--json', '--kind=three'], ['--id', 'wave'], ['--id=planets', '--json'],
  ['--id', 'missing'], ['--id=missing', '--json'], ['--kind', 'bad'], ['--bogus'], ['--id'], ['--kind'], ['--id='],
];
