/**
 * WorkersCorner - BookingCheckoutScreen
 * Complete booking flow: service summary, duration/date/location form,
 * live price breakdown, debt blocker pre-check, Stripe PaymentSheet
 */

import React, {useState, useEffect, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {Classification, PriceType, ClassificationLabels} from '@constants/classifications';
import {useStore, useOutstandingBalance, useAuthUser} from '@stores/useStore';
import Button from '@components/common/Button';
import Avatar from '@components/common/Avatar';
import LoadingSpinner from '@components/common/LoadingSpinner';
import bookingApi from '@services/bookingApi';
import paymentApi from '@services/paymentApi';
import {ServiceSearchResult} from '@services/serviceApi';
import {
  formatCurrency,
  formatDate,
  calculatePlatformFee,
} from '@utils/helpers';
import {GeoLocation} from '@types';

type CheckoutRouteParams = {
  service: ServiceSearchResult;
};

const priceTypeLabels: Record<PriceType, string> = {
  [PriceType.HOURLY]: 'Hours',
  [PriceType.DAILY]: 'Days',
  [PriceType.WEEKLY]: 'Weeks',
  [PriceType.MONTHLY]: 'Months',
};

const BookingCheckoutScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{params: CheckoutRouteParams}, 'params'>>();
  const {service} = route.params;
  const colors = Colors.light;

  const user = useAuthUser();
  const outstandingBalance = useOutstandingBalance();
  const addBooking = useStore(state => state.addBooking);

  // Form state
  const [duration, setDuration] = useState(1);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [location, setLocation] = useState<GeoLocation | null>(
    user?.location || null,
  );
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingDebt, setIsCheckingDebt] = useState(true);
  const [debtWarning, setDebtWarning] = useState(outstandingBalance > 0);

  // Debt blocker check on mount
  useEffect(() => {
    const checkDebt = async () => {
      setIsCheckingDebt(true);
      try {
        const debtInfo = await paymentApi.getDebtBalance();
        if (debtInfo.outstandingBalance > 0) {
          setDebtWarning(true);
          useStore.getState().setOutstandingBalance(debtInfo.outstandingBalance);
        } else {
          setDebtWarning(false);
        }
      } catch (err) {
        // Silently fail - let user proceed, backend will block if needed
        console.warn('[BookingCheckout] Debt check failed:', err);
      } finally {
        setIsCheckingDebt(false);
      }
    };

    checkDebt();
  }, []);

  // Live price calculations
  const priceBreakdown = useMemo(() => {
    const rate = service.rate;
    const subtotal = rate * duration;
    const platformFee = calculatePlatformFee(subtotal, 10);
    const total = subtotal + platformFee;

    return {
      rate,
      subtotal,
      platformFee,
      total,
    };
  }, [service.rate, duration]);

  // Duration handlers
  const increaseDuration = () => setDuration(d => Math.min(d + 1, 999));
  const decreaseDuration = () => setDuration(d => Math.max(1, d - 1));

  // Date/Time handlers
  const onDateChange = (event: DateTimePickerEvent, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
    }
  };

  const onTimeChange = (event: DateTimePickerEvent, date?: Date) => {
    setShowTimePicker(false);
    if (date) {
      setSelectedTime(date);
    }
  };

  // Combine date + time
  const scheduledDateTime = useMemo(() => {
    const combined = new Date(selectedDate);
    combined.setHours(selectedTime.getHours());
    combined.setMinutes(selectedTime.getMinutes());
    return combined;
  }, [selectedDate, selectedTime]);

  // Submit handler
  const handleSubmit = async () => {
    if (!location) {
      Alert.alert('Location Required', 'Please set a location for the service.');
      return;
    }

    if (debtWarning && outstandingBalance > 0) {
      // Navigate to debt settlement first
      navigation.navigate('DebtSettlement' as never);
      return;
    }

    setIsLoading(true);

    try {
      const response = await bookingApi.createBooking({
        serviceId: service.id,
        duration,
        locationCoords: location,
        scheduledAt: scheduledDateTime.toISOString(),
        notes: notes || undefined,
      });

      // Add booking to store
      addBooking(response.booking);

      // Navigate to booking tracking
      navigation.navigate('BookingTracking', {
        bookingId: response.booking.id,
      } as never);
    } catch (err: any) {
      if (err.code === 'OUTSTANDING_OBLIGATION') {
        setDebtWarning(true);
        useStore.getState().setOutstandingBalance(err.outstandingBalance || 0);
        Alert.alert(
          'Outstanding Balance',
          `You have an outstanding balance of ${formatCurrency(
            err.outstandingBalance || 0,
          )}. Please settle this before creating a new booking.`,
          [
            {text: 'Cancel', style: 'cancel'},
            {
              text: 'Settle Now',
              onPress: () => navigation.navigate('DebtSettlement' as never),
            },
          ],
        );
      } else {
        Alert.alert(
          'Booking Failed',
          err.message || 'Failed to create booking. Please try again.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Navigate to debt settlement
  const goToDebtSettlement = () => {
    navigation.navigate('DebtSettlement' as never);
  };

  if (isCheckingDebt) {
    return (
      <View
        style={[
          styles.loadingContainer,
          {backgroundColor: colors.background},
        ]}>
        <LoadingSpinner message="Checking account status..." />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.surface}]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, {color: colors.textPrimary}]}>
          Book Service
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Debt Warning Banner */}
        {debtWarning && outstandingBalance > 0 && (
          <View
            style={[
              styles.debtBanner,
              {backgroundColor: colors.errorLight, borderColor: colors.error},
            ]}>
            <View style={styles.debtBannerContent}>
              <Icon name="alert-circle" size={20} color={colors.error} />
              <View style={styles.debtBannerText}>
                <Text
                  style={[styles.debtBannerTitle, {color: colors.error}]}>
                  Outstanding Balance: {formatCurrency(outstandingBalance)}
                </Text>
                <Text
                  style={[
                    styles.debtBannerSub,
                    {color: colors.textSecondary},
                  ]}>
                  This must be paid before creating a new booking.
                </Text>
              </View>
            </View>
            <Button
              title="Settle Balance"
              onPress={goToDebtSettlement}
              variant="danger"
              size="sm"
            />
          </View>
        )}

        {/* Service Summary Card */}
        <View
          style={[
            styles.card,
            {backgroundColor: colors.card},
            Shadows.md,
          ]}>
          <View style={styles.serviceHeader}>
            <Avatar
              firstName={service.owner?.firstName || 'W'}
              lastName={service.owner?.lastName || 'C'}
              uri={service.owner?.avatar}
              size="lg"
            />
            <View style={styles.serviceInfo}>
              <Text
                style={[styles.workerName, {color: colors.textPrimary}]}>
                {service.owner?.firstName} {service.owner?.lastName}
              </Text>
              <View style={styles.ratingRow}>
                <Icon name="star" size={14} color="#F59E0B" />
                <Text
                  style={[
                    styles.ratingText,
                    {color: colors.textSecondary},
                  ]}>
                  {service.rating?.toFixed(1) || 'New'} ({service.reviewCount || 0}{' '}
                  reviews)
                </Text>
              </View>
              <View style={styles.professionRow}>
                <Text
                  style={[
                    styles.professionText,
                    {color: colors.textSecondary},
                  ]}>
                  {service.taxonomy?.professionSkill}
                </Text>
                <View
                  style={[
                    styles.classificationBadge,
                    {
                      backgroundColor:
                        colors[
                          `${service.taxonomy?.classification?.toLowerCase()}Light` as keyof typeof colors
                        ] || colors.gray100,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.classificationText,
                      {
                        color:
                          colors[
                            `${service.taxonomy?.classification?.toLowerCase()}` as keyof typeof colors
                          ] || colors.textSecondary,
                      },
                    ]}>
                    {service.taxonomy?.classification
                      ? ClassificationLabels[service.taxonomy.classification as Classification]
                      : ''}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.priceRow}>
            <Icon name="cash" size={18} color={colors.primary} />
            <Text style={[styles.priceText, {color: colors.primary}]}>
              {formatCurrency(service.rate)} /{' '}
              {priceTypeLabels[service.priceType as PriceType] || 'Hour'}
            </Text>
          </View>
        </View>

        {/* Booking Form */}
        <View
          style={[
            styles.card,
            {backgroundColor: colors.card},
            Shadows.md,
          ]}>
          <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
            Booking Details
          </Text>

          {/* Duration Input */}
          <View style={styles.formGroup}>
            <Text
              style={[styles.inputLabel, {color: colors.textSecondary}]}>
              Duration ({priceTypeLabels[service.priceType as PriceType] || 'Hours'})
            </Text>
            <View
              style={[
                styles.durationInput,
                {backgroundColor: colors.gray100, borderColor: colors.border},
              ]}>
              <TouchableOpacity
                style={styles.durationButton}
                onPress={decreaseDuration}
                disabled={duration <= 1}>
                <Icon
                  name="minus"
                  size={20}
                  color={duration <= 1 ? colors.gray300 : colors.primary}
                />
              </TouchableOpacity>
              <Text
                style={[
                  styles.durationValue,
                  {color: colors.textPrimary},
                ]}>
                {duration}
              </Text>
              <TouchableOpacity
                style={styles.durationButton}
                onPress={increaseDuration}>
                <Icon name="plus" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Date Picker */}
          <View style={styles.formGroup}>
            <Text
              style={[styles.inputLabel, {color: colors.textSecondary}]}>
              Date
            </Text>
            <TouchableOpacity
              style={[
                styles.dateInput,
                {
                  backgroundColor: colors.gray100,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setShowDatePicker(true)}>
              <Icon
                name="calendar"
                size={18}
                color={colors.textSecondary}
              />
              <Text
                style={[styles.dateText, {color: colors.textPrimary}]}>
                {formatDate(selectedDate, 'medium')}
              </Text>
              <Icon
                name="chevron-right"
                size={18}
                color={colors.textTertiary}
              />
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                minimumDate={new Date()}
                onChange={onDateChange}
              />
            )}
          </View>

          {/* Time Picker */}
          <View style={styles.formGroup}>
            <Text
              style={[styles.inputLabel, {color: colors.textSecondary}]}>
              Time
            </Text>
            <TouchableOpacity
              style={[
                styles.dateInput,
                {
                  backgroundColor: colors.gray100,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setShowTimePicker(true)}>
              <Icon name="clock" size={18} color={colors.textSecondary} />
              <Text
                style={[styles.dateText, {color: colors.textPrimary}]}>
                {selectedTime.toLocaleTimeString('en-ZW', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
              <Icon
                name="chevron-right"
                size={18}
                color={colors.textTertiary}
              />
            </TouchableOpacity>
            {showTimePicker && (
              <DateTimePicker
                value={selectedTime}
                mode="time"
                onChange={onTimeChange}
              />
            )}
          </View>

          {/* Location */}
          <View style={styles.formGroup}>
            <Text
              style={[styles.inputLabel, {color: colors.textSecondary}]}>
              Location
            </Text>
            <View
              style={[
                styles.locationCard,
                {backgroundColor: colors.gray100, borderColor: colors.border},
              ]}>
              <View style={styles.locationInfo}>
                <Icon
                  name="map-marker"
                  size={18}
                  color={colors.primary}
                />
                <View style={styles.locationText}>
                  <Text
                    style={[
                      styles.locationAddress,
                      {color: colors.textPrimary},
                    ]}
                    numberOfLines={2}>
                    {location?.address || 'No address set'}
                  </Text>
                  {location?.city && (
                    <Text
                      style={[
                        styles.locationCity,
                        {color: colors.textSecondary},
                      ]}>
                      {location.city}
                    </Text>
                  )}
                </View>
              </View>
              <TouchableOpacity style={styles.locationButton}>
                <Text
                  style={[
                    styles.locationButtonText,
                    {color: colors.primary},
                  ]}>
                  Edit
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.useCurrentLocation}>
              <Icon name="crosshairs-gps" size={16} color={colors.primary} />
              <Text
                style={[
                  styles.useCurrentLocationText,
                  {color: colors.primary},
                ]}>
                Use my current location
              </Text>
            </TouchableOpacity>
          </View>

          {/* Notes */}
          <View style={styles.formGroup}>
            <Text
              style={[styles.inputLabel, {color: colors.textSecondary}]}>
              Special Instructions (optional)
            </Text>
            <TextInput
              style={[
                styles.notesInput,
                {
                  backgroundColor: colors.gray100,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                },
              ]}
              multiline
              numberOfLines={3}
              maxLength={500}
              placeholder="Any special requirements or notes for the worker..."
              placeholderTextColor={colors.textTertiary}
              value={notes}
              onChangeText={setNotes}
              textAlignVertical="top"
            />
            <Text
              style={[styles.charCount, {color: colors.textTertiary}]}>
              {notes.length}/500
            </Text>
          </View>
        </View>

        {/* Price Breakdown Card */}
        <View
          style={[
            styles.card,
            {backgroundColor: colors.card},
            Shadows.md,
          ]}>
          <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
            Price Breakdown
          </Text>

          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, {color: colors.textSecondary}]}>
              {formatCurrency(service.rate)} x {duration}{' '}
              {priceTypeLabels[service.priceType as PriceType]?.toLowerCase() || 'hours'}
            </Text>
            <Text style={[styles.breakdownValue, {color: colors.textPrimary}]}>
              {formatCurrency(priceBreakdown.subtotal)}
            </Text>
          </View>

          <View style={styles.breakdownRow}>
            <View style={styles.feeLabelRow}>
              <Text style={[styles.breakdownLabel, {color: colors.textSecondary}]}>
                Platform Fee
              </Text>
              <View style={styles.feeBadge}>
                <Text style={[styles.feeBadgeText, {color: colors.info}]}>
                  10%
                </Text>
              </View>
            </View>
            <Text style={[styles.breakdownValue, {color: colors.textSecondary}]}>
              {formatCurrency(priceBreakdown.platformFee)}
            </Text>
          </View>

          <View
            style={[
              styles.totalRow,
              {borderTopColor: colors.border},
            ]}>
            <Text style={[styles.totalLabel, {color: colors.textPrimary}]}>
              Total
            </Text>
            <Text style={[styles.totalValue, {color: colors.primary}]}>
              {formatCurrency(priceBreakdown.total)}
            </Text>
          </View>
        </View>

        {/* Submit Button */}
        <View style={styles.submitContainer}>
          <Button
            title={
              debtWarning && outstandingBalance > 0
                ? 'Settle Balance to Continue'
                : `Request Booking - ${formatCurrency(priceBreakdown.total)}`
            }
            onPress={handleSubmit}
            variant={
              debtWarning && outstandingBalance > 0 ? 'danger' : 'primary'
            }
            size="lg"
            isLoading={isLoading}
            disabled={isLoading}
          />
          <Text style={[styles.termsText, {color: colors.textTertiary}]}>
            By requesting this booking, you agree to our Terms of Service and
            Cancellation Policy.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  backButton: {
    padding: Spacing.sm,
    marginLeft: -Spacing.sm,
  },
  headerTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  // Debt Banner
  debtBanner: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.md,
    borderWidth: 1,
    gap: Spacing.md,
  },
  debtBannerContent: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'flex-start',
  },
  debtBannerText: {
    flex: 1,
  },
  debtBannerTitle: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xxs,
  },
  debtBannerSub: {
    fontSize: FontSize.bodySmall,
  },
  // Card
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
  },
  // Service Summary
  serviceHeader: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  serviceInfo: {
    flex: 1,
  },
  workerName: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xxs,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  ratingText: {
    fontSize: FontSize.bodySmall,
  },
  professionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  professionText: {
    fontSize: FontSize.bodySmall,
  },
  classificationBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    borderRadius: Spacing.radiusSm,
  },
  classificationText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  priceText: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
  },
  // Form
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  formGroup: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
    marginBottom: Spacing.xs,
  },
  // Duration
  durationInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    height: 50,
  },
  durationButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  durationValue: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    minWidth: 40,
    textAlign: 'center',
  },
  // Date/Time
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    height: 50,
  },
  dateText: {
    flex: 1,
    fontSize: FontSize.body,
  },
  // Location
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    padding: Spacing.md,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  locationText: {
    flex: 1,
  },
  locationAddress: {
    fontSize: FontSize.body,
  },
  locationCity: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  locationButton: {
    paddingHorizontal: Spacing.sm,
  },
  locationButtonText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  useCurrentLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
    alignSelf: 'flex-start',
  },
  useCurrentLocationText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  // Notes
  notesInput: {
    borderWidth: 1,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    minHeight: 80,
    fontSize: FontSize.body,
    lineHeight: 20,
  },
  charCount: {
    fontSize: FontSize.caption,
    textAlign: 'right',
    marginTop: Spacing.xs,
  },
  // Price Breakdown
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  breakdownLabel: {
    fontSize: FontSize.body,
  },
  breakdownValue: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  feeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  feeBadge: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xxs,
    borderRadius: Spacing.radiusSm,
  },
  feeBadgeText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  totalLabel: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
  },
  totalValue: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  // Submit
  submitContainer: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  termsText: {
    fontSize: FontSize.caption,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default BookingCheckoutScreen;
