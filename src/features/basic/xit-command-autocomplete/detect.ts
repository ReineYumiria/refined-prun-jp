// React Fiber and PanelSelector are private APIs; incompatible structures must stay unmodified.
interface Fiber {
  stateNode?: Record<string, unknown>;
  memoizedProps?: Record<string, unknown>;
  return?: Fiber;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

export function findCandidateTarget(input: HTMLInputElement): object | undefined {
  try {
    if (
      input.tagName !== 'INPUT' ||
      !input.form ||
      input.getAttribute('aria-autocomplete') !== 'list' ||
      !input.getAttribute('aria-controls') ||
      !input.closest('[role="combobox"]')
    ) {
      return;
    }
    const key = Object.getOwnPropertyNames(input).find(x => x.startsWith('__reactFiber$'));
    if (!key) {
      return;
    }
    const start = Object.getOwnPropertyDescriptor(input, key)?.value as Fiber | undefined;
    if (!start || start.stateNode !== (input as unknown)) {
      return;
    }
    const seen = new Set<Fiber>();
    let autosuggest: Record<string, unknown> | undefined;
    for (let fiber: Fiber | undefined = start; fiber; fiber = fiber.return) {
      // The bound is a failure limit, not a fixed component depth.
      if (seen.has(fiber) || seen.size >= 128) {
        return;
      }
      seen.add(fiber);
      const props = fiber.memoizedProps;
      if (
        props &&
        Array.isArray(props.suggestions) &&
        typeof props.getSuggestionValue === 'function' &&
        typeof props.renderSuggestion === 'function' &&
        typeof props.onSuggestionsFetchRequested === 'function' &&
        record(props.inputProps)
      ) {
        autosuggest = props;
      }
      const target = fiber.stateNode;
      if (!target || !autosuggest) {
        continue;
      }
      const state = target.state;
      const panelProps = target.props;
      if (
        !record(state) ||
        !Array.isArray(state.suggestions) ||
        (state.cmd !== undefined && state.cmd !== null && typeof state.cmd !== 'string') ||
        !record(panelProps) ||
        typeof panelProps.onCmdChange !== 'function' ||
        !record(panelProps.intl) ||
        typeof panelProps.intl.formatMessage !== 'function'
      ) {
        continue;
      }
      const methods = [
        '_getSuggestions',
        '_renderSuggestion',
        '_handleChange',
        '_onSubmit',
        '_onSuggestionsFetchRequested',
        '_onSuggestionsClearRequested',
      ];
      if (
        methods.every(x => typeof target[x] === 'function') &&
        autosuggest.renderSuggestion === target._renderSuggestion &&
        autosuggest.onSuggestionsFetchRequested === target._onSuggestionsFetchRequested &&
        (autosuggest.inputProps as Record<string, unknown>).onChange === target._handleChange
      ) {
        return target;
      }
    }
  } catch {
    // Unsupported or inaccessible internals leave the official UI untouched.
  }
  return undefined;
}
