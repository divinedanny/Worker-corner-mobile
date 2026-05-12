/**
 * WorkersCorner - DocumentUploader Component
 * Reusable single file upload with dashed border area, preview, validation
 * Props: onSelect, onRemove, acceptedTypes, maxSize, label, required
 */

import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {DocumentFile} from '@types';

interface DocumentUploaderProps {
  label: string;
  onSelect: (file: DocumentFile) => void;
  onRemove: () => void;
  selectedFile?: DocumentFile | null;
  acceptedTypes?: string[];
  maxSizeMB?: number;
  required?: boolean;
  error?: string;
  helperText?: string;
}

const DEFAULT_ACCEPTED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
];

const DocumentUploader: React.FC<DocumentUploaderProps> = ({
  label,
  onSelect,
  onRemove,
  selectedFile,
  acceptedTypes = DEFAULT_ACCEPTED_TYPES,
  maxSizeMB = 10,
  required = false,
  error,
  helperText,
}) => {
  const colors = Colors.light;
  const [isUploading, setIsUploading] = useState(false);
  const [showPickerOptions, setShowPickerOptions] = useState(false);

  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  const validateFile = (file: any): string | null => {
    if (file.fileSize && file.fileSize > maxSizeBytes) {
      return `File size exceeds ${maxSizeMB}MB limit`;
    }
    if (file.type && !acceptedTypes.includes(file.type)) {
      return `Unsupported file type. Accepted: ${acceptedTypes.map(t => t.split('/')[1].toUpperCase()).join(', ')}`;
    }
    return null;
  };

  const handleFileSelected = useCallback(
    (result: any) => {
      if (result.didCancel || result.errorCode) return;

      const asset = result.assets?.[0];
      if (!asset) return;

      const validationError = validateFile(asset);
      if (validationError) {
        Alert.alert('Invalid File', validationError);
        return;
      }

      const docFile: DocumentFile = {
        uri: asset.uri!,
        name: asset.fileName || 'document',
        type: asset.type || 'application/octet-stream',
        size: asset.fileSize || 0,
      };

      onSelect(docFile);
    },
    [onSelect, acceptedTypes, maxSizeBytes],
  );

  const openGallery = useCallback(async () => {
    setShowPickerOptions(false);
    setIsUploading(true);
    try {
      const result = await launchImageLibrary({
        mediaType: 'mixed',
        includeBase64: false,
        maxWidth: 2000,
        maxHeight: 2000,
        quality: 0.8,
        selectionLimit: 1,
      });
      handleFileSelected(result);
    } catch {
      Alert.alert('Error', 'Failed to open gallery');
    } finally {
      setIsUploading(false);
    }
  }, [handleFileSelected]);

  const openCamera = useCallback(async () => {
    setShowPickerOptions(false);
    setIsUploading(true);
    try {
      const result = await launchCamera({
        mediaType: 'photo',
        includeBase64: false,
        maxWidth: 2000,
        maxHeight: 2000,
        quality: 0.8,
        saveToPhotos: true,
      });
      handleFileSelected(result);
    } catch {
      Alert.alert('Error', 'Failed to open camera');
    } finally {
      setIsUploading(false);
    }
  }, [handleFileSelected]);

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isImage = selectedFile?.type?.startsWith('image/');
  const isPdf = selectedFile?.type === 'application/pdf';
  const borderColor = error
    ? colors.error
    : selectedFile
    ? colors.success
    : colors.border;
  const bgColor = selectedFile ? colors.successLight : colors.gray100;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, {color: colors.textPrimary}]}>
        {label}
        {required && <Text style={{color: colors.error}}> *</Text>}
        {!required && (
          <Text style={{color: colors.textTertiary, fontWeight: '400'}}>
            {' '}
            (Optional)
          </Text>
        )}
      </Text>

      {selectedFile ? (
        /* Selected file preview */
        <View
          style={[
            styles.previewContainer,
            {borderColor, backgroundColor: bgColor},
          ]}>
          <View style={styles.previewContent}>
            {isImage ? (
              <Image
                source={{uri: selectedFile.uri}}
                style={styles.previewImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.fileIconContainer}>
                <Icon
                  name={isPdf ? 'file-pdf-box' : 'file-document'}
                  size={40}
                  color={colors.primary}
                />
              </View>
            )}
            <View style={styles.fileInfo}>
              <Text
                style={[styles.fileName, {color: colors.textPrimary}]}
                numberOfLines={1}>
                {selectedFile.name}
              </Text>
              {selectedFile.size ? (
                <Text style={[styles.fileSize, {color: colors.textTertiary}]}>
                  {formatFileSize(selectedFile.size)}
                </Text>
              ) : null}
            </View>
            <View style={styles.fileActions}>
              <TouchableOpacity
                style={[styles.iconBtn, {backgroundColor: colors.gray200}]}
                onPress={() => setShowPickerOptions(true)}
                accessibilityLabel="Replace file"
                accessibilityRole="button">
                <Icon name="swap-horizontal" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.iconBtn, {backgroundColor: colors.errorLight}]}
                onPress={onRemove}
                accessibilityLabel="Remove file"
                accessibilityRole="button">
                <Icon name="trash-can-outline" size={18} color={colors.error} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        /* Upload area */
        <TouchableOpacity
          style={[
            styles.uploadArea,
            {borderColor, backgroundColor: bgColor},
          ]}
          onPress={() => setShowPickerOptions(true)}
          disabled={isUploading}
          accessibilityLabel={`Upload ${label}`}
          accessibilityRole="button">
          {isUploading ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <>
              <View
                style={[
                  styles.uploadIcon,
                  {backgroundColor: colors.primary + '15'},
                ]}>
                <Icon name="cloud-upload" size={28} color={colors.primary} />
              </View>
              <Text
                style={[styles.uploadText, {color: colors.textPrimary}]}>
                Tap to upload
              </Text>
              <Text
                style={[styles.uploadHint, {color: colors.textTertiary}]}>
                PDF, JPG, PNG up to {maxSizeMB}MB
              </Text>
            </>
          )}
        </TouchableOpacity>
      )}

      {helperText && !error && (
        <Text style={[styles.helper, {color: colors.textTertiary}]}>
          {helperText}
        </Text>
      )}
      {error && (
        <Text style={[styles.error, {color: colors.error}]}>{error}</Text>
      )}

      {/* Picker Options Modal */}
      {showPickerOptions && (
        <View style={styles.pickerOverlay}>
          <TouchableOpacity
            style={styles.pickerBackdrop}
            onPress={() => setShowPickerOptions(false)}
            accessibilityLabel="Close picker options"
          />
          <View
            style={[styles.pickerSheet, {backgroundColor: colors.card}]}>
            <Text
              style={[styles.pickerTitle, {color: colors.textPrimary}]}>
              Select Source
            </Text>
            <TouchableOpacity
              style={styles.pickerOption}
              onPress={openCamera}
              accessibilityLabel="Take photo with camera"
              accessibilityRole="button">
              <View
                style={[
                  styles.pickerIcon,
                  {backgroundColor: colors.primary + '15'},
                ]}>
                <Icon name="camera" size={24} color={colors.primary} />
              </View>
              <View style={styles.pickerText}>
                <Text
                  style={[
                    styles.pickerOptionTitle,
                    {color: colors.textPrimary},
                  ]}>
                  Camera
                </Text>
                <Text
                  style={[
                    styles.pickerOptionDesc,
                    {color: colors.textTertiary},
                  ]}>
                  Take a photo
                </Text>
              </View>
              <Icon name="chevron-right" size={20} color={colors.gray400} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.pickerOption}
              onPress={openGallery}
              accessibilityLabel="Choose from gallery"
              accessibilityRole="button">
              <View
                style={[
                  styles.pickerIcon,
                  {backgroundColor: colors.secondary + '15'},
                ]}>
                <Icon
                  name="image-multiple"
                  size={24}
                  color={colors.secondary}
                />
              </View>
              <View style={styles.pickerText}>
                <Text
                  style={[
                    styles.pickerOptionTitle,
                    {color: colors.textPrimary},
                  ]}>
                  Gallery
                </Text>
                <Text
                  style={[
                    styles.pickerOptionDesc,
                    {color: colors.textTertiary},
                  ]}>
                  Choose from your files
                </Text>
              </View>
              <Icon name="chevron-right" size={20} color={colors.gray400} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.pickerCancel,
                {borderTopColor: colors.border},
              ]}
              onPress={() => setShowPickerOptions(false)}
              accessibilityLabel="Cancel"
              accessibilityRole="button">
              <Text
                style={[styles.pickerCancelText, {color: colors.error}]}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
    marginBottom: Spacing.xs,
  },
  uploadArea: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
  },
  uploadIcon: {
    width: 56,
    height: 56,
    borderRadius: Spacing.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  uploadText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
    marginBottom: Spacing.xxs,
  },
  uploadHint: {
    fontSize: FontSize.bodySmall,
    textAlign: 'center',
  },
  previewContainer: {
    borderWidth: 2,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.md,
    backgroundColor: Colors.light.successLight,
  },
  previewContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewImage: {
    width: 56,
    height: 56,
    borderRadius: Spacing.radiusMd,
    backgroundColor: Colors.light.gray200,
  },
  fileIconContainer: {
    width: 56,
    height: 56,
    borderRadius: Spacing.radiusMd,
    backgroundColor: Colors.light.gray200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileInfo: {
    flex: 1,
    marginLeft: Spacing.md,
    marginRight: Spacing.sm,
  },
  fileName: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  fileSize: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  fileActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusSm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  helper: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
    marginLeft: Spacing.xs,
  },
  error: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
    marginLeft: Spacing.xs,
  },
  pickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    justifyContent: 'flex-end',
  },
  pickerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.light.overlay,
  },
  pickerSheet: {
    borderTopLeftRadius: Spacing.radiusXl,
    borderTopRightRadius: Spacing.radiusXl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    ...Shadows.xl,
  },
  pickerTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  pickerIcon: {
    width: 48,
    height: 48,
    borderRadius: Spacing.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerText: {
    flex: 1,
  },
  pickerOptionTitle: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
  },
  pickerOptionDesc: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  pickerCancel: {
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  pickerCancelText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
  },
});

export default DocumentUploader;
