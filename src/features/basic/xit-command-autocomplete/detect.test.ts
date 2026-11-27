import { describe, expect, it, vi } from 'vitest';
import { findCandidateTarget } from './detect';

function fixture() {
  const target = {
    _getSuggestions: vi.fn(),
    _renderSuggestion: vi.fn(),
    _handleChange: vi.fn(),
    _onSubmit: vi.fn(),
    _onSuggestionsFetchRequested: vi.fn(),
    _onSuggestionsClearRequested: vi.fn(),
    state: { cmd: '', suggestions: [] },
    props: { onCmdChange: vi.fn(), intl: { formatMessage: vi.fn() } },
  };
  const panel = { stateNode: target };
  const autosuggest = {
    memoizedProps: {
      suggestions: [],
      getSuggestionValue: vi.fn(),
      renderSuggestion: target._renderSuggestion,
      onSuggestionsFetchRequested: target._onSuggestionsFetchRequested,
      inputProps: { onChange: target._handleChange },
    },
    return: panel,
  };
  const input = {
    tagName: 'INPUT',
    form: {},
    getAttribute: (key: string) => ({ 'aria-autocomplete': 'list', 'aria-controls': 'popup' })[key],
    closest: () => ({}),
    __reactFiber$example: {} as object,
  };
  const fiber = { stateNode: input, return: autosuggest };
  input.__reactFiber$example = fiber;
  return { target, panel, autosuggest, input, fiber };
}
const asInput = (input: object) => input as HTMLInputElement;

describe('structural PanelSelector detection', () => {
  it('identifies the observed shape without relying on component names', () => {
    const f = fixture();
    expect(findCandidateTarget(asInput(f.input))).toBe(f.target);
  });

  it('allows changing fiber depths', () => {
    const f = fixture();
    let parent: object = f.autosuggest;
    for (let i = 0; i < 15; i++) {
      parent = { return: parent };
    }
    Object.assign(f.fiber, { return: parent });
    expect(findCandidateTarget(asInput(f.input))).toBe(f.target);
  });

  it('accepts an initially empty nullable command but rejects non-text command state', () => {
    const f = fixture();
    Object.assign(f.target.state, { cmd: null });
    expect(findCandidateTarget(asInput(f.input))).toBe(f.target);
    Object.assign(f.target.state, { cmd: 42 });
    expect(findCandidateTarget(asInput(f.input))).toBeUndefined();
  });

  it.each(['form', 'combobox', 'autocomplete', 'controls', 'fiber', 'identity'])(
    'rejects a missing DOM or fiber condition: %s',
    condition => {
      const f = fixture();
      if (condition === 'form') {
        Object.assign(f.input, { form: null });
      }
      if (condition === 'combobox') {
        Object.assign(f.input, { closest: () => null });
      }
      if (condition === 'autocomplete') {
        Object.assign(f.input, { getAttribute: () => 'none' });
      }
      if (condition === 'controls') {
        Object.assign(f.input, { getAttribute: () => null });
      }
      if (condition === 'fiber') {
        Object.assign(f.input, { __reactFiber$example: undefined });
      }
      if (condition === 'identity') {
        Object.assign(f.fiber, { stateNode: {} });
      }
      expect(findCandidateTarget(asInput(f.input))).toBeUndefined();
    },
  );

  it('requires matching Autosuggest callback references', () => {
    const f = fixture();
    f.autosuggest.memoizedProps.renderSuggestion = vi.fn();
    expect(findCandidateTarget(asInput(f.input))).toBeUndefined();
  });

  it('rejects an unrelated component with similar method names', () => {
    const f = fixture();
    Object.assign(f.target.props, { intl: null });
    expect(findCandidateTarget(asInput(f.input))).toBeUndefined();
  });

  it('rejects a cyclic or excessively deep tree', () => {
    const f = fixture();
    Object.assign(f.fiber, { return: f.fiber });
    expect(findCandidateTarget(asInput(f.input))).toBeUndefined();
    let parent: object = f.autosuggest;
    for (let i = 0; i < 130; i++) {
      parent = { return: parent };
    }
    Object.assign(f.fiber, { return: parent });
    expect(findCandidateTarget(asInput(f.input))).toBeUndefined();
  });

  it('does not propagate exceptions from inaccessible internals', () => {
    const f = fixture();
    Object.defineProperty(f.fiber, 'return', {
      get() {
        throw Error('Unavailable');
      },
    });
    expect(findCandidateTarget(asInput(f.input))).toBeUndefined();
  });
});
