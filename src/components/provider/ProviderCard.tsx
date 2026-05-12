/**
 * WorkersCorner - ProviderCard Component
 * Card showing provider info: avatar with initials, name, classification badge,
 * industry tags, distance, star rating, select button
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors, ClassificationColors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {Classification} from '@constants/classifications';
import Avatar from '@components/common/Avatar';

export interface Provider {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  classification: Classification;
  industries: string[];
  location: string;
  rating: number;
  reviewCount: number;
  distance?: number;
  isApproved: boolean;
}

interface ProviderCardProps {
  provider: Provider;
  onSelect: (provider: Provider) => void;
  isSelected?: boolean;
}

const ProviderCard: React.FC<ProviderCardProps> = ({
  provider,
  onSelect,
  isSelected = false,
}) => {
  const colors = Colors.light;
  const classificationColor =
    ClassificationColors[provider.classification] || colors.gray500;

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating - fullStars >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <Icon
            key={i}
            name="star"
            size={14}
            color="#F59E0B"
            style={styles.star}
          />,
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <Icon
            key={i}
            name="star-half-full"
            size={14}
            color="#F59E0B"
            style={styles.star}
          />,
        );
      } else {
        stars.push(
          <Icon
            key={i}
            name="star-outline"
            size={14}
            color={colors.gray300}
            style={styles.star}
          />,
        );
      }
    }
    return stars;
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[
        styles.container,
        {backgroundColor: colors.card},
        Shadows.sm,
        isSelected && {
          borderColor: colors.primary,
          borderWidth: 2,
        },
      ]}
      onPress={() => onSelect(provider)}
      accessibilityLabel={`Select provider ${provider.name}`}
      accessibilityRole="button">
      {/* Header: Avatar + Info */}
      <View style={styles.header}>
        <Avatar
          firstName={provider.firstName}
          lastName={provider.lastName}
          size="lg"
        />
        <View style={styles.info}>
          <Text
            style={[styles.name, {color: colors.textPrimary}]}
            numberOfLines={1}>
            {provider.name}
          </Text>

          {/* Classification badge */}
          <View
            style={[
              styles.badge,
              {backgroundColor: classificationColor + '18'},
            ]}>
            <View
              style={[
                styles.badgeDot,
                {backgroundColor: classificationColor},
              ]}
            />
            <Text
              style={[
                styles.badgeText,
                {color: classificationColor},
              ]}>
              {provider.classification === Classification.SECONDARY
                ? 'Secondary'
                : provider.classification === Classification.TERTIARY
                ? 'Tertiary'
                : 'Primary'}
            </Text>
          </View>

          {/* Rating */}
          <View style={styles.ratingRow}>
            <View style={styles.stars}>{renderStars(provider.rating)}</View>
            <Text style={[styles.ratingText, {color: colors.textSecondary}]}>
              {provider.rating.toFixed(1)}
            </Text>
            <Text style={[styles.reviewCount, {color: colors.textTertiary}]}>
              ({provider.reviewCount})
            </Text>
          </View>
        </View>
      </View>

      {/* Industries */}
      <View style={styles.industries}>
        {provider.industries.slice(0, 3).map((industry, i) => (
          <View
            key={i}
            style={[
              styles.chip,
              {backgroundColor: colors.gray100},
            ]}>
            <Text
              style={[
                styles.chipText,
                {color: colors.textSecondary},
              ]}>
              {industry}
            </Text>
          </View>
        ))}
        {provider.industries.length > 3 && (
          <View
            style={[
              styles.chip,
              {backgroundColor: colors.gray100},
            ]}>
            <Text
              style={[
                styles.chipText,
                {color: colors.textSecondary},
              ]}>
              +{provider.industries.length - 3}
            </Text>
          </View>
        )}
      </View>

      {/* Footer: Location + Distance */}
      <View style={styles.footer}>
        <View style={styles.locationRow}>
          <Icon
            name="map-marker-outline"
            size={14}
            color={colors.textTertiary}
          />
          <Text
            style={[styles.locationText, {color: colors.textTertiary}]}
            numberOfLines={1}>
            {provider.location}
          </Text>
        </View>
        {provider.distance !== undefined && (
          <View style={styles.distanceRow}>
            <Icon
              name="navigation-variant-outline"
              size={12}
              color={colors.textTertiary}
            />
            <Text
              style={[
                styles.distanceText,
                {color: colors.textTertiary},
              ]}>
              {provider.distance < 1
                ? `${(provider.distance * 1000).toFixed(0)}m`
                : `${provider.distance.toFixed(1)}km`}
            </Text>
          </View>
        )}
      </View>

      {/* Select button */}
      <View
        style={[
          styles.selectBtn,
          {
            backgroundColor: isSelected
              ? colors.successLight
              : colors.primary,
          },
        ]}>
        <Text
          style={[
            styles.selectText,
            {
              color: isSelected ? colors.success : '#FFF',
            },
          ]}>
          {isSelected ? 'Selected' : 'Select Provider'}
        </Text>
        {!isSelected && (
          <Icon name="chevron-right" size={16} color="#FFF" />
        )}
        {isSelected && (
          <Icon name="check" size={16} color={colors.success} />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  info: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  name: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xs,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    borderRadius: Spacing.radiusRound,
    marginBottom: Spacing.xs,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: Spacing.xs,
  },
  badgeText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
    textTransform: 'capitalize',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stars: {
    flexDirection: 'row',
    marginRight: Spacing.xs,
  },
  star: {
    marginRight: 1,
  },
  ratingText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
    marginRight: Spacing.xxs,
  },
  reviewCount: {
    fontSize: FontSize.caption,
  },
  industries: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginTop: Spacing.md,
  },
  chip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    borderRadius: Spacing.radiusRound,
  },
  chipText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  locationText: {
    fontSize: FontSize.caption,
    marginLeft: Spacing.xxs,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  distanceText: {
    fontSize: FontSize.caption,
    marginLeft: Spacing.xxs,
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Spacing.radiusLg,
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  selectText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
});

export default ProviderCard;
