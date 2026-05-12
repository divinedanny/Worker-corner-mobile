/**
 * WorkersCorner - ServiceMap Component
 * Google Map with custom styling, user location, service markers,
 * marker clustering, callouts, and loading state
 */

import React, {useRef, useCallback, useEffect, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import MapView, {Marker, PROVIDER_GOOGLE, Region} from 'react-native-maps';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {ServiceSearchResult} from '@services/serviceApi';
import ServiceMarker from './ServiceMarker';
import RadiusCircle from './RadiusCircle';

interface ServiceMapProps {
  userLocation: {
    latitude: number;
    longitude: number;
  } | null;
  services: ServiceSearchResult[];
  radiusKm: number;
  isLoading: boolean;
  onMarkerPress?: (service: ServiceSearchResult) => void;
  onRegionChange?: (region: Region) => void;
  onMyLocationPress?: () => void;
  selectedServiceId?: string | null;
}

// Harare, Zimbabwe default region (fallback)
const DEFAULT_REGION: Region = {
  latitude: -17.8252,
  longitude: 31.0335,
  latitudeDelta: 0.15,
  longitudeDelta: 0.15,
};

// Custom map styling for cleaner look
const MAP_STYLE = [
  {
    featureType: 'poi.business',
    stylers: [{visibility: 'off'}],
  },
  {
    featureType: 'poi.school',
    stylers: [{visibility: 'off'}],
  },
  {
    featureType: 'transit',
    stylers: [{visibility: 'off'}],
  },
];

const ServiceMap: React.FC<ServiceMapProps> = ({
  userLocation,
  services,
  radiusKm,
  isLoading,
  onMarkerPress,
  onRegionChange,
  onMyLocationPress,
  selectedServiceId,
}) => {
  const mapRef = useRef<MapView>(null);

  // Initial region based on user location
  const initialRegion = useMemo((): Region => {
    if (userLocation) {
      return {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      };
    }
    return DEFAULT_REGION;
  }, [userLocation]);

  // Auto-fit map to show all markers when results change
  const fitToMarkers = useCallback(() => {
    if (!mapRef.current || services.length === 0 || !userLocation) {
      return;
    }

    const coordinates = [
      {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
      },
      ...services
        .filter(s => s.owner?.location?.latitude && s.owner?.location?.longitude)
        .map(s => ({
          latitude: s.owner!.location!.latitude,
          longitude: s.owner!.location!.longitude,
        })),
    ];

    if (coordinates.length > 1) {
      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: {top: 100, right: 80, bottom: 250, left: 80},
        animated: true,
      });
    }
  }, [services, userLocation]);

  // Fit markers when services load
  useEffect(() => {
    if (services.length > 0 && !isLoading) {
      // Small delay to ensure map is ready
      const timer = setTimeout(fitToMarkers, 300);
      return () => clearTimeout(timer);
    }
  }, [services, isLoading, fitToMarkers]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass
        showsScale
        customMapStyle={MAP_STYLE}
        onRegionChangeComplete={onRegionChange}
        loadingEnabled
        loadingIndicatorColor={Colors.light.primary}
        moveOnMarkerPress={false}
      >
        {/* User Location Marker (blue pulsing dot is native, this adds accuracy radius) */}
        {userLocation && (
          <>
            {/* Search radius circle */}
            <RadiusCircle
              center={{
                latitude: userLocation.latitude,
                longitude: userLocation.longitude,
              }}
              radius={radiusKm}
            />
          </>
        )}

        {/* Service Markers */}
        {services.map(service => (
          <ServiceMarker
            key={service.id}
            service={service}
            onPress={onMarkerPress}
          />
        ))}
      </MapView>

      {/* Loading overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
        </View>
      )}

      {/* My Location button */}
      <TouchableOpacity
        style={[styles.myLocationBtn, styles.shadow]}
        onPress={() => {
          onMyLocationPress?.();
          if (userLocation && mapRef.current) {
            mapRef.current.animateToRegion({
              latitude: userLocation.latitude,
              longitude: userLocation.longitude,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            });
          }
        }}
        activeOpacity={0.8}
      >
        <Icon name="crosshairs-gps" size={22} color={Colors.light.primary} />
      </TouchableOpacity>

      {/* Results count badge */}
      {!isLoading && services.length > 0 && (
        <View style={[styles.countBadge, styles.shadow]}>
          <Text style={styles.countText}>{services.length} nearby</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  myLocationBtn: {
    position: 'absolute',
    right: Spacing.md,
    bottom: 120,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shadow: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  countBadge: {
    position: 'absolute',
    left: Spacing.md,
    bottom: 120,
    backgroundColor: Colors.light.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusMd,
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.textPrimary,
  },
});

export default React.memo(ServiceMap);
