/**
 * WorkersCorner - Skeleton Screen Components
 * Shimmer loading placeholders for all screen types
 * Sprint 6: Provides visual feedback during data loading
 */

import React, {useEffect, useRef} from 'react';
import {View, StyleSheet, Animated, ViewStyle} from 'react-native';
import {COLORS} from '@constants/colors';

// ============================
// Shimmer Animation Hook
// ============================

const useShimmer = (speed = 1500): Animated.Value => {
  const shimmerAnim = useRef(new Animated.Value(-1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: speed,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim, speed]);

  return shimmerAnim;
};

// ============================
// Base Skeleton Components
// ============================

interface SkeletonBaseProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const SkeletonBlock: React.FC<SkeletonBaseProps> = ({
  width = '100%',
  height = 12,
  borderRadius = 6,
  style,
}) => {
  const shimmerAnim = useShimmer();

  const translateX = shimmerAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: [-300, 300],
  });

  return (
    <View style={[styles.block, {width, height, borderRadius}, style]}>
      <Animated.View
        style={[
          styles.shimmer,
          {
            transform: [{translateX}],
          },
        ]}
      />
    </View>
  );
};

export const SkeletonCircle: React.FC<{
  size?: number;
  style?: ViewStyle;
}> = ({size = 40, style}) => {
  const shimmerAnim = useShimmer();

  const translateX = shimmerAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: [-200, 200],
  });

  return (
    <View style={[styles.circle, {width: size, height: size, borderRadius: size / 2}, style]}>
      <Animated.View
        style={[
          styles.shimmer,
          {
            transform: [{translateX}],
          },
        ]}
      />
    </View>
  );
};

// ============================
// List Item Skeletons
// ============================

export const SkeletonListItem: React.FC = React.memo(() => (
  <View style={styles.listItem}>
    <SkeletonCircle size={48} />
    <View style={styles.listContent}>
      <SkeletonBlock width="60%" height={16} borderRadius={8} />
      <View style={styles.spacer4} />
      <SkeletonBlock width="80%" height={12} borderRadius={6} />
      <View style={styles.spacer4} />
      <SkeletonBlock width="40%" height={12} borderRadius={6} />
    </View>
  </View>
));

export const SkeletonBookingItem: React.FC = React.memo(() => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <SkeletonBlock width="50%" height={16} borderRadius={8} />
      <SkeletonBlock width={60} height={24} borderRadius={12} />
    </View>
    <View style={styles.divider} />
    <View style={styles.cardRow}>
      <SkeletonCircle size={36} />
      <View style={styles.cardInfo}>
        <SkeletonBlock width="70%" height={14} borderRadius={7} />
        <View style={styles.spacer4} />
        <SkeletonBlock width="50%" height={12} borderRadius={6} />
      </View>
    </View>
    <View style={styles.spacer8} />
    <SkeletonBlock width="30%" height={14} borderRadius={7} />
    <View style={styles.spacer4} />
    <SkeletonBlock width="100%" height={8} borderRadius={4} />
  </View>
));

export const SkeletonServiceCard: React.FC = React.memo(() => (
  <View style={styles.serviceCard}>
    <SkeletonBlock width="100%" height={120} borderRadius={8} />
    <View style={styles.spacer8} />
    <SkeletonBlock width="80%" height={16} borderRadius={8} />
    <View style={styles.spacer4} />
    <View style={styles.cardRow}>
      <SkeletonBlock width="40%" height={14} borderRadius={7} />
      <SkeletonBlock width="30%" height={14} borderRadius={7} />
    </View>
    <View style={styles.spacer4} />
    <SkeletonBlock width="60%" height={12} borderRadius={6} />
  </View>
));

export const SkeletonMessageBubble: React.FC<{isSender?: boolean}> = React.memo(
  ({isSender = false}) => (
    <View style={[styles.messageBubble, isSender ? styles.senderBubble : styles.receiverBubble]}>
      <SkeletonBlock
        width={isSender ? '70%' : '80%'}
        height={12}
        borderRadius={6}
      />
      <View style={styles.spacer4} />
      <SkeletonBlock
        width={isSender ? '50%' : '60%'}
        height={10}
        borderRadius={5}
      />
    </View>
  ),
);

