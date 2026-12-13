import React, { ReactNode, useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadows, spacing, typography } from '@/theme';
import { useTranslation } from '@/i18n';

const BAR_HEIGHT = 62;

/** Extra breathing room between the bar and the system home indicator. */
const BAR_BOTTOM_GAP = spacing.sm;

/** Vertical offsets that fake the bar's soft drop shadow inside the SVG. */
const SHADOW_LAYERS = [1, 2, 3, 4, 5, 6];

/** Extra canvas height so the fake shadow is not clipped at the bar's edge. */
const BAR_SHADOW_SPREAD = 8;

/** Rim of the bar: a hairline over near-white pages reads as no border at all. */
const BAR_STROKE_WIDTH = 1.5;

/** The stroke straddles the path, so the canvas grows to keep the rim visible. */
const RIM_INSET = BAR_STROKE_WIDTH / 2;

/**
 * Rounded bar outline with a concave notch scooped out of the top edge, so the
 * floating centre button sits in the dip. Values are in bar pixels.
 */
export function buildBarPath(width: number, height: number) {
  const radius = height / 2;
  const centerX = width / 2;
  const notchHalfWidth = Math.min(56, width * 0.17);
  const notchDepth = height * 0.66;

  const leftShoulderX = centerX - notchHalfWidth;
  const rightShoulderX = centerX + notchHalfWidth;

  return [
    `M ${radius} 0`,
    `H ${leftShoulderX}`,
    `C ${leftShoulderX + notchHalfWidth * 0.43} 0 ${
      centerX - notchHalfWidth * 0.39
    } ${notchDepth} ${centerX} ${notchDepth}`,
    `C ${centerX + notchHalfWidth * 0.39} ${notchDepth} ${
      rightShoulderX - notchHalfWidth * 0.43
    } 0 ${rightShoulderX} 0`,
    `H ${width - radius}`,
    `A ${radius} ${radius} 0 0 1 ${width} ${radius}`,
    `V ${height - radius}`,
    `A ${radius} ${radius} 0 0 1 ${width - radius} ${height}`,
    `H ${radius}`,
    `A ${radius} ${radius} 0 0 1 0 ${height - radius}`,
    `V ${radius}`,
    `A ${radius} ${radius} 0 0 1 ${radius} 0`,
    'Z',
  ].join(' ');
}

/** Plain capsule outline, used for the drop shadow so it cannot leak into the notch. */
export function buildCapsulePath(width: number, height: number) {
  const radius = height / 2;
  return [
    `M ${radius} 0`,
    `H ${width - radius}`,
    `A ${radius} ${radius} 0 0 1 ${width} ${radius}`,
    `V ${height - radius}`,
    `A ${radius} ${radius} 0 0 1 ${width - radius} ${height}`,
    `H ${radius}`,
    `A ${radius} ${radius} 0 0 1 0 ${height - radius}`,
    `V ${radius}`,
    `A ${radius} ${radius} 0 0 1 ${radius} 0`,
    'Z',
  ].join(' ');
}

/** Space covered by the floating bar, so scroll content can clear it. */
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return (
    BAR_HEIGHT +
    spacing.xl +
    Math.max(insets.bottom, spacing.sm) +
    BAR_BOTTOM_GAP
  );
}

interface TabBarRoute {
  key: string;
  name: string;
  params?: object;
}

interface TabBarOptions {
  title?: string;
  tabBarIcon?: (props: {
    focused: boolean;
    color: string;
    size: number;
  }) => ReactNode;
}

export interface FloatingTabBarProps {
  state: {
    index: number;
    routes: TabBarRoute[];
  };
  descriptors: Record<string, { options: TabBarOptions }>;
  navigation: {
    emit: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
    navigate: (name: string, params?: object) => void;
  };
  insets: { bottom: number };
}

const CENTER_ROUTE = 'explore';

