/**
 * WorkersCorner - BookingScreen (Customer)
 * View active/past bookings, cancel with fee warning
 */

import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import BookingCard from '@components/booking/BookingCard';
import LoadingSpinner, {SkeletonList} from '@components/common/LoadingSpinner';

type BookingTab = 'active' | 'past';

const BookingScreen: React.FC = () => {
  const colors = Colors.light;
  const bookings = useStore(state => state.bookings);
  const isLoading = useStore(state => state.isLoadingBookings);
  const setLoadingBookings = useStore(state => state.setLoadingBookings);

  const [activeTab, setActiveTab] = useState<BookingTab>('active');
  const [refreshing, setRefreshing] = useState(false);

  const activeStatuses = [
    'PENDING_ACCEPTANCE',
    'ACCEPTED',
    'ON_THE_MOVE',
    'ARRIVED',
    'IN_PROGRESS',
  ];
  const pastStatuses = ['COMPLETED', 'CANCELLED', 'DISPUTED'];

  const filteredBookings = bookings.filter(b =>
    activeTab === 'active'
      ? activeStatuses.includes(b.status)
      : pastStatuses.includes(b.status),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Fetch bookings from API
    await new Promise(r => setTimeout(r, 1000));
    setRefreshing(false);
  }, []);

  const handleCancel = useCallback((bookingId: string) => {
    // Show cancellation fee warning if applicable
    // Navigate to cancel confirmation
  }, []);

  const handleChat = useCallback((bookingId: string) => {
    // Navigate to chat
  }, []);

  const handlePay = useCallback((bookingId: string) => {
    // Show payment sheet
  }, []);

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.surface}]}>
        <Text style={[styles.title, {color: colors.textPrimary}]}>
          My Bookings
        </Text>

        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'active' && styles.activeTab,
              activeTab === 'active' && {
                borderBottomColor: colors.primary,
              },
            ]}
            onPress={() => setActiveTab('active')}>
            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeTab === 'active'
                      ? colors.primary
                      : colors.textSecondary,
                },
              ]}>
              Active
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'past' && styles.activeTab,
              activeTab === 'past' && {
                borderBottomColor: colors.primary,
              },
            ]}
            onPress={() => setActiveTab('past')}>
            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeTab === 'past'
                      ? colors.primary
                      : colors.textSecondary,
                },
              ]}>
              Past
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <SkeletonList count={3} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }>
          {filteredBookings.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon
                name={
                  activeTab === 'active'
                    ? 'calendar-clock'
                    : 'calendar-check'
                }
                size={64}
                color={colors.gray300}
              />
              <Text
                style={[
                  styles.emptyTitle,
                  {color: colors.textSecondary},
                ]}>
                {activeTab === 'active'
                  ? 'No active bookings'
                  : 'No past bookings'}
              </Text>
              <Text
                style={[
                  styles.emptySub,
                  {color: colors.textTertiary},
                ]}>
                {activeTab === 'active'
                  ? 'Your active bookings will appear here'
                  : 'Your completed bookings will appear here'}
              </Text>
            </View>
          ) : (
            filteredBookings.map(booking => (
              <BookingCard
                key={booking.id}
                booking={booking}
                variant="customer"
                onCancel={handleCancel}
                onChat={handleChat}
                onPay={handlePay}
              />
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
    paddingBottom: 0,
  },
  title: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.lg,
  },
  tabs: {
    flexDirection: 'row',
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
  },
  loadingContainer: {
    flex: 1,
    padding: Spacing.lg,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Spacing.xhuge,
  },
  emptyTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.medium as any,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: FontSize.body,
    marginTop: Spacing.xs,
  },
});

export default BookingScreen;
