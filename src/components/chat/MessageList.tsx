/**
 * WorkersCorner - MessageList Component
 * FlashList-based message list with date separators,
 * auto-scroll, typing indicator, and pagination support
 */

import React, {useRef, useCallback, useEffect, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewToken,
} from 'react-native';
import {FlashList, ListRenderItem} from '@shopify/flash-list';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {Message} from '@types';
import MessageBubble from './MessageBubble';

// ============================
// Types
// ============================
interface MessageListProps {
  messages: Message[];
  currentUserId: string;
  isTyping?: boolean;
  typingUserName?: string;
  isLoadingMore?: boolean;
  hasMoreMessages?: boolean;
  onLoadMore?: () => void;
  onMessageLongPress?: (message: Message) => void;
  onScrollStart?: () => void;
  onScrollEnd?: () => void;
}

type ListItem =
  | {type: 'message'; data: Message}
  | {type: 'dateSeparator'; date: string; label: string}
  | {type: 'typing'};

// ============================
// Date Separator Component
// ============================
const DateSeparator: React.FC<{label: string}> = ({label}) => {
  const colors = Colors.light;
  return (
    <View style={styles.dateSeparatorContainer}>
      <View
        style={[
          styles.dateSeparatorLine,
          {backgroundColor: colors.border},
        ]}
      />
      <View
        style={[
          styles.dateSeparatorBadge,
          {backgroundColor: colors.gray100},
        ]}>
        <Text
          style={[
            styles.dateSeparatorText,
            {color: colors.textSecondary},
          ]}>
          {label}
        </Text>
      </View>
      <View
        style={[
          styles.dateSeparatorLine,
          {backgroundColor: colors.border},
        ]}
      />
    </View>
  );
};

// ============================
// Typing Indicator Component
// ============================
const TypingIndicator: React.FC<{userName?: string}> = ({userName}) => {
  const colors = Colors.light;
  const dot1 = useRef(new AnimatedValue(0)).current;
  const dot2 = useRef(new AnimatedValue(0)).current;
  const dot3 = useRef(new AnimatedValue(0)).current;

  useEffect(() => {
    const animateDot = (
      dot: Animated.Value,
      delay: number,
    ): Animated.CompositeAnimation => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      );
    };

    const anim1 = animateDot(dot1, 0);
    const anim2 = animateDot(dot2, 150);
    const anim3 = animateDot(dot3, 300);

    anim1.start();
    anim2.start();
    anim3.start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, [dot1, dot2, dot3]);

  const getDotStyle = (anim: Animated.Value) => ({
    opacity: anim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 1],
    }),
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -4],
        }),
      },
    ],
  });

  return (
    <View style={[styles.typingContainer, {backgroundColor: colors.gray100}]}>
      <Animated.View
        style={[styles.typingDot, {backgroundColor: colors.textSecondary}, getDotStyle(dot1)]}
      />
      <Animated.View
        style={[styles.typingDot, {backgroundColor: colors.textSecondary}, getDotStyle(dot2)]}
      />
      <Animated.View
        style={[styles.typingDot, {backgroundColor: colors.textSecondary}, getDotStyle(dot3)]}
      />
    </View>
  );
};

// Workaround for Animated namespace
const AnimatedValue = Animated.Value;

