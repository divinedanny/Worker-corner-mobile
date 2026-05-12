/**
 * WorkersCorner - Optimized List Components
 * FlashList wrappers with built-in empty, loading, and error states
 * Sprint 6: Performance-optimized list rendering
 */

import React, {useCallback, useMemo} from 'react';
import {View, StyleSheet, RefreshControl, ViewStyle} from 'react-native';
import {FlashList, FlashListProps, ListRenderItem} from '@shopify/flash-list';
import {COLORS} from '@constants/colors';
import {SPACING} from '@constants/spacing';
import SkeletonList from '@components/ui/Skeleton';
import EmptyState, {EmptyStateProps} from '@components/ui/EmptyState';
import ErrorState from '@components/ui/ErrorState';

// ============================
// Type Definitions
// ============================

interface OptimizedListProps<T> extends Omit<FlashListProps<T>, 'renderItem'> {
  /** Custom render item function (memoized automatically) */
  renderItem: ListRenderItem<T>;
  /** Whether data is loading */
  isLoading?: boolean;
  /** Whether loading more (pagination) */
  isLoadingMore?: boolean;
  /** Error object if load failed */
  error?: Error | null;
  /** Callback to retry on error */
  onRetry?: () => void;
  /** Whether list is empty after loading */
  isEmpty?: boolean;
  /** Empty state configuration */
  emptyConfig?: Omit<EmptyStateProps, 'style'>;
  /** Loading skeleton type */
  skeletonType?: 'list' | 'card' | 'booking' | 'chat';
  /** Number of skeleton items to show */
  skeletonCount?: number;
  /** Custom skeleton component */
  skeletonComponent?: React.ReactNode;
  /** Pull-to-refresh callback */
  onRefresh?: () => void;
  /** Whether refreshing */
  refreshing?: boolean;
  /** Custom container style */
  containerStyle?: ViewStyle;
  /** Estimated item size for FlashList */
  estimatedItemSize: number;
  /** Enable scroll-to-top on tab reselection */
  scrollToTopOnTabPress?: boolean;
  /** Forwarded ref for scroll-to-top */
  listRef?: React.RefObject<FlashList<T>>;
}

// ============================
// OptimizedFlashList
// ============================

/**
 * Performance-optimized list using FlashList
 * Built-in loading, empty, error, and refresh states
 *
 * @example
 * <OptimizedFlashList
 *   data={services}
 *   renderItem={renderServiceCard}
 *   estimatedItemSize={200}
 *   isLoading={isLoading}
 *   error={error}
 *   onRetry={fetchServices}
 *   isEmpty={services.length === 0}
 *   emptyConfig={{ icon: 'magnify', title: 'No services', message: 'Try different filters' }}
 *   onRefresh={handleRefresh}
 * />
 */
