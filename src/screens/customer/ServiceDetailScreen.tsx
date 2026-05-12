/**
 * WorkersCorner - ServiceDetailScreen (Customer)
 * Worker profile header, service details, reviews, location map,
 * Book Now button (sticky bottom), share and report buttons
 */

import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors, ClassificationColors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import {useLocation, formatDistance, formatPriceDisplay} from '@hooks/useLocation';
import serviceApi from '@services/serviceApi';
import reviewApi from '@services/reviewApi';
import {ServiceSearchResult} from '@services/serviceApi';
import {Review, WorkerReviewSummary} from '@services/reviewApi';
import Button from '@components/common/Button';
import Avatar from '@components/common/Avatar';
import MapView, {Marker, PROVIDER_GOOGLE} from 'react-native-maps';

const {width: SCREEN_WIDTH} = Dimensions.get('window');

// ============================
// Star Rating Component
// ============================
const StarRating: React.FC<{rating: number; size?: number}> = ({
  rating,
  size = 16,
}) => {
  const fullStars = Math.floor(rating);
  const halfStar = rating - fullStars >= 0.5;
  const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);

  return (
    <View style={styles.starRow}>
      {Array.from({length: fullStars}).map((_, i) => (
        <Icon key={`f-${i}`} name="star" size={size} color={Colors.light.warning} />
      ))}
      {halfStar && (
        <Icon name="star-half-full" size={size} color={Colors.light.warning} />
      )}
      {Array.from({length: emptyStars}).map((_, i) => (
        <Icon
          key={`e-${i}`}
          name="star-outline"
          size={size}
          color={Colors.light.gray300}
        />
      ))}
    </View>
  );
};

