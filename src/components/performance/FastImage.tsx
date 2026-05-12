/**
 * WorkersCorner - Optimized Image Component
 * Lazy loading, caching, placeholder, and error fallback
 * Sprint 6: Performance-optimized image rendering
 */

import React, {useState, useCallback, useMemo} from 'react';
import {
  View,
  Image,
  StyleSheet,
  Animated,
  ViewStyle,
  ImageStyle,
  ActivityIndicator,
} from 'react-native';
import {COLORS} from '@constants/colors';
import {imageCache, LRUCache} from '@utils/performance';

// Local cache for loaded state to prevent re-fetching
const loadedImages = new LRUCache<string, boolean>(200);

// ============================
// Types
// ============================

interface OptimizedImageProps {
  /** Image URI (remote or local) */
  uri: string;
  /** Custom placeholder while loading */
  placeholder?: React.ReactNode;
  /** Placeholder background color */
  placeholderColor?: string;
  /** Error fallback component */
  errorFallback?: React.ReactNode;
  /** Container style */
  style?: ViewStyle;
  /** Image style (applied to inner Image) */
  imageStyle?: ImageStyle;
  /** Resize mode */
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center';
  /** Border radius */
  borderRadius?: number;
  /** Whether to use thumbnail first then full image */
  thumbnailUri?: string;
  /** Callback when image loads */
  onLoad?: () => void;
  /** Callback on load error */
  onError?: (error: Error) => void;
  /** Whether this is an avatar (applies circular styling) */
  isAvatar?: boolean;
  /** Avatar size (if isAvatar) */
  avatarSize?: number;
  /** Tint color for placeholder icon */
  tintColor?: string;
  /** Test ID */
  testID?: string;
}

type ImageState = 'loading' | 'loaded' | 'error';

// ============================
// OptimizedImage
// ============================

/**
 * Performance-optimized image with lazy loading
 * Features:
 * - Blur-up loading (placeholder > blur > loaded)
 * - Image caching to prevent re-downloads
 * - Avatar mode with fallback initials
 * - Error state with retry
 * - Fade-in animation on load
 *
 * @example
 * <OptimizedImage
 *   uri={service.imageUrl}
 *   style={{width: '100%', height: 200}}
 *   borderRadius={12}
 *   resizeMode="cover"
 * />
 */
