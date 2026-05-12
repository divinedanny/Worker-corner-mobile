/**
 * WorkersCorner - ProviderIndividualsScreen (ENHANCED)
 * Tabs: My Individuals (APPROVED), Pending Approval, Rejected
 * Searchable list
 * Individual card: Avatar, name, classification, skills, vetting status badge
 * Detail modal: Profile info, documents with tap-to-view (DocumentPreview),
 * Approve/Reject buttons, Rejection reason input modal
 */

import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors, ClassificationColors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import Avatar from '@components/common/Avatar';
import VettingStatusBadge from '@components/vetting/VettingStatusBadge';
import DocumentPreview from '@components/documents/DocumentPreview';
import {DocumentFile} from '@types';

type IndividualTab = 'APPROVED' | 'PENDING' | 'REJECTED';

interface IndividualDoc {
  id: string;
  name: string;
  type: string;
  uri: string;
  size?: number;
  uploadedAt?: string;
}

interface Individual {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  vettingStatus: IndividualTab;
  classification: string;
  profession: string;
  bio?: string;
  address?: string;
  isOnline: boolean;
  completedJobs: number;
  rating: number;
  documents: IndividualDoc[];
  rejectionReason?: string;
  rejectedAt?: string;
}

// Mock data
const mockIndividuals: Individual[] = [
  {
    id: '1',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
    phone: '+263712345678',
    vettingStatus: 'APPROVED',
    isOnline: true,
    classification: 'PRIMARY',
    profession: 'House Cleaning',
    bio: 'Experienced house cleaner with 5 years in residential cleaning.',
    address: '12 Main St, Harare, Zimbabwe',
    completedJobs: 12,
    rating: 4.5,
    documents: [
      {
        id: 'd1',
        name: 'national_id.pdf',
        type: 'application/pdf',
        uri: 'https://example.com/doc1.pdf',
        size: 1024 * 1024,
        uploadedAt: '2024-01-10',
      },
    ],
  },
  {
    id: '2',
    firstName: 'Jane',
    lastName: 'Smith',
    email: 'jane@example.com',
    phone: '+263712345679',
    vettingStatus: 'PENDING',
    isOnline: false,
    classification: 'SECONDARY',
    profession: 'Electrical Technician',
    bio: 'Certified electrician specializing in residential wiring and repairs.',
    address: '45 Park Lane, Bulawayo, Zimbabwe',
    completedJobs: 0,
    rating: 0,
    documents: [
      {
        id: 'd2',
        name: 'passport.jpg',
        type: 'image/jpeg',
        uri: 'https://example.com/doc2.jpg',
        size: 2.5 * 1024 * 1024,
        uploadedAt: '2024-01-14',
      },
      {
        id: 'd3',
        name: 'electrical_certificate.pdf',
        type: 'application/pdf',
        uri: 'https://example.com/doc3.pdf',
        size: 1.8 * 1024 * 1024,
        uploadedAt: '2024-01-14',
      },
    ],
  },
  {
    id: '3',
    firstName: 'Peter',
    lastName: 'Khumalo',
    email: 'peter@example.com',
    phone: '+263712345680',
    vettingStatus: 'REJECTED',
    isOnline: false,
    classification: 'TERTIARY',
    profession: 'IT Consultant',
    bio: 'IT consultant with experience in network infrastructure.',
    address: '78 Central Ave, Harare, Zimbabwe',
    completedJobs: 0,
    rating: 0,
    documents: [
      {
        id: 'd4',
        name: 'drivers_license.pdf',
        type: 'application/pdf',
        uri: 'https://example.com/doc4.pdf',
        size: 900 * 1024,
        uploadedAt: '2024-01-08',
      },
    ],
    rejectionReason: 'Documents do not meet our verification standards.',
    rejectedAt: '2024-01-10T12:00:00Z',
  },
];

