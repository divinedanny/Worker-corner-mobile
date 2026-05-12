/**
 * WorkersCorner - MyServicesScreen (Talent)
 * List of my services with toggle active/inactive, edit, delete,
 * FAB for adding new services
 */

import React, {useState, useCallback, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Modal,
  Switch,
} from 'react-native';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors, ClassificationColors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {PriceType} from '@constants/classifications';
import {Service} from '@types';
import serviceApi from '@services/serviceApi';
import {formatPriceDisplay} from '@hooks/useLocation';
import Button from '@components/common/Button';
import LoadingSpinner from '@components/common/LoadingSpinner';
import Input from '@components/common/Input';

// ============================
// Service Card Component
// ============================
const MyServiceCard: React.FC<{
  service: Service;
  onToggleStatus: (id: string, isActive: boolean) => void;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
}> = ({service, onToggleStatus, onEdit, onDelete}) => {
  const colors = Colors.light;
  const classification = service.taxonomy?.classification || 'PRIMARY';
  const color = ClassificationColors[classification] || colors.gray400;
  const isActive = service.isAvailable;

  return (
    <View style={[styles.card, {backgroundColor: colors.card}, Shadows.md]}>
      {/* Status bar */}
      <View
        style={[
          styles.statusBar,
          {backgroundColor: isActive ? colors.success : colors.gray300},
        ]}
      />

      <View style={styles.cardContent}>
        {/* Top row */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View
              style={[
                styles.classDot,
                {backgroundColor: color},
              ]}
            />
            <Text style={[styles.classText, {color}]}>
              {classification}
            </Text>
          </View>
          <Switch
            value={isActive}
            onValueChange={val => onToggleStatus(service.id, val)}
            trackColor={{
              false: colors.gray300,
              true: colors.success,
            }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* Service info */}
        <View style={styles.cardBody}>
          <Text style={[styles.industry, {color: colors.textTertiary}]}>
            {service.taxonomy?.industryType}
          </Text>
          <Text style={[styles.profession, {color: colors.textPrimary}]}>
            {service.taxonomy?.professionSkill}
          </Text>
          <Text style={[styles.price, {color: colors.primary}]}>
            {formatPriceDisplay(service.rate, service.priceType)}
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.actionBtn, {backgroundColor: colors.infoLight}]}
            onPress={() => onEdit(service)}>
            <Icon name="pencil" size={16} color={colors.info} />
            <Text style={[styles.actionText, {color: colors.info}]}>
              Edit
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, {backgroundColor: colors.errorLight}]}
            onPress={() => onDelete(service)}>
            <Icon name="delete-outline" size={16} color={colors.error} />
            <Text style={[styles.actionText, {color: colors.error}]}>
              Delete
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

// ============================
// Edit Modal Component
// ============================
const EditServiceModal: React.FC<{
  visible: boolean;
  service: Service | null;
  onClose: () => void;
  onSave: (id: string, data: {rate?: number; description?: string; isAvailable?: boolean}) => void;
}> = ({visible, service, onClose, onSave}) => {
  const colors = Colors.light;
  const [rate, setRate] = useState('');
  const [description, setDescription] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);

  useEffect(() => {
    if (service && visible) {
      setRate(String(service.rate));
      setDescription(service.description || '');
      setIsAvailable(service.isAvailable);
    }
  }, [service, visible]);

  const handleSave = useCallback(() => {
    if (!service) return;
    const rateNum = parseFloat(rate);
    if (isNaN(rateNum) || rateNum < 1) {
      Alert.alert('Error', 'Rate must be at least $1');
      return;
    }
    onSave(service.id, {
      rate: rateNum,
      description: description.trim() || undefined,
      isAvailable,
    });
  }, [service, rate, description, isAvailable, onSave]);

  if (!service) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, {backgroundColor: colors.surface}]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, {color: colors.textPrimary}]}>
              Edit Service
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.modalProfession, {color: colors.textSecondary}]}>
            {service.taxonomy?.professionSkill}
          </Text>

          <Input
            label="Rate ($)"
            placeholder="Enter rate"
            keyboardType="decimal-pad"
            value={rate}
            onChangeText={setRate}
            style={{marginTop: Spacing.md}}
          />

          <Input
            label="Description"
            placeholder="Service description"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            style={{height: 80}}
          />

          <View style={styles.modalSwitchRow}>
            <Text style={{color: colors.textPrimary}}>Available for bookings</Text>
            <Switch
              value={isAvailable}
              onValueChange={setIsAvailable}
              trackColor={{false: colors.gray300, true: colors.success}}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.modalActions}>
            <Button
              title="Cancel"
              variant="outline"
              size="md"
              onPress={onClose}
              style={{flex: 1}}
            />
            <View style={{width: Spacing.md}} />
            <Button
              title="Save Changes"
              variant="primary"
              size="md"
              onPress={handleSave}
              style={{flex: 1}}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ============================