export const OptimizedFlashList = <T extends any>({
  data,
  renderItem,
  isLoading = false,
  isLoadingMore = false,
  error,
  onRetry,
  isEmpty = false,
  emptyConfig,
  skeletonType = 'list',
  skeletonCount = 5,
  skeletonComponent,
  onRefresh,
  refreshing = false,
  containerStyle,
  estimatedItemSize,
  scrollToTopOnTabPress = true,
  listRef,
  ...flashListProps
}: OptimizedListProps<T>): React.ReactElement => {
  /**
   * Memoized render item to prevent unnecessary re-renders
   * Each item only re-renders when its data changes
   */
  const memoizedRenderItem = useCallback(
    (info: any) => renderItem(info),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  /**
   * Key extractor that uses item id or falls back to index
   */
  const keyExtractor = useCallback(
    (item: any, index: number) => {
      if (item?.id) return item.id;
      if (item?._id) return item._id;
      if (item?.threadId) return item.threadId;
      return `item-${index}`;
    },
    [],
  );

  /**
   * Refresh control for pull-to-refresh
   */
  const refreshControl = useMemo(
    () =>
      onRefresh ? (
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      ) : undefined,
    [onRefresh, refreshing],
  );

  // Loading state
  if (isLoading) {
    return (
      <View style={[styles.container, containerStyle]}>
        {skeletonComponent || (
          <SkeletonList count={skeletonCount} type={skeletonType} />
        )}
      </View>
    );
  }

  // Error state
  if (error && !data?.length) {
    return (
      <View style={[styles.container, containerStyle]}>
        <ErrorState
          title="Failed to load"
          message="We couldn't load the data. Please try again."
          error={error}
          onRetry={onRetry}
        />
      </View>
    );
  }

  // Empty state
  if (isEmpty && emptyConfig) {
    return (
      <View style={[styles.container, containerStyle]}>
        <EmptyState {...emptyConfig} />
      </View>
    );
  }

  // Normal list with data
  return (
    <View style={[styles.container, containerStyle]}>
      <FlashList
        ref={listRef}
        data={data}
        renderItem={memoizedRenderItem}
        keyExtractor={keyExtractor}
        estimatedItemSize={estimatedItemSize}
        refreshControl={refreshControl}
        removeClippedSubviews={true}
        scrollToTopOnTabPress={scrollToTopOnTabPress}
        // Performance optimizations
        disableAutoLayout={false}
        disableHorizontalListHeightMeasurement={false}
        // MaintainVisibleContentPosition for chat-like lists
        maintainVisibleContentPosition={
          flashListProps.inverted
            ? {
                minIndexForVisible: 0,
                autoscrollToTopThreshold: 100,
              }
            : undefined
        }
        {...flashListProps}
      />
      {isLoadingMore && (
        <View style={styles.footerLoader}>
          <SkeletonList count={2} type={skeletonType} />
        </View>
      )}
    </View>
  );
};

// ============================
// Memoized Service Card (for use in lists)
// ============================

import {Service} from '@types';
import {Text, TouchableOpacity} from 'react-native';
import {formatDistance, formatPriceDisplay} from '@hooks/useLocation';

interface ServiceCardListItemProps {
  service: Service;
  onPress: (service: Service) => void;
  onFavoriteToggle?: (serviceId: string) => void;
  isFavorite?: boolean;
}

/**
 * Memoized service card for use in FlashList
 * Only re-renders when service data or favorite status changes
 */
export const ServiceCardListItem: React.FC<ServiceCardListItemProps> = React.memo(
  ({service, onPress, onFavoriteToggle, isFavorite = false}) => {
    const handlePress = useCallback(() => onPress(service), [onPress, service]);
    const handleFavorite = useCallback(
      (e: any) => {
        e.stopPropagation();
        onFavoriteToggle?.(service.id);
      },
      [onFavoriteToggle, service.id],
    );

    return (
      <TouchableOpacity
        style={styles.serviceCard}
        onPress={handlePress}
        activeOpacity={0.8}>
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {service.taxonomy?.label || 'Service'}
            </Text>
            {onFavoriteToggle && (
              <TouchableOpacity onPress={handleFavorite} hitSlop={12}>
                <Text style={styles.favoriteIcon}>{isFavorite ? '\u2764' : '\u2661'}</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.cardOwner}>
            {service.owner?.firstName} {service.owner?.lastName}
          </Text>
          <View style={styles.cardMeta}>
            <Text style={styles.cardPrice}>
              {formatPriceDisplay(service.rate, service.priceType)}
            </Text>
            {service.distance && (
              <Text style={styles.cardDistance}>
                {formatDistance(service.distance)}
              </Text>
            )}
          </View>
          {service.rating && (
            <Text style={styles.cardRating}>
              {'\u2605'.repeat(Math.round(service.rating))} {service.rating.toFixed(1)} ({service.reviewCount || 0})
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  },
  (prevProps, nextProps) => {
    // Custom comparison for React.memo
    return (
      prevProps.service.id === nextProps.service.id &&
      prevProps.service.distance === nextProps.service.distance &&
      prevProps.service.isAvailable === nextProps.service.isAvailable &&
      prevProps.isFavorite === nextProps.isFavorite
    );
  },
);

// ============================
// Memoized Message Bubble (for chat)
// ============================

import {Message} from '@types';

interface MessageBubbleItemProps {
  message: Message;
  isSender: boolean;
  onLongPress?: (message: Message) => void;
}

/**
 * Memoized message bubble for chat lists
 * Only re-renders when read status changes
 */
export const MessageBubbleItem: React.FC<MessageBubbleItemProps> = React.memo(
  ({message, isSender, onLongPress}) => {
    const handleLongPress = useCallback(() => {
      onLongPress?.(message);
    }, [onLongPress, message]);

    return (
      <View
        style={[
          styles.messageBubble,
          isSender ? styles.senderBubble : styles.receiverBubble,
        ]}
        onTouchEnd={handleLongPress}>
        <Text style={[styles.messageText, isSender && styles.senderText]}>
          {message.content}
        </Text>
        <View style={styles.messageFooter}>
          <Text style={styles.timestamp}>
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
          {isSender && (
            <Text style={styles.readStatus}>
              {message.read ? '\u2713\u2713' : '\u2713'}
            </Text>
          )}
        </View>
      </View>
    );
  },
  (prev, next) => {
    return (
      prev.message.id === next.message.id &&
      prev.message.read === next.message.read &&
      prev.isSender === next.isSender
    );
  },
);

// ============================
// Styles
// ============================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  footerLoader: {
    paddingVertical: SPACING.medium,
  },
  serviceCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    marginHorizontal: SPACING.medium,
    marginBottom: SPACING.medium,
    padding: SPACING.medium,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardContent: {
    gap: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  favoriteIcon: {
    fontSize: 20,
    color: COLORS.error,
  },
  cardOwner: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  cardPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  cardDistance: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  cardRating: {
    fontSize: 13,
    color: '#FFB800',
    marginTop: 4,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    marginVertical: 4,
    marginHorizontal: SPACING.medium,
  },
  senderBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  receiverBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 20,
  },
  senderText: {
    color: COLORS.white,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  timestamp: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  readStatus: {
    fontSize: 11,
    color: COLORS.primary,
  },
});

export default OptimizedFlashList;
