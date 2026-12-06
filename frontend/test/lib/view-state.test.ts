import { resolveContentState } from '@/lib/view-state';

describe('resolveContentState', () => {
  it('shows a skeleton before the first load finishes', () => {
    expect(
      resolveContentState({
        hasLoaded: false,
        isLoading: false,
        itemCount: 0,
      }),
    ).toBe('loading');
  });

  it('keeps the skeleton while a first load is running', () => {
    expect(
      resolveContentState({
        hasLoaded: false,
        isLoading: true,
        itemCount: 0,
      }),
    ).toBe('loading');
  });

  it('shows the empty state once a load finishes with no items', () => {
    expect(
      resolveContentState({
        hasLoaded: true,
        isLoading: false,
        itemCount: 0,
      }),
    ).toBe('empty');
  });

  it('shows the empty state on a failed load instead of looping the skeleton', () => {
    expect(
      resolveContentState({
        hasLoaded: true,
        isLoading: false,
        itemCount: 0,
      }),
    ).toBe('empty');
  });

  it('renders content when items already exist', () => {
    expect(
      resolveContentState({
        hasLoaded: true,
        isLoading: false,
        itemCount: 4,
      }),
    ).toBe('ready');
  });

  it('keeps existing content during a background refresh', () => {
    expect(
      resolveContentState({
        hasLoaded: true,
        isLoading: true,
        itemCount: 4,
      }),
    ).toBe('ready');
  });

  it('shows a skeleton when a reload starts from an empty list', () => {
    expect(
      resolveContentState({
        hasLoaded: true,
        isLoading: true,
        itemCount: 0,
      }),
    ).toBe('loading');
  });
});
