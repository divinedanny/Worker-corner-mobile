/**
 * WorkersCorner - TypeScript Type Definitions
 * All interfaces and types for the application
 */

import {
  Classification,
  UserRole,
  VettingStatus,
  BookingStatus,
  MovementStatus,
  PaymentStatus,
  PriceType,
} from '@constants/classifications';

// ============================
// Geo / Location Types
// ============================
export interface GeoLocation {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  country?: string;
}

// ============================
// User Types
// ============================
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: UserRole;
  classification?: Classification;
  vettingStatus?: VettingStatus;
  providerId?: string | null;
  providerName?: string;
  outstandingBalance?: number;
  profileComplete?: boolean;
  location?: GeoLocation;
  avatar?: string;
  bio?: string;
  address?: string;
  identityDocument?: DocumentFile;
  certifications?: DocumentFile[];
  rejectionReason?: string;
  rejectionDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  bio?: string;
  address?: string;
  avatar?: string;
  location?: GeoLocation;
  identityDocument?: DocumentFile;
  certifications?: DocumentFile[];
}

export interface DocumentFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

// ============================
// Taxonomy Types (Cascading Dropdowns)
// ============================
export interface Taxonomy {
  id: string;
  classification: Classification;
  industryType: string;
  professionSkill: string;
  label: string;
}

export interface TaxonomyClassification {
  value: Classification;
  label: string;
}

export interface TaxonomyIndustry {
  id: string;
  classification: Classification;
  name: string;
}

export interface TaxonomyProfession {
  id: string;
  industryId: string;
  name: string;
  label: 'Profession' | 'Skills';
}

// ============================
// Service Types
// ============================
export interface Service {
  id: string;
  owner: User;
  taxonomy: Taxonomy;
  priceType: PriceType;
  rate: number;
  distance?: number;
  description?: string;
  isAvailable: boolean;
  rating?: number;
  reviewCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceInput {
  taxonomyId: string;
  priceType: PriceType;
  rate: number;
  description?: string;
  isAvailable?: boolean;
}

// ============================
// Booking Types
// ============================
export interface Booking {
  id: string;
  customerId: string;
  workerId?: string | null;
  providerId?: string | null;
  service: Service;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  movementStatus: MovementStatus;
  duration: number;
  totalAmount: number;
  locationCoords: GeoLocation;
  scheduledAt?: string;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancellationFee?: number;
  customerRating?: number | null;
  workerRating?: number | null;
  customerNotes?: string;
  workerNotes?: string;
  extraCharges?: ExtraCharge[];
  createdAt: string;
  updatedAt: string;
}

export interface BookingInput {
  serviceId: string;
  duration: number;
  locationCoords: GeoLocation;
  scheduledAt?: string;
  notes?: string;
}

export interface ExtraCharge {
  id: string;
  description: string;
  amount: number;
  approved: boolean;
}

export interface BookingFilters {
  status?: BookingStatus;
  fromDate?: string;
  toDate?: string;
}

// ============================
// Chat / Messaging Types
// ============================
export interface ChatThread {
  threadId: string;
  bookingId: string;
  participants: ThreadParticipant[];
  unreadCount: number;
  lastMessage?: LastMessage;
  createdAt: string;
  updatedAt: string;
}

export interface ThreadParticipant {
  userId: string;
  firstName: string;
  lastName: string;
  avatar?: string;
}

export interface LastMessage {
  id: string;
  content: string;
  senderId: string;
  timestamp: string;
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string;
  read: boolean;
  messageType: 'TEXT' | 'IMAGE' | 'FILE';
  fileUrl?: string;
}

export interface SendMessageInput {
  threadId: string;
  content: string;
  messageType?: 'TEXT' | 'IMAGE' | 'FILE';
  fileUrl?: string;
}

// ============================
// Auth Types
// ============================
export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isCheckingAuth: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  classification: Classification;
  industryTypeId: string;
  professionSkillId: string;
  providerId?: string | null;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export interface RefreshTokenResponse {
  access_token: string;
  refresh_token: string;
}

// ============================
// API Response Types
// ============================
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

// ============================
// UI / State Types
// ============================
export interface UIState {
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  successMessage: string | null;
}

// ============================
// Notification Types
// ============================
export interface PushNotification {
  id: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  read: boolean;
  createdAt: string;
}

// ============================
// Earnings Types
// ============================
export interface EarningsSummary {
  today: number;
  thisWeek: number;
  thisMonth: number;
  total: number;
  pendingPayout: number;
}

export interface EarningRecord {
  id: string;
  bookingId: string;
  amount: number;
  platformFee: number;
  netAmount: number;
  status: 'PENDING' | 'PAID_OUT';
  date: string;
}

// ============================
// Navigation Types
// ============================
export type RootStackParamList = {
  Auth: undefined;
  Customer: undefined;
  Talent: undefined;
  Provider: undefined;
  ProfileCompletion: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type CustomerTabParamList = {
  Home: undefined;
  Search: {searchQuery?: string} | undefined;
  Bookings: undefined;
  Chat: undefined;
  Profile: undefined;
  ServiceDetail: {serviceId: string};
  BookingCheckout: {service: any};
  BookingTracking: {bookingId: string; action?: string};
  DebtSettlement: undefined;
};

export type TalentTabParamList = {
  Dashboard: undefined;
  Bookings: undefined;
  Earnings: undefined;
  Chat: undefined;
  Profile: undefined;
  MyServices: undefined;
  AddService: undefined;
};

export type ProviderTabParamList = {
  Dashboard: undefined;
  Individuals: undefined;
  Services: undefined;
  Bookings: undefined;
  Chat: undefined;
};

// Deep link config
export type DeepLinkRoutes = {
  booking: { id: string };
  chat: { threadId: string };
  profile: undefined;
  'reset-password': { token: string };
};
