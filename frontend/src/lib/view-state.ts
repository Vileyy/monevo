export type ContentState = 'loading' | 'empty' | 'ready';

export interface ContentStateInput {
  /** True once the screen has completed at least one load attempt. */
  hasLoaded: boolean;
  /** Store-level loading flag. */
  isLoading: boolean;
  /** Number of items currently rendered by the screen. */
  itemCount: number;
}

/**
 * Decides what a screen should render: a skeleton, an empty state, or content.
 *
 * Skeletons are only shown before the first load cycle or while a load runs with
 * nothing to display yet. A background refresh with existing data keeps showing
 * the data, so lists never blink back to skeletons.
 */
export function resolveContentState({
  hasLoaded,
  isLoading,
  itemCount,
}: ContentStateInput): ContentState {
  if (!hasLoaded || (isLoading && itemCount === 0)) {
    return 'loading';
  }

  if (itemCount === 0) {
    return 'empty';
  }

  return 'ready';
}
