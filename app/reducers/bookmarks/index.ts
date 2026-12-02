/* eslint-disable @typescript-eslint/default-param-last */
import {
  BookmarksActionType,
  type Bookmark,
  type BookmarksAction,
} from '../../actions/bookmarks';

export type BookmarksState = Bookmark[];

const bookmarksReducer = (
  state: BookmarksState = [],
  action: BookmarksAction,
): BookmarksState => {
  switch (action.type) {
    case BookmarksActionType.ADD_BOOKMARK:
      return [...state, action.bookmark];
    case BookmarksActionType.REMOVE_BOOKMARK:
      return state.filter((item) => item.url !== action.bookmark.url);
    default:
      return state;
  }
};
export default bookmarksReducer;
