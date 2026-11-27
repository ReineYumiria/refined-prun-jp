import { describe, expect, it } from 'vitest';
import { createXitCandidates, type XitCommandSource } from './candidates';

const registry: XitCommandSource[] = [
  { command: ['PROD', 'PRODUCTION'], description: 'Production', optionalParameters: 'Planet' },
  { command: ['HELP', 'ASSIST'], description: 'Help' },
  { command: 'CHAT', description: 'Chat', mandatoryParameters: 'Planet' },
];

describe('XIT autocomplete candidates', () => {
  it.each(['', ' ', 'X', 'XI', 'XITPROD', 'PROD', '生産'])(
    'does not supplement the official query %j',
    query => expect(createXitCandidates(registry, query)).toEqual([]),
  );

  it.each(['XIT', 'XIT ', ' xIt  '])('lists registered commands at %j', query => {
    const before = JSON.stringify(registry);
    expect(createXitCandidates(registry, query).map(x => x.candidate.cmd)).toEqual([
      'XIT CHAT',
      'XIT HELP',
      'XIT PROD',
    ]);
    expect(JSON.stringify(registry)).toBe(before);
  });

  it('matches aliases without adding a second row or translating the command', () => {
    const result = createXitCandidates(registry, 'xit aSs', x => `訳:${x}`);
    expect(result).toEqual([
      { candidate: { cmd: 'XIT HELP', parameters: [] }, text: 'XIT HELP | 訳:Help' },
    ]);
  });

  it.each(['XIT PROD ', 'XIT PROD Earth', 'XIT HELP AGT', 'XIT PROD_Earth', 'XIT UNKNOWN'])(
    'does not complete argument input or unknown commands: %j',
    query => expect(createXitCandidates(registry, query)).toEqual([]),
  );

  it('excludes hidden, development, helper, and external integration commands', () => {
    const excluded: XitCommandSource[] = [
      'DEV',
      'BURNACT',
      'REPAIRACT',
      'GOVBURNACT',
      'REFUELACT',
      'FIO',
      'COL',
    ].map(command => ({ command, description: command }));
    excluded.push({
      command: 'DISPATCHEXEC',
      description: 'Hidden',
      hidden: true,
    } as XitCommandSource);
    expect(createXitCandidates(excluded, 'XIT')).toEqual([]);
  });

  it('deduplicates canonical commands and ignores multiword aliases as insertion values', () => {
    const source = [
      { command: ['PLANNER', 'PLAN', 'PRUN PLANNER'], description: 'Planner' },
      { command: 'planner', description: 'Duplicate' },
    ];
    expect(createXitCandidates(source, 'XIT').map(x => x.candidate.cmd)).toEqual(['XIT PLANNER']);
    expect(createXitCandidates(source, 'XIT PRUN')).toEqual([]);
  });

  it('reads conditional registrations on every query', () => {
    const source = [...registry];
    expect(createXitCandidates(source, 'XIT SORT')).toEqual([]);
    source.push({ command: 'SORT', description: 'Sorting', mandatoryParameters: 'Inventory' });
    expect(createXitCandidates(source, 'XIT SORT')[0].candidate.cmd).toBe('XIT SORT');
  });

  it('shows translated parameter guidance without inserting it into the command', () => {
    const required = createXitCandidates(registry, 'XIT CHAT', x => `訳:${x}`)[0];
    expect(required.text).toBe('XIT CHAT | 訳:Planet | 訳:Chat');
    expect(required.candidate).toEqual({ cmd: 'XIT CHAT', parameters: [] });
    expect(createXitCandidates(registry, 'XIT PROD')[0].text).toBe(
      'XIT PROD | (Planet) | Production',
    );
  });

  it('returns only name and alias prefixes, falling back to sorted descriptions when names do not match', () => {
    const source = [
      { command: 'ALPHA', description: 'Production overview' },
      { command: 'PROQ', description: 'Queue' },
      { command: ['BETA', 'PROALIAS'], description: 'Alias' },
      { command: 'PROD', description: 'Production' },
      { command: 'GAMMA', description: 'Production report' },
    ];
    const rows = createXitCandidates(source, 'XIT pro');
    expect(rows.map(x => x.candidate.cmd)).toEqual(['XIT BETA', 'XIT PROD', 'XIT PROQ']);
    expect(createXitCandidates(source, 'XIT production').map(x => x.candidate.cmd)).toEqual([
      'XIT ALPHA',
      'XIT GAMMA',
      'XIT PROD',
    ]);
  });

  it('supports literal multiword description queries without treating them as regular expressions', () => {
    const rows = [{ command: 'REPORT', description: 'Production [daily] report' }];
    expect(createXitCandidates(rows, 'XIT production report')[0].candidate.cmd).toBe('XIT REPORT');
    expect(createXitCandidates(rows, 'XIT [daily]')[0].candidate.cmd).toBe('XIT REPORT');
    expect(createXitCandidates(rows, 'XIT missing report')).toEqual([]);
  });

  it('does not show description matches after a known command or alias enters argument mode', () => {
    const rows = [
      { command: ['CHAT', 'TALK'], description: 'Talk to a planet' },
      { command: 'OTHER', description: 'CHAT Planet' },
    ];
    expect(createXitCandidates(rows, 'XIT CHAT Planet')).toEqual([]);
    expect(createXitCandidates(rows, 'XIT TALK ')).toEqual([]);
  });

  it.each(['XIT SET', 'xit settings', 'XiT SeT'])(
    'returns only the exact canonical or alias match for %s',
    query => {
      const source = [
        { command: ['SET', 'SETTINGS'], description: 'Settings' },
        { command: 'SETUP', description: 'Set up' },
        { command: 'FINBS', description: 'Balance statement showing your assets and liabilities.' },
        { command: 'FINCH', description: 'Financial charts for equity and assets.' },
        { command: 'PLS', description: 'Per-planet settings for bases you own.' },
      ];
      expect(createXitCandidates(source, query).map(x => x.candidate.cmd)).toEqual(['XIT SET']);
    },
  );

  it('prioritizes an exact match over longer command names and aliases', () => {
    const source = [
      { command: 'HELP', description: 'Help' },
      { command: 'HELPER', description: 'Helper' },
      { command: ['OTHER', 'HELPME'], description: 'Help menu' },
    ];
    expect(createXitCandidates(source, 'XIT HELP').map(x => x.candidate.cmd)).toEqual(['XIT HELP']);
    expect(createXitCandidates(source, 'XIT HEL').map(x => x.candidate.cmd)).toEqual([
      'XIT HELP',
      'XIT HELPER',
      'XIT OTHER',
    ]);
  });

  it('does not evaluate bilingual description search when a name match exists', () => {
    const source = [
      { command: 'PROD', description: 'Production overview' },
      { command: 'OTHER', description: 'Production report' },
    ];
    const describe = (entry: XitCommandSource, locale?: string) => {
      if (locale !== undefined) {
        throw Error('Description search must not run');
      }
      return entry.description;
    };
    for (const query of ['XIT PROD', 'XIT PRO', 'XIT', 'XIT ']) {
      expect(createXitCandidates(source, query, x => x, describe).length).toBeGreaterThan(0);
    }
  });
});