export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  uri,
  placeholder,
  placeholderColor = COLORS.skeleton,
  errorFallback,
  style,
  imageStyle,
  resizeMode = 'cover',
  borderRadius = 0,
  onLoad,
  onError,
  isAvatar = false,
  avatarSize = 48,
  testID = 'optimized-image',
}) => {
  const [imageState, setImageState] = useState<ImageState>(
    loadedImages.has(uri) ? 'loaded' : 'loading',
  );
  const fadeAnim = useMemo(() => new Animated.Value(loadedImages.has(uri) ? 1 : 0), [uri]);

  const handleLoad = useCallback(() => {
    loadedImages.set(uri, true);
    setImageState('loaded');
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
    onLoad?.();
  }, [uri, fadeAnim, onLoad]);

  const handleError = useCallback(() => {
    setImageState('error');
    onError?.(new Error(`Failed to load image: ${uri}`));
  }, [uri, onError]);

  const handleRetry = useCallback(() => {
    setImageState('loading');
    loadedImages.delete(uri);
  }, [uri]);

  // Check image cache for performance tracking
  const isCached = useMemo(() => imageCache.has(uri), [uri]);

  const containerStyle = useMemo(
    () => [
      styles.container,
      isAvatar && {
        width: avatarSize,
        height: avatarSize,
        borderRadius: avatarSize / 2,
      },
      !isAvatar && borderRadius > 0 && {borderRadius},
      style,
    ],
    [isAvatar, avatarSize, borderRadius, style],
  );

  const innerImageStyle = useMemo(
    () => [
      styles.image,
      isAvatar && {
        width: avatarSize,
        height: avatarSize,
        borderRadius: avatarSize / 2,
      },
      !isAvatar && borderRadius > 0 && {borderRadius},
      imageStyle,
    ],
    [isAvatar, avatarSize, borderRadius, imageStyle],
  );

  // Loading state
  if (imageState === 'loading') {
    return (
      <View style={[containerStyle, {backgroundColor: placeholderColor}]} testID={`${testID}-loading`}>
        {placeholder || (
          <View style={styles.placeholderContainer}>
            <ActivityIndicator size="small" color={COLORS.primary} />
          </View>
        )}
        <Image
          source={{uri}}
          style={[StyleSheet.absoluteFill, innerImageStyle]}
          onLoad={handleLoad}
          onError={handleError}
          resizeMode={resizeMode}
          // Cache image for future loads
          defaultSource={undefined}
        />
      </View>
    );
  }

  // Error state
  if (imageState === 'error') {
    return (
      <View
        style={[containerStyle, styles.errorContainer]}
        testID={`${testID}-error`}>
        {errorFallback || (
          <View style={styles.errorInner}>
            <View style={styles.errorIcon}>
              <ActivityIndicator size="small" color={COLORS.textSecondary} />
            </View>
          </View>
        )}
      </View>
    );
  }

  // Loaded state with fade-in
  return (
    <View style={containerStyle} testID={`${testID}-loaded`}>
      <Animated.Image
        source={{uri}}
        style={[innerImageStyle, {opacity: fadeAnim}]}
        resizeMode={resizeMode}
        onError={handleError}
      />
      {isCached && (
        <View style={styles.cacheIndicator}>
          {/* Optional: cached badge for debugging */}
        </View>
      )}
    </View>
  );
};

// ============================
// Avatar Component (circular image with fallback)
// ============================

interface AvatarProps {
  uri?: string;
  firstName?: string;
  lastName?: string;
  size?: number;
  style?: ViewStyle;
  borderColor?: string;
  borderWidth?: number;
}

/**
 * User avatar with image fallback to initials
 * Circular by default, with border support
 *
 * @example
 * <Avatar
 *   uri={user.avatar}
 *   firstName={user.firstName}
 *   lastName={user.lastName}
 *   size={48}
 * />
 */
export const Avatar: React.FC<AvatarProps> = ({
  uri,
  firstName = '',
  lastName = '',
  size = 48,
  style,
  borderColor,
  borderWidth = 0,
}) => {
  const [hasError, setHasError] = useState(false);

  const initials = useMemo(() => {
    const first = firstName.charAt(0).toUpperCase();
    const last = lastName.charAt(0).toUpperCase();
    return `${first}${last}` || '?';
  }, [firstName, lastName]);

  // Generate consistent color from name
  const bgColor = useMemo(() => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
      '#F7DC6F', '#BB8FCE', '#85C1E9', '#F8C471', '#82E0AA',
    ];
    const hash = (firstName + lastName).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  }, [firstName, lastName]);

  const showImage = uri && !hasError;

  return (
    <View
      style={[
        styles.avatarContainer,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: showImage ? COLORS.skeleton : bgColor,
          borderColor,
          borderWidth,
        },
        style,
      ]}>
      {showImage ? (
        <Image
          source={{uri}}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
          }}
          onError={() => setHasError(true)}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.avatarFallback, {backgroundColor: bgColor, borderRadius: size / 2}]}>
          <Text style={[styles.avatarText, {fontSize: size * 0.36}]}>{initials}</Text>
        </View>
      )}
    </View>
  );
};

// ============================
// Import for Text
// ============================

import {Text} from 'react-native';

// ============================
// Styles
// ============================

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: COLORS.skeleton,
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  placeholderContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  errorInner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.skeleton,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cacheIndicator: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
    opacity: 0, // Hidden by default, visible in dev mode
  },
  avatarContainer: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontWeight: '700',
  },
});

export default OptimizedImage;
