/**
 * WorkersCorner - SearchScreen (Customer) - Complete Rewrite
 * Two view modes (Map/List) with geolocation-based service search
 * Features: Google Maps, service pins, bottom sheet detail, filters,
 * sort options, pull-to-refresh, infinite scroll
 */

import React, {useState, useCallback, useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
  Animated,
  Alert,
  StatusBar,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors, ClassificationColors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import {useLocation, formatDistance, formatPriceDisplay} from '@hooks/useLocation';
import serviceApi from '@services/serviceApi';
import {ServiceSearchResult} from '@services/serviceApi';
import {Classification} from '@constants/classifications';
import SearchBar from '@components/search/SearchBar';
import SearchFilters from '@components/search/SearchFilters';
import ServiceMap from '@components/map/ServiceMap';
import Button from '@components/common/Button';
import Avatar from '@components/common/Avatar';

const {height: SCREEN_HEIGHT} = Dimensions.get('window');
const BOTTOM_SHEET_MIN = 120;
const BOTTOM_SHEET_MAX = SCREEN_HEIGHT * 0.75;

type ViewMode = 'map' | 'list';

// ============================
// Service List Card Component
// ============================
const ServiceListCard: React.FC<{
  service: ServiceSearchResult;
  onPress: () => void;
  onBookPress: () => void;
}> = ({service, onPress, onBookPress}) => {
  const colors = Colors.light;
  const classification = service.taxonomy?.classification || 'PRIMARY';
  const color = ClassificationColors[classification] || colors.gray400;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[styles.card, {backgroundColor: colors.card}, Shadows.md]}
      onPress={onPress}>
      {/* Top row: Avatar + Name + Classification badge */}
      <View style={styles.cardHeader}>
        <Avatar
          firstName={service.owner?.firstName}
          lastName={service.owner?.lastName}
          uri={service.owner?.avatar}
          size="md"
        />
        <View style={styles.cardHeaderInfo}>
          <Text style={[styles.workerName, {color: colors.textPrimary}]}>
            {service.owner?.firstName} {service.owner?.lastName}
          </Text>
          <View style={styles.ratingRow}>
            <Icon name="star" size={14} color={colors.warning} />
            <Text style={[styles.ratingText, {color: colors.textSecondary}]}>
              {(service.workerRating || service.rating || 0).toFixed(1)} (
              {service.reviewCount || 0} reviews)
            </Text>
          </View>
        </View>
        <View style={[styles.classBadge, {backgroundColor: color + '20'}]}>
          <Text style={[styles.classText, {color}]}>{classification}</Text>
        </View>
      </View>

      {/* Profession and Industry */}
      <View style={styles.cardBody}>
        <Text style={[styles.profession, {color: colors.textPrimary}]}>
          {service.taxonomy?.professionSkill || service.taxonomy?.industryType}
        </Text>
        <Text style={[styles.industry, {color: colors.textTertiary}]}>
          {service.taxonomy?.industryType}
        </Text>
      </View>

      {/* Footer: Price + Distance + Book button */}
      <View style={styles.cardFooter}>
        <View style={styles.priceDistance}>
          <View style={styles.priceRow}>
            <Text style={[styles.price, {color: colors.primary}]}>
              {formatPriceDisplay(service.rate, service.priceType)}
            </Text>
          </View>
          <View style={styles.distanceRow}>
            <Icon name="map-marker-distance" size={14} color={colors.textTertiary} />
            <Text style={[styles.distance, {color: colors.textTertiary}]}>
              {service.distance ? formatDistance(service.distance) : 'Nearby'}
            </Text>
          </View>
        </View>
        <Button
          title="Book Now"
          size="sm"
          onPress={onBookPress}
          style={styles.bookBtn}
        />
      </View>
    </TouchableOpacity>
  );
};

// ============================
// Skeleton Loading Card
// ============================
const SkeletonCard: React.FC = () => {
  const colors = Colors.light;
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  const animatedStyle = {opacity: pulseAnim};

  return (
    <View style={[styles.card, {backgroundColor: colors.card}, Shadows.sm]}>
      <View style={styles.cardHeader}>
        <Animated.View
          style={[
            styles.skeletonAvatar,
            {backgroundColor: colors.gray200},
            animatedStyle,
          ]}
        />
        <View style={styles.skeletonTextContainer}>
          <Animated.View
            style={[
              styles.skeletonName,
              {backgroundColor: colors.gray200},
              animatedStyle,
            ]}
          />
          <Animated.View
            style={[
              styles.skeletonRating,
              {backgroundColor: colors.gray200},
              animatedStyle,
            ]}
          />
        </View>
      </View>
      <Animated.View
        style={[
          styles.skeletonProfession,
          {backgroundColor: colors.gray200},
          animatedStyle,
        ]}
      />
      <View style={styles.cardFooter}>
        <Animated.View
          style={[
            styles.skeletonPrice,
            {backgroundColor: colors.gray200},
            animatedStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.skeletonButton,
            {backgroundColor: colors.gray200},
            animatedStyle,
          ]}
        />
      </View>
    </View>
  );
};