export function FloatingTabBar({
  state,
  descriptors,
  navigation,
}: FloatingTabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const barPath = useMemo(() => buildBarPath(barWidth, BAR_HEIGHT), [barWidth]);
  // A notched shadow would smear grey into the gap under the button.
  const shadowPath = useMemo(
    () => buildCapsulePath(barWidth, BAR_HEIGHT),
    [barWidth],
  );
  const centerIndex = state.routes.findIndex(
    (route) => route.name === CENTER_ROUTE,
  );

  const handleBarLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    setBarWidth((current) => (current === nextWidth ? current : nextWidth));
  };

  const handlePress = (route: TabBarRoute, focused: boolean) => {
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (!focused && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  };

  const renderIcon = (
    options: TabBarOptions,
    focused: boolean,
    color: string,
    size: number,
  ) => options.tabBarIcon?.({ focused, color, size }) ?? null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          paddingBottom: Math.max(insets.bottom, spacing.sm) + BAR_BOTTOM_GAP,
        },
      ]}
    >
      <View style={styles.bar} onLayout={handleBarLayout}>
        {barWidth > 0 ? (
          <Svg
            width={barWidth + BAR_STROKE_WIDTH}
            height={BAR_HEIGHT + BAR_SHADOW_SPREAD + BAR_STROKE_WIDTH}
            style={styles.barCanvas}
            pointerEvents="none"
          >
            <G transform={`translate(${RIM_INSET}, ${RIM_INSET})`}>
              {SHADOW_LAYERS.map((dy) => (
                <Path
                  key={dy}
                  d={shadowPath}
                  fill={colors.text}
                  fillOpacity={0.012}
                  transform={`translate(0, ${dy})`}
                />
              ))}
              <Path
                d={barPath}
                fill={colors.surface}
                stroke={colors.borderStrong}
                strokeWidth={BAR_STROKE_WIDTH}
              />
            </G>
          </Svg>
        ) : (
          <View style={styles.barFallback} pointerEvents="none" />
        )}
        {state.routes.map((route, index) => {
          const options = descriptors[route.key]?.options ?? {};
          const focused = state.index === index;
          const isCenter = index === centerIndex;
          const label = options.title ?? route.name;
          const color = focused ? colors.primary : colors.textMuted;

          if (isCenter) {
            return <View key={route.key} style={styles.centerSlot} />;
          }

          return (
            <Pressable
              key={route.key}
              onPress={() => handlePress(route, focused)}
              hitSlop={4}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={({ pressed }) => [
                styles.item,
                pressed && styles.itemPressed,
              ]}
            >
              <View style={styles.iconWrap}>
                {renderIcon(options, focused, color, 22)}
              </View>
              <Text
                style={[styles.label, { color }]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {centerIndex >= 0 && (
        <View style={styles.centerLayer}>
          <Pressable
            onPress={() =>
              handlePress(
                state.routes[centerIndex],
                state.index === centerIndex,
              )
            }
            hitSlop={8}
            accessibilityRole="tab"
            accessibilityState={{ selected: state.index === centerIndex }}
            accessibilityLabel={
              descriptors[state.routes[centerIndex].key]?.options?.title ??
              t('tabs.insights')
            }
            style={({ pressed }) => [
              styles.centerButton,
              state.index === centerIndex && styles.centerButtonFocused,
              pressed && styles.centerButtonPressed,
            ]}
          >
            {renderIcon(
              descriptors[state.routes[centerIndex].key]?.options ?? {},
              true,
              colors.textInverse,
              24,
            )}{' '}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.xl,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: BAR_HEIGHT,
    paddingHorizontal: spacing.xl,
  },
  barFallback: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: colors.surface,
    borderWidth: BAR_STROKE_WIDTH,
    borderColor: colors.borderStrong,
  },
  barCanvas: {
    position: 'absolute',
    top: -RIM_INSET,
    left: -RIM_INSET,
  },
  item: {
    flex: 1,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  itemPressed: {
    opacity: 0.7,
  },
  iconWrap: {
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
  centerSlot: {
    flex: 1,
    height: 62,
  },
  centerLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 2,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  centerButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  centerButtonFocused: {
    backgroundColor: colors.primaryDark,
  },
  centerButtonPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.95,
  },
});
