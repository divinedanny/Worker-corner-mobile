/**
 * WorkersCorner - ProviderSelectionScreen
 * For new Individuals or rejected Individuals to choose a provider
 * Shows searchable, filterable list of APPROVED providers
 * Confirmation modal on select with API call
 */

import React, {useState, useCallback, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  Alert,
  RefreshControl,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  AccessibilityInfo,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import Button from '@components/common/Button';
import ProviderCard, {Provider} from '@components/provider/ProviderCard';
import {getAvailableProviders, selectProvider} from '@services/userApi';
import {Classification} from '@constants/classifications';

const ProviderSelectionScreen: React.FC = () => {
  const colors = Colors.light;
  const user = useStore(state => state.user);
  const updateUser = useStore(state => state.updateUser);
  const setError = useStore(state => state.setError);

  const [providers, setProviders] = useState<Provider[]>([]);
  const [filtered, setFiltered] = useState<Provider[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(
    null,
  );
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch providers
  const fetchProviders = useCallback(
    async (refresh = false) => {
      try {
        if (refresh) setIsRefreshing(true);
        else setIsLoading(true);

        const response = await getAvailableProviders();
        const data = response.data.data || [];

        // Filter by matching classification if user has one
        const userClassification = user?.classification;
        const matching = userClassification
          ? data.filter(
              (p: Provider) => p.classification === userClassification,
            )
          : data;

        setProviders(matching);
        setFiltered(matching);
      } catch (err: any) {
        setError(err?.message || 'Failed to load providers');
        // Use mock data for development
        const mock: Provider[] = [
          {
            id: '1',
            name: 'Elite Services Ltd',
            firstName: 'Elite',
            lastName: 'Services',
            classification: Classification.SECONDARY,
            industries: ['Electrical', 'Plumbing', 'HVAC'],
            location: 'Harare, Zimbabwe',
            rating: 4.8,
            reviewCount: 124,
            distance: 2.3,
            isApproved: true,
          },
          {
            id: '2',
            name: 'ProLink Management',
            firstName: 'ProLink',
            lastName: 'Management',
            classification: Classification.TERTIARY,
            industries: ['IT Services', 'Consulting', 'Finance'],
            location: 'Bulawayo, Zimbabwe',
            rating: 4.5,
            reviewCount: 89,
            distance: 5.1,
            isApproved: true,
          },
          {
            id: '3',
            name: 'CraftMaster Group',
            firstName: 'CraftMaster',
            lastName: 'Group',
            classification: Classification.SECONDARY,
            industries: ['Carpentry', 'Masonry', 'Painting'],
            location: 'Harare, Zimbabwe',
            rating: 4.2,
            reviewCount: 56,
            distance: 3.7,
            isApproved: true,
          },
        ];
        setProviders(mock);
        setFiltered(mock);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [user?.classification, setError],
  );

  useEffect(() => {
    fetchProviders();
    AccessibilityInfo.announceForAccessibility(
      'Please choose your provider. Providers manage payments and verify your credentials.',
    );
  }, [fetchProviders]);

  // Search filter
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFiltered(providers);
      return;
    }
    const q = searchQuery.toLowerCase();
    const result = providers.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.industries.some(i => i.toLowerCase().includes(q)) ||
        p.location.toLowerCase().includes(q),
    );
    setFiltered(result);
  }, [searchQuery, providers]);

  const handleSelectProvider = useCallback((provider: Provider) => {
    setSelectedProvider(provider);
    setShowConfirm(true);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!selectedProvider) return;
    setIsSubmitting(true);

    try {
      await selectProvider(selectedProvider.id);

      updateUser({
        providerId: selectedProvider.id,
        vettingStatus: 'PENDING',
      });

      setShowConfirm(false);
      Alert.alert(
        'Provider Selected',
        `You have selected ${selectedProvider.name}. Please complete your profile for review.`,
        [
          {
            text: 'Continue',
            onPress: () => {
              // RootNavigator will route to ProfileCompletionScreen
            },
          },
        ],
      );
    } catch (err: any) {
      Alert.alert(
        'Selection Failed',
        err?.message || 'Failed to select provider. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedProvider, updateUser]);

  const userClassificationLabel = user?.classification
    ? user.classification === Classification.SECONDARY
      ? 'Secondary (Professional)'
      : user.classification === Classification.TERTIARY
      ? 'Tertiary (Executive)'
      : 'Primary (Domestic)'
    : 'All Classifications';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.primary}]}>
        <Text style={styles.headerTitle}>Choose Your Provider</Text>
        <Text style={styles.headerSub}>
          Providers manage payments and verify your credentials
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => fetchProviders(true)}
            tintColor={colors.primary}
          />
        }>
        {/* Info Card */}
        <View
          style={[
            styles.infoCard,
            {backgroundColor: colors.infoLight},
          ]}>
          <Icon name="information" size={20} color={colors.info} />
          <Text style={[styles.infoText, {color: colors.info}]}>
            Select a provider that matches your classification:{' '}
            <Text style={{fontWeight: FontWeight.bold as any}}>
              {userClassificationLabel}
            </Text>
            . You will work under their management.
          </Text>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <View
            style={[
              styles.searchBar,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}>
            <Icon name="magnify" size={20} color={colors.gray400} />
            <TextInput
              style={[
                styles.searchInput,
                {color: colors.textPrimary},
              ]}
              placeholder="Search providers by name, industry, or location..."
              placeholderTextColor={colors.gray400}
              value={searchQuery}
              onChangeText={setSearchQuery}
              accessibilityLabel="Search providers"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Icon name="close-circle" size={18} color={colors.gray400} />
              </TouchableOpacity>
            )}
          </View>

          {/* Results count */}
          <Text
            style={[
              styles.resultsText,
              {color: colors.textTertiary},
            ]}>
            {filtered.length} provider{filtered.length !== 1 ? 's' : ''}{' '}
            available
          </Text>
        </View>

        {/* Provider list */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text
              style={[
                styles.loadingText,
                {color: colors.textSecondary},
              ]}>
              Loading providers...
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon
              name="store-search-outline"
              size={56}
              color={colors.gray300}
            />
            <Text
              style={[
                styles.emptyTitle,
                {color: colors.textSecondary},
              ]}>
              No providers found
            </Text>
            <Text
              style={[
              styles.emptySub,
                {color: colors.textTertiary},
              ]}>
              {searchQuery
                ? 'Try a different search term'
                : 'No providers match your classification. Pull to refresh.'}
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filtered.map(provider => (
              <ProviderCard
                key={provider.id}
                provider={provider}
                onSelect={handleSelectProvider}
                isSelected={selectedProvider?.id === provider.id}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Confirmation Modal */}
      <Modal
        visible={showConfirm}
        transparent
        animationType="slide"
        onRequestClose={() => setShowConfirm(false)}>
        <View style={styles.confirmOverlay}>
          <View
            style={[
              styles.confirmCard,
              {backgroundColor: colors.card},
              Shadows.xl,
            ]}>
            {/* Close button */}
            <TouchableOpacity
              style={styles.confirmClose}
              onPress={() => setShowConfirm(false)}
              accessibilityLabel="Close"
              accessibilityRole="button">
              <Icon name="close" size={24} color={colors.gray400} />
            </TouchableOpacity>

            {selectedProvider && (
              <>
                <View
                  style={[
                    styles.confirmProviderIcon,
                    {backgroundColor: colors.primary + '15'},
                  ]}>
                  <Icon
                    name="store"
                    size={32}
                    color={colors.primary}
                  />
                </View>

                <Text
                  style={[
                    styles.confirmTitle,
                    {color: colors.textPrimary},
                  ]}>
                  {selectedProvider.name}
                </Text>

                <View
                  style={[
                    styles.confirmBadge,
                    {
                      backgroundColor:
                        (selectedProvider.classification ===
                        Classification.SECONDARY
                          ? Colors.light.secondary
                          : Colors.light.tertiary || '#8B5CF6') + '18',
                    },
                  ]}>
                  <Text
                    style={[
                      styles.confirmBadgeText,
                      {
                        color:
                          selectedProvider.classification ===
                          Classification.SECONDARY
                            ? Colors.light.secondary
                            : '#8B5CF6',
                      },
                    ]}>
                    {selectedProvider.classification ===
                    Classification.SECONDARY
                      ? 'Secondary'
                      : 'Tertiary'}
                  </Text>
                </View>

                <View style={styles.confirmDetails}>
                  <View style={styles.confirmDetail}>
                    <Icon
                      name="map-marker"
                      size={16}
                      color={colors.textTertiary}
                    />
                    <Text
                      style={[
                        styles.confirmDetailText,
                        {color: colors.textSecondary},
                      ]}>
                      {selectedProvider.location}
                    </Text>
                  </View>
                  <View style={styles.confirmDetail}>
                    <Icon
                      name="star"
                      size={16}
                      color="#F59E0B"
                    />
                    <Text
                      style={[
                        styles.confirmDetailText,
                        {color: colors.textSecondary},
                      ]}>
                      {selectedProvider.rating.toFixed(1)} (
                      {selectedProvider.reviewCount} reviews)
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.confirmDisclaimer,
                    {backgroundColor: colors.warningLight},
                  ]}>
                  <Icon
                    name="alert-circle"
                    size={18}
                    color={colors.warning}
                  />
                  <Text
                    style={[
                      styles.confirmDisclaimerText,
                      {color: colors.warning},
                    ]}>
                    By selecting this provider, you agree to work under their
                    management. They will verify your credentials and handle
                    payment processing.
                  </Text>
                </View>

                <View style={styles.confirmActions}>
                  <Button
                    title="Cancel"
                    variant="ghost"
                    onPress={() => setShowConfirm(false)}
                    style={{flex: 1}}
                  />
                  <View style={{width: Spacing.md}} />
                  <Button
                    title="Confirm"
                    onPress={handleConfirm}
                    isLoading={isSubmitting}
                    style={{flex: 1}}
                  />
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
    color: '#FFF',
  },
  headerSub: {
    fontSize: FontSize.body,
    color: '#FFFFFF99',
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  scrollContent: {
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.lg,
  },
  infoText: {
    flex: 1,
    fontSize: FontSize.bodySmall,
    lineHeight: 20,
  },
  searchContainer: {
    marginBottom: Spacing.lg,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    height: 52,
    borderRadius: Spacing.radiusLg,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.body,
    height: 52,
  },
  resultsText: {
    fontSize: FontSize.caption,
    marginTop: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xhuge,
  },
  loadingText: {
    fontSize: FontSize.body,
    marginTop: Spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xhuge,
  },
  emptyTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.medium as any,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: FontSize.body,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  list: {
    gap: Spacing.md,
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: Colors.light.overlay,
    justifyContent: 'flex-end',
  },
  confirmCard: {
    borderTopLeftRadius: Spacing.radiusXl,
    borderTopRightRadius: Spacing.radiusXl,
    padding: Spacing.xxl,
    paddingTop: Spacing.xxxl,
    alignItems: 'center',
  },
  confirmClose: {
    position: 'absolute',
    top: Spacing.lg,
    right: Spacing.lg,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.gray100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmProviderIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  confirmTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    textAlign: 'center',
  },
  confirmBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xxs,
    borderRadius: Spacing.radiusRound,
    marginTop: Spacing.sm,
  },
  confirmBadgeText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
  },
  confirmDetails: {
    marginTop: Spacing.lg,
    gap: Spacing.sm,
    width: '100%',
  },
  confirmDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  confirmDetailText: {
    fontSize: FontSize.bodySmall,
  },
  confirmDisclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    marginTop: Spacing.lg,
    width: '100%',
  },
  confirmDisclaimerText: {
    flex: 1,
    fontSize: FontSize.caption,
    lineHeight: 18,
  },
  confirmActions: {
    flexDirection: 'row',
    marginTop: Spacing.xl,
    width: '100%',
  },
});

export default ProviderSelectionScreen;
