/**
 * WorkersCorner - ServiceMarker Component
 * Custom map marker colored by classification with price label
 */

import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {Marker, Callout} from 'react-native-maps';
import {Classification} from '@constants/classifications';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {ServiceSearchResult} from '@services/serviceApi';
import {formatPriceDisplay} from '@hooks/useLocation';

interface ServiceMarkerProps {
  service: ServiceSearchResult;
  onPress?: (service: ServiceSearchResult) => void;
}

// Classification colors
const ClassificationColors: Record<string, string> = {
  PRIMARY: '#10B981',   // Green
  SECONDARY: '#3B82F6', // Blue
  TERTIARY: '#8B5CF6',  // Purple
};

// Classification pin icons (using MaterialCommunityIcons names)
export const ClassificationIcons: Record<string, string> = {
  PRIMARY: 'home',
  SECONDARY: 'briefcase',
  TERTIARY: 'crown',
};

export const getClassificationColor = (classification?: Classification | string): string => {
  if (!classification) return Colors.light.gray400;
  return ClassificationColors[classification as string] || Colors.light.gray400;
};

const ServiceMarker: React.FC<ServiceMarkerProps> = ({service, onPress}) => {
  const color = getClassificationColor(service.taxonomy?.classification);
  const priceLabel = formatPriceDisplay(service.rate, service.priceType);

  // Get worker initials for avatar fallback
  const firstName = service.owner?.firstName || 'W';
  const lastName = service.owner?.lastName || '';
  const initials = `${firstName[0]}${lastName[0] || ''}`.toUpperCase();

  return (
    <Marker
      coordinate={{
        latitude: service.owner?.location?.latitude || 0,
        longitude: service.owner?.location?.longitude || 0,
      }}
      onPress={() => onPress?.(service)}
      tracksViewChanges={false}
      anchor={{x: 0.5, y: 1}}
    >
      <View style={styles.container}>
        {/* Price tag bubble */}
        <View style={[styles.priceBubble, {backgroundColor: color}]}>
          <Text style={styles.priceText}>{priceLabel}</Text>
        </View>
        {/* Pin triangle */}
        <View style={[styles.triangle, {borderTopColor: color}]} />
        {/* Rating badge */}
        {(service.rating ?? service.workerRating) ? (
          <View style={[styles.ratingBadge, {backgroundColor: Colors.light.warning}]}>
            <Text style={styles.ratingText}>
              {(service.rating ?? service.workerRating).toFixed(1)}
            </Text>
          </View>
        ) : null}
      </View>
      <Callout tooltip style={styles.calloutContainer}>
        <View style={[styles.calloutContent, Shadows.md]}>
          <Text style={styles.calloutName}>
            {service.owner?.firstName} {service.owner?.lastName}
          </Text>
          <Text style={styles.calloutProfession}>
            {service.taxonomy?.professionSkill || service.taxonomy?.industryType}
          </Text>
          <Text style={[styles.calloutPrice, {color}]}>{priceLabel}</Text>
        </View>
      </Callout>
    </Marker>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceBubble: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Spacing.radiusMd,
    minWidth: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: FontWeight.bold as any,
    textAlign: 'center',
  },
  triangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  ratingBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  ratingText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: FontWeight.bold as any,
  },
  calloutContainer: {
    width: 180,
  },
  calloutContent: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.md,
    alignItems: 'center',
  },
  calloutName: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
    color: Colors.light.textPrimary,
    textAlign: 'center',
  },
  calloutProfession: {
    fontSize: FontSize.bodySmall,
    color: Colors.light.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  calloutPrice: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.bold as any,
    marginTop: Spacing.xs,
  },
});

export default ServiceMarker;
