import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import {
  FloatingTabBar,
  buildBarPath,
  buildCapsulePath,
} from '@/components/FloatingTabBar';
import { colors } from '@/theme';

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  G: 'G',
  Path: 'Path',
}));

const routes = [
  { key: 'home', name: 'index' },
  { key: 'explore', name: 'explore' },
  { key: 'wallets', name: 'wallets' },
];

const descriptors = {
  home: { options: { title: 'Home' } },
  explore: { options: { title: 'History' } },
  wallets: { options: { title: 'Wallets' } },
};

const navigation = {
  emit: () => ({ defaultPrevented: false }),
  navigate: jest.fn(),
};

let tree: ReactTestRenderer | null = null;

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
});

function render() {
  act(() => {
    tree = create(
      <FloatingTabBar
        state={{ index: 0, routes }}
        descriptors={descriptors}
        navigation={navigation}
        insets={{ bottom: 0 }}
      />,
    );
  });
  const rendered = tree as ReactTestRenderer;

  // The bar paints only after it knows its width.
  const bar = rendered.root.findAll(
    (node) => typeof node.props.onLayout === 'function',
  )[0];
  act(() => {
    bar.props.onLayout({ nativeEvent: { layout: { width: 360 } } });
  });

  return rendered;
}

function surfacePath(rendered: ReactTestRenderer) {
  const path = rendered.root
    .findAllByType('Path' as unknown as React.ElementType)
    .find((node) => node.props.fill === colors.surface);
  if (!path) throw new Error('bar rim was not drawn');
  return path;
}

function canvas(rendered: ReactTestRenderer) {
  return rendered.root.findAllByType('Svg' as unknown as React.ElementType)[0];
}

describe('FloatingTabBar rim', () => {
  it('uses the strong border token so the capsule reads against the page', () => {
    expect(surfacePath(render()).props.stroke).toBe(colors.borderStrong);
  });

  it('draws a visible width instead of a hairline', () => {
    expect(surfacePath(render()).props.strokeWidth).toBeGreaterThan(1);
  });

  it('keeps the whole stroke on the canvas instead of clipping half of it', () => {
    const rendered = render();
    const strokeWidth = surfacePath(rendered).props.strokeWidth as number;

    expect(canvas(rendered).props.width).toBeGreaterThan(360);
    expect(canvas(rendered).props.height).toBeGreaterThan(62 + strokeWidth / 2);
  });
});

describe('FloatingTabBar notch', () => {
  it('keeps the original wide dip under the centre button', () => {
    const path = buildBarPath(360, 62);

    // Shoulders at +/-56 and a single dip to 0.66 * height in the middle.
    expect(path).toContain('H 124');
    expect(path).toContain('236 0');
    expect(path).toContain('180 40.92');
    expect(path.match(/ C /g)).toHaveLength(2);
  });

  it('casts the shadow from a plain capsule, never from the notch', () => {
    const rendered = render();
    const shadows = rendered.root
      .findAllByType('Path' as unknown as React.ElementType)
      .filter((node) => node.props.fillOpacity === 0.012);

    expect(shadows.length).toBeGreaterThan(0);
    for (const shadow of shadows) {
      expect(shadow.props.d).toBe(buildCapsulePath(360, 62));
    }
  });
});
