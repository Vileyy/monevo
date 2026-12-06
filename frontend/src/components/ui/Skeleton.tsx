import React, { useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, radius, shadows, spacing } from '@/theme';

export interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  color?: string;
  style?: ViewStyle;
}

export function Skeleton({
  width = '100%',
  height = 20,
  borderRadius = radius.sm,
  color = colors.border,
  style,
}: SkeletonProps) {
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.8, { duration: 800 }),
        withTiming(0.4, { duration: 800 }),
      ),
      -1,
      true,
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: color,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

export function TransactionSkeletonList({ count = 4 }: { count?: number }) {
  return (
    <View style={styles.listContainer}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.skeletonRow}>
          <Skeleton width={42} height={42} borderRadius={radius.full} />
          <View style={styles.skeletonTextCol}>
            <Skeleton width="60%" height={16} />
            <Skeleton width="35%" height={12} style={{ marginTop: 6 }} />
          </View>
          <Skeleton width={80} height={18} />
        </View>
      ))}
    </View>
  );
}

export function WalletSkeletonCard() {
  return (
    <View style={styles.walletCardSkeleton}>
      <Skeleton width="40%" height={14} />
      <Skeleton width="70%" height={26} style={{ marginTop: 12 }} />
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: 20,
        }}
      >
        <Skeleton width={80} height={12} />
        <Skeleton width={60} height={12} />
      </View>
    </View>
  );
}

export function StatCardSkeleton() {
  return (
    <View style={styles.statCardSkeleton}>
      <View style={styles.statHeaderRow}>
        <Skeleton width={26} height={26} borderRadius={radius.sm} />
        <Skeleton width={56} height={11} />
      </View>
      <Skeleton width="80%" height={20} style={{ marginTop: spacing.sm + 2 }} />
    </View>
  );
}

export function AnalyticsSkeleton() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.statsRow}>
        <StatCardSkeleton />
        <StatCardSkeleton />
      </View>

      <View style={styles.chartSkeleton}>
        <Skeleton
          width={168}
          height={168}
          borderRadius={radius.full}
          style={styles.chartCircle}
        />
        <View style={styles.legend}>
          {Array.from({ length: 3 }).map((_, idx) => (
            <View key={idx} style={styles.legendRow}>
              <Skeleton width={10} height={10} borderRadius={radius.full} />
              <Skeleton width="45%" height={12} />
              <Skeleton width={64} height={12} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export function BudgetHeroSkeleton() {
  const onDark = 'rgba(255, 255, 255, 0.18)';
  const onDarkStrong = 'rgba(255, 255, 255, 0.26)';

  return (
    <View
      style={styles.heroSkeleton}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.heroHeaderRow}>
        <View style={styles.heroHeaderText}>
          <Skeleton width={110} height={11} color={onDarkStrong} />
          <Skeleton
            width={150}
            height={28}
            color={onDark}
            style={{ marginTop: spacing.xs + 2 }}
          />
        </View>
        <Skeleton
          width={96}
          height={32}
          borderRadius={radius.full}
          color={onDark}
        />
      </View>

      <Skeleton
        height={10}
        borderRadius={radius.full}
        color={onDark}
        style={{ marginTop: spacing.lg }}
      />

      <View style={styles.heroStatsRow}>
        <View style={styles.heroStatCol}>
          <Skeleton width={56} height={10} color={onDarkStrong} />
          <Skeleton
            width={72}
            height={12}
            color={onDark}
            style={{ marginTop: spacing.xs + 2 }}
          />
        </View>
        <View style={styles.heroStatCol}>
          <Skeleton width={56} height={10} color={onDarkStrong} />
          <Skeleton
            width={72}
            height={12}
            color={onDark}
            style={{ marginTop: spacing.xs + 2 }}
          />
        </View>
      </View>
    </View>
  );
}

export function BudgetSkeletonList({
  count = 2,
}: {
  count?: number;
} = {}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.budgetCardSkeleton}>
          <View style={styles.budgetTopRow}>
            <Skeleton width={34} height={34} borderRadius={radius.md} />
            <View style={styles.budgetTextCol}>
              <Skeleton width="55%" height={16} />
              <Skeleton
                width="32%"
                height={11}
                style={{ marginTop: spacing.xs + 2 }}
              />
            </View>
          </View>

          <Skeleton
            height={8}
            borderRadius={radius.full}
            style={{ marginTop: spacing.md }}
          />

          <View style={styles.budgetMetaRow}>
            <Skeleton width={92} height={11} />
            <Skeleton width={64} height={11} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function BudgetsSkeleton() {
  return (
    <View>
      <BudgetHeroSkeleton />
      <BudgetSkeletonList count={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.border,
  },
  listContainer: {
    gap: 12,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  skeletonTextCol: {
    flex: 1,
    marginLeft: 12,
  },
  walletCardSkeleton: {
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 140,
  },
  statCardSkeleton: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.base,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  chartSkeleton: {
    backgroundColor: colors.surface,
    padding: spacing.base,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  chartCircle: {
    alignSelf: 'center',
  },
  legend: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroSkeleton: {
    backgroundColor: colors.surfaceDark,
    borderRadius: radius.xxl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.lg,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroHeaderText: {
    flex: 1,
  },
  heroStatsRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroStatCol: {
    flex: 1,
  },
  budgetCardSkeleton: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.base,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  budgetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  budgetTextCol: {
    flex: 1,
    marginLeft: spacing.md,
  },
  budgetMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
});
