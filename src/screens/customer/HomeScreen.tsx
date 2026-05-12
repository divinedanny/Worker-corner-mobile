/**
 * WorkersCorner - HomeScreen (Customer) - Enhanced
 * Location bar, quick search chips, active bookings, recently viewed,
 * categories horizontal scroll, prominent CTA
 */

import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors, ClassificationColors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import {useLocation, formatDistance} from '@hooks/useLocation';
import serviceApi from '@services/serviceApi';
import {ServiceSearchResult} from '@services/serviceApi';
import {Classification} from '@constants/classifications';
import Avatar from '@components/common/Avatar';
import LoadingSpinner from '@components/common/LoadingSpinner';

// ============================
// Category Chip Component
// ============================
const CategoryChip: React.FC<{
  icon: string;
  label: string;
  color: string;
  onPress: () => void;
}> = ({icon, label, color, onPress}) => {
  const colors = Colors.light;
  return (
    <TouchableOpacity
      style={[styles.categoryChip, {backgroundColor: color + '15'}]}
      onPress={onPress}>
      <View
        style={[
          styles.categoryIcon,
          {backgroundColor: color + '25'},
        ]}>
        <Icon name={icon} size={22} color={color} />
      </View>
      <Text
        style={[styles.categoryLabel, {color: colors.textPrimary}]}
        numberOfLines={2}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

// ============================
// Quick Search Chip Component
// ============================
const QuickSearchChip: React.FC<{
  label: string;
  icon: string;
  onPress: () => void;
}> = ({label, icon, onPress}) => {
  const colors = Colors.light;
  return (
    <TouchableOpacity
      style={[styles.quickSearchChip, {backgroundColor: colors.primary + '12'}]}
      onPress={onPress}>
      <Icon name={icon} size={16} color={colors.primary} />
      <Text style={[styles.quickSearchText, {color: colors.primary}]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

// ============================
// Recently Viewed Card Component
// ============================
const RecentlyViewedCard: React.FC<{
  service: ServiceSearchResult;
  onPress: () => void;
}> = ({service, onPress}) => {
  const colors = Colors.light;
  const classification = service.taxonomy?.classification || 'PRIMARY';
  const color = ClassificationColors[classification] || colors.gray400;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[styles.recentCard, {backgroundColor: colors.card}, Shadows.sm]}
      onPress={onPress}>
      <Avatar
        firstName={service.owner?.firstName}
        lastName={service.owner?.lastName}
        uri={service.owner?.avatar}
        size="sm"
      />
      <View style={styles.recentInfo}>
        <Text style={[styles.recentName, {color: colors.textPrimary}]} numberOfLines={1}>
          {service.owner?.firstName} {service.owner?.lastName}
        </Text>
        <Text
          style={[styles.recentProfession, {color: colors.textTertiary}]}
          numberOfLines={1}>
          {service.taxonomy?.professionSkill}
        </Text>
      </View>
      <View style={[styles.recentBadge, {backgroundColor: color + '20'}]}>
        <Text style={[styles.recentBadgeText, {color}]}>
          ${service.rate}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

// ============================
// Main HomeScreen
// ============================
const HomeScreen: React.FC = () => {
  const colors = Colors.light;
  const navigation = useNavigation();
  const user = useStore(state => state.user);
  const bookings = useStore(state => state.bookings);
  const recentlyViewed = useStore(state => state.recentlyViewed);

  const {
    getCurrentPosition,
    getAddressFromCoords,
    currentLocation,
    address,
  } = useLocation();

  const [refreshing, setRefreshing] = useState(false);
  const [popularProfessions, setPopularProfessions] = useState<
    {profession: string; count: number; icon: string}[]
  >([]);
  const [currentAddress, setCurrentAddress] = useState<string | null>(null);
  const [isLoadingPopular, setIsLoadingPopular] = useState(false);

  const activeBookings = bookings.filter(b =>
    [
      'PENDING_ACCEPTANCE',
      'ACCEPTED',
      'ON_THE_MOVE',
      'ARRIVED',
      'IN_PROGRESS',
    ].includes(b.status),
  );

  // Load location address
  useEffect(() => {
    const loadAddress = async () => {
      if (currentLocation && !address) {
        const addr = await getAddressFromCoords(
          currentLocation.lat,
          currentLocation.lng,
        );
        if (addr) {
          setCurrentAddress(addr);
        }
      } else if (address) {
        setCurrentAddress(address);
      }
    };
    loadAddress();
  }, [currentLocation, address, getAddressFromCoords]);

  // Load popular professions
  useEffect(() => {
    const loadPopular = async () => {
      if (!currentLocation) return;
      setIsLoadingPopular(true);
      try {
        const data = await serviceApi.getPopularProfessions(
          currentLocation.lat,
          currentLocation.lng,
          25,
        );
        setPopularProfessions(data.slice(0, 8));
      } catch {
        // Silently fail - use defaults
        setPopularProfessions([
          {profession: 'Plumber', count: 12, icon: 'water-pump'},
          {profession: 'Electrician', count: 8, icon: 'lightning-bolt'},
          {profession: 'Cleaner', count: 15, icon: 'broom'},
          {profession: 'Gardener', count: 6, icon: 'flower'},
          {profession: 'Painter', count: 9, icon: 'format-paint'},
          {profession: 'Carpenter', count: 5, icon: 'hammer'},
        ]);
      } finally {
        setIsLoadingPopular(false);
      }
    };
    loadPopular();
  }, [currentLocation]);

  // Refresh handler
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await getCurrentPosition();
    setRefreshing(false);
  }, [getCurrentPosition]);

  // Navigate to search with query
  const handleSearchProfession = useCallback(
    (profession: string) => {
      navigation.navigate(
        'Search' as never,
        {searchQuery: profession} as never,
      );
    },
    [navigation],
  );

  // Navigate to service detail
  const handleServicePress = useCallback(
    (service: ServiceSearchResult) => {
      navigation.navigate(
        'ServiceDetail' as never,
        {serviceId: service.id} as never,
      );
    },
    [navigation],
  );

  // Categories
  const categories = [
    {icon: 'home', label: 'Home Services', classification: Classification.PRIMARY, color: '#10B981'},
    {icon: 'briefcase', label: 'Professional', classification: Classification.SECONDARY, color: '#3B82F6'},
    {icon: 'crown', label: 'Executive', classification: Classification.TERTIARY, color: '#8B5CF6'},
    {icon: 'tools', label: 'Repairs', classification: Classification.PRIMARY, color: '#F59E0B'},
    {icon: 'spray', label: 'Cleaning', classification: Classification.PRIMARY, color: '#06B6D4'},
    {icon: 'leaf', label: 'Gardening', classification: Classification.PRIMARY, color: '#22C55E'},
  ];

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.primary}]}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>
              Hello, {user?.firstName || 'Guest'}!
            </Text>
            <Text style={styles.headerSub}>
              What service do you need today?
            </Text>
          </View>
          <Avatar
            firstName={user?.firstName}
            lastName={user?.lastName}
            uri={user?.avatar}
            size="md"
            onPress={() => navigation.navigate('Profile' as never)}
          />
        </View>

        {/* Location Bar */}
        <TouchableOpacity
          style={styles.locationBar}
          onPress={handleRefresh}
          activeOpacity={0.8}>
          <Icon name="map-marker" size={16} color="#FFFFFFCC" />
          <Text style={styles.locationText} numberOfLines={1}>
            {currentAddress || 'Getting your location...'}
          </Text>
          <Icon name="refresh" size={14} color="#FFFFFF99" />
        </TouchableOpacity>
      </View>

      {/* Quick Search Chips */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
          Popular Near You
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickSearchContainer}>
          {popularProfessions.map((item, index) => (
            <QuickSearchChip
              key={`${item.profession}-${index}`}
              label={item.profession}
              icon={item.icon}
              onPress={() => handleSearchProfession(item.profession)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Prominent CTA */}
      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.ctaCard, {backgroundColor: colors.primary}]}
          onPress={() => navigation.navigate('Search' as never)}
          activeOpacity={0.9}>
          <View style={styles.ctaContent}>
            <View>
              <Text style={styles.ctaTitle}>Find Services Near Me</Text>
              <Text style={styles.ctaSub}>
                Discover trusted workers in your area
              </Text>
            </View>
            <View style={styles.ctaIcon}>
              <Icon name="arrow-right" size={24} color={colors.primary} />
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* Active Bookings */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
            Active Bookings
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Bookings' as never)}>
            <Text style={[styles.seeAll, {color: colors.primary}]}>
              See All
            </Text>
          </TouchableOpacity>
        </View>

        {activeBookings.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}>
            <Icon
              name="calendar-blank"
              size={48}
              color={colors.gray300}
            />
            <Text
              style={[
                styles.emptyText,
                {color: colors.textSecondary},
              ]}>
              No active bookings
            </Text>
            <Text
              style={[
                styles.emptySub,
                {color: colors.textTertiary},
              ]}>
              Book a service to get started
            </Text>
            <TouchableOpacity
              style={[
                styles.bookBtn,
                {backgroundColor: colors.primaryLight + '40'},
              ]}
              onPress={() => navigation.navigate('Search' as never)}>
              <Text
                style={[
                  styles.bookBtnText,
                  {color: colors.primary},
                ]}>
                Book a Service
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          activeBookings.slice(0, 3).map(booking => (
            <TouchableOpacity
              key={booking.id}
              style={[
                styles.bookingCard,
                {backgroundColor: colors.card},
                Shadows.sm,
              ]}>
              <View style={styles.bookingRow}>
                <View style={styles.bookingInfo}>
                  <Text
                    style={[
                      styles.bookingService,
                      {color: colors.textPrimary},
                    ]}>
                    {booking.service?.taxonomy?.professionSkill || 'Service'}
                  </Text>
                  <View style={styles.bookingStatusRow}>
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor:
                            Colors[booking.status] || colors.primary,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.bookingStatus,
                        {color: colors.textSecondary},
                      ]}>
                      {booking.status.replace(/_/g, ' ')}
                    </Text>
                  </View>
                </View>
                <Icon
                  name="chevron-right"
                  size={20}
                  color={colors.gray400}
                />
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
              Recently Viewed
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentScroll}>
            {recentlyViewed.slice(0, 10).map(service => (
              <RecentlyViewedCard
                key={service.id}
                service={service}
                onPress={() => handleServicePress(service)}
              />
            ))}
          </ScrollView>
        </View>
      )}

      {/* Categories */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
          Browse Categories
        </Text>
        <View style={styles.categoriesGrid}>
          {categories.map((cat, i) => (
            <CategoryChip
              key={i}
              icon={cat.icon}
              label={cat.label}
              color={cat.color}
              onPress={() => handleSearchProfession(cat.label)}
            />
          ))}
        </View>
      </View>

      {/* How It Works */}
      <View style={[styles.section, styles.lastSection]}>
        <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
          How It Works
        </Text>
        <View style={styles.steps}>
          {[
            {icon: 'magnify', text: 'Search for the service you need'},
            {icon: 'calendar-plus', text: 'Book and confirm your appointment'},
            {icon: 'credit-card', text: 'Pay securely through the app'},
            {icon: 'star-check', text: 'Rate your experience'},
          ].map((step, i) => (
            <View
              key={i}
              style={[
                styles.step,
                {backgroundColor: colors.card},
                Shadows.sm,
              ]}>
              <View
                style={[
                  styles.stepNumber,
                  {backgroundColor: colors.primaryLight + '30'},
                ]}>
                <Text
                  style={[
                    styles.stepNumberText,
                    {color: colors.primary},
                  ]}>
                  {i + 1}
                </Text>
              </View>
              <Icon
                name={step.icon}
                size={20}
                color={colors.primary}
                style={styles.stepIcon}
              />
              <Text
                style={[
                  styles.stepText,
                  {color: colors.textSecondary},
                ]}>
                {step.text}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 50,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  greeting: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: FontSize.body,
    color: '#FFFFFF99',
    marginTop: Spacing.xxs,
  },
  locationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: Spacing.radiusMd,
    gap: Spacing.sm,
  },
  locationText: {
    flex: 1,
    fontSize: FontSize.bodySmall,
    color: '#FFFFFFCC',
  },
  section: {
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xl,
  },
  lastSection: {
    marginBottom: Spacing.xxxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
  },
  seeAll: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  // Quick search chips
  quickSearchContainer: {
    paddingRight: Spacing.xl,
    gap: Spacing.sm,
  },
  quickSearchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusMd,
    marginRight: Spacing.sm,
  },
  quickSearchText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  // CTA Card
  ctaCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginHorizontal: 0,
  },
  ctaContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ctaTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
    color: '#FFFFFF',
  },
  ctaSub: {
    fontSize: FontSize.body,
    color: '#FFFFFFCC',
    marginTop: Spacing.xxs,
  },
  ctaIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Empty state
  emptyCard: {
    alignItems: 'center',
    padding: Spacing.xxl,
    borderRadius: Spacing.radiusLg,
  },
  emptyText: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.medium as any,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  bookBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    borderRadius: Spacing.radiusMd,
  },
  bookBtnText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
  // Booking card
  bookingCard: {
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.md,
  },
  bookingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookingInfo: {
    flex: 1,
  },
  bookingService: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
  },
  bookingStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xxs,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  bookingStatus: {
    fontSize: FontSize.bodySmall,
  },
  // Recently viewed
  recentScroll: {
    paddingRight: Spacing.xl,
    gap: Spacing.md,
  },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusLg,
    marginRight: Spacing.md,
    width: 220,
  },
  recentInfo: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  recentName: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  recentProfession: {
    fontSize: FontSize.caption,
  },
  recentBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    borderRadius: Spacing.radiusMd,
  },
  recentBadgeText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.bold as any,
  },
  // Categories
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  categoryChip: {
    width: '30%',
    padding: Spacing.md,
    borderRadius: Spacing.radiusLg,
    alignItems: 'center',
  },
  categoryIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  categoryLabel: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
    textAlign: 'center',
  },
  // How it works
  steps: {
    gap: Spacing.md,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.sm,
  },
  stepNumberText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.bold as any,
  },
  stepIcon: {
    marginRight: Spacing.sm,
  },
  stepText: {
    fontSize: FontSize.body,
    flex: 1,
  },
});

export default HomeScreen;
