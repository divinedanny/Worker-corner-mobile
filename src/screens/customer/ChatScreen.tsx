/**
 * WorkersCorner - ChatScreen (Shared for all roles)
 * Full-featured real-time chat screen with WebSocket messaging,
 * message history, typing indicators, read receipts, and
 * long-press actions (copy, delete)
 */

import React, {useState, useEffect, useCallback, useRef} from 'react';
import {
  View,
  StyleSheet,
  Alert,
  Clipboard,
  KeyboardAvoidingView,
  Platform,
  ActionSheetIOS,
} from 'react-native';
import {useRoute, useNavigation, RouteProp} from '@react-navigation/native';
import {Colors} from '@constants/colors';
import {useStore, useAuthUser} from '@stores/useStore';
import {useWebSocket} from '@hooks/useWebSocket';
import chatApi from '@services/chatApi';
import {Message, ChatThread} from '@types';

import ChatHeader from '@components/chat/ChatHeader';
import MessageList from '@components/chat/MessageList';
import ChatInput from '@components/chat/ChatInput';
import EmptyChat from '@components/chat/EmptyChat';
import LoadingSpinner from '@components/common/LoadingSpinner';

type ChatRouteParams = {
  threadId: string;
  bookingId?: string;
};

type ChatScreenRouteProp = RouteProp<{Chat: ChatRouteParams}, 'Chat'>;

const ChatScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<ChatScreenRouteProp>();
  const {threadId, bookingId} = route.params;

  const colors = Colors.light;
  const user = useAuthUser();
  const currentUserId = user?.id || '';

  // Store
  const messages = useStore(
    useCallback(
      state => state.messages[threadId] || [],
      [threadId],
    ),
  );
  const addMessage = useStore(state => state.addMessage);
  const setMessages = useStore(state => state.setMessages);
  const markThreadRead = useStore(state => state.markThreadRead);
  const threads = useStore(state => state.threads);

  // WebSocket
  const {
    isConnected,
    joinThread,
    leaveThread,
    sendMessage: sendWsMessage,
    markAsRead: markWsRead,
    typing,
    stopTyping,
  } = useWebSocket();

  // Local state
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUserName, setTypingUserName] = useState<string>();
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [participantOnline, setParticipantOnline] = useState(false);

  // Refs
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const threadRef = useRef<ChatThread | null>(null);

  // Get thread info
  const thread = threads.find(t => t.threadId === threadId);

  // Get participant info
  const participant = thread?.participants.find(p => p.userId !== currentUserId);
  const participantName = participant
    ? `${participant.firstName} ${participant.lastName}`
    : thread?.lastMessage?.senderId !== currentUserId
    ? 'Chat'
    : 'Chat';

  // ============================
  // Lifecycle
  // ============================
  useEffect(() => {
    // Join thread via WebSocket
    joinThread(threadId);

    // Load messages
    loadMessages(1);

    // Mark as read
    handleMarkAsRead();

    return () => {
      leaveThread(threadId);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [threadId]);

  // ============================
  // Message Loading
  // ============================
  const loadMessages = async (pageNum: number) => {
    try {
      if (pageNum === 1) {
        setLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const response = await chatApi.getMessages(threadId, pageNum, 50);

      if (pageNum === 1) {
        setMessages(threadId, response.data);
      } else {
        const existing = messages;
        const newMessages = response.data.filter(
          (m: Message) => !existing.some((em: Message) => em.id === m.id),
        );
        setMessages(threadId, [...newMessages, ...existing]);
      }

      setHasMore(pageNum < response.totalPages);
      setPage(pageNum);
    } catch (err) {
      console.error('[ChatScreen] Failed to load messages:', err);
      if (pageNum === 1) {
        Alert.alert('Error', 'Failed to load messages. Pull to retry.');
      }
    } finally {
      setLoading(false);
      setIsLoadingMore(false);
    }
  };

  const loadMore = useCallback(() => {
    if (!isLoadingMore && hasMore) {
      loadMessages(page + 1);
    }
  }, [isLoadingMore, hasMore, page]);

  // ============================
  // Send Message
  // ============================
  const handleSend = useCallback(
    (content: string) => {
      // Optimistic local message
      const optimisticMessage: Message = {
        id: `temp-${Date.now()}`,
        threadId,
        senderId: currentUserId,
        senderName: `${user?.firstName || ''} ${user?.lastName || ''}`,
        content,
        timestamp: new Date().toISOString(),
        read: false,
        messageType: 'TEXT',
      };

      addMessage(threadId, optimisticMessage);

      // Send via WebSocket
      sendWsMessage(threadId, content);
    },
    [threadId, currentUserId, user, sendWsMessage, addMessage],
  );

  // ============================
  // Typing Indicators
  // ============================
  const handleTypingStart = useCallback(() => {
    typing(threadId);
  }, [threadId, typing]);

  const handleTypingStop = useCallback(() => {
    stopTyping(threadId);
  }, [threadId, stopTyping]);

  // Listen for remote typing events
  useEffect(() => {
    // This would be connected via the useWebSocket hook's onTyping callback
    // For now, we simulate with the store
    const unsubscribe = useStore.subscribe(
      (state: any) => state.typingUsers?.[threadId],
      (typingUser: {userId: string; userName: string} | undefined) => {
        if (typingUser && typingUser.userId !== currentUserId) {
          setIsTyping(true);
          setTypingUserName(typingUser.userName);

          if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
          }
          typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
          }, 3000);
        } else {
          setIsTyping(false);
        }
      },
    );

    return () => unsubscribe?.();
  }, [threadId, currentUserId]);

  // ============================
  // Read Receipts
  // ============================
  const handleMarkAsRead = useCallback(async () => {
    try {
      if (isConnected) {
        markWsRead(threadId);
      } else {
        await chatApi.markAsRead(threadId);
      }
      markThreadRead(threadId);
    } catch (err) {
      console.warn('[ChatScreen] Failed to mark as read:', err);
    }
  }, [threadId, isConnected, markWsRead, markThreadRead]);

  // ============================
  // Long Press Actions
  // ============================
  const handleMessageLongPress = useCallback((message: Message) => {
    const isOwnMessage = message.senderId === currentUserId;

    if (Platform.OS === 'ios') {
      const options = ['Copy Text', 'Show Time'];
      if (isOwnMessage) {
        options.push('Delete');
      }
      options.push('Cancel');

      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex: options.length - 1,
          destructiveButtonIndex: isOwnMessage ? options.indexOf('Delete') : undefined,
        },
        buttonIndex => {
          if (options[buttonIndex] === 'Copy Text') {
            Clipboard.setString(message.content);
          } else if (options[buttonIndex] === 'Show Time') {
            Alert.alert(
              'Message Details',
              `Sent: ${new Date(message.timestamp).toLocaleString()}`,
            );
          } else if (options[buttonIndex] === 'Delete') {
            // Delete message (would call API)
            Alert.alert('Delete', 'Message deletion coming soon.');
          }
        },
      );
    } else {
      // Android: use Alert
      Alert.alert('Message Options', message.content.substring(0, 50), [
        {text: 'Copy Text', onPress: () => Clipboard.setString(message.content)},
        {
          text: 'Show Time',
          onPress: () =>
            Alert.alert(
              'Message Details',
              `Sent: ${new Date(message.timestamp).toLocaleString()}`,
            ),
        },
        ...(isOwnMessage ? [{text: 'Delete', style: 'destructive' as const, onPress: () => {}}] : []),
        {text: 'Cancel', style: 'cancel' as const},
      ]);
    }
  }, [currentUserId]);

  // ============================
  // Quick Reply
  // ============================
  const handleQuickReply = useCallback(
    (message: string) => {
      handleSend(message);
    },
    [handleSend],
  );

  // ============================
  // Menu
  // ============================
  const handleMenuPress = useCallback(() => {
    Alert.alert('Options', '', [
      {text: 'Block User', style: 'destructive' as const, onPress: () => {}},
      {text: 'Report', style: 'destructive' as const, onPress: () => {}},
      {text: 'Cancel', style: 'cancel' as const},
    ]);
  }, []);

  // ============================
  // Render
  // ============================
  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          {backgroundColor: colors.background},
        ]}>
        <LoadingSpinner message="Loading conversation..." />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, {backgroundColor: colors.background}]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      {/* Header */}
      <ChatHeader
        participantName={participantName}
        participantAvatar={participant?.avatar}
        isOnline={participantOnline}
        classification={user?.classification || null}
        onBack={() => navigation.goBack()}
        onMenuPress={handleMenuPress}
        isConnected={isConnected}
      />

      {/* Message List */}
      {messages.length === 0 ? (
        <View style={styles.emptyContainer}>
          <EmptyChat
            participantName={participantName}
            onQuickReply={handleQuickReply}
          />
        </View>
      ) : (
        <MessageList
          messages={messages}
          currentUserId={currentUserId}
          isTyping={isTyping}
          typingUserName={typingUserName}
          isLoadingMore={isLoadingMore}
          hasMoreMessages={hasMore}
          onLoadMore={loadMore}
          onMessageLongPress={handleMessageLongPress}
        />
      )}

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        onTypingStart={handleTypingStart}
        onTypingStop={handleTypingStop}
        disabled={!isConnected && messages.length === 0}
        placeholder={
          isConnected ? 'Type a message...' : 'Reconnecting...'
        }
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ChatScreen;