// ============================
// Bottom Sheet Detail Component
// ============================
const ServiceBottomSheet: React.FC<{
  service: ServiceSearchResult | null;
  onClose: () => void;
  onBook: () => void;
}> = ({service, onClose, onBook}) => {
  const colors = Colors.light;
  const translateY = useRef(new Animated.Value(BOTTOM_SHEET_MIN)).current;
  const sheetHeight = useRef(BOTTOM_SHEET_MIN);
  const [isExpanded, setIsExpanded] = useState(false);

  // Animate sheet in/out
  useEffect(() => {
    if (service) {
      Animated.spring(translateY, {
        toValue: BOTTOM_SHEET_MIN,
        useNativeDriver: true,
        friction: 8,
      }).start();
      sheetHeight.current = BOTTOM_SHEET_MIN;
    } else {
      Animated.timing(translateY, {
        toValue: BOTTOM_SHEET_MAX + 50,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [service]);

  const handleExpand = useCallback(() => {
    if (!isExpanded) {
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        friction: 8,
      }).start();
      setIsExpanded(true);
    } else {
      Animated.spring(translateY, {
        toValue: BOTTOM_SHEET_MIN,
        useNativeDriver: true,
        friction: 8,
      }).start();
      setIsExpanded(false);
    }
  }, [isExpanded]);

  if (!service) return null;

  const classification = service.taxonomy?.classification || 'PRIMARY';
  const color = ClassificationColors[classification] || colors.gray400;

  return (
    <Animated.View
      style={[
        styles.bottomSheet,
        {
          backgroundColor: colors.surface,
          transform: [{translateY}],
        },
      ]}>
      {/* Drag handle */}
      <TouchableOpacity onPress={handleExpand} style={styles.dragHandle}>
        <View style={[styles.dragBar, {backgroundColor: colors.gray300}]} />
      </TouchableOpacity>

      {/* Worker info */}
      <View style={styles.sheetContent}>
        <View style={styles.sheetHeader}>
          <Avatar
            firstName={service.owner?.firstName}
            lastName={service.owner?.lastName}
            uri={service.owner?.avatar}
            size="lg"
          />
          <View style={styles.sheetHeaderInfo}>
            <Text style={[styles.sheetName, {color: colors.textPrimary}]}>
              {service.owner?.firstName} {service.owner?.lastName}
            </Text>
            <View style={styles.ratingRow}>
              <Icon name="star" size={14} color={colors.warning} />
              <Text style={[styles.sheetRating, {color: colors.textSecondary}]}>
                {(service.workerRating || service.rating || 0).toFixed(1)} ({' '}
                {service.reviewCount || 0} reviews)
              </Text>
            </View>
            <View style={[styles.classBadge, {backgroundColor: color + '20'}]}>
              <Text style={[styles.classText, {color}]}>{classification}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Icon name="close" size={22} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* Details */}
        <View style={styles.sheetDetails}>
          <View style={styles.detailRow}>
            <Icon name="briefcase" size={18} color={colors.textTertiary} />
            <View style={styles.detailText}>
              <Text style={[styles.detailLabel, {color: colors.textTertiary}]}>
                Profession
              </Text>
              <Text style={[styles.detailValue, {color: colors.textPrimary}]}>
                {service.taxonomy?.professionSkill}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Icon name="cash" size={18} color={colors.textTertiary} />
            <View style={styles.detailText}>
              <Text style={[styles.detailLabel, {color: colors.textTertiary}]}>
                Rate
              </Text>
              <Text style={[styles.detailValue, {color: colors.primary}]}>
                {formatPriceDisplay(service.rate, service.priceType)}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Icon name="map-marker" size={18} color={colors.textTertiary} />
            <View style={styles.detailText}>
              <Text style={[styles.detailLabel, {color: colors.textTertiary}]}>
                Distance
              </Text>
              <Text style={[styles.detailValue, {color: colors.textPrimary}]}>
                {service.distance
                  ? formatDistance(service.distance)
                  : 'Nearby'}{' '}
                from you
              </Text>
            </View>
          </View>
        </View>

        {/* Book Now button */}
        <Button
          title="Book Now"
          size="lg"
          onPress={onBook}
          style={styles.sheetBookBtn}
        />
      </View>
    </Animated.View>
  );
};

// ============================
// Main SearchScreen
// ============================
const SearchScreen: React.FC = () => {
  const colors = Colors.light;
  const navigation = useNavigation();
  const {
    searchResults,
    searchFilters,
    searchLocation,
    isSearching,
    searchPage,
    searchTotalPages,
    selectedService,
    setSearchResults,
    appendSearchResults,
    setSearchFilters,
    setSearchLocation,
    setIsSearching,
    setSelectedService,
    addRecentlyViewed,
    incrementSearchPage,
  } = useStore();

  const {
    getCurrentPosition,
    requestPermission,
    currentLocation,
    isLoading: locationLoading,
    error: locationError,
    permissionStatus,
  } = useLocation();

  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const hasMorePages = searchPage < searchTotalPages;

  // Count active filters (excluding search text)
  const activeFilterCount = [
    searchFilters.classification,
    searchFilters.industryTypeId,
    searchFilters.professionSkillId,
    searchFilters.priceType,
    searchFilters.minPrice,
    searchFilters.maxPrice,
    searchFilters.radiusKm !== 10,
    searchFilters.sortBy !== 'distance',
  ].filter(Boolean).length;

  // Request location and perform initial search on mount
  useEffect(() => {
    const init = async () => {
      if (permissionStatus !== 'granted') {
        const granted = await requestPermission();
        if (!granted) return;
      }
      const coords = await getCurrentPosition();
      if (coords) {
        setSearchLocation(coords);
      }
    };
    init();
  }, []);

  // Search whenever filters or location change
  useEffect(() => {
    if (searchLocation) {
      performSearch(1);
    }
  }, [
    searchLocation,
    searchFilters.classification,
    searchFilters.industryTypeId,
    searchFilters.professionSkillId,
    searchFilters.priceType,
    searchFilters.minPrice,
    searchFilters.maxPrice,
    searchFilters.radiusKm,
    searchFilters.sortBy,
  ]);

  // Debounced text search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchLocation) {
        performSearch(1);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const performSearch = useCallback(
    async (page = 1, append = false) => {
      if (!searchLocation) return;

      if (page === 1) {
        setIsSearching(true);
      } else {
        setIsLoadingMore(true);
      }

      try {
        const params = {
          lat: searchLocation.lat,
          lng: searchLocation.lng,
          radius_km: searchFilters.radiusKm,
          profession: searchQuery || undefined,
          classification: searchFilters.classification || undefined,
          industry_type_id: searchFilters.industryTypeId || undefined,
          profession_skill_id: searchFilters.professionSkillId || undefined,
          price_type: searchFilters.priceType || undefined,
          min_price: searchFilters.minPrice || undefined,
          max_price: searchFilters.maxPrice || undefined,
          sort_by: searchFilters.sortBy,
          page,
          limit: 20,
        };

        const response = await serviceApi.searchServices(params);

        if (append) {
          appendSearchResults(
            response.data,
            response.total,
            response.page,
            response.totalPages,
          );
        } else {
          setSearchResults(
            response.data,
            response.total,
            response.page,
            response.totalPages,
          );
        }
      } catch (error: any) {
        console.error('[SearchScreen] Search failed:', error);
        if (!append) {
          setSearchResults([], 0, 1, 0);
        }
      } finally {
        setIsSearching(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [
      searchLocation,
      searchFilters,
      searchQuery,
      setSearchResults,
      appendSearchResults,
      setIsSearching,
    ],
  );

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    performSearch(1);
  }, [performSearch]);

  const handleLoadMore = useCallback(() => {
    if (!isLoadingMore && hasMorePages) {
      incrementSearchPage();
      performSearch(searchPage + 1, true);
    }
  }, [isLoadingMore, hasMorePages, searchPage, incrementSearchPage, performSearch]);

  const handleMarkerPress = useCallback(
    (service: ServiceSearchResult) => {
      setSelectedService(service);
      addRecentlyViewed(service);
    },
    [setSelectedService, addRecentlyViewed],
  );

  const handleBookPress = useCallback(
    (service: ServiceSearchResult) => {
      addRecentlyViewed(service);
      navigation.navigate('Booking' as never, {serviceId: service.id} as never);
    },
    [navigation, addRecentlyViewed],
  );

  const handleMyLocation = useCallback(async () => {
    const coords = await getCurrentPosition();
    if (coords) {
      setSearchLocation(coords);
    }
  }, [getCurrentPosition, setSearchLocation]);

  const handleFilterApply = useCallback(
    (filters: Partial<typeof searchFilters>) => {
      setSearchFilters(filters);
    },
    [setSearchFilters],
  );

  const handleFilterReset = useCallback(() => {
    setSearchFilters({
      classification: null,
      industryTypeId: null,
      professionSkillId: null,
      priceType: null,
      minPrice: null,
      maxPrice: null,
      radiusKm: 10,
      sortBy: 'distance',
    });
  }, [setSearchFilters]);

  // Render list item
  const renderListItem = useCallback(
    ({item}: {item: ServiceSearchResult}) => (
      <ServiceListCard
        service={item}
        onPress={() => handleMarkerPress(item)}
        onBookPress={() => handleBookPress(item)}
      />
    ),
    [handleMarkerPress, handleBookPress],
  );

  // Render skeleton loading
  const renderSkeleton = useCallback(
    () => (
      <>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </>
    ),
    [],
  );

  // Render footer (load more indicator)
  const renderFooter = useCallback(() => {
    if (!isLoadingMore) return null;
    return (
      <View style={styles.loadMoreContainer}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={[styles.loadMoreText, {color: colors.textTertiary}]}>
          Loading more...
        </Text>
      </View>
    );
  }, [isLoadingMore, colors]);

  // Empty state component
  const EmptyState = useCallback(() => {
    if (isSearching) return null;
    return (
      <View style={styles.emptyContainer}>
        <Icon
          name="map-search-outline"
          size={64}
          color={colors.gray300}
        />
        <Text style={[styles.emptyTitle, {color: colors.textSecondary}]}>
          No services found nearby
        </Text>
        <Text style={[styles.emptySub, {color: colors.textTertiary}]}>
          Try adjusting your filters or increasing the search radius
        </Text>
        <Button
          title="Reset Filters"
          variant="outline"
          size="md"
          onPress={handleFilterReset}
          style={{marginTop: Spacing.lg}}
        />
      </View>
    );
  }, [isSearching, colors, handleFilterReset]);

  // Offline indicator placeholder
  const OfflineIndicator = useCallback(() => {
    return (
      <View style={[styles.offlineBar, {backgroundColor: colors.warning + '20'}]}>
        <Icon name="wifi-off" size={14} color={colors.warning} />
        <Text style={[styles.offlineText, {color: colors.warning}]}>
          Offline mode - showing cached results
        </Text>
      </View>
    );
  }, [colors]);

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      {/* Header with SearchBar */}
      <View style={[styles.header, {backgroundColor: colors.surface}]}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          viewMode={viewMode}
          onToggleViewMode={setViewMode}
          onFilterPress={() => setShowFilters(true)}
          onSubmit={() => performSearch(1)}
          filterCount={activeFilterCount}
        />

        {/* Radius indicator */}
        <View style={styles.radiusBar}>
          <Icon name="map-marker-radius" size={14} color={colors.textTertiary} />
          <Text style={[styles.radiusText, {color: colors.textTertiary}]}>
            Within {searchFilters.radiusKm} km
          </Text>
          {searchLocation && (
            <TouchableOpacity onPress={handleMyLocation}>
              <Text style={[styles.recenterText, {color: colors.primary}]}>
                Update location
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {viewMode === 'map' ? (
          // Map View
          <View style={styles.mapContainer}>
            <ServiceMap
              userLocation={
                searchLocation
                  ? {
                      latitude: searchLocation.lat,
                      longitude: searchLocation.lng,
                    }
                  : null
              }
              services={searchResults}
              radiusKm={searchFilters.radiusKm}
              isLoading={isSearching}
              onMarkerPress={handleMarkerPress}
              onMyLocationPress={handleMyLocation}
              selectedServiceId={selectedService?.id || null}
            />

            {/* Bottom Sheet Detail */}
            <ServiceBottomSheet
              service={selectedService}
              onClose={() => setSelectedService(null)}
              onBook={() => {
                if (selectedService) {
                  handleBookPress(selectedService);
                }
              }}
            />

            {/* Loading overlay for map */}
            {isSearching && searchResults.length === 0 && (
              <View style={styles.mapLoadingOverlay}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.mapLoadingText, {color: colors.textSecondary}]}>
                  Finding nearby services...
                </Text>
              </View>
            )}
          </View>
        ) : (
          // List View
          <FlatList
            data={searchResults}
            keyExtractor={item => item.id}
            renderItem={renderListItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary}
              />
            }
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={renderFooter}
            ListEmptyComponent={EmptyState}
          />
        )}

        {/* Results count bar */}
        {!isSearching && searchResults.length > 0 && viewMode === 'list' && (
          <View style={[styles.resultsBar, {backgroundColor: colors.surface}]}>
            <Text style={[styles.resultsText, {color: colors.textSecondary}]}>
              {searchResults.length} service{searchResults.length !== 1 ? 's' : ''}{' '}
              found
            </Text>
            <Text style={[styles.resultsSort, {color: colors.textTertiary}]}>
              Sorted by{' '}
              {searchFilters.sortBy === 'distance'
                ? 'distance'
                : searchFilters.sortBy === 'price_asc'
                ? 'price (low)'
                : searchFilters.sortBy === 'price_desc'
                ? 'price (high)'
                : 'rating'}
            </Text>
          </View>
        )}
      </View>

      {/* Filter Modal */}
      <SearchFilters
        visible={showFilters}
        filters={searchFilters}
        onApply={handleFilterApply}
        onReset={handleFilterReset}
        onClose={() => setShowFilters(false)}
      />
    </View>
  );
};

