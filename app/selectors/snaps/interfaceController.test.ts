import { cloneDeep, isEqual } from 'lodash';
import { RootState } from '../../reducers';
import {
  getInterface,
  getMemoizedInterface,
  getMemoizedInterfaces,
} from './interfaceController';

jest.mock('lodash', () => {
  const actual = jest.requireActual('lodash');
  return { ...actual, isEqual: jest.fn(actual.isEqual) };
});

const isEqualMock = isEqual as jest.MockedFunction<typeof isEqual>;

const buildContent = (label: string) => ({
  type: 'Container',
  props: {
    children: [
      { type: 'Heading', props: { children: label }, key: null },
      { type: 'Text', props: { children: `${label} body` }, key: null },
    ],
  },
  key: null,
});

const buildInterface = (id: string, label = id) => ({
  snapId: 'npm:@metamask/test-snap',
  content: buildContent(label),
  state: { input: label },
  context: null,
  contentType: undefined,
});

const buildState = (interfaces: Record<string, unknown>) =>
  ({
    engine: {
      backgroundState: {
        SnapInterfaceController: { interfaces },
      },
    },
  } as unknown as RootState);

describe('Snap interface selectors', () => {
  beforeEach(() => {
    getInterface.memoizedResultFunc.clearCache();
    getInterface.resetRecomputations();
    getMemoizedInterfaces.memoizedResultFunc.clearCache();
    isEqualMock.mockClear();
  });

  it('returns the interface with the given id', () => {
    const state = buildState({
      a: buildInterface('a'),
      b: buildInterface('b'),
    });

    expect(getInterface(state, 'a')).toStrictEqual(buildInterface('a'));
    expect(getInterface(state, 'b')).toStrictEqual(buildInterface('b'));
    expect(getInterface(state, 'missing')).toBeUndefined();
  });

  it('exposes getMemoizedInterface as the same selector as getInterface', () => {
    expect(getMemoizedInterface).toBe(getInterface);
  });

  it('keeps the same reference when the interface is replaced by a deep-equal copy', () => {
    const first = buildState({ a: buildInterface('a') });
    const result = getInterface(first, 'a');

    const second = buildState(cloneDeep({ a: buildInterface('a') }));
    expect(getInterface(second, 'a')).toBe(result);
  });

  it('keeps the same reference when only another interface changes', () => {
    const a = buildInterface('a');
    const result = getInterface(buildState({ a, b: buildInterface('b') }), 'a');

    const next = buildState({
      a: cloneDeep(a),
      b: buildInterface('b', 'b updated'),
    });
    expect(getInterface(next, 'a')).toBe(result);
  });

  it('returns the new interface when its content changes', () => {
    getInterface(buildState({ a: buildInterface('a') }), 'a');

    const updated = buildInterface('a', 'a updated');
    expect(getInterface(buildState({ a: updated }), 'a')).toBe(updated);
    expect(getInterface.recomputations()).toBe(2);
  });

  it('deep-compares only the selected interface, not the whole interfaces map', () => {
    const a = buildInterface('a');
    getInterface(buildState({ a, b: buildInterface('b') }), 'a');
    isEqualMock.mockClear();

    getInterface(
      buildState({ a: cloneDeep(a), b: buildInterface('b', 'b updated') }),
      'a',
    );

    const comparedValues = isEqualMock.mock.calls.flat();
    expect(comparedValues).not.toContainEqual(
      expect.objectContaining({ b: expect.anything() }),
    );
    expect(isEqualMock).toHaveBeenCalledTimes(1);
  });
});
