/**
 * WorkersCorner - ProviderDashboardScreen (ENHANCED)
 * Stats cards: Total Individuals, Pending Approvals, Active Bookings, Monthly Earnings
 * Pending Individuals quick view section
 * Recent Bookings section
 * Quick actions: Add Service, View Individuals, View Bookings
 * Weekly meeting notification banner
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
import Avatar from '@components/common/Avatar';
import VettingStatusBadge from '@components/vetting/VettingStatusBadge';
import {formatCurrency} from '@utils/helpers';

interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  color: string;
  onPress?: () => void;
  subtitle?: string;
}

const StatCard: React.FC<StatCardProps> = ({
  icon,
  label,
  value,
  color,
  onPress,
  subtitle,
}) => {
  const colors = Colors.light;
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      style={[
        styles.statCard,
        {backgroundColor: colors.card},
        Shadows.sm,
      ]}
      onPress={onPress}>
      <View style={[styles.statIcon, {backgroundColor: color + '15'}]}>
        <Icon name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.statValue, {color: colors.textPrimary}]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, {color: colors.textSecondary}]}>
        {label}
      </Text>
      {subtitle && (
        <Text
          style={[styles.statSubtitle, {color: colors.textTertiary}]}>
          {subtitle}
        </Text>
      )}
    </TouchableOpacity>
  );
};

// Mock pending individual
interface PendingIndividual {
  id: string;
  firstName: string;
  lastName: string;
  classification: string;
  profession: string;
  submittedAt: string;
}

const mockPendingIndividuals: PendingIndividual[] = [
  {
    id: 'p1',
    firstName: 'Tendai',
    lastName: 'Moyo',
    classification: 'SECONDARY',
    profession: 'Electrician',
    submittedAt: '2024-01-15T10:30:00Z',
  },
  {
    id: 'p2',
    firstName: 'Sarah',
    lastName: 'Ndlovu',
    classification: 'TERTIARY',
    profession: 'IT Consultant',
    submittedAt: '2024-01-14T14:20:00Z',
  },
];

// Mock recent bookings
interface RecentBooking {
  id: string;
  customerName: string;
  service: string;
  status: string;
  amount: number;
  date: string;
}

const mockRecentBookings: RecentBooking[] = [
  {
    id: 'b1',
    customerName: 'Alice Johnson',
    service: 'House Cleaning',
    status: 'IN_PROGRESS',
    amount: 45,
    date: '2024-01-15',
  },
  {
    id: 'b2',
    customerName: 'Bob Smith',
    service: 'Plumbing Repair',
    status: 'PENDING_ACCEPTANCE',
    amount: 75,
    date: '2024-01-14',
  },
];

const ProviderDashboardScreen: React.FC = () => {
  const colors = Colors.light;
  const user = useStore(state => state.user);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [stats] = useState({
    totalIndividuals: 24,
    pendingApprovals: 3,
    activeBookings: 5,
    monthlyEarnings: 2850,
  });

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    // In production: fetch latest stats
    setTimeout(() => setIsRefreshing(false), 1000);
  }, []);

  const quickActions = [
    {
      icon: 'briefcase-plus',
      label: 'Add Service',
      desc: 'Create new service offering',
      color: colors.primary,
      onPress: () => {},
    },
    {
      icon: 'account-group',
      label: 'My Individuals',
      desc: 'Manage your workers',
      color: colors.secondary,
      onPress: () => {},
    },
    {
      icon: 'clipboard-list',
      label: 'View Bookings',
      desc: 'Check all bookings',
      color: colors.success,
      onPress: () => {},
    },
    {
      icon: 'chart-line',
      label: 'Earnings',
      desc: 'View financial reports',
      color: colors.info,
      onPress: () => {},
    },
  ];

  const statusColors: Record<string, string> = {
    PENDING_ACCEPTANCE: colors.warning,
    ACCEPTED: colors.info,
    IN_PROGRESS: colors.primary,
    COMPLETED: colors.success,
  };

  const statusLabels: Record<string, string> = {
    PENDING_ACCEPTANCE: 'Pending',
    ACCEPTED: 'Accepted',
    IN_PROGRESS: 'In Progress',
    COMPLETED: 'Completed',
  };

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.primary}]}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.name}>
              {user?.firstName || 'Provider'}
            </Text>
          </View>
          <Avatar
            firstName={user?.firstName}
            lastName={user?.lastName}
            size="md"
          />
        </View>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsSection}>
        <View style={styles.statsGrid}>
          <StatCard
            icon="account-group"
            label="Individuals"
            value={String(stats.totalIndividuals)}
            color={colors.primary}
            subtitle="Total managed"
          />
          <StatCard
            icon="bell-ring"
            label="Pending"
            value={String(stats.pendingApprovals)}
            color={colors.warning}
            subtitle="Need approval"
          />
          <StatCard
            icon="briefcase"
            label="Active Jobs"
            value={String(stats.activeBookings)}
            color={colors.info}
            subtitle="In progress"
          />
          <StatCard
            icon="cash-multiple"
            label="Earnings"
            value={formatCurrency(stats.monthlyEarnings)}
            color={colors.success}
            subtitle="This month"
          />
        </View>
      </View>

      {/* Weekly Meeting Banner */}
      <View style={[styles.banner, {backgroundColor: colors.secondary + '12'}]}>
        <View style={styles.bannerIcon}>
          <Icon name="calendar-star" size={24} color={colors.secondary} />
        </View>
        <View style={styles.bannerText}>
          <Text style={[styles.bannerTitle, {color: colors.textPrimary}]}>
            Weekly Meeting
          </Text>
          <Text
            style={[
              styles.bannerSubtitle,
              {color: colors.textSecondary},
            ]}>
            Next review meeting: Friday at 10:00 AM
          </Text>
        </View>
        <TouchableOpacity style={styles.bannerBtn}>
          <Text
            style={[
              styles.bannerBtnText,
              {color: colors.secondary},
            ]}>
            View
          </Text>
        </TouchableOpacity>
      </View>

      {/* Pending Individuals Section */}
      {mockPendingIndividuals.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text
              style={[
                styles.sectionTitle,
                {color: colors.textPrimary},
              ]}>
              Pending Approvals
            </Text>
            <TouchableOpacity>
              <Text
                style={[
                  styles.seeAll,
                  {color: colors.primary},
                ]}>
                View All
              </Text>
            </TouchableOpacity>
          </View>

          {mockPendingIndividuals.map(ind => (
            <View
              key={ind.id}
              style={[
                styles.pendingCard,
                {backgroundColor: colors.card},
                Shadows.sm,
              ]}>
              <View style={styles.pendingRow}>
                <Avatar
                  firstName={ind.firstName}
                  lastName={ind.lastName}
                  size="md"
                />
                <View style={styles.pendingInfo}>
                  <Text
                    style={[
                      styles.pendingName,
                      {color: colors.textPrimary},
                    ]}>
                    {ind.firstName} {ind.lastName}
                  </Text>
                  <Text
                    style={[
                      styles.pendingProfession,
                      {color: colors.textSecondary},
                    ]}>
                    {ind.profession}
                  </Text>
                  <VettingStatusBadge status="PENDING" />
                </View>
                <TouchableOpacity
                  style={[
                    styles.reviewBtn,
                    {backgroundColor: colors.primary},
                  ]}>
                  <Text style={styles.reviewBtnText}>Review</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text
          style={[styles.sectionTitle, {color: colors.textPrimary}]}>
          Quick Actions
        </Text>
        <View style={styles.actionsGrid}>
          {quickActions.map((action, i) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.actionCard,
                {backgroundColor: colors.card},
                Shadows.sm,
              ]}
              onPress={action.onPress}
              activeOpacity={0.8}>
              <View
                style={[
                  styles.actionIcon,
                  {backgroundColor: action.color + '15'},
                ]}>
                <Icon
                  name={action.icon}
                  size={24}
                  color={action.color}
                />
              </View>
              <Text
                style={[
                  styles.actionLabel,
                  {color: colors.textPrimary},
                ]}>
                {action.label}
              </Text>
              <Text
                style={[
                  styles.actionDesc,
                  {color: colors.textTertiary},
                ]}>
                {action.desc}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recent Bookings */}
      <View style={[styles.section, styles.lastSection]}>
        <View style={styles.sectionHeader}>
          <Text
            style={[
              styles.sectionTitle,
              {color: colors.textPrimary},
            ]}>
            Recent Bookings
          </Text>
          <TouchableOpacity>
            <Text
              style={[
                styles.seeAll,
                {color: colors.primary},
              ]}>
              View All
            </Text>
          </TouchableOpacity>
        </View>

        {mockRecentBookings.map(booking => (
          <View
            key={booking.id}
            style={[
              styles.bookingCard,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}>
            <View style={styles.bookingRow}>
              <View
                style={[
                  styles.bookingIcon,
                  {
                    backgroundColor:
                      (statusColors[booking.status] ||
                        colors.gray400) + '15',
                  },
                ]}>
                <Icon
                  name="briefcase"
                  size={18}
                  color={
                    statusColors[booking.status] || colors.gray400
                  }
                />
              </View>
              <View style={styles.bookingInfo}>
                <Text
                  style={[
                    styles.bookingService,
                    {color: colors.textPrimary},
                  ]}>
                  {booking.service}
                </Text>
                <Text
                  style={[
                    styles.bookingCustomer,
                    {color: colors.textSecondary},
                  ]}>
                  {booking.customerName}
                </Text>
              </View>
              <View style={styles.bookingMeta}>
                <Text
                  style={[
                    styles.bookingAmount,
                    {color: colors.textPrimary},
                  ]}>
                  {formatCurrency(booking.amount)}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        (statusColors[booking.status] ||
                          colors.gray400) + '15',
                    },
                  ]}>
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color:
                          statusColors[booking.status] ||
                          colors.gray400,
                      },
                    ]}>
                    {statusLabels[booking.status] || booking.status}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    borderBottomLeftRadius: Spacing.xxl,
    borderBottomRightRadius: Spacing.xxl,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontSize: FontSize.body,
    color: '#FFFFFF99',
  },
  name: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    color: '#FFF',
  },
  statsSection: {
    paddingHorizontal: Spacing.xl,
    marginTop: -Spacing.xl,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  statCard: {
    width: '47%',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
  },
  statIcon: {
    width: 44,
    height: 44,
    borderRadius: Spacing.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  statValue: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.xxs,
  },
  statLabel: {
    fontSize: FontSize.bodySmall,
  },
  statSubtitle: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
  },
  bannerIcon: {
    marginRight: Spacing.md,
  },
  bannerText: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
  bannerSubtitle: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  bannerBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  bannerBtnText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.semiBold as any,
  },
  section: {
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xl,
  },
  lastSection: {
    paddingBottom: Spacing.xxxl,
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
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  pendingCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  pendingName: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  pendingProfession: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
    marginBottom: Spacing.xs,
  },
  reviewBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusMd,
  },
  reviewBtnText: {
    color: '#FFF',
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.semiBold as any,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  actionCard: {
    width: '47%',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    alignItems: 'center',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: Spacing.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  actionLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  actionDesc: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
    textAlign: 'center',
  },
  bookingCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  bookingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookingIcon: {
    width: 40,
    height: 40,
    borderRadius: Spacing.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookingInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  bookingService: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  bookingCustomer: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  bookingMeta: {
    alignItems: 'flex-end',
  },
  bookingAmount: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
  statusBadge: {
    marginTop: Spacing.xxs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Spacing.radiusRound,
  },
  statusText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
  },
});

export default ProviderDashboardScreen;
