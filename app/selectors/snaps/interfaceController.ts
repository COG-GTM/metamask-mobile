import { createDeepEqualSelector } from '../util';
import { RootState } from '../../reducers';

/**
 * Get the Snap interfaces from the redux state.
 *
 * @param state - Redux state object.
 * @returns the Snap interfaces.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getInterfaces = (state: RootState) =>
  state?.engine?.backgroundState?.SnapInterfaceController.interfaces;

/**
 * Get a memoized version of the Snap interfaces.
 */
export const getMemoizedInterfaces = createDeepEqualSelector(
  getInterfaces,
  (interfaces) => interfaces,
);

/**
 * Input selector returning the raw Snap interface with a given ID.
 *
 * @param state - Redux state object.
 * @param interfaceId - ID of a Snap interface.
 * @returns the Snap interface, without memoization.
 */
const selectInterfaceById = (state: RootState, interfaceId: string) =>
  getInterfaces(state)[interfaceId];

/**
 * Get a Snap Interface with a given ID.
 *
 * Deep-compares only the selected interface, so the returned reference stays
 * stable while its content is unchanged, even when other interfaces change.
 */
export const getInterface = createDeepEqualSelector(
  selectInterfaceById,
  (snapInterface) => snapInterface,
);

/**
 * Get a memoized version of a Snap interface with a given ID
 */
export const getMemoizedInterface = getInterface;