const ProviderIndividualsScreen: React.FC = () => {
  const colors = Colors.light;

  const [activeTab, setActiveTab] = useState<IndividualTab>('APPROVED');
  const [searchQuery, setSearchQuery] = useState('');
  const [individuals, setIndividuals] =
    useState<Individual[]>(mockIndividuals);
  const [selectedIndividual, setSelectedIndividual] =
    useState<Individual | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [previewDoc, setPreviewDoc] = useState<IndividualDoc | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const tabs: {key: IndividualTab; label: string}[] = [
    {key: 'APPROVED', label: 'My Individuals'},
    {key: 'PENDING', label: 'Pending Approval'},
    {key: 'REJECTED', label: 'Rejected'},
  ];

  const filtered = individuals.filter(ind => {
    const matchesTab = ind.vettingStatus === activeTab;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      `${ind.firstName} ${ind.lastName}`.toLowerCase().includes(q) ||
      ind.profession.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const handleApprove = useCallback((id: string) => {
    Alert.alert('Approve Individual', 'Are you sure you want to approve this individual?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Approve',
        onPress: () => {
          setIndividuals(prev =>
            prev.map(ind =>
              ind.id === id ? {...ind, vettingStatus: 'APPROVED' as IndividualTab} : ind,
            ),
          );
          setShowDetail(false);
          setSelectedIndividual(null);
          Alert.alert('Approved', 'Individual has been approved.');
        },
      },
    ]);
  }, []);

  const handleReject = useCallback(() => {
    if (!rejectReason.trim()) {
      Alert.alert('Required', 'Please provide a rejection reason.');
      return;
    }
    if (!selectedIndividual) return;

    setIndividuals(prev =>
      prev.map(ind =>
        ind.id === selectedIndividual.id
          ? {
              ...ind,
              vettingStatus: 'REJECTED' as IndividualTab,
              rejectionReason: rejectReason,
              rejectedAt: new Date().toISOString(),
            }
          : ind,
      ),
    );
    setShowRejectModal(false);
    setShowDetail(false);
    setRejectReason('');
    setSelectedIndividual(null);
    Alert.alert('Rejected', 'Individual has been rejected with reason.');
  }, [rejectReason, selectedIndividual]);

  const openDetail = useCallback((individual: Individual) => {
    setSelectedIndividual(individual);
    setShowDetail(true);
  }, []);

  const classificationColor = (c?: string) =>
    ClassificationColors[c || ''] || colors.gray500;

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.surface}]}>
        <Text style={[styles.title, {color: colors.textPrimary}]}>
          Individuals
        </Text>

        {/* Search */}
        <View style={styles.searchBar}>
          <Icon name="magnify" size={18} color={colors.gray400} />
          <TextInput
            style={[styles.searchInput, {color: colors.textPrimary}]}
            placeholder="Search individuals..."
            placeholderTextColor={colors.gray400}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="close-circle" size={16} color={colors.gray400} />
            </TouchableOpacity>
          )}
        </View>

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}>
          {tabs.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                activeTab === tab.key && {
                  borderBottomColor: colors.primary,
                },
              ]}
              onPress={() => setActiveTab(tab.key)}>
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === tab.key
                        ? colors.primary
                        : colors.textSecondary,
                  },
                ]}>
                {tab.label}
              </Text>
              <View
                style={[
                  styles.tabBadge,
                  {
                    backgroundColor:
                      activeTab === tab.key
                        ? colors.primary
                        : colors.gray200,
                  },
                ]}>
                <Text
                  style={[
                    styles.tabBadgeText,
                    {
                      color:
                        activeTab === tab.key ? '#FFF' : colors.textSecondary,
                    },
                  ]}>
                  {individuals.filter(i => i.vettingStatus === tab.key).length}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* List */}
      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              setIsRefreshing(true);
              setTimeout(() => setIsRefreshing(false), 500);
            }}
            tintColor={colors.primary}
          />
        }>
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon
              name="account-group"
              size={56}
              color={colors.gray300}
            />
            <Text
              style={[
                styles.emptyTitle,
                {color: colors.textSecondary},
              ]}>
              No individuals found
            </Text>
            <Text
              style={[
                styles.emptySub,
                {color: colors.textTertiary},
              ]}>
              {activeTab === 'PENDING'
                ? 'No pending approvals'
                : activeTab === 'REJECTED'
                ? 'No rejected individuals'
                : 'No approved individuals yet'}
            </Text>
          </View>
        ) : (
          filtered.map(individual => (
            <TouchableOpacity
              key={individual.id}
              activeOpacity={0.85}
              style={[
                styles.card,
                {backgroundColor: colors.card},
                Shadows.sm,
              ]}
              onPress={() => openDetail(individual)}>
              <View style={styles.cardHeader}>
                <Avatar
                  firstName={individual.firstName}
                  lastName={individual.lastName}
                  size="md"
                  isOnline={individual.isOnline}
                />
                <View style={styles.cardInfo}>
                  <Text
                    style={[
                      styles.cardName,
                      {color: colors.textPrimary},
                    ]}>
                    {individual.firstName} {individual.lastName}
                  </Text>
                  <Text
                    style={[
                      styles.cardProfession,
                      {color: colors.textSecondary},
                    ]}>
                    {individual.profession}
                  </Text>
                </View>
                <VettingStatusBadge
                  status={individual.vettingStatus}
                  variant="badge"
                  size="sm"
                />
              </View>

              <View style={styles.cardDetails}>
                <View style={styles.detailItem}>
                  <Icon
                    name="phone"
                    size={14}
                    color={colors.gray400}
                  />
                  <Text
                    style={[
                      styles.detailText,
                      {color: colors.textSecondary},
                    ]}>
                    {individual.phone}
                  </Text>
                </View>
                {individual.vettingStatus === 'APPROVED' && (
                  <View style={styles.detailItem}>
                    <Icon
                      name="briefcase-check"
                      size={14}
                      color={colors.gray400}
                    />
                    <Text
                      style={[
                        styles.detailText,
                        {color: colors.textSecondary},
                      ]}>
                      {individual.completedJobs} jobs · {' '}
                      {individual.rating.toFixed(1)} rating
                    </Text>
                  </View>
                )}
                {individual.vettingStatus === 'REJECTED' &&
                  individual.rejectionReason && (
                    <View style={styles.rejectionNote}>
                      <Icon
                        name="alert-circle"
                        size={12}
                        color={colors.error}
                      />
                      <Text
                        style={[
                          styles.rejectionText,
                          {color: colors.error},
                        ]}>
                        {individual.rejectionReason}
                      </Text>
                    </View>
                  )}
              </View>

              {/* Quick actions for PENDING */}
              {individual.vettingStatus === 'PENDING' && (
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      {backgroundColor: colors.success},
                    ]}
                    onPress={() => handleApprove(individual.id)}>
                    <Icon name="check" size={14} color="#FFF" />
                    <Text style={styles.actionBtnText}>Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      {backgroundColor: colors.errorLight},
                    ]}
                    onPress={() => {
                      setSelectedIndividual(individual);
                      setShowRejectModal(true);
                    }}>
                    <Icon name="close" size={14} color={colors.error} />
                    <Text
                      style={[
                        styles.actionBtnText,
                        {color: colors.error},
                      ]}>
                      Reject
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Detail Modal */}
      <Modal
        visible={showDetail}
        animationType="slide"
        onRequestClose={() => {
          setShowDetail(false);
          setSelectedIndividual(null);
        }}>
        {selectedIndividual && (
          <View style={[styles.detailContainer, {backgroundColor: colors.background}]}>
            {/* Detail Header */}
            <View style={[styles.detailHeader, {backgroundColor: colors.primary}]}>
              <TouchableOpacity
                style={styles.detailClose}
                onPress={() => {
                  setShowDetail(false);
                  setSelectedIndividual(null);
                }}>
                <Icon name="arrow-left" size={24} color="#FFF" />
              </TouchableOpacity>
              <Text style={styles.detailHeaderTitle}>
                Individual Details
              </Text>
              <View style={{width: 40}} />
            </View>

            <ScrollView
              contentContainerStyle={styles.detailScroll}
              showsVerticalScrollIndicator={false}>
              {/* Profile Header */}
              <View style={styles.detailProfile}>
                <Avatar
                  firstName={selectedIndividual.firstName}
                  lastName={selectedIndividual.lastName}
                  size="xxl"
                />
                <Text
                  style={[
                    styles.detailName,
                    {color: colors.textPrimary},
                  ]}>
                  {selectedIndividual.firstName}{' '}
                  {selectedIndividual.lastName}
                </Text>
                <Text
                  style={[
                    styles.detailProfession,
                    {color: colors.textSecondary},
                  ]}>
                  {selectedIndividual.profession}
                </Text>
                <View style={{marginTop: Spacing.sm}}>
                  <VettingStatusBadge
                    status={selectedIndividual.vettingStatus}
                  />
                </View>
              </View>

              {/* Info Cards */}
              <View
                style={[
                  styles.infoSection,
                  {backgroundColor: colors.card},
                  Shadows.sm,
                ]}>
                <Text
                  style={[
                    styles.infoTitle,
                    {color: colors.textPrimary},
                  ]}>
                  Contact Information
                </Text>
                <View style={styles.infoRow}>
                  <Icon name="email" size={16} color={colors.gray400} />
                  <Text
                    style={[
                      styles.infoValue,
                      {color: colors.textSecondary},
                    ]}>
                    {selectedIndividual.email}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Icon name="phone" size={16} color={colors.gray400} />
                  <Text
                    style={[
                      styles.infoValue,
                      {color: colors.textSecondary},
                    ]}>
                    {selectedIndividual.phone}
                  </Text>
                </View>
              </View>

              {selectedIndividual.bio && (
                <View
                  style={[
                    styles.infoSection,
                    {backgroundColor: colors.card},
                    Shadows.sm,
                  ]}>
                  <Text
                    style={[
                      styles.infoTitle,
                      {color: colors.textPrimary},
                    ]}>
                    Bio
                  </Text>
                  <Text
                    style={[
                      styles.bioText,
                      {color: colors.textSecondary},
                    ]}>
                    {selectedIndividual.bio}
                  </Text>
                </View>
              )}

              {selectedIndividual.address && (
                <View
                  style={[
                    styles.infoSection,
                    {backgroundColor: colors.card},
                    Shadows.sm,
                  ]}>
                  <Text
                    style={[
                      styles.infoTitle,
                      {color: colors.textPrimary},
                    ]}>
                    Address
                  </Text>
                  <View style={styles.infoRow}>
                    <Icon
                      name="map-marker"
                      size={16}
                      color={colors.gray400}
                    />
                    <Text
                      style={[
                        styles.infoValue,
                        {color: colors.textSecondary},
                      ]}>
                      {selectedIndividual.address}
                    </Text>
                  </View>
                </View>
              )}

              {/* Documents Section */}
              {selectedIndividual.documents.length > 0 && (
                <View
                  style={[
                    styles.infoSection,
                    {backgroundColor: colors.card},
                    Shadows.sm,
                  ]}>
                  <Text
                    style={[
                      styles.infoTitle,
                      {color: colors.textPrimary},
                    ]}>
                    Documents
                  </Text>
                  {selectedIndividual.documents.map(doc => (
                    <TouchableOpacity
                      key={doc.id}
                      style={styles.docRow}
                      onPress={() => setPreviewDoc(doc)}>
                      <View style={styles.docIcon}>
                        <Icon
                          name={
                            doc.type === 'application/pdf'
                              ? 'file-pdf-box'
                              : 'file-image'
                          }
                          size={22}
                          color={colors.primary}
                        />
                      </View>
                      <View style={styles.docInfo}>
                        <Text
                          style={[
                            styles.docName,
                            {color: colors.textPrimary},
                          ]}>
                          {doc.name}
                        </Text>
                        <Text
                          style={[
                            styles.docMeta,
                            {color: colors.textTertiary},
                          ]}>
                          {doc.type === 'application/pdf'
                            ? 'PDF'
                            : 'Image'}
                          {doc.uploadedAt
                            ? ` · ${doc.uploadedAt}`
                            : ''}
                        </Text>
                      </View>
                      <Icon
                        name="eye"
                        size={18}
                        color={colors.primary}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Rejection info */}
              {selectedIndividual.vettingStatus === 'REJECTED' &&
                selectedIndividual.rejectionReason && (
                  <View
                    style={[
                      styles.rejectionBanner,
                      {backgroundColor: colors.errorLight},
                    ]}>
                    <Icon
                      name="alert-circle"
                      size={18}
                      color={colors.error}
                    />
                    <View style={{flex: 1}}>
                      <Text
                        style={[
                          styles.rejectionBannerTitle,
                          {color: colors.error},
                        ]}>
                        Rejection Reason
                      </Text>
                      <Text
                        style={[
                          styles.rejectionBannerText,
                          {color: colors.error},
                        ]}>
                        {selectedIndividual.rejectionReason}
                      </Text>
                      {selectedIndividual.rejectedAt && (
                        <Text
                          style={[
                            styles.rejectedDate,
                            {color: colors.error + 'AA'},
                          ]}>
                          Rejected on{' '}
                          {new Date(
                            selectedIndividual.rejectedAt,
                          ).toLocaleDateString()}
                        </Text>
                      )}
                    </View>
                  </View>
                )}

              {/* Approve/Reject buttons for PENDING */}
              {selectedIndividual.vettingStatus === 'PENDING' && (
                <View style={styles.detailActions}>
                  <TouchableOpacity
                    style={[
                      styles.detailActionBtn,
                      {backgroundColor: colors.success},
                    ]}
                    onPress={() =>
                      handleApprove(selectedIndividual.id)
                    }>
                    <Icon name="check" size={18} color="#FFF" />
                    <Text style={styles.detailActionText}>
                      Approve Individual
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.detailActionBtn,
                      styles.detailRejectBtn,
                      {borderColor: colors.error},
                    ]}
                    onPress={() => setShowRejectModal(true)}>
                    <Icon name="close" size={18} color={colors.error} />
                    <Text
                      style={[
                        styles.detailActionText,
                        {color: colors.error},
                      ]}>
                      Reject Individual
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        visible={showRejectModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowRejectModal(false);
          setRejectReason('');
        }}>
        <View style={styles.rejectOverlay}>
          <View
            style={[
              styles.rejectCard,
              {backgroundColor: colors.card},
            ]}>
            <Text
              style={[
                styles.rejectTitle,
                {color: colors.textPrimary},
              ]}>
              Rejection Reason
            </Text>
            <Text
              style={[
                styles.rejectDesc,
                {color: colors.textSecondary},
              ]}>
              Please provide a reason for rejecting this individual.
              This will be shared with them.
            </Text>

            <TextInput
              style={[
                styles.rejectInput,
                {
                  borderColor: rejectReason.trim()
                    ? colors.border
                    : colors.error,
                  color: colors.textPrimary,
                  backgroundColor: colors.gray100,
                },
              ]}
              placeholder="Enter rejection reason..."
              placeholderTextColor={colors.gray400}
              value={rejectReason}
              onChangeText={setRejectReason}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <View style={styles.rejectActions}>
              <TouchableOpacity
                style={[
                  styles.rejectActionBtn,
                  {backgroundColor: colors.gray100},
                ]}
                onPress={() => {
                  setShowRejectModal(false);
                  setRejectReason('');
                }}>
                <Text
                  style={[
                    styles.rejectActionText,
                    {color: colors.textSecondary},
                  ]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.rejectActionBtn,
                  {backgroundColor: colors.error},
                ]}
                onPress={handleReject}>
                <Text style={[styles.rejectActionText, {color: '#FFF'}]}>
                  Reject
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Document Preview */}
      {previewDoc && (
        <DocumentPreview
          visible={!!previewDoc}
          document={{
            uri: previewDoc.uri,
            name: previewDoc.name,
            type: previewDoc.type,
            size: previewDoc.size,
          }}
          uploadedAt={previewDoc.uploadedAt}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </View>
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
  },
  title: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.lg,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.gray100,
    borderRadius: Spacing.radiusLg,
    paddingHorizontal: Spacing.md,
    height: 44,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.body,
    height: 44,
  },
  tabsContainer: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  tabBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  tabBadgeText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
  },
  list: {
    padding: Spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Spacing.xhuge,
  },
  emptyTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.medium as any,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: FontSize.body,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  cardName: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
  },
  cardProfession: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  cardDetails: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
    gap: Spacing.xs,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  detailText: {
    fontSize: FontSize.bodySmall,
  },
  rejectionNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  rejectionText: {
    fontSize: FontSize.caption,
    flex: 1,
  },
  cardActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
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
  actionBtnText: {
    color: '#FFF',
    fontWeight: FontWeight.semiBold as any,
    fontSize: FontSize.body,
  },
  // Detail modal
  detailContainer: {
    flex: 1,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  detailClose: {
    width: 40,
    height: 40,
    borderRadius: Spacing.radiusRound,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailHeaderTitle: {
    color: '#FFF',
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
  },
  detailScroll: {
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  detailProfile: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  detailName: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginTop: Spacing.md,
  },
  detailProfession: {
    fontSize: FontSize.body,
    marginTop: Spacing.xxs,
  },
  infoSection: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  infoTitle: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  infoValue: {
    fontSize: FontSize.body,
  },
  bioText: {
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  docIcon: {
    width: 40,
    height: 40,
    borderRadius: Spacing.radiusRound,
    backgroundColor: Colors.light.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  docInfo: {
    flex: 1,
  },
  docName: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  docMeta: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  rejectionBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.xl,
  },
  rejectionBannerTitle: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xs,
  },
  rejectionBannerText: {
    fontSize: FontSize.bodySmall,
    lineHeight: 20,
  },
  rejectedDate: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xs,
  },
  detailActions: {
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  detailActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: Spacing.radiusLg,
  },
  detailRejectBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
  },
  detailActionText: {
    color: '#FFF',
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  // Reject modal
  rejectOverlay: {
    flex: 1,
    backgroundColor: Colors.light.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  rejectCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Spacing.radiusXl,
    padding: Spacing.xxl,
    ...Shadows.xl,
  },
  rejectTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.sm,
  },
  rejectDesc: {
    fontSize: FontSize.body,
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },
  rejectInput: {
    borderWidth: 1.5,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    fontSize: FontSize.body,
    minHeight: 100,
    marginBottom: Spacing.lg,
  },
  rejectActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  rejectActionBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: Spacing.radiusLg,
    alignItems: 'center',
  },
  rejectActionText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
});

export default ProviderIndividualsScreen;
