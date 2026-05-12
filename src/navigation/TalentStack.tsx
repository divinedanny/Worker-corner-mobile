/**
 * WorkersCorner - TalentStack
 * Talent (Individual) tabs: Dashboard, Bookings, Earnings, Chat, Profile
 * Includes MyServices, AddService, Execution stack screens
 * Chat tab shows unread badge with real-time updates
 */

import React, {useEffect} from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {TalentTabParamList} from '@types';
import {useStore} from '@stores/useStore';
import chatApi from '@services/chatApi';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import TalentDashboardScreen from '@screens/talent/TalentDashboardScreen';
import TalentBookingsScreen from '@screens/talent/TalentBookingsScreen';
import ProfileCompletionScreen from '@screens/talent/ProfileCompletionScreen';
import MyServicesScreen from '@screens/talent/MyServicesScreen';
import AddServiceScreen from '@screens/talent/AddServiceScreen';
import ExecutionScreen from '@screens/talent/ExecutionScreen';
import ChatListScreen from '@screens/customer/ChatListScreen';
import ChatScreen from '@screens/customer/ChatScreen';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

// Placeholder screens
const EarningsScreen: React.FC = () => {
  const colors = Colors.light;
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
      }}>
      <Icon name="cash-multiple" size={48} color={colors.gray300} />
      <Text style={{color: colors.textSecondary, marginTop: Spacing.md}}>
        Earnings history
      </Text>
    </View>
  );
};

const ProfileScreen: React.FC = () => {
  const colors = Colors.light;
  const user = useStore(state => state.user);
  return (
    <View
      style={{
        flex: 1,
        padding: Spacing.xl,
        backgroundColor: colors.background,
      }}>
      <Text
        style={{
          fontSize: 24,
          fontWeight: '700',
          color: colors.textPrimary,
          marginBottom: Spacing.md,
        }}>
        Profile
      </Text>
      <Text style={{color: colors.textSecondary}}>
        {user?.firstName} {user?.lastName}
      </Text>
      {/* Link to My Services */}
      <TouchableOpacity
        style={[
          styles.serviceLink,
          {backgroundColor: colors.card, marginTop: Spacing.xl},
        ]}
        onPress={() => {}}>
        <Icon name="briefcase-outline" size={20} color={colors.primary} />
        <Text style={[styles.serviceLinkText, {color: colors.textPrimary}]}>
          My Services
        </Text>
        <Icon name="chevron-right" size={20} color={colors.gray400} />
      </TouchableOpacity>
    </View>
  );
};

const Tab = createBottomTabNavigator<TalentTabParamList>();
const Stack = createNativeStackNavigator();

const TalentTabs: React.FC = () => {
  const colors = Colors.light;
  const unreadTotal = useStore(state => state.unreadTotal);
  const setUnreadTotal = useStore(state => state.setUnreadTotal);

  // Badge update via WebSocket event + polling fallback
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const count = await chatApi.getUnreadCount();
        setUnreadTotal(count);
      } catch {
        // Silently fail
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [setUnreadTotal]);

  // Format badge: show "9+" if > 9
  const badgeValue = unreadTotal > 0 ? (unreadTotal > 9 ? '9+' : unreadTotal) : undefined;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.gray400,
        tabBarStyle: {
          height: Spacing.tabBarHeight,
          paddingBottom: Spacing.sm,
          paddingTop: Spacing.xs,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      }}>
      <Tab.Screen
        name="Dashboard"
        component={TalentDashboardScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="view-dashboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Bookings"
        component={TalentBookingsScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="calendar-check" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Earnings"
        component={EarningsScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="cash-multiple" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatListScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="message-text" size={size} color={color} />
          ),
          tabBarBadge: badgeValue,
          tabBarBadgeStyle: {
            backgroundColor: '#EF4444',
            fontSize: 10,
            fontWeight: '700',
            minWidth: 18,
            height: 18,
            borderRadius: 9,
          },
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="account" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

/**
 * TalentStack wraps tabs + stack screens + ProfileCompletion blocker
 */
const TalentStack: React.FC = () => {
  const user = useStore(state => state.user);
  const isProfileIncomplete = !user?.profileComplete;

  return (
    <>
      <Stack.Navigator screenOptions={{headerShown: false}}>
        <Stack.Screen name="TalentTabs" component={TalentTabs} />
        <Stack.Screen
          name="MyServices"
          component={MyServicesScreen}
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="AddService"
          component={AddServiceScreen}
          options={{
            animation: 'slide_from_bottom',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="Execution"
          component={ExecutionScreen}
          options={{
            animation: 'slide_from_right',
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="Chat"
          component={ChatScreen}
          options={{
            animation: 'slide_from_right',
            presentation: 'card',
          }}
        />
      </Stack.Navigator>
      {/* Profile Completion Blocker - cannot be dismissed */}
      {isProfileIncomplete && <ProfileCompletionScreen />}
    </>
  );
};

const styles = StyleSheet.create({
  serviceLink: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    gap: Spacing.md,
  },
  serviceLinkText: {
    flex: 1,
    fontSize: FontSize.bodyLarge,
    fontWeight: '500' as any,
  },
});

export default TalentStack;