// ============================
// Review Card Component
// ============================
const ReviewCard: React.FC<{review: Review}> = ({review}) => {
  const colors = Colors.light;
  return (
    <View style={[styles.reviewCard, {borderBottomColor: colors.border}]}>
      <View style={styles.reviewHeader}>
        <Avatar
          firstName={review.reviewerName}
          size="sm"
          uri={review.reviewerAvatar}
        />
        <View style={styles.reviewHeaderInfo}>
          <Text style={[styles.reviewName, {color: colors.textPrimary}]}>
            {review.reviewerName}
          </Text>
          <Text style={[styles.reviewDate, {color: colors.textTertiary}]}>
            {new Date(review.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <StarRating rating={review.rating} size={14} />
      </View>
      {review.comment && (
        <Text style={[styles.reviewComment, {color: colors.textSecondary}]}>
          {review.comment}
        </Text>
      )}
    </View>
  );
};

// ============================
// Main ServiceDetailScreen
// ============================
const ServiceDetailScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const colors = Colors.light;
  const {currentLocation} = useLocation();
  const addRecentlyViewed = useStore(state => state.addRecentlyViewed);

  const {serviceId} = route.params || {};

  const [service, setService] = useState<ServiceSearchResult | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewSummary, setReviewSummary] = useState<WorkerReviewSummary | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  // Fetch service details
  useEffect(() => {
    const loadService = async () => {
      if (!serviceId) return;
      try {
        setIsLoading(true);
        const data = await serviceApi.getServiceDetail(
          serviceId,
          currentLocation?.lat,
          currentLocation?.lng,
        );
        setService(data);
        addRecentlyViewed(data);
      } catch (error) {
        console.error('[ServiceDetail] Failed to load service:', error);
        Alert.alert('Error', 'Failed to load service details');
      } finally {
        setIsLoading(false);
      }
    };
    loadService();
  }, [serviceId, currentLocation, addRecentlyViewed]);

  // Fetch reviews
  useEffect(() => {
    const loadReviews = async () => {
      if (!service?.owner?.id) return;
      try {
        setIsLoadingReviews(true);
        const [reviewsData, summaryData] = await Promise.all([
          reviewApi.getWorkerReviews(service.owner.id, 1, 10),
          reviewApi.getWorkerReviewSummary(service.owner.id),
        ]);
        setReviews(reviewsData.data);
        setReviewSummary(summaryData);
      } catch {
        // Silently fail - reviews are optional
      } finally {
        setIsLoadingReviews(false);
      }
    };
    loadReviews();
  }, [service?.owner?.id]);

  // Share service
  const handleShare = useCallback(async () => {
    if (!service) return;
    try {
      await Share.share({
        title: `${service.owner?.firstName}'s ${service.taxonomy?.professionSkill} Service`,
        message: `Check out ${service.owner?.firstName} ${service.owner?.lastName} on WorkersCorner! ${service.taxonomy?.professionSkill} - ${formatPriceDisplay(service.rate, service.priceType)}`,
      });
    } catch {
      // Cancelled
    }
  }, [service]);

  // Report service
  const handleReport = useCallback(() => {
    Alert.alert(
      'Report Service',
      'What would you like to report?',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Inappropriate Content', onPress: () => submitReport('INAPPROPRIATE')},
        {text: 'False Information', onPress: () => submitReport('FALSE_INFO')},
        {text: 'Spam', onPress: () => submitReport('SPAM')},
        {text: 'Other', onPress: () => submitReport('OTHER')},
      ],
    );
  }, []);

  const submitReport = useCallback((reason: string) => {
    Alert.alert('Report Submitted', 'Thank you for your report. We will review it shortly.');
    console.log('[ServiceDetail] Report submitted:', reason);
  }, []);

  // Book now
  const handleBook = useCallback(() => {
    if (!service) return;
    navigation.navigate('Booking' as never, {serviceId: service.id} as never);
  }, [service, navigation]);

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent, {backgroundColor: colors.background}]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, {color: colors.textSecondary}]}>
          Loading service details...
        </Text>
      </View>
    );
  }

  if (!service) {
    return (
      <View style={[styles.container, styles.centerContent, {backgroundColor: colors.background}]}>
        <Icon name="alert-circle-outline" size={48} color={colors.gray300} />
        <Text style={[styles.emptyTitle, {color: colors.textSecondary}]}>
          Service not found
        </Text>
        <Button
          title="Go Back"
          variant="primary"
          size="md"
          onPress={() => navigation.goBack()}
          style={{marginTop: Spacing.lg}}
        />
      </View>
    );
  }

  const classification = service.taxonomy?.classification || 'PRIMARY';
  const color = ClassificationColors[classification] || colors.gray400;
  const workerLocation = service.owner?.location;
  const avgRating = reviewSummary?.averageRating || service.workerRating || service.rating || 0;
  const totalReviews = reviewSummary?.totalReviews || service.reviewCount || 0;

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header with back and actions */}
        <View style={[styles.header, {backgroundColor: colors.surface}]}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}>
            <Icon name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={handleShare}
              style={[styles.iconBtn, {backgroundColor: colors.gray100}]}>
              <Icon name="share-variant" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleReport}
              style={[styles.iconBtn, {backgroundColor: colors.gray100}]}>
              <Icon name="flag-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Worker Profile Header */}
        <View style={[styles.profileHeader, {backgroundColor: colors.surface}]}>
          <Avatar
            firstName={service.owner?.firstName}
            lastName={service.owner?.lastName}
            uri={service.owner?.avatar}
            size="xxl"
          />
          <View style={styles.profileInfo}>
            <Text style={[styles.workerName, {color: colors.textPrimary}]}>
              {service.owner?.firstName} {service.owner?.lastName}
            </Text>
            <View style={styles.ratingContainer}>
              <StarRating rating={avgRating} />
              <Text style={[styles.ratingText, {color: colors.textSecondary}]}>
                {avgRating.toFixed(1)} ({totalReviews} reviews)
              </Text>
            </View>
            <View style={[styles.classBadge, {backgroundColor: color + '20'}]}>
              <View
                style={[styles.classDot, {backgroundColor: color}]}
              />
              <Text style={[styles.classText, {color}]}>{classification}</Text>
            </View>
          </View>
        </View>

        {/* About Section */}
        {(service.owner?.bio || service.description) && (
          <View style={[styles.section, {backgroundColor: colors.card}]}>
            <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
              About
            </Text>
            {service.owner?.bio && (
              <Text style={[styles.bioText, {color: colors.textSecondary}]}>
                {service.owner.bio}
              </Text>
            )}
            {service.description && (
              <Text style={[styles.bioText, {color: colors.textSecondary}]}>
                {service.description}
              </Text>
            )}
          </View>
        )}

        {/* Service Details */}
        <View style={[styles.section, {backgroundColor: colors.card}]}>
          <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
            Service Details
          </Text>
          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Icon name="briefcase" size={20} color={colors.primary} />
              <Text style={[styles.detailLabel, {color: colors.textTertiary}]}>
                Profession
              </Text>
              <Text
                style={[styles.detailValue, {color: colors.textPrimary}]}
                numberOfLines={1}>
                {service.taxonomy?.professionSkill}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="domain" size={20} color={colors.primary} />
              <Text style={[styles.detailLabel, {color: colors.textTertiary}]}>
                Industry
              </Text>
              <Text
                style={[styles.detailValue, {color: colors.textPrimary}]}
                numberOfLines={1}>
                {service.taxonomy?.industryType}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="cash" size={20} color={colors.primary} />
              <Text style={[styles.detailLabel, {color: colors.textTertiary}]}>
                Rate
              </Text>
              <Text style={[styles.detailValue, {color: colors.primary}]}>
                {formatPriceDisplay(service.rate, service.priceType)}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="clock-outline" size={20} color={colors.primary} />
              <Text style={[styles.detailLabel, {color: colors.textTertiary}]}>
                Type
              </Text>
              <Text
                style={[styles.detailValue, {color: colors.textPrimary}]}
                numberOfLines={1}>
                {service.priceType}
              </Text>
            </View>
          </View>
        </View>

        {/* Location Map */}
        {workerLocation?.latitude && workerLocation?.longitude && (
          <View style={[styles.section, {backgroundColor: colors.card}]}>
            <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
              Location
            </Text>
            <View style={styles.mapContainer}>
              <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                initialRegion={{
                  latitude: workerLocation.latitude,
                  longitude: workerLocation.longitude,
                  latitudeDelta: 0.02,
                  longitudeDelta: 0.02,
                }}
                scrollEnabled={false}
                zoomEnabled={false}
                rotateEnabled={false}
                pitchEnabled={false}>
                <Marker
                  coordinate={{
                    latitude: workerLocation.latitude,
                    longitude: workerLocation.longitude,
                  }}>
                  <View style={[styles.mapPin, {backgroundColor: color}]}>
                    <Icon name="map-marker" size={16} color="#FFF" />
                  </View>
                </Marker>
              </MapView>
            </View>
            {service.distance && (
              <View style={styles.distanceRow}>
                <Icon name="map-marker-distance" size={16} color={colors.textTertiary} />
                <Text style={[styles.distanceText, {color: colors.textSecondary}]}>
                  {formatDistance(service.distance)} from your location
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Reviews Section */}
        <View style={[styles.section, {backgroundColor: colors.card}]}>
          <View style={styles.reviewsHeader}>
            <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
              Reviews
            </Text>
            {totalReviews > 0 && (
              <Text style={[styles.reviewCount, {color: colors.textTertiary}]}>
                {totalReviews} review{totalReviews !== 1 ? 's' : ''}
              </Text>
            )}
          </View>

          {/* Rating breakdown */}
          {reviewSummary && (
            <View style={styles.ratingBreakdown}>
              {[5, 4, 3, 2, 1].map(star => {
                const count =
                  star === 5
                    ? reviewSummary.fiveStars
                    : star === 4
                    ? reviewSummary.fourStars
                    : star === 3
                    ? reviewSummary.threeStars
                    : star === 2
                    ? reviewSummary.twoStars
                    : reviewSummary.oneStar;
                const percentage =
                  totalReviews > 0 ? (count / totalReviews) * 100 : 0;
                return (
                  <View key={star} style={styles.ratingBar}>
                    <Text style={[styles.ratingBarLabel, {color: colors.textSecondary}]}>
                      {star}
                    </Text>
                    <Icon name="star" size={12} color={colors.warning} />
                    <View
                      style={[
                        styles.ratingBarTrack,
                        {backgroundColor: colors.gray200},
                      ]}>
                      <View
                        style={[
                          styles.ratingBarFill,
                          {
                            backgroundColor: colors.warning,
                            width: `${percentage}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.ratingBarCount, {color: colors.textTertiary}]}>
                      {count}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* Review list */}
          {isLoadingReviews ? (
            <ActivityIndicator
              size="small"
              color={colors.primary}
              style={{marginVertical: Spacing.lg}}
            />
          ) : reviews.length > 0 ? (
            reviews.map(review => <ReviewCard key={review.id} review={review} />)
          ) : (
            <View style={styles.noReviews}>
              <Icon name="comment-outline" size={32} color={colors.gray300} />
              <Text style={[styles.noReviewsText, {color: colors.textTertiary}]}>
                No reviews yet
              </Text>
            </View>
          )}
        </View>

        {/* Bottom padding for sticky button */}
        <View style={{height: 100}} />
      </ScrollView>

      {/* Sticky Book Now button */}
      <View style={[styles.stickyFooter, {backgroundColor: colors.surface}]}>
        <View style={styles.priceContainer}>
          <Text style={[styles.priceLabel, {color: colors.textTertiary}]}>
            Starting from
          </Text>
          <Text style={[styles.stickyPrice, {color: colors.primary}]}>
            {formatPriceDisplay(service.rate, service.priceType)}
          </Text>
        </View>
        <Button
          title="Book Now"
          size="lg"
          onPress={handleBook}
          style={styles.bookBtn}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: FontSize.body,
  },
  emptyTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginTop: Spacing.md,
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: 50,
    paddingBottom: Spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Spacing.radiusMd,
  },
  headerActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Spacing.radiusRound,
  },
  // Profile Header
  profileHeader: {
    alignItems: 'center',
    paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  profileInfo: {
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  workerName: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  starRow: {
    flexDirection: 'row',
    gap: 2,
  },
  ratingText: {
    fontSize: FontSize.bodySmall,
  },
  classBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Spacing.radiusMd,
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  classDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  classText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
    textTransform: 'uppercase',
  },
  // Section
  section: {
    marginTop: Spacing.md,
    padding: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  // About
  bioText: {
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  // Details Grid
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  detailItem: {
    width: '47%',
    gap: Spacing.xxs,
  },
  detailLabel: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  detailValue: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  // Map
  mapContainer: {
    borderRadius: Spacing.radiusLg,
    overflow: 'hidden',
    height: 200,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapPin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  distanceText: {
    fontSize: FontSize.bodySmall,
  },
  // Reviews
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewCount: {
    fontSize: FontSize.bodySmall,
  },
  ratingBreakdown: {
    marginBottom: Spacing.lg,
    gap: Spacing.xs,
  },
  ratingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  ratingBarLabel: {
    width: 16,
    fontSize: FontSize.bodySmall,
    textAlign: 'right',
  },
  ratingBarTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  ratingBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  ratingBarCount: {
    width: 24,
    fontSize: FontSize.bodySmall,
    textAlign: 'right',
  },
  // Review Card
  reviewCard: {
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  reviewHeaderInfo: {
    flex: 1,
  },
  reviewName: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  reviewDate: {
    fontSize: FontSize.caption,
    marginTop: 2,
  },
  reviewComment: {
    fontSize: FontSize.body,
    marginTop: Spacing.sm,
    lineHeight: 20,
  },
  noReviews: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  noReviewsText: {
    fontSize: FontSize.body,
    marginTop: Spacing.sm,
  },
  // Sticky Footer
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  priceContainer: {
    flex: 1,
  },
  priceLabel: {
    fontSize: FontSize.caption,
  },
  stickyPrice: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
  },
  bookBtn: {
    width: 140,
  },
});

export default ServiceDetailScreen;
