/**
 * WorkersCorner - CustomerProfileScreen (ENHANCED)
 * User info card, role badge, outstanding balance, bookings summary
 * Settings: Edit profile, Change password, Payment methods, Notifications
 * Logout button at bottom
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import Avatar from '@components/common/Avatar';
import {formatCurrency} from '@utils/helpers';

interface MenuItemProps {
  icon: string;
  label: string;
  subtitle?: string;
  onPress: () => void;
  color?: string;
  danger?: boolean;
  rightElement?: React.ReactNode;
}

const MenuItem: React.FC<MenuItemProps> = ({
  icon,
  label,
  subtitle,
  onPress,
  color,
  danger,
  rightElement,
}) => {
  const colors = Colors.light;
  const iconColor = danger ? colors.error : color || colors.primary;
  return (
    <TouchableOpacity
      style={[styles.menuItem, {backgroundColor: colors.card}, Shadows.sm]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityLabel={label}
      accessibilityRole="button">
      <View
        style={[
          styles.menuIcon,
          {backgroundColor: iconColor + '15'},
        ]}>
        <Icon name={icon} size={22} color={iconColor} />
      </View>
      <View style={styles.menuText}>
        <Text
          style={[
            styles.menuLabel,
            {color: danger ? colors.error : colors.textPrimary},
          ]}>
          {label}
        </Text>
        {subtitle && (
          <Text
            style={[
              styles.menuSubtitle,
              {color: colors.textTertiary},
            ]}>
            {subtitle}
          </Text>
        )}
      </View>
      {rightElement || (
        <Icon name="chevron-right" size={20} color={colors.gray400} />
      )}
    </TouchableOpacity>
  );
};

const CustomerProfileScreen: React.FC = () => {
  const colors = Colors.light;
  const user = useStore(state => state.user);
  const logout = useStore(state => state.logout);

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);

  // Mock stats
  const [bookingStats] = useState({
    active: 2,
    completed: 12,
    cancelled: 1,
  });

  const outstandingBalance = user?.outstandingBalance || 0;
  const hasDebt = outstandingBalance > 0;

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  };

  const roleLabel = user?.role || 'Customer';
  const roleColors: Record<string, string> = {
    CUSTOMER: colors.primary,
    INDIVIDUAL: colors.secondary,
    PROVIDER: colors.success,
  };

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      showsVerticalScrollIndicator={false}>
      {/* Header Background */}
      <View style={[styles.header, {backgroundColor: colors.primary}]}>
        <Text style={styles.headerTitle}>My Profile</Text>
      </View>

      {/* User Info Card */}
      <View style={styles.profileCardContainer}>
        <View
          style={[
            styles.profileCard,
            {backgroundColor: colors.card},
            Shadows.md,
          ]}>
          <Avatar
            firstName={user?.firstName}
            lastName={user?.lastName}
            size="xl"
          />
          <Text
            style={[styles.userName, {color: colors.textPrimary}]}>
            {user?.firstName} {user?.lastName}
          </Text>
          <Text
            style={[styles.userEmail, {color: colors.textSecondary}]}>
            {user?.email}
          </Text>
          {user?.phone && (
            <Text
              style={[
                styles.userPhone,
                {color: colors.textTertiary},
              ]}>
              {user.phone}
            </Text>
          )}

          {/* Role Badge */}
          <View
            style={[
              styles.roleBadge,
              {
                backgroundColor:
                  (roleColors[roleLabel] || colors.gray500) + '18',
              },
            ]}>
            <View
              style={[
                styles.roleDot,
                {
                  backgroundColor:
                    roleColors[roleLabel] || colors.gray500,
                },
              ]}
            />
            <Text
              style={[
                styles.roleText,
                {
                  color: roleColors[roleLabel] || colors.gray500,
                },
              ]}>
              {roleLabel}
            </Text>
          </View>
        </View>
      </View>

      {/* Outstanding Balance */}
      {hasDebt && (
        <TouchableOpacity
          style={[
            styles.balanceCard,
            {backgroundColor: colors.errorLight},
          ]}
          onPress={() => {
            /* Navigate to DebtSettlementScreen */
          }}
          activeOpacity={0.8}
          accessibilityLabel="Outstanding balance warning"
          accessibilityRole="button">
          <View style={styles.balanceRow}>
            <Icon
              name="alert-circle"
              size={22}
              color={colors.error}
            />
            <View style={styles.balanceText}>
              <Text
                style={[
                  styles.balanceLabel,
                  {color: colors.error},
                ]}>
                Outstanding Balance
              </Text>
              <Text
                style={[
                  styles.balanceAmount,
                  {color: colors.error},
                ]}>
                {formatCurrency(outstandingBalance)}
              </Text>
            </View>
            <Icon
              name="chevron-right"
              size={20}
              color={colors.error}
            />
          </View>
          <Text
            style={[
              styles.balanceHint,
              {color: colors.error + 'CC'},
            ]}>
            Tap to settle your balance to create new bookings
          </Text>
        </TouchableOpacity>
      )}

      {/* Bookings Summary */}
      <View style={styles.section}>
        <Text
          style={[styles.sectionTitle, {color: colors.textPrimary}]}>
          My Bookings
        </Text>
        <View style={styles.statsRow}>
          <View
            style={[
              styles.statCard,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}>
            <View
              style={[
                styles.statIcon,
                {backgroundColor: colors.info + '15'},
              ]}>
              <Icon name="calendar-clock" size={20} color={colors.info} />
            </View>
            <Text
              style={[
                styles.statValue,
                {color: colors.textPrimary},
              ]}>
              {bookingStats.active}
            </Text>
            <Text
              style={[
                styles.statLabel,
                {color: colors.textSecondary},
              ]}>
              Active
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}>
            <View
              style={[
                styles.statIcon,
                {backgroundColor: colors.success + '15'},
              ]}>
              <Icon
                name="check-circle"
                size={20}
                color={colors.success}
              />
            </View>
            <Text
              style={[
                styles.statValue,
                {color: colors.textPrimary},
              ]}>
              {bookingStats.completed}
            </Text>
            <Text
              style={[
                styles.statLabel,
                {color: colors.textSecondary},
              ]}>
              Completed
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}>
            <View
              style={[
                styles.statIcon,
                {backgroundColor: colors.error + '15'},
              ]}>
              <Icon
                name="close-circle"
                size={20}
                color={colors.error}
              />
            </View>
            <Text
              style={[
                styles.statValue,
                {color: colors.textPrimary},
              ]}>
              {bookingStats.cancelled}
            </Text>
            <Text
              style={[
                styles.statLabel,
                {color: colors.textSecondary},
              ]}>
              Cancelled
            </Text>
          </View>
        </View>
      </View>

      {/* Settings Section */}
      <View style={styles.section}>
        <Text
          style={[styles.sectionTitle, {color: colors.textPrimary}]}>
          Settings
        </Text>

        <MenuItem
          icon="account-edit"
          label="Edit Profile"
          subtitle="Name, phone, address"
          onPress={() => {}}
        />

        <MenuItem
          icon="lock-reset"
          label="Change Password"
          subtitle="Update your password"
          onPress={() => {}}
        />

        <MenuItem
          icon="credit-card"
          label="Payment Methods"
          subtitle="Manage cards and wallets"
          onPress={() => {}}
        />

        <MenuItem
          icon="bell"
          label="Push Notifications"
          subtitle="Booking updates, reminders"
          onPress={() => setPushEnabled(!pushEnabled)}
          rightElement={
            <Switch
              value={pushEnabled}
              onValueChange={setPushEnabled}
              trackColor={{
                false: colors.gray300,
                true: colors.primary,
              }}
            />
          }
        />

        <MenuItem
          icon="email"
          label="Email Notifications"
          subtitle="Receipts, newsletters"
          onPress={() => setNotificationsEnabled(!notificationsEnabled)}
          rightElement={
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{
                false: colors.gray300,
                true: colors.primary,
              }}
            />
          }
        />
      </View>

      {/* Logout */}
      <View style={[styles.section, styles.lastSection]}>
        <TouchableOpacity
          style={[
            styles.logoutBtn,
            {backgroundColor: colors.errorLight},
          ]}
          onPress={handleLogout}
          accessibilityLabel="Logout"
          accessibilityRole="button">
          <Icon name="logout" size={20} color={colors.error} />
          <Text style={[styles.logoutText, {color: colors.error}]}>
            Logout
          </Text>
        </TouchableOpacity>

        <Text
          style={[
            styles.versionText,
            {color: colors.textTertiary},
          ]}>
          WorkersCorner v1.0.0
        </Text>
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
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    color: '#FFF',
  },
  profileCardContainer: {
    marginTop: -Spacing.xl,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  profileCard: {
    borderRadius: Spacing.radiusXl,
    padding: Spacing.xxl,
    alignItems: 'center',
    ...Shadows.md,
  },
  userName: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginTop: Spacing.md,
  },
  userEmail: {
    fontSize: FontSize.body,
    marginTop: Spacing.xxs,
  },
  userPhone: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xxs,
    borderRadius: Spacing.radiusRound,
    marginTop: Spacing.sm,
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: Spacing.xs,
  },
  roleText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
  },
  balanceCard: {
    marginHorizontal: Spacing.xl,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  balanceLabel: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
    textTransform: 'uppercase',
  },
  balanceAmount: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
    marginTop: Spacing.xxs,
  },
  balanceHint: {
    fontSize: FontSize.caption,
    marginTop: Spacing.sm,
  },
  section: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  lastSection: {
    paddingBottom: Spacing.xxxl,
  },
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    alignItems: 'center',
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
  },
  statLabel: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.sm,
  },
  menuIcon: {
    width: 44,
    height: 44,
    borderRadius: Spacing.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  menuText: {
    flex: 1,
  },
  menuLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  menuSubtitle: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    gap: Spacing.sm,
  },
  logoutText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  versionText: {
    textAlign: 'center',
    marginTop: Spacing.lg,
    fontSize: FontSize.caption,
  },
});

export default CustomerProfileScreen;