// ============================
// Styles
// ============================
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: Spacing.lg,
    paddingTop: 50,
    zIndex: 10,
  },
  radiusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  radiusText: {
    fontSize: 12,
    flex: 1,
  },
  recenterText: {
    fontSize: 12,
    fontWeight: '600' as any,
  },
  content: {
    flex: 1,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  mapLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  mapLoadingText: {
    marginTop: Spacing.md,
    fontSize: FontSize.body,
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  // Card styles
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  cardHeaderInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  workerName: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
    marginTop: Spacing.xxs,
  },
  ratingText: {
    fontSize: FontSize.bodySmall,
  },
  classBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Spacing.radiusMd,
  },
  classText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
    textTransform: 'uppercase',
  },
  cardBody: {
    marginBottom: Spacing.md,
  },
  profession: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
  },
  industry: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceDistance: {
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  price: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
    marginTop: Spacing.xxs,
  },
  distance: {
    fontSize: FontSize.bodySmall,
  },
  bookBtn: {
    width: 100,
  },
  // Bottom sheet styles
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: Spacing.radiusXl,
    borderTopRightRadius: Spacing.radiusXl,
    zIndex: 20,
  },
  dragHandle: {
    alignItems: 'center',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  sheetContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.lg,
  },
  sheetHeaderInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  sheetName: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
  },
  sheetRating: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  closeBtn: {
    padding: Spacing.xxs,
  },
  sheetDetails: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  detailText: {
    flex: 1,
  },
  detailLabel: {
    fontSize: FontSize.bodySmall,
  },
  detailValue: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
    marginTop: Spacing.xxs,
  },
  sheetBookBtn: {
    width: '100%',
  },
  // Results bar
  resultsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  resultsText: {
    fontSize: FontSize.bodySmall,
  },
  resultsSort: {
    fontSize: FontSize.caption,
  },
  // Loading states
  loadMoreContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  loadMoreText: {
    fontSize: FontSize.bodySmall,
  },
  // Empty state
  emptyContainer: {
    alignItems: 'center',
    padding: Spacing.xxxl,
    marginTop: Spacing.xxl,
  },
  emptyTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: FontSize.body,
    textAlign: 'center',
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.xl,
  },
  // Skeleton styles
  skeletonAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  skeletonTextContainer: {
    flex: 1,
    marginLeft: Spacing.md,
    gap: Spacing.sm,
  },
  skeletonName: {
    width: 120,
    height: 16,
    borderRadius: 4,
  },
  skeletonRating: {
    width: 80,
    height: 12,
    borderRadius: 4,
  },
  skeletonProfession: {
    width: 180,
    height: 14,
    borderRadius: 4,
    marginBottom: Spacing.md,
  },
  skeletonPrice: {
    width: 80,
    height: 20,
    borderRadius: 4,
  },
  skeletonButton: {
    width: 100,
    height: 36,
    borderRadius: Spacing.radiusMd,
  },
  // Offline
  offlineBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xs,
    gap: Spacing.xs,
  },
  offlineText: {
    fontSize: FontSize.caption,
  },
});

export default SearchScreen;
