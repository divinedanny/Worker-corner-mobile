/**
 * WorkersCorner - ProviderStack
 * Provider tabs: Dashboard, Individuals, Services, Bookings, Chat
 * Includes chat stack screens for provider-to-talent/customer communication
 * Chat tab shows unread badge with real-time updates
 */

import React, {useEffect} from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {ProviderTabParamList} from '@types';
import {useStore} from '@stores/useStore';
import chatApi from '@services/chatApi';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import ProviderDashboardScreen from '@screens/provider/ProviderDashboardScreen';
import ProviderIndividualsScreen from '@screens/provider/ProviderIndividualsScreen';
import ProviderBookingsScreen from '@screens/provider/ProviderBookingsScreen';
import ChatListScreen from '@screens/customer/ChatListScreen';
import ChatScreen from '@screens/customer/ChatScreen';

import {View, Text} from 'react-native';

// Placeholder Services screen
const ServicesScreen: React.FC = () => {
  const colors = Colors.light;
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
      }}>
      <Icon name="briefcase-outline" size={48} color={colors.gray300} />
      <Text style={{color: colors.textSecondary, marginTop: Spacing.md}}>
        Service management
      </Text>
    </View>
  );
};

const Tab = createBottomTabNavigator<ProviderTabParamList>();
const Stack = createNativeStackNavigator();

const ProviderTabs: React.FC = () => {
  const colors = Colors.light;
  const unreadTotal = useStore(state => state.unreadTotal);
  const setUnreadTotal = useStore(state => state.setUnreadTotal);

  // Badge update via polling fallback every 30 seconds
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
        component={ProviderDashboardScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="view-dashboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Individuals"
        component={ProviderIndividualsScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="account-group" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Services"
        component={ServicesScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="briefcase-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Bookings"
        component={ProviderBookingsScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="calendar-check" size={size} color={color} />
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
    </Tab.Navigator>
  );
};

/**
 * ProviderStack wraps tabs + stack screens
 */
const ProviderStack: React.FC = () => {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="ProviderTabs" component={ProviderTabs} />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          presentation: 'card',
          animation: 'slide_from_right',
        }}
      />
    </Stack.Navigator>
  );
};

export default ProviderStack;
