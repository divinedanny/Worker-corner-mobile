/**
 * WorkersCorner - DocumentPreview Component
 * Full-screen document viewer for PDFs and images
 * Uses react-native-pdf for PDFs, Image zoom/pan for images
 * Shows metadata: uploaded date, file size
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  ActivityIndicator,
  Alert,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Pdf from 'react-native-pdf';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {DocumentFile} from '@types';

const {width: SCREEN_W, height: SCREEN_H} = Dimensions.get('window');

interface DocumentPreviewProps {
  visible: boolean;
  document: DocumentFile | null;
  onClose: () => void;
  uploadedAt?: string;
}

const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  visible,
  document,
  onClose,
  uploadedAt,
}) => {
  const colors = Colors.light;
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  if (!document) return null;

  const isImage = document.type?.startsWith('image/');
  const isPdf = document.type === 'application/pdf';

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateStr?: string): string => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleError = (error: any) => {
    console.error('[DocumentPreview] Load error:', error);
    setLoadError('Failed to load document. Please try again.');
    setIsLoading(false);
  };

  const handleLoadComplete = (numberOfPages?: number) => {
    setIsLoading(false);
    if (numberOfPages) {
      setPageCount(numberOfPages);
    }
  };

  const handleShare = async () => {
    try {
      // In a real implementation, use react-native-share
      Alert.alert('Share', 'Sharing functionality would open here');
    } catch {
      Alert.alert('Error', 'Failed to share document');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      onRequestClose={onClose}
      statusBarTranslucent>
      <View
        style={[styles.container, {backgroundColor: colors.gray900}]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            accessibilityLabel="Close preview"
            accessibilityRole="button">
            <Icon name="close" size={24} color="#FFF" />
          </TouchableOpacity>

          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {document.name}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>
                {formatFileSize(document.size)}
              </Text>
              {uploadedAt && (
                <>
                  <Text style={styles.metaDot}> · </Text>
                  <Text style={styles.metaText}>
                    {formatDate(uploadedAt)}
                  </Text>
                </>
              )}
              {isPdf && pageCount > 0 && (
                <>
                  <Text style={styles.metaDot}> · </Text>
                  <Text style={styles.metaText}>
                    {pageCount} page{pageCount !== 1 ? 's' : ''}
                  </Text>
                </>
              )}
            </View>
          </View>

          <TouchableOpacity
            style={styles.shareBtn}
            onPress={handleShare}
            accessibilityLabel="Share document"
            accessibilityRole="button">
            <Icon name="share-variant" size={22} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Page indicator for PDFs */}
        {isPdf && pageCount > 1 && (
          <View style={styles.pageIndicator}>
            <Text style={styles.pageIndicatorText}>
              Page {currentPage} of {pageCount}
            </Text>
          </View>
        )}

        {/* Document Content */}
        <View style={styles.content}>
          {loadError ? (
            <View style={styles.errorContainer}>
              <Icon
                name="file-alert-outline"
                size={56}
                color={colors.gray500}
              />
              <Text style={styles.errorText}>{loadError}</Text>
              <TouchableOpacity
                style={[
                  styles.retryBtn,
                  {backgroundColor: colors.primary},
                ]}
                onPress={() => {
                  setLoadError(null);
                  setIsLoading(true);
                }}
                accessibilityLabel="Retry loading"
                accessibilityRole="button">
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {isImage && (
                <Image
                  source={{uri: document.uri}}
                  style={styles.imageViewer}
                  resizeMode="contain"
                  onLoadStart={() => setIsLoading(true)}
                  onLoadEnd={() => setIsLoading(false)}
                  onError={() => {
                    setLoadError('Failed to load image');
                    setIsLoading(false);
                  }}
                />
              )}

              {isPdf && (
                <Pdf
                  source={{uri: document.uri, cache: true}}
                  style={styles.pdfViewer}
                  onLoadComplete={handleLoadComplete}
                  onPageChanged={setCurrentPage}
                  onError={handleError}
                  activityIndicator={
                    <ActivityIndicator
                      size="large"
                      color={colors.primary}
                    />
                  }
                />
              )}

              {!isImage && !isPdf && (
                <View style={styles.unsupportedContainer}>
                  <Icon
                    name="file-question-outline"
                    size={56}
                    color={colors.gray500}
                  />
                  <Text style={styles.unsupportedText}>
                    This file type cannot be previewed
                  </Text>
                  <Text
                    style={[
                      styles.unsupportedSub,
                      {color: colors.gray500},
                    ]}>
                    Type: {document.type || 'Unknown'}
                  </Text>
                </View>
              )}

              {isLoading && (
                <View
                  style={[
                    styles.loadingOverlay,
                    {backgroundColor: colors.gray900},
                  ]}>
                  <ActivityIndicator
                    size="large"
                    color={colors.primary}
                  />
                  <Text
                    style={[
                      styles.loadingText,
                      {color: colors.gray400},
                    ]}>
                    Loading document...
                  </Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* Bottom toolbar */}
        <View style={[styles.toolbar, {backgroundColor: colors.gray800}]}>
          <TouchableOpacity
            style={styles.toolbarBtn}
            onPress={onClose}
            accessibilityLabel="Close"
            accessibilityRole="button">
            <Icon name="close" size={22} color="#FFF" />
            <Text style={styles.toolbarBtnText}>Close</Text>
          </TouchableOpacity>

          {isPdf && (
            <>
              <TouchableOpacity
                style={[
                  styles.toolbarBtn,
                  currentPage <= 1 && styles.toolbarBtnDisabled,
                ]}
                disabled={currentPage <= 1}
                onPress={() => setCurrentPage(p => Math.max(1, p - 1))}
                accessibilityLabel="Previous page"
                accessibilityRole="button">
                <Icon name="chevron-left" size={22} color="#FFF" />
                <Text style={styles.toolbarBtnText}>Prev</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.toolbarBtn,
                  currentPage >= pageCount && styles.toolbarBtnDisabled,
                ]}
                disabled={currentPage >= pageCount}
                onPress={() =>
                  setCurrentPage(p => Math.min(pageCount, p + 1))
                }
                accessibilityLabel="Next page"
                accessibilityRole="button">
                <Icon name="chevron-right" size={22} color="#FFF" />
                <Text style={styles.toolbarBtnText}>Next</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xl + 20,
    paddingBottom: Spacing.md,
    minHeight: 70,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Spacing.radiusRound,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
    marginHorizontal: Spacing.md,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xxs,
  },
  metaText: {
    color: '#FFFFFF99',
    fontSize: FontSize.caption,
  },
  metaDot: {
    color: '#FFFFFF66',
    fontSize: FontSize.caption,
  },
  shareBtn: {
    width: 40,
    height: 40,
    borderRadius: Spacing.radiusRound,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageIndicator: {
    position: 'absolute',
    top: Spacing.xl + 80,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: Spacing.radiusRound,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    zIndex: 10,
  },
  pageIndicatorText: {
    color: '#FFF',
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageViewer: {
    width: SCREEN_W,
    height: SCREEN_H - 180,
  },
  pdfViewer: {
    flex: 1,
    width: SCREEN_W,
    height: SCREEN_H - 180,
    backgroundColor: '#1F2937',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: FontSize.body,
  },
  errorContainer: {
    alignItems: 'center',
    padding: Spacing.xxl,
  },
  errorText: {
    color: '#FFF',
    fontSize: FontSize.body,
    textAlign: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  retryBtn: {
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.md,
    borderRadius: Spacing.radiusLg,
  },
  retryBtnText: {
    color: '#FFF',
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
  },
  unsupportedContainer: {
    alignItems: 'center',
    padding: Spacing.xxl,
  },
  unsupportedText: {
    color: '#FFF',
    fontSize: FontSize.h5,
    textAlign: 'center',
    marginTop: Spacing.lg,
  },
  unsupportedSub: {
    fontSize: FontSize.body,
    marginTop: Spacing.sm,
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingBottom: Spacing.xl + 10,
  },
  toolbarBtn: {
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    opacity: 1,
  },
  toolbarBtnDisabled: {
    opacity: 0.4,
  },
  toolbarBtnText: {
    color: '#FFF',
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
});

export default DocumentPreview;