export const SkeletonChatItem: React.FC = React.memo(() => (
  <View style={styles.chatItem}>
    <SkeletonCircle size={52} />
    <View style={styles.chatContent}>
      <View style={styles.chatHeader}>
        <SkeletonBlock width="50%" height={16} borderRadius={8} />
        <SkeletonBlock width={40} height={12} borderRadius={6} />
      </View>
      <View style={styles.spacer4} />
      <SkeletonBlock width="80%" height={13} borderRadius={6} />
    </View>
  </View>
));

// ============================
// Screen Skeleton Layouts
// ============================

export const SkeletonHomeScreen: React.FC = React.memo(() => (
  <View style={styles.screen}>
    {/* Header */}
    <View style={styles.headerRow}>
      <View>
        <SkeletonBlock width={120} height={14} borderRadius={7} />
        <View style={styles.spacer4} />
        <SkeletonBlock width={180} height={20} borderRadius={10} />
      </View>
      <SkeletonCircle size={40} />
    </View>
    <View style={styles.spacer16} />
    {/* Search bar */}
    <SkeletonBlock width="100%" height={48} borderRadius={24} />
    <View style={styles.spacer16} />
    {/* Category pills */}
    <View style={styles.pillsRow}>
      {[...Array(5)].map((_, i) => (
        <SkeletonBlock key={i} width={80} height={36} borderRadius={18} />
      ))}
    </View>
    <View style={styles.spacer16} />
    {/* Featured section */}
    <SkeletonBlock width="60%" height={20} borderRadius={10} />
    <View style={styles.spacer8} />
    <View style={styles.cardsRow}>
      {[...Array(2)].map((_, i) => (
        <View key={i} style={styles.cardHalf}>
          <SkeletonServiceCard />
        </View>
      ))}
    </View>
    <View style={styles.spacer16} />
    {/* Near you section */}
    <SkeletonBlock width="50%" height={20} borderRadius={10} />
    <View style={styles.spacer8} />
    <SkeletonListItem />
    <SkeletonListItem />
    <SkeletonListItem />
  </View>
));

export const SkeletonSearchScreen: React.FC = React.memo(() => (
  <View style={styles.screen}>
    <SkeletonBlock width="100%" height={48} borderRadius={24} />
    <View style={styles.spacer8} />
    <View style={styles.filterRow}>
      {[...Array(4)].map((_, i) => (
        <SkeletonBlock key={i} width={70} height={32} borderRadius={16} />
      ))}
    </View>
    <View style={styles.spacer8} />
    <SkeletonBlock width="100%" height={200} borderRadius={12} />
    <View style={styles.spacer16} />
    {[...Array(5)].map((_, i) => (
      <SkeletonServiceCard key={i} />
    ))}
  </View>
));

export const SkeletonBookingsScreen: React.FC = React.memo(() => (
  <View style={styles.screen}>
    <SkeletonBlock width="50%" height={24} borderRadius={12} />
    <View style={styles.spacer16} />
    <View style={styles.tabsRow}>
      {[...Array(4)].map((_, i) => (
        <SkeletonBlock key={i} width="22%" height={36} borderRadius={18} />
      ))}
    </View>
    <View style={styles.spacer16} />
    {[...Array(4)].map((_, i) => (
      <SkeletonBookingItem key={i} />
    ))}
  </View>
));

export const SkeletonChatScreen: React.FC = React.memo(() => (
  <View style={styles.screen}>
    {/* Chat header */}
    <View style={styles.chatHeader}>
      <SkeletonCircle size={40} />
      <View style={styles.chatTitle}>
        <SkeletonBlock width={140} height={16} borderRadius={8} />
        <View style={styles.spacer4} />
        <SkeletonBlock width={80} height={12} borderRadius={6} />
      </View>
    </View>
    <View style={styles.divider} />
    {/* Messages */}
    <View style={styles.messagesContainer}>
      <SkeletonMessageBubble />
      <SkeletonMessageBubble isSender />
      <SkeletonMessageBubble />
      <SkeletonMessageBubble />
      <SkeletonMessageBubble isSender />
    </View>
    {/* Input */}
    <View style={styles.inputRow}>
      <SkeletonBlock width="85%" height={44} borderRadius={22} />
      <SkeletonCircle size={44} />
    </View>
  </View>
));

