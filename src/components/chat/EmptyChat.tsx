/**
 * WorkersCorner - EmptyChat Component
 * Empty state for chat with illustration, prompt, and quick reply suggestions
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';

interface EmptyChatProps {
  participantName?: string;
  onQuickReply?: (message: string) => void;
  quickReplies?: string[];
}

const DEFAULT_QUICK_REPLIES = [
  "Hi, I'm on my way!",
  "Could you share your exact location?",
  "I'll be there in 10 minutes.",
  "Is everything ready on your end?",
];

const EmptyChat: React.FC<EmptyChatProps> = ({
  participantName = 'the other person',
  onQuickReply,
  quickReplies = DEFAULT_QUICK_REPLIES,
}) => {
  const colors = Colors.light;

  return (
    <View style={styles.container}>
      {/* Illustration */}
      <View
        style={[
          styles.illustrationContainer,
          {backgroundColor: colors.infoLight},
        ]}>
        <Icon
          name="message-text-outline"
          size={48}
          color={colors.info}
        />
      </View>

      {/* Text prompt */}
      <Text style={[styles.title, {color: colors.textPrimary}]}>
        Start the conversation
      </Text>
      <Text style={[styles.subtitle, {color: colors.textSecondary}]}>
        Send a message to {participantName} to get started.
      </Text>

      {/* Quick replies */}
      {onQuickReply && (
        <View style={styles.quickRepliesContainer}>
          <Text style={[styles.quickRepliesLabel, {color: colors.textTertiary}]}>
            Suggested messages
          </Text>
          <View style={styles.quickRepliesList}>
            {quickReplies.map((reply, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.quickReplyButton,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  Shadows.sm,
                ]}
                onPress={() => onQuickReply(reply)}>
                <Text
                  style={[
                    styles.quickReplyText,
                    {color: colors.textPrimary},
                  ]}
                  numberOfLines={2}>
                  {reply}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxxl,
  },
  illustrationContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSize.body,
    textAlign: 'center',
    lineHeight: FontSize.body * 1.5,
    maxWidth: 280,
  },
  quickRepliesContainer: {
    marginTop: Spacing.xl,
    width: '100%',
  },
  quickRepliesLabel: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  quickRepliesList: {
    gap: Spacing.sm,
  },
  quickReplyButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusLg,
    borderWidth: 1,
    borderBottomWidth: 2,
  },
  quickReplyText: {
    fontSize: FontSize.body,
    textAlign: 'center',
  },
});

export default EmptyChat;
