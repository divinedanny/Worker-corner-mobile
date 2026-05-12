/**
 * WorkersCorner - ChatListScreen (Inbox)
 * Conversation threads list with unread badges, last message preview,
 * pull-to-refresh, search, and empty state
 * Accessible from bottom tab for all roles
 */

import React, {useState, useEffect, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  TextInput,
} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore, useAuthUser} from '@stores/useStore';
import chatApi from '@services/chatApi';
import {ChatThread, ThreadParticipant} from '@types';

import Avatar from '@components/common/Avatar';
import LoadingSpinner from '@components/common/LoadingSpinner';

interface ThreadItemProps {
  thread: ChatThread;
  currentUserId: string;
  onPress: (thread: ChatThread) => void;
  onDelete: (threadId: string) => void;
}

const ThreadItem: React.FC<ThreadItemProps> = ({
  thread,
  currentUserId,
  onPress,
  onDelete,
}) => {
  const colors = Colors.light;

  // Get the other participant
  const otherParticipant = thread.participants.find(
    p => p.userId !== currentUserId,
  );
  const displayName = otherParticipant
    ? `${otherParticipant.firstName} ${otherParticipant.lastName}`
    : 'Unknown';

  // Format timestamp
  const lastMessageTime = thread.lastMessage
    ? formatRelativeTime(new Date(thread.lastMessage.timestamp))
    : formatRelativeTime(new Date(thread.updatedAt));

  // Last message preview
  const isLastMessageMine =
    thread.lastMessage?.senderId === currentUserId;
  const messagePreview = thread.lastMessage
    ? `${isLastMessageMine ? 'You: ' : ''}${thread.lastMessage.content}`
    : 'No messages yet';

  const hasUnread = (thread.unreadCount || 0) > 0;

  return (
    <TouchableOpacity
      style={[
        styles.threadItem,
        {
          backgroundColor: hasUnread
            ? colors.infoLight + '30'
            : colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
      onPress={() => onPress(thread)}
      onLongPress={() => {
        Alert.alert('Thread Options', '', [
          {
            text: 'Delete Conversation',
            style: 'destructive',
            onPress: () => onDelete(thread.threadId),
          },
          {text: 'Cancel', style: 'cancel'},
        ]);
      }}
      activeOpacity={0.7}>
      {/* Avatar */}
      <Avatar
        firstName={otherParticipant?.firstName || 'U'}
        lastName={otherParticipant?.lastName || ''}
        uri={otherParticipant?.avatar}
        size="lg"
      />

      {/* Content */}
      <View style={styles.threadContent}>
        <View style={styles.threadHeader}>
          <Text
            style={[
              styles.threadName,
              {
                color: colors.textPrimary,
                fontWeight: hasUnread
                  ? (FontWeight.bold as any)
                  : (FontWeight.semiBold as any),
              },
            ]}
            numberOfLines={1}>
            {displayName}
          </Text>
          <Text
            style={[
              styles.threadTime,
              {
                color: hasUnread ? colors.info : colors.textTertiary,
              },
            ]}>
            {lastMessageTime}
          </Text>
        </View>

        <View style={styles.threadPreviewRow}>
          <Text
            style={[
              styles.threadPreview,
              {
                color: hasUnread ? colors.textPrimary : colors.textSecondary,
                fontWeight: hasUnread
                  ? (FontWeight.medium as any)
                  : (FontWeight.regular as any),
              },
            ]}
            numberOfLines={1}>
            {messagePreview}
          </Text>

          {/* Unread badge */}
          {hasUnread && (
            <View
              style={[
                styles.unreadBadge,
                {backgroundColor: '#EF4444'},
              ]}>
              <Text style={styles.unreadBadgeText}>
                {thread.unreadCount! > 9 ? '9+' : thread.unreadCount}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ============================
// Main Screen
// ============================
const ChatListScreen: React.FC = () => {
  const navigation = useNavigation();
  const colors = Colors.light;
  const user = useAuthUser();
  const currentUserId = user?.id || '';

  // Store
  const threads = useStore(state => state.threads);
  const setThreads = useStore(state => state.setThreads);
  const markThreadRead = useStore(state => state.markThreadRead);
  const setUnreadTotal = useStore(state => state.setUnreadTotal);

  // Local state
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Load threads
  const loadThreads = async () => {
    try {
      const data = await chatApi.getThreads();
      // Sort by most recent
      const sorted = data.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
      setThreads(sorted);

      // Calculate total unread
      const total = sorted.reduce(
        (sum, t) => sum + (t.unreadCount || 0),
        0,
      );
      setUnreadTotal(total);
    } catch (err) {
      console.error('[ChatListScreen] Failed to load threads:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadThreads();

    // Poll every 30 seconds as fallback for unread count
    const interval = setInterval(() => {
      refreshUnreadCount();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const refreshUnreadCount = async () => {
    try {
      const count = await chatApi.getUnreadCount();
      setUnreadTotal(count);
    } catch (err) {
      // Silently fail
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadThreads();
  }, []);

  // Handle thread press
  const handleThreadPress = useCallback(
    (thread: ChatThread) => {
      // Mark as read locally
      markThreadRead(thread.threadId);

      // Navigate to chat
      navigation.navigate('Chat' as never, {
        threadId: thread.threadId,
        bookingId: thread.bookingId,
      } as never);
    },
    [navigation, markThreadRead],
  );

  // Handle thread delete
  const handleDelete = useCallback(
    async (threadId: string) => {
      try {
        await chatApi.deleteThread(threadId);
        // Refresh threads
        loadThreads();
      } catch (err) {
        Alert.alert('Error', 'Failed to delete conversation.');
      }
    },
    [],
  );

  // Filter threads by search
  const filteredThreads = useMemo(() => {
    if (!searchQuery.trim()) return threads;
    const q = searchQuery.toLowerCase();
    return threads.filter(t => {
      const participant = t.participants.find(p => p.userId !== currentUserId);
      const name = `${participant?.firstName || ''} ${participant?.lastName || ''}`.toLowerCase();
      return name.includes(q);
    });
  }, [threads, searchQuery, currentUserId]);

  // Search handler
  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await chatApi.searchThreads(searchQuery);
      setThreads(results);
    } catch (err) {
      // Fall back to client-side filtering
    } finally {
      setIsSearching(false);
    }
  }, [searchQuery, setThreads]);

  // Empty state
  if (!loading && threads.length === 0) {
    return (
      <View
        style={[
          styles.emptyContainer,
          {backgroundColor: colors.background},
        ]}>
        <View
          style={[
            styles.emptyIconContainer,
            {backgroundColor: colors.gray100},
          ]}>
          <Icon
            name="message-outline"
            size={48}
            color={colors.gray300}
          />
        </View>
        <Text style={[styles.emptyTitle, {color: colors.textPrimary}]}>
          No messages yet
        </Text>
        <Text
          style={[
            styles.emptySubtitle,
            {color: colors.textSecondary},
          ]}>
          Start a conversation from your bookings.
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}>
        <Text style={[styles.headerTitle, {color: colors.textPrimary}]}>
          Messages
        </Text>
      </View>

      {/* Search bar */}
      <View
        style={[
          styles.searchContainer,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}>
        <View
          style={[
            styles.searchInputContainer,
            {
              backgroundColor: colors.gray100,
              borderColor: colors.border,
            },
          ]}>
          <Icon
            name="magnify"
            size={20}
            color={colors.textTertiary}
            style={styles.searchIcon}
          />
          <TextInput
            style={[styles.searchInput, {color: colors.textPrimary}]}
            placeholder="Search by name..."
            placeholderTextColor={colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon
                name="close-circle"
                size={18}
                color={colors.textTertiary}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Thread List */}
      {loading ? (
        <LoadingSpinner message="Loading conversations..." />
      ) : (
        <FlashList
          data={filteredThreads}
          renderItem={({item}) => (
            <ThreadItem
              thread={item}
              currentUserId={currentUserId}
              onPress={handleThreadPress}
              onDelete={handleDelete}
            />
          )}
          keyExtractor={item => item.threadId}
          estimatedItemSize={80}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            searchQuery ? (
              <View style={styles.noResults}>
                <Text
                  style={[
                    styles.noResultsText,
                    {color: colors.textSecondary},
                  ]}>
                  No conversations found for "{searchQuery}"
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
};

// ============================
// Helpers
// ============================
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  return date.toLocaleDateString([], {month: 'short', day: 'numeric'});
}

// ============================
// Styles
// ============================
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 50 : Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
  },
  searchContainer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.radiusLg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    height: 42,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.body,
    paddingVertical: Spacing.sm,
  },
  listContent: {
    paddingBottom: Spacing.lg,
  },
  threadItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  threadContent: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  threadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xxs,
  },
  threadName: {
    fontSize: FontSize.bodyLarge,
    flex: 1,
    marginRight: Spacing.sm,
  },
  threadTime: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
  },
  threadPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  threadPreview: {
    fontSize: FontSize.body,
    flex: 1,
    marginRight: Spacing.sm,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: FontSize.caption - 1,
    fontWeight: FontWeight.bold as any,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  emptyIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: FontSize.body,
    textAlign: 'center',
    lineHeight: FontSize.body * 1.5,
  },
  noResults: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  noResultsText: {
    fontSize: FontSize.body,
    textAlign: 'center',
  },
});

export default ChatListScreen;