export const SkeletonChatListScreen: React.FC = React.memo(() => (
  <View style={styles.screen}>
    <SkeletonBlock width="50%" height={24} borderRadius={12} />
    <View style={styles.spacer16} />
    {[...Array(6)].map((_, i) => (
      <SkeletonChatItem key={i} />
    ))}
  </View>
));

export const SkeletonProfileScreen: React.FC = React.memo(() => (
  <View style={styles.screen}>
    <View style={styles.profileHeader}>
      <SkeletonCircle size={80} />
      <View style={styles.spacer8} />
      <SkeletonBlock width={160} height={20} borderRadius={10} />
      <View style={styles.spacer4} />
      <SkeletonBlock width={120} height={14} borderRadius={7} />
    </View>
    <View style={styles.spacer16} />
    <View style={styles.statsRow}>
      {[...Array(3)].map((_, i) => (
        <View key={i} style={styles.statBox}>
          <SkeletonBlock width={40} height={24} borderRadius={12} />
          <View style={styles.spacer4} />
          <SkeletonBlock width={60} height={12} borderRadius={6} />
        </View>
      ))}
    </View>
    <View style={styles.spacer16} />
    {[...Array(5)].map((_, i) => (
      <View key={i}>
        <SkeletonBlock width="100%" height={56} borderRadius={8} />
        <View style={styles.spacer8} />
      </View>
    ))}
  </View>
));

export const SkeletonServiceDetailScreen: React.FC = React.memo(() => (
  <View style={styles.screen}>
    <SkeletonBlock width="100%" height={240} borderRadius={12} />
    <View style={styles.spacer16} />
    <SkeletonBlock width="70%" height={22} borderRadius={11} />
    <View style={styles.spacer8} />
    <View style={styles.cardRow}>
      <SkeletonBlock width="30%" height={16} borderRadius={8} />
      <SkeletonBlock width="25%" height={16} borderRadius={8} />
    </View>
    <View style={styles.spacer16} />
    <SkeletonBlock width="100%" height={100} borderRadius={8} />
    <View style={styles.spacer16} />
    <SkeletonBlock width="50%" height={18} borderRadius={9} />
    <View style={styles.spacer8} />
    {[...Array(3)].map((_, i) => (
      <SkeletonListItem key={i} />
    ))}
  </View>
));

// ============================
// Generic Skeleton List
// ============================

export const SkeletonList: React.FC<{
  count?: number;
  type?: 'list' | 'card' | 'booking' | 'chat';
}> = React.memo(({count = 5, type = 'list'}) => {
  const renderItem = () => {
    switch (type) {
      case 'card':
        return <SkeletonServiceCard />;
      case 'booking':
        return <SkeletonBookingItem />;
      case 'chat':
        return <SkeletonChatItem />;
      default:
        return <SkeletonListItem />;
    }
  };

  return (
    <View>
      {[...Array(count)].map((_, i) => (
        <View key={i}>{renderItem()}</View>
      ))}
    </View>
  );
});

// ============================
// Styles
// ============================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
    backgroundColor: COLORS.background,
  },
  block: {
    backgroundColor: COLORS.skeleton,
    overflow: 'hidden',
  },
  circle: {
    backgroundColor: COLORS.skeleton,
    overflow: 'hidden',
  },
  shimmer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.shimmer,
    opacity: 0.3,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  listContent: {
    flex: 1,
    marginLeft: 12,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  serviceCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    marginVertical: 4,
  },
  senderBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primaryLight,
    borderBottomRightRadius: 4,
  },
  receiverBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderBottomLeftRadius: 4,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  chatContent: {
    flex: 1,
    marginLeft: 12,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cardHalf: {
    flex: 1,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
  },
  statBox: {
    alignItems: 'center',
  },
  messagesContainer: {
    flex: 1,
    paddingVertical: 8,
  },
  chatTitle: {
    flex: 1,
    marginLeft: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spacer4: {height: 4},
  spacer8: {height: 8},
  spacer16: {height: 16},
});

export default SkeletonBlock;