// Main MyServicesScreen
// ============================
const MyServicesScreen: React.FC = () => {
  const navigation = useNavigation();
  const colors = Colors.light;

  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [editService, setEditService] = useState<Service | null>(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);

  // Fetch services
  const loadServices = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else if (services.length === 0) {
      setIsLoading(true);
    }

    try {
      const data = await serviceApi.getMyServices();
      setServices(data);
    } catch (error) {
      console.error('[MyServices] Failed to load:', error);
      if (!refresh) {
        Alert.alert('Error', 'Failed to load your services');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [services.length]);

  // Load on mount and on focus
  useEffect(() => {
    loadServices();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadServices(true);
    }, [loadServices]),
  );

  // Toggle service status
  const handleToggleStatus = useCallback(
    async (id: string, isActive: boolean) => {
      // Optimistic update
      setServices(prev =>
        prev.map(s => (s.id === id ? {...s, isAvailable: isActive} : s)),
      );

      try {
        await serviceApi.toggleServiceStatus(id, isActive);
      } catch {
        // Revert on error
        setServices(prev =>
          prev.map(s =>
            s.id === id ? {...s, isAvailable: !isActive} : s,
          ),
        );
        Alert.alert('Error', 'Failed to update status');
      }
    },
    [],
  );

  // Edit service
  const handleEdit = useCallback((service: Service) => {
    setEditService(service);
    setIsEditModalVisible(true);
  }, []);

  const handleSaveEdit = useCallback(
    async (
      id: string,
      data: {rate?: number; description?: string; isAvailable?: boolean},
    ) => {
      try {
        await serviceApi.updateService(id, data);
        setServices(prev =>
          prev.map(s =>
            s.id === id
              ? {
                  ...s,
                  rate: data.rate ?? s.rate,
                  description: data.description ?? s.description,
                  isAvailable: data.isAvailable ?? s.isAvailable,
                }
              : s,
          ),
        );
        setIsEditModalVisible(false);
        setEditService(null);
      } catch {
        Alert.alert('Error', 'Failed to update service');
      }
    },
    [],
  );

  // Delete service
  const handleDelete = useCallback((service: Service) => {
    Alert.alert(
      'Delete Service',
      `Are you sure you want to delete "${service.taxonomy?.professionSkill}"?\n\nThis action cannot be undone if there are no active bookings.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await serviceApi.deleteService(service.id);
              setServices(prev => prev.filter(s => s.id !== service.id));
            } catch (error: any) {
              const message =
                error?.response?.data?.message ||
                'Cannot delete service with active bookings.';
              Alert.alert('Error', message);
            }
          },
        },
      ],
    );
  }, []);

  // Render service card
  const renderItem = useCallback(
    ({item}: {item: Service}) => (
      <MyServiceCard
        service={item}
        onToggleStatus={handleToggleStatus}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    ),
    [handleToggleStatus, handleEdit, handleDelete],
  );

  // Empty state
  const EmptyState = useCallback(
    () => (
      <View style={styles.emptyContainer}>
        <Icon name="briefcase-plus-outline" size={64} color={colors.gray300} />
        <Text style={[styles.emptyTitle, {color: colors.textSecondary}]}>
          You haven't added any services yet
        </Text>
        <Text style={[styles.emptySub, {color: colors.textTertiary}]}>
          Add your first service to start receiving bookings
        </Text>
      </View>
    ),
    [colors],
  );

  if (isLoading) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          {backgroundColor: colors.background},
        ]}>
        <LoadingSpinner message="Loading your services..." />
      </View>
    );
  }

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.surface}]}>
        <Text style={[styles.headerTitle, {color: colors.textPrimary}]}>
          My Services
        </Text>
        <Text style={[styles.headerSub, {color: colors.textTertiary}]}>
          {services.length} service{services.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Services List */}
      <FlatList
        data={services}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadServices(true)}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={services.length === 0 ? EmptyState : null}
      />

      {/* Add Service FAB */}
      <TouchableOpacity
        style={[styles.fab, {backgroundColor: colors.primary}, Shadows.lg]}
        onPress={() => navigation.navigate('AddService' as never)}
        activeOpacity={0.8}>
        <Icon name="plus" size={28} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Edit Modal */}
      <EditServiceModal
        visible={isEditModalVisible}
        service={editService}
        onClose={() => {
          setIsEditModalVisible(false);
          setEditService(null);
        }}
        onSave={handleSaveEdit}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Header
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 50,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  headerSub: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  // List
  listContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  // Card
  card: {
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  statusBar: {
    height: 4,
    width: '100%',
  },
  cardContent: {
    padding: Spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  classDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  classText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
    textTransform: 'uppercase',
  },
  cardBody: {
    marginBottom: Spacing.md,
  },
  industry: {
    fontSize: FontSize.bodySmall,
  },
  profession: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginTop: Spacing.xxs,
  },
  price: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.bold as any,
    marginTop: Spacing.sm,
  },
  cardActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
    paddingTop: Spacing.md,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusMd,
  },
  actionText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  // FAB
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    bottom: 100,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Empty
  emptyContainer: {
    alignItems: 'center',
    padding: Spacing.xxxl,
    marginTop: Spacing.xxl,
  },
  emptyTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: FontSize.body,
    textAlign: 'center',
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.xl,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.light.overlay,
  },
  modalContent: {
    borderTopLeftRadius: Spacing.radiusXl,
    borderTopRightRadius: Spacing.radiusXl,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  modalProfession: {
    fontSize: FontSize.body,
    marginTop: Spacing.xs,
  },
  modalSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: Spacing.md,
  },
  modalActions: {
    flexDirection: 'row',
    marginTop: Spacing.lg,
  },
});

export default MyServicesScreen;
