/**
 * WorkersCorner - TalentDashboardScreen
 * Worker dashboard: earnings summary, upcoming bookings, status toggles
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import Avatar from '@components/common/Avatar';
import StatusBadge from '@components/booking/StatusBadge';
import {formatCurrency} from '@utils/helpers';

const StatCard: React.FC<{
  icon: string;
  label: string;
  value: string;
  color: string;
}> = ({icon, label, value, color}) => {
  const colors = Colors.light;
  return (
    <View
      style={[
        styles.statCard,
        {backgroundColor: colors.card},
        Shadows.sm,
      ]}>
      <View style={[styles.statIcon, {backgroundColor: color + '15'}]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.statValue, {color: colors.textPrimary}]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, {color: colors.textSecondary}]}>
        {label}
      </Text>
    </View>
  );
};

const TalentDashboardScreen: React.FC = () => {
  const colors = Colors.light;
  const user = useStore(state => state.user);
  const bookings = useStore(state => state.bookings);
  const [isOnline, setIsOnline] = useState(true);

  const todayEarnings = 0;
  const weeklyEarnings = 0;
  const upcomingBookings = bookings.filter(b =>
    ['PENDING_ACCEPTANCE', 'ACCEPTED'].includes(b.status),
  );

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.primary}]}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.name}>
              {user?.firstName || 'Worker'}
            </Text>
          </View>
          <Avatar
            firstName={user?.firstName}
            lastName={user?.lastName}
            size="md"
            isOnline={isOnline}
          />
        </View>

        {/* Online/Offline Toggle */}
        <View
          style={[
            styles.statusToggle,
            {backgroundColor: '#FFFFFF20'},
          ]}>
          <View style={styles.statusRow}>
            <View style={styles.statusIndicator}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: isOnline
                      ? colors.success
                      : colors.gray400,
                  },
                ]}
              />
              <Text style={styles.statusText}>
                {isOnline ? 'Online - Available' : 'Offline'}
              </Text>
            </View>
            <Switch
              value={isOnline}
              onValueChange={setIsOnline}
              trackColor={{false: colors.gray400, true: colors.success}}
              thumbColor="#FFF"
            />
          </View>
        </View>
      </View>

      {/* Earnings Summary */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
          Earnings
        </Text>
        <View style={styles.statsRow}>
          <StatCard
            icon="cash"
            label="Today"
            value={formatCurrency(todayEarnings)}
            color={colors.success}
          />
          <StatCard
            icon="calendar-week"
            label="This Week"
            value={formatCurrency(weeklyEarnings)}
            color={colors.primary}
          />
        </View>
      </View>

      {/* Upcoming Bookings */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
            Upcoming Bookings
          </Text>
          <TouchableOpacity>
            <Text style={[styles.seeAll, {color: colors.primary}]}>
              See All
            </Text>
          </TouchableOpacity>
        </View>

        {upcomingBookings.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}>
            <Icon
              name="calendar-blank"
              size={40}
              color={colors.gray300}
            />
            <Text
              style={[
                styles.emptyText,
                {color: colors.textSecondary},
              ]}>
              No upcoming bookings
            </Text>
            <Text
              style={[
                styles.emptySub,
                {color: colors.textTertiary},
              ]}>
              Stay online to receive booking requests
            </Text>
          </View>
        ) : (
          upcomingBookings.map(booking => (
            <View
              key={booking.id}
              style={[
                styles.bookingPreview,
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
                    {booking.service?.taxonomy?.professionSkill}
                  </Text>
                  <Text
                    style={[
                      styles.bookingMeta,
                      {color: colors.textSecondary},
                    ]}>
                    {booking.locationCoords?.address || 'Location TBD'}
                  </Text>
                </View>
                <StatusBadge status={booking.status} size="sm" />
              </View>
            </View>
          ))
        )}
      </View>

      {/* Quick Actions */}
      <View style={[styles.section, styles.lastSection]}>
        <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
          Quick Actions
        </Text>
        <View style={styles.actionsGrid}>
          {[
            {icon: 'calendar', label: 'Bookings', color: colors.primary},
            {icon: 'cash-multiple', label: 'Earnings', color: colors.success},
            {icon: 'message', label: 'Messages', color: colors.info},
            {icon: 'cog', label: 'Settings', color: colors.gray500},
          ].map((action, i) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.actionCard,
                {backgroundColor: colors.card},
                Shadows.sm,
              ]}>
              <Icon name={action.icon} size={28} color={action.color} />
              <Text
                style={[
                  styles.actionLabel,
                  {color: colors.textPrimary},
                ]}>
                {action.label}
              </Text>
            </TouchableOpacity>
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
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    borderBottomLeftRadius: Spacing.xxl,
    borderBottomRightRadius: Spacing.xxl,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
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
  statusToggle: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.sm,
  },
  statusText: {
    color: '#FFF',
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  section: {
    padding: Spacing.xl,
  },
  lastSection: {
    paddingBottom: Spacing.xxxl,
  },
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  seeAll: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
  },
  statIcon: {
    width: 40,
    height: 40,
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
  emptyCard: {
    alignItems: 'center',
    padding: Spacing.xxl,
    borderRadius: Spacing.radiusLg,
  },
  emptyText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xs,
  },
  bookingPreview: {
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
  bookingMeta: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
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
  actionLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
    marginTop: Spacing.sm,
  },
});

export default TalentDashboardScreen;
