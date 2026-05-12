/**
 * WorkersCorner - MessageBubble Component
 * Individual chat message bubble with sent/received styling,
 * timestamps, read receipts, and long-press actions
 */

import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Clipboard,
  Animated,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {Message} from '@types';

interface MessageBubbleProps {
  message: Message;
  isSent: boolean;
  showTimestamp?: boolean;
  onLongPress?: (message: Message) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isSent,
  showTimestamp = false,
  onLongPress,
}) => {
  const colors = Colors.light;
  const [showExactTime, setShowExactTime] = useState(false);
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  // Parse timestamp
  const messageDate = new Date(message.timestamp);
  const timeString = messageDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const exactTimeString = messageDate.toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const handleLongPress = useCallback(() => {
    // Haptic feedback
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.97,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onLongPress?.(message);
  }, [message, onLongPress, scaleAnim]);

  const handleTapTimestamp = useCallback(() => {
    setShowExactTime(prev => !prev);
  }, []);

  // Bubble colors
  const bubbleBackground = isSent ? colors.info : colors.gray100;
  const bubbleBorderColor = isSent ? colors.info : colors.border;
  const textColor = isSent ? '#FFFFFF' : colors.textPrimary;
  const timestampColor = isSent ? 'rgba(255,255,255,0.7)' : colors.textTertiary;

  return (
    <Animated.View
      style={[
        styles.container,
        isSent ? styles.sentContainer : styles.receivedContainer,
        {transform: [{scale: scaleAnim}]},
      ]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onLongPress={handleLongPress}
        onPress={handleTapTimestamp}
        delayLongPress={300}>
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: bubbleBackground,
              borderColor: bubbleBorderColor,
              borderBottomRightRadius: isSent ? 4 : Spacing.radiusLg,
              borderBottomLeftRadius: isSent ? Spacing.radiusLg : 4,
            },
          ]}>
          <Text style={[styles.messageText, {color: textColor}]}>
            {message.content}
          </Text>

          {/* Timestamp row inside bubble */}
          <View style={styles.timestampRow}>
            <Text
              style={[
                styles.timestamp,
                {color: timestampColor},
              ]}>
              {showExactTime ? exactTimeString : timeString}
            </Text>

            {/* Read receipts - only on sent messages */}
            {isSent && (
              <View style={styles.readReceipt}>
                {message.read ? (
                  <Icon name="check-all" size={14} color="#FFFFFF" />
                ) : (
                  <Icon
                    name="check"
                    size={14}
                    color="rgba(255,255,255,0.6)"
                  />
                )}
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>

      {/* Sender name for received messages in group contexts */}
      {!isSent && (
        <Text style={[styles.senderName, {color: colors.textTertiary}]}>
          {message.senderName}
        </Text>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.xs,
    maxWidth: '78%',
  },
  sentContainer: {
    alignSelf: 'flex-end',
    marginLeft: '20%',
  },
  receivedContainer: {
    alignSelf: 'flex-start',
    marginRight: '20%',
  },
  bubble: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusLg,
    borderWidth: 0.5,
  },
  messageText: {
    fontSize: FontSize.body,
    lineHeight: FontSize.body * 1.4,
    fontWeight: FontWeight.regular as any,
  },
  timestampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: Spacing.xs,
    gap: Spacing.xs,
  },
  timestamp: {
    fontSize: FontSize.caption - 1,
    fontWeight: FontWeight.regular as any,
  },
  readReceipt: {
    marginLeft: 2,
  },
  senderName: {
    fontSize: FontSize.caption - 1,
    marginTop: 2,
    marginLeft: Spacing.sm,
  },
});

export default MessageBubble;