// ============================
// Main Component
// ============================
const MessageList: React.FC<MessageListProps> = ({
  messages,
  currentUserId,
  isTyping = false,
  typingUserName,
  isLoadingMore = false,
  hasMoreMessages = false,
  onLoadMore,
  onMessageLongPress,
  onScrollStart,
  onScrollEnd,
}) => {
  const listRef = useRef<FlashList<ListItem>>(null);
  const colors = Colors.light;
  const isScrolledToBottom = useRef(true);

  // Group messages by date and create list items
  const listItems: ListItem[] = useMemo(() => {
    const items: ListItem[] = [];
    let lastDate: string | null = null;

    messages.forEach(message => {
      const msgDate = new Date(message.timestamp);
      const dateKey = msgDate.toDateString();

      if (dateKey !== lastDate) {
        lastDate = dateKey;
        items.push({
          type: 'dateSeparator',
          date: dateKey,
          label: formatDateLabel(msgDate),
        });
      }

      items.push({type: 'message', data: message});
    });

    if (isTyping) {
      items.push({type: 'typing'});
    }

    return items;
  }, [messages, isTyping]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (isScrolledToBottom.current && messages.length > 0) {
      setTimeout(() => {
        listRef.current?.scrollToEnd({animated: true});
      }, 100);
    }
  }, [messages.length, isTyping]);

  // Render item
  const renderItem: ListRenderItem<ListItem> = useCallback(
    ({item}) => {
      if (item.type === 'dateSeparator') {
        return <DateSeparator label={item.label} />;
      }

      if (item.type === 'typing') {
        return <TypingIndicator userName={typingUserName} />;
      }

      const message = item.data;
      const isSent = message.senderId === currentUserId;

      return (
        <MessageBubble
          message={message}
          isSent={isSent}
          onLongPress={onMessageLongPress}
        />
      );
    },
    [currentUserId, typingUserName, onMessageLongPress],
  );

  // Handle scroll to detect if user is at bottom
  const handleScroll = useCallback(
    (event: {nativeEvent: {contentOffset: {y: number}; contentSize: {height: number}; layoutMeasurement: {height: number}}}) => {
      const {contentOffset, contentSize, layoutMeasurement} = event.nativeEvent;
      const isAtBottom =
        contentOffset.y + layoutMeasurement.height >= contentSize.height - 50;
      isScrolledToBottom.current = isAtBottom;
    },
    [],
  );

  // Load more on scroll to top
  const onViewableItemsChanged = useCallback(
    ({viewableItems}: {viewableItems: ViewToken[]}) => {
      if (viewableItems.length > 0) {
        const firstItem = viewableItems[0].item as ListItem;
        if (firstItem.type === 'dateSeparator' && hasMoreMessages && onLoadMore) {
          onLoadMore();
        }
      }
    },
    [hasMoreMessages, onLoadMore],
  );

  const keyExtractor = useCallback((item: ListItem, index: number) => {
    if (item.type === 'message') return item.data.id;
    if (item.type === 'dateSeparator') return `date-${item.date}`;
    return `typing-${index}`;
  }, []);

  // Scroll to bottom helper
  const scrollToBottom = useCallback(() => {
    listRef.current?.scrollToEnd({animated: true});
    isScrolledToBottom.current = true;
  }, []);

  return (
    <View style={styles.container}>
      <FlashList
        ref={listRef}
        data={listItems}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        estimatedItemSize={60}
        contentContainerStyle={styles.listContent}
        inverted={false}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={200}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{viewAreaCoveragePercentThreshold: 0}}
        onScrollBeginDrag={onScrollStart}
        onScrollEndDrag={onScrollEnd}
        onMomentumScrollEnd={onScrollEnd}
        ListFooterComponent={
          isLoadingMore ? (
            <View style={styles.loadingMore}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.loadingText, {color: colors.textTertiary}]}>
                Loading older messages...
              </Text>
            </View>
          ) : null
        }
        maintainVisibleContentPosition={{
          minIndexForVisible: 0,
        }}
      />

      {/* Scroll to bottom button */}
      {!isScrolledToBottom.current && messages.length > 5 && (
        <View style={styles.scrollToBottomContainer}>
          <View
            style={[
              styles.scrollToBottomButton,
              {backgroundColor: colors.primary},
            ]}>
            <Text style={{color: '#FFF', fontSize: 12}}>New messages</Text>
          </View>
        </View>
      )}
    </View>
  );
};

// ============================
// Helpers
// ============================
function formatDateLabel(date: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const dateStart = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  if (dateStart.getTime() === today.getTime()) {
    return 'Today';
  }
  if (dateStart.getTime() === yesterday.getTime()) {
    return 'Yesterday';
  }

  return date.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

// ============================
// Styles
// ============================
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  dateSeparatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  dateSeparatorLine: {
    flex: 1,
    height: 1,
  },
  dateSeparatorBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Spacing.radiusRound,
  },
  dateSeparatorText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusLg,
    borderBottomLeftRadius: 4,
    marginVertical: Spacing.xs,
    width: 60,
    height: 36,
    gap: 4,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  loadingMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  loadingText: {
    fontSize: FontSize.bodySmall,
  },
  scrollToBottomContainer: {
    position: 'absolute',
    bottom: Spacing.md,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  scrollToBottomButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusRound,
  },
});

export default MessageList;
