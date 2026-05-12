/**
 * WorkersCorner - CertificationList Component
 * Multiple file upload manager for certifications
 * Shows list of selected certifications with add/remove functionality
 * Max 5 certifications
 */

import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {DocumentFile} from '@types';

interface CertificationListProps {
  certifications: DocumentFile[];
  onChange: (certifications: DocumentFile[]) => void;
  maxCount?: number;
  maxSizeMB?: number;
  error?: string;
}

const CertificationList: React.FC<CertificationListProps> = ({
  certifications,
  onChange,
  maxCount = 5,
  maxSizeMB = 10,
  error,
}) => {
  const colors = Colors.light;
  const [showPicker, setShowPicker] = useState(false);

  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  const validateFile = (file: any): string | null => {
    if (file.fileSize && file.fileSize > maxSizeBytes) {
      return `File exceeds ${maxSizeMB}MB limit`;
    }
    const accepted = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (file.type && !accepted.includes(file.type)) {
      return 'Only PDF, JPG, PNG files accepted';
    }
    return null;
  };

  const addCertifications = useCallback(
    (newFiles: DocumentFile[]) => {
      const combined = [...certifications, ...newFiles];
      if (combined.length > maxCount) {
        Alert.alert(
          'Limit Reached',
          `You can only upload up to ${maxCount} certifications.`,
        );
        onChange(combined.slice(0, maxCount));
      } else {
        onChange(combined);
      }
    },
    [certifications, onChange, maxCount],
  );

  const removeCertification = useCallback(
    (index: number) => {
      const updated = certifications.filter((_, i) => i !== index);
      onChange(updated);
    },
    [certifications, onChange],
  );

  const handleGalleryPick = useCallback(async () => {
    setShowPicker(false);
    try {
      const remainingSlots = maxCount - certifications.length;
      if (remainingSlots <= 0) {
        Alert.alert('Limit Reached', `Maximum ${maxCount} certifications allowed.`);
        return;
      }

      const result = await launchImageLibrary({
        mediaType: 'mixed',
        includeBase64: false,
        maxWidth: 2000,
        maxHeight: 2000,
        quality: 0.8,
        selectionLimit: remainingSlots,
      });

      if (result.didCancel || result.errorCode) return;

      const files: DocumentFile[] = [];
      for (const asset of result.assets || []) {
        const validationError = validateFile(asset);
        if (validationError) {
          Alert.alert('Invalid File', `${asset.fileName}: ${validationError}`);
          continue;
        }
        files.push({
          uri: asset.uri!,
          name: asset.fileName || 'certification',
          type: asset.type || 'application/octet-stream',
          size: asset.fileSize || 0,
        });
      }

      if (files.length > 0) {
        addCertifications(files);
      }
    } catch {
      Alert.alert('Error', 'Failed to pick files');
    }
  }, [certifications.length, maxCount, addCertifications]);

  const handleCameraCapture = useCallback(async () => {
    setShowPicker(false);
    try {
      if (certifications.length >= maxCount) {
        Alert.alert('Limit Reached', `Maximum ${maxCount} certifications allowed.`);
        return;
      }

      const result = await launchCamera({
        mediaType: 'photo',
        includeBase64: false,
        maxWidth: 2000,
        maxHeight: 2000,
        quality: 0.8,
        saveToPhotos: true,
      });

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
        name: asset.fileName || `camera_${Date.now()}.jpg`,
        type: asset.type || 'image/jpeg',
        size: asset.fileSize || 0,
      };

      addCertifications([docFile]);
    } catch {
      Alert.alert('Error', 'Failed to capture photo');
    }
  }, [certifications.length, maxCount, addCertifications]);

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isImage = (type?: string): boolean => type?.startsWith('image/') ?? false;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.label, {color: colors.textPrimary}]}>
          Certifications{' '}
          <Text style={{color: colors.textTertiary, fontWeight: '400'}}>
            (Optional)
          </Text>
        </Text>
        <Text style={[styles.count, {color: colors.textTertiary}]}>
          {certifications.length}/{maxCount}
        </Text>
      </View>

      <Text style={[styles.sublabel, {color: colors.textTertiary}]}>
        Trade certificates, diplomas, or other relevant documents
      </Text>

      {certifications.length > 0 && (
        <ScrollView
          style={styles.list}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled>
          {certifications.map((cert, index) => (
            <View
              key={`${cert.uri}-${index}`}
              style={[
                styles.certItem,
                {backgroundColor: colors.card},
                Shadows.sm,
              ]}>
              {isImage(cert.type) ? (
                <Image
                  source={{uri: cert.uri}}
                  style={styles.thumbnail}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={[
                    styles.fileIcon,
                    {backgroundColor: colors.primary + '15'},
                  ]}>
                  <Icon
                    name="file-document"
                    size={22}
                    color={colors.primary}
                  />
                </View>
              )}
              <View style={styles.fileInfo}>
                <Text
                  style={[styles.fileName, {color: colors.textPrimary}]}
                  numberOfLines={1}>
                  {cert.name}
                </Text>
                {cert.size ? (
                  <Text
                    style={[
                      styles.fileSize,
                      {color: colors.textTertiary},
                    ]}>
                    {formatFileSize(cert.size)}
                  </Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={[styles.removeBtn, {backgroundColor: colors.errorLight}]}
                onPress={() => removeCertification(index)}
                accessibilityLabel={`Remove ${cert.name}`}
                accessibilityRole="button">
                <Icon name="close" size={16} color={colors.error} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      {certifications.length < maxCount && (
        <TouchableOpacity
          style={[
            styles.addButton,
            {
              borderColor: colors.primary,
              backgroundColor: colors.primary + '08',
            },
          ]}
          onPress={() => setShowPicker(true)}
          accessibilityLabel="Add certification"
          accessibilityRole="button">
          <Icon name="plus" size={20} color={colors.primary} />
          <Text style={[styles.addText, {color: colors.primary}]}>
            Add Certification
          </Text>
        </TouchableOpacity>
      )}

      {error && (
        <Text style={[styles.error, {color: colors.error}]}>{error}</Text>
      )}

      {/* Picker Options */}
      {showPicker && (
        <View style={styles.pickerOverlay}>
          <TouchableOpacity
            style={styles.pickerBackdrop}
            onPress={() => setShowPicker(false)}
            accessibilityLabel="Close picker"
          />
          <View
            style={[styles.pickerSheet, {backgroundColor: colors.card}]}>
            <Text
              style={[styles.pickerTitle, {color: colors.textPrimary}]}>
              Add Certification
            </Text>
            <TouchableOpacity
              style={styles.pickerOption}
              onPress={handleCameraCapture}
              accessibilityLabel="Take photo"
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
                  Take a photo of your certificate
                </Text>
              </View>
              <Icon name="chevron-right" size={20} color={colors.gray400} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.pickerOption}
              onPress={handleGalleryPick}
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
              onPress={() => setShowPicker(false)}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  label: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  count: {
    fontSize: FontSize.bodySmall,
  },
  sublabel: {
    fontSize: FontSize.caption,
    marginBottom: Spacing.md,
  },
  list: {
    maxHeight: 280,
    marginBottom: Spacing.md,
  },
  certItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.sm,
  },
  thumbnail: {
    width: 44,
    height: 44,
    borderRadius: Spacing.radiusMd,
    backgroundColor: Colors.light.gray200,
  },
  fileIcon: {
    width: 44,
    height: 44,
    borderRadius: Spacing.radiusMd,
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
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: Spacing.radiusSm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Spacing.radiusLg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    gap: Spacing.sm,
  },
  addText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  error: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
    color: Colors.light.error,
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

export default CertificationList;
