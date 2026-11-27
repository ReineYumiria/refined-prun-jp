export interface XitCommandSource {
  command: string | string[];
  description: string;
  descriptionKey?: string;
  hidden?: boolean;
  mandatoryParameters?: string;
  optionalParameters?: string;
}

export interface XitCandidate {
  cmd: string;
  parameters: never[];
}

export interface CandidateEntry {
  candidate: XitCandidate;
  text: string;
}

const excluded = new Set(['DEV', 'BURNACT', 'REPAIRACT', 'GOVBURNACT', 'REFUELACT', 'FIO', 'COL']);

export function createXitCandidates(
  registry: readonly XitCommandSource[],
  input: string,
  translate: (text: string) => string = x => x,
  describe: (source: XitCommandSource, locale?: string) => string = x => translate(x.description),
): CandidateEntry[] {
  const match = /^\s*XIT(?:\s+(.*))?$/i.exec(input);
  if (!match) {
    return [];
  }
  const query = match[1] ?? '';
  // After an existing command or alias, spaces belong to its arguments, not search.
  if (/\s/.test(query)) {
    const first = query.split(/\s+/)[0].toUpperCase();
    if (
      registry.some(x =>
        (Array.isArray(x.command) ? x.command : [x.command]).some(
          command => command.toUpperCase() === first,
        ),
      )
    ) {
      return [];
    }
  }
  const prefix = query.trim().toUpperCase();
  const keywords = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  const available: {
    descriptor: XitCommandSource;
    canonical: string;
    aliases: string[];
  }[] = [];
  for (const descriptor of registry) {
    const aliases = (
      Array.isArray(descriptor.command) ? descriptor.command : [descriptor.command]
    ).map(x => x.toUpperCase());
    const canonical = aliases[0];
    if (
      descriptor.hidden ||
      !canonical ||
      /\s/.test(canonical) ||
      aliases.some(x => excluded.has(x)) ||
      seen.has(canonical)
    ) {
      continue;
    }
    seen.add(canonical);
    available.push({ descriptor, canonical, aliases: aliases.filter(x => !/\s/.test(x)) });
  }
  const exact = available.filter(x => prefix !== '' && x.aliases.includes(prefix));
  const names = available.filter(x => x.aliases.some(alias => alias.startsWith(prefix)));
  const nameMatches = exact.length > 0 ? exact : names;
  // Description search is a fallback, not an extra group appended to name matches.
  const selected =
    nameMatches.length > 0
      ? nameMatches
      : available.filter(({ descriptor }) => {
          const searchable = [
            descriptor.description,
            describe(descriptor, 'ja'),
            describe(descriptor, 'en'),
          ]
            .join(' ')
            .toLowerCase();
          return keywords.every(x => searchable.includes(x));
        });
  return selected
    .map(({ descriptor, canonical }) => {
      const required = descriptor.mandatoryParameters;
      const optional = descriptor.optionalParameters;
      const parameters = [required && translate(required), optional && `(${translate(optional)})`]
        .filter(Boolean)
        .join(', ');
      const cmd = `XIT ${canonical}`;
      return {
        candidate: { cmd, parameters: [] },
        text: [cmd, parameters, describe(descriptor)].filter(Boolean).join(' | '),
      };
    })
    .sort((a, b) => a.candidate.cmd.localeCompare(b.candidate.cmd, 'en'));
}
