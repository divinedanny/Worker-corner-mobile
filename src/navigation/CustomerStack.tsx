/**
 * WorkersCorner - CustomerStack
 * Customer tabs: Home, Search, Bookings, Chat, Profile
 * Includes ServiceDetail, BookingCheckout, BookingTracking, Chat stack screens
 * Chat tab shows unread badge with real-time updates
 */

import React, {useEffect, useRef} from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {CustomerTabParamList} from '@types';
import {useStore} from '@stores/useStore';
import chatApi from '@services/chatApi';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import HomeScreen from '@screens/customer/HomeScreen';
import SearchScreen from '@screens/customer/SearchScreen';
import BookingScreen from '@screens/customer/BookingScreen';
import CustomerProfileScreen from '@screens/customer/CustomerProfileScreen';
import ServiceDetailScreen from '@screens/customer/ServiceDetailScreen';
import BookingCheckoutScreen from '@screens/customer/BookingCheckoutScreen';
import BookingTrackingScreen from '@screens/customer/BookingTrackingScreen';
import DebtSettlementScreen from '@screens/customer/DebtSettlementScreen';
import ChatListScreen from '@screens/customer/ChatListScreen';
import ChatScreen from '@screens/customer/ChatScreen';

const Tab = createBottomTabNavigator<CustomerTabParamList>();
const Stack = createNativeStackNavigator();

const CustomerTabs: React.FC = () => {
  const colors = Colors.light;
  const unreadTotal = useStore(state => state.unreadTotal);
  const setUnreadTotal = useStore(state => state.setUnreadTotal);
  const wsConnected = useRef(false);

  // Badge update via WebSocket event
  useEffect(() => {
    // Subscribe to unread count updates from WebSocket
    const unsubscribe = useStore.subscribe(
      (state: any) => state.unreadTotal,
      (count: number) => {
        // Badge auto-updates via reactive store
      },
    );

    // Polling fallback every 30 seconds
    const interval = setInterval(async () => {
      try {
        const count = await chatApi.getUnreadCount();
        setUnreadTotal(count);
      } catch {
        // Silently fail
      }
    }, 30000);

    return () => {
      unsubscribe?.();
      clearInterval(interval);
    };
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
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Icon name="magnify" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Bookings"
        component={BookingScreen}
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
      <Tab.Screen
        name="Profile"
        component={CustomerProfileScreen}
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
 * CustomerStack wraps tabs + stack screens
 */
const CustomerStack: React.FC = () => {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
      <Stack.Screen
        name="ServiceDetail"
        component={ServiceDetailScreen}
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen
        name="BookingCheckout"
        component={BookingCheckoutScreen}
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen
        name="BookingTracking"
        component={BookingTrackingScreen}
        options={{
          presentation: 'card',
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen
        name="DebtSettlement"
        component={DebtSettlementScreen}
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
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

export default CustomerStack;
