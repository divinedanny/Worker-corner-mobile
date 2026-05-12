/**
 * WorkersCorner - ChatInput Component
 * Auto-growing text input with send button, typing indicator emission,
 * and keyboard avoiding view integration
 */

import React, {useState, useCallback, useRef, useEffect} from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';

interface ChatInputProps {
  onSend: (message: string) => void;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
  disabled?: boolean;
  placeholder?: string;
}

const TYPING_DEBOUNCE_MS = 500;
const MAX_LINES = 5;

const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  onTypingStart,
  onTypingStop,
  disabled = false,
  placeholder = 'Type a message...',
}) => {
  const colors = Colors.light;
  const [text, setText] = useState('');
  const [inputHeight, setInputHeight] = useState(0);
  const inputRef = useRef<TextInput>(null);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);
  const sendScaleAnim = useRef(new Animated.Value(1)).current;

  // Cleanup typing timer on unmount
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const handleTyping = useCallback(
    (value: string) => {
      setText(value);

      // Emit typing start
      if (!isTypingRef.current && value.length > 0) {
        isTypingRef.current = true;
        onTypingStart?.();
      }

      // Reset typing stop timer
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      // If text is empty, stop typing immediately
      if (value.length === 0) {
        isTypingRef.current = false;
        onTypingStop?.();
        return;
      }

      // Emit typing stop after debounce
      typingTimerRef.current = setTimeout(() => {
        isTypingRef.current = false;
        onTypingStop?.();
      }, TYPING_DEBOUNCE_MS);
    },
    [onTypingStart, onTypingStop],
  );

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;

    // Stop typing
    isTypingRef.current = false;
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
    onTypingStop?.();

    // Animate send button
    Animated.sequence([
      Animated.timing(sendScaleAnim, {
        toValue: 0.85,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(sendScaleAnim, {
        toValue: 1,
        duration: 80,
        useNativeDriver: true,
      }),
    ]).start();

    onSend(trimmed);
    setText('');
    setInputHeight(0);

    // Keep focus on input
    inputRef.current?.focus();
  }, [text, disabled, onSend, onTypingStop, sendScaleAnim]);

  const handleContentSizeChange = useCallback(
    (event: {nativeEvent: {contentSize: {height: number}}}) => {
      const maxHeight = MAX_LINES * 22; // Approx line height
      setInputHeight(Math.min(event.nativeEvent.contentSize.height, maxHeight));
    },
    [],
  );

  const isEmpty = text.trim().length === 0;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      ]}>
      <View style={styles.inputRow}>
        {/* Attachment button (placeholder) */}
        <TouchableOpacity
          style={[styles.attachmentButton, {opacity: disabled ? 0.4 : 1}]}
          disabled={disabled}
          onPress={() => {
            // Placeholder for future attachment feature
          }}>
          <Icon
            name="paperclip"
            size={22}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        {/* Text input */}
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.gray100,
              borderColor: colors.border,
              maxHeight: inputHeight > 0 ? Math.min(inputHeight + 16, 130) : 48,
            },
          ]}>
          <TextInput
            ref={inputRef}
            style={[
              styles.textInput,
              {
                color: colors.textPrimary,
                lineHeight: FontSize.body * 1.4,
              },
            ]}
            value={text}
            onChangeText={handleTyping}
            onContentSizeChange={handleContentSizeChange}
            placeholder={disabled ? 'Unavailable...' : placeholder}
            placeholderTextColor={colors.textTertiary}
            multiline
            maxLength={2000}
            editable={!disabled}
            onSubmitEditing={handleSend}
            blurOnSubmit={false}
          />
        </View>

        {/* Send button */}
        <Animated.View style={{transform: [{scale: sendScaleAnim}]}}>
          <TouchableOpacity
            style={[
              styles.sendButton,
              {
                backgroundColor:
                  isEmpty || disabled ? colors.gray200 : colors.info,
                opacity: isEmpty || disabled ? 0.6 : 1,
              },
            ]}
            onPress={handleSend}
            disabled={isEmpty || disabled}
            activeOpacity={0.7}>
            <Icon
              name="send"
              size={20}
              color={isEmpty || disabled ? colors.textTertiary : '#FFF'}
            />
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
  },
  attachmentButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Spacing.radiusRound,
  },
  inputContainer: {
    flex: 1,
    borderRadius: Spacing.radiusLg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
    minHeight: 44,
  },
  textInput: {
    fontSize: FontSize.body,
    paddingTop: Platform.OS === 'ios' ? Spacing.sm : Spacing.xs,
    paddingBottom: Platform.OS === 'ios' ? Spacing.sm : Spacing.xs,
    maxHeight: 130,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ChatInput;
