/**
 * WorkersCorner - Zustand Global Store
 * Slices: auth, bookings, chat, UI, search
 * Auth state persisted to AsyncStorage
 */

import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  Booking,
  ChatThread,
  Message,
  UserRole,
  DocumentFile,
  Classification,
  PriceType,
} from '@types';
import {ServiceSearchResult} from '@services/serviceApi';

// ============================
// Auth Slice
// ============================
interface AuthSlice {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isCheckingAuth: boolean;
  // Derived profile/vetting state (from user)
  profileComplete: boolean;
  vettingStatus: string | null;
  documents: DocumentFile[];
  provider: {id: string; name: string} | null;
  outstandingBalance: number;
  // Actions
  setToken: (token: string) => void;
  setUser: (user: User) => void;
  setAuth: (token: string, user: User) => void;
  setCheckingAuth: (checking: boolean) => void;
  updateUser: (updates: Partial<User>) => void;
  setProfileComplete: (complete: boolean) => void;
  setVettingStatus: (status: string) => void;
  setProvider: (provider: {id: string; name: string} | null) => void;
  setDocuments: (documents: DocumentFile[]) => void;
  setOutstandingBalance: (balance: number) => void;
  logout: () => void;
}

const createAuthSlice = (set: any): AuthSlice => ({
  token: null,
  user: null,
  isAuthenticated: false,
  isCheckingAuth: true,
  profileComplete: false,
  vettingStatus: null,
  documents: [],
  provider: null,
  outstandingBalance: 0,

  setToken: (token: string) =>
    set({token, isAuthenticated: !!token}),

  setUser: (user: User) =>
    set({
      user,
      profileComplete: user?.profileComplete ?? false,
      vettingStatus: user?.vettingStatus ?? null,
      outstandingBalance: user?.outstandingBalance ?? 0,
    }),

  setAuth: (token: string, user: User) =>
    set({
      token,
      user,
      isAuthenticated: true,
      isCheckingAuth: false,
      profileComplete: user?.profileComplete ?? false,
      vettingStatus: user?.vettingStatus ?? null,
      outstandingBalance: user?.outstandingBalance ?? 0,
    }),

  setCheckingAuth: (checking: boolean) =>
    set({isCheckingAuth: checking}),

  updateUser: (updates: Partial<User>) =>
    set((state: any) => {
      const newUser = state.user ? {...state.user, ...updates} : null;
      return {
        user: newUser,
        profileComplete: newUser?.profileComplete ?? state.profileComplete,
        vettingStatus: newUser?.vettingStatus ?? state.vettingStatus,
        outstandingBalance:
          newUser?.outstandingBalance ?? state.outstandingBalance,
      };
    }),

  setProfileComplete: (complete: boolean) =>
    set((state: any) => ({
      profileComplete: complete,
      user: state.user ? {...state.user, profileComplete: complete} : null,
    })),

  setVettingStatus: (status: string) =>
    set((state: any) => ({
      vettingStatus: status,
      user: state.user ? {...state.user, vettingStatus: status} : null,
    })),

  setProvider: (provider: {id: string; name: string} | null) =>
    set({provider}),

  setDocuments: (documents: DocumentFile[]) =>
    set({documents}),

  setOutstandingBalance: (balance: number) =>
    set((state: any) => ({
      outstandingBalance: balance,
      user: state.user
        ? {...state.user, outstandingBalance: balance}
        : null,
    })),

  logout: () =>
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      profileComplete: false,
      vettingStatus: null,
      documents: [],
      provider: null,
      outstandingBalance: 0,
      bookings: [],
      activeBooking: null,
      isLoadingBookings: false,
      bookingError: null,
      threads: [],
      activeThread: null,
      unreadTotal: 0,
    }),
});

// ============================
// Booking Slice (Enhanced for Sprint 4)
// ============================
interface BookingSlice {
  bookings: Booking[];
  activeBooking: Booking | null;
  isLoadingBookings: boolean;
  bookingError: string | null;
  setBookings: (bookings: Booking[]) => void;
  addBooking: (booking: Booking) => void;
  updateBooking: (id: string, updates: Partial<Booking>) => void;
  updateBookingStatus: (id: string, status: string) => void;
  setActiveBooking: (booking: Booking | null) => void;
  setLoadingBookings: (loading: boolean) => void;
  setBookingError: (error: string | null) => void;
  removeBooking: (id: string) => void;
  clearBookingError: () => void;
}

const createBookingSlice = (set: any): BookingSlice => ({
  bookings: [],
  activeBooking: null,
  isLoadingBookings: false,
  bookingError: null,

  setBookings: (bookings: Booking[]) =>
    set({bookings, bookingError: null}),

  addBooking: (booking: Booking) =>
    set((state: any) => ({
      bookings: [booking, ...state.bookings],
      bookingError: null,
    })),

  updateBooking: (id: string, updates: Partial<Booking>) =>
    set((state: any) => ({
      bookings: state.bookings.map((b: Booking) =>
        b.id === id ? {...b, ...updates} : b,
      ),
      activeBooking:
        state.activeBooking?.id === id
          ? {...state.activeBooking, ...updates}
          : state.activeBooking,
      bookingError: null,
    })),

  updateBookingStatus: (id: string, status: string) =>
    set((state: any) => ({
      bookings: state.bookings.map((b: Booking) =>
        b.id === id ? {...b, status} : b,
      ),
      activeBooking:
        state.activeBooking?.id === id
          ? {...state.activeBooking, status}
          : state.activeBooking,
      bookingError: null,
    })),

  setActiveBooking: (booking: Booking | null) =>
    set({activeBooking: booking}),

  setLoadingBookings: (loading: boolean) =>
    set({isLoadingBookings: loading}),

  setBookingError: (error: string | null) =>
    set({bookingError: error}),

  removeBooking: (id: string) =>
    set((state: any) => ({
      bookings: state.bookings.filter((b: Booking) => b.id !== id),
      activeBooking:
        state.activeBooking?.id === id ? null : state.activeBooking,
    })),

  clearBookingError: () =>
    set({bookingError: null}),
});

// ============================
// Chat Slice
// ============================
interface ChatSlice {
  threads: ChatThread[];
  activeThread: ChatThread | null;
  messages: Record<string, Message[]>;
  unreadTotal: number;
  setThreads: (threads: ChatThread[]) => void;
  addThread: (thread: ChatThread) => void;
  setActiveThread: (thread: ChatThread | null) => void;
  setMessages: (threadId: string, messages: Message[]) => void;
  addMessage: (threadId: string, message: Message) => void;
  markThreadRead: (threadId: string) => void;
  setUnreadTotal: (count: number) => void;
  incrementUnread: (threadId: string) => void;
}

const createChatSlice = (set: any): ChatSlice => ({
  threads: [],
  activeThread: null,
  messages: {},
  unreadTotal: 0,

  setThreads: (threads: ChatThread[]) =>
    set({threads}),

  addThread: (thread: ChatThread) =>
    set((state: any) => ({
      threads: [thread, ...state.threads],
    })),

  setActiveThread: (thread: ChatThread | null) =>
    set({activeThread: thread}),

  setMessages: (threadId: string, messages: Message[]) =>
    set((state: any) => ({
      messages: {
        ...state.messages,
        [threadId]: messages,
      },
    })),

  addMessage: (threadId: string, message: Message) =>
    set((state: any) => {
      const existingMessages = state.messages[threadId] || [];
      // Prevent duplicate messages
      if (existingMessages.some((m: Message) => m.id === message.id)) {
        return state;
      }
      return {
        messages: {
          ...state.messages,
          [threadId]: [...existingMessages, message],
        },
      };
    }),

  markThreadRead: (threadId: string) =>
    set((state: any) => ({
      threads: state.threads.map((t: ChatThread) =>
        t.threadId === threadId ? {...t, unreadCount: 0} : t,
      ),
      unreadTotal: Math.max(
        0,
        state.unreadTotal -
          (state.threads.find((t: ChatThread) => t.threadId === threadId)
            ?.unreadCount || 0),
      ),
    })),

  setUnreadTotal: (count: number) =>
    set({unreadTotal: count}),

  incrementUnread: (threadId: string) =>
    set((state: any) => ({
      threads: state.threads.map((t: ChatThread) =>
        t.threadId === threadId
          ? {...t, unreadCount: (t.unreadCount || 0) + 1}
          : t,
      ),
      unreadTotal: state.unreadTotal + 1,
    })),
});

// ============================
// UI Slice
// ============================
interface UISlice {
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  successMessage: string | null;
  colorScheme: 'light' | 'dark';
  setLoading: (loading: boolean) => void;
  setRefreshing: (refreshing: boolean) => void;
  setError: (error: string | null) => void;
  setSuccess: (message: string | null) => void;
  clearMessages: () => void;
  setColorScheme: (scheme: 'light' | 'dark') => void;
}

const createUISlice = (set: any): UISlice => ({
  isLoading: false,
  isRefreshing: false,
  error: null,
  successMessage: null,
  colorScheme: 'light',

  setLoading: (loading: boolean) =>
    set({isLoading: loading}),

  setRefreshing: (refreshing: boolean) =>
    set({isRefreshing: refreshing}),

  setError: (error: string | null) =>
    set({error, successMessage: null}),

  setSuccess: (message: string | null) =>
    set({successMessage: message, error: null}),

  clearMessages: () =>
    set({error: null, successMessage: null}),

  setColorScheme: (scheme: 'light' | 'dark') =>
    set({colorScheme: scheme}),
});

// ============================
// Search Filters & Slice
// ============================
export interface SearchFilters {
  profession: string;
  skill: string;
  classification: Classification | null;
  industryTypeId: string | null;
  professionSkillId: string | null;
  priceType: PriceType | null;
  minPrice: number | null;
  maxPrice: number | null;
  radiusKm: number;
  sortBy: 'distance' | 'price_asc' | 'price_desc' | 'rating';
}

export interface Coordinates {
  lat: number;
  lng: number;
}

interface SearchSlice {
  // Results
  searchResults: ServiceSearchResult[];
  searchTotal: number;
  searchPage: number;
  searchTotalPages: number;
  isSearching: boolean;
  selectedService: ServiceSearchResult | null;
  recentlyViewed: ServiceSearchResult[];

  // Filters & Location
  searchFilters: SearchFilters;
  searchLocation: Coordinates | null;

  // Actions
  setSearchResults: (results: ServiceSearchResult[], total?: number, page?: number, totalPages?: number) => void;
  appendSearchResults: (results: ServiceSearchResult[], total?: number, page?: number, totalPages?: number) => void;
  setSearchFilters: (filters: Partial<SearchFilters>) => void;
  setSearchLocation: (location: Coordinates | null) => void;
  setIsSearching: (searching: boolean) => void;
  setSelectedService: (service: ServiceSearchResult | null) => void;
  setRecentlyViewed: (services: ServiceSearchResult[]) => void;
  addRecentlyViewed: (service: ServiceSearchResult) => void;
  resetFilters: () => void;
  incrementSearchPage: () => void;
}

const defaultSearchFilters: SearchFilters = {
  profession: '',
  skill: '',
  classification: null,
  industryTypeId: null,
  professionSkillId: null,
  priceType: null,
  minPrice: null,
  maxPrice: null,
  radiusKm: 10,
  sortBy: 'distance',
};

const createSearchSlice = (set: any, get: any): SearchSlice => ({
  searchResults: [],
  searchTotal: 0,
  searchPage: 1,
  searchTotalPages: 0,
  isSearching: false,
  selectedService: null,
  recentlyViewed: [],
  searchFilters: {...defaultSearchFilters},
  searchLocation: null,

  setSearchResults: (results: ServiceSearchResult[], total = 0, page = 1, totalPages = 0) =>
    set({
      searchResults: results,
      searchTotal: total,
      searchPage: page,
      searchTotalPages: totalPages,
    }),

  appendSearchResults: (results: ServiceSearchResult[], total = 0, page = 1, totalPages = 0) =>
    set((state: any) => ({
      searchResults: [...state.searchResults, ...results],
      searchTotal: total,
      searchPage: page,
      searchTotalPages: totalPages,
    })),

  setSearchFilters: (filters: Partial<SearchFilters>) =>
    set((state: any) => ({
      searchFilters: {...state.searchFilters, ...filters},
      searchPage: 1, // Reset to page 1 on filter change
    })),

  setSearchLocation: (location: Coordinates | null) =>
    set({searchLocation: location}),

  setIsSearching: (searching: boolean) =>
    set({isSearching: searching}),

  setSelectedService: (service: ServiceSearchResult | null) =>
    set({selectedService: service}),

  setRecentlyViewed: (services: ServiceSearchResult[]) =>
    set({recentlyViewed: services}),

  addRecentlyViewed: (service: ServiceSearchResult) =>
    set((state: any) => {
      const filtered = state.recentlyViewed.filter(
        (s: ServiceSearchResult) => s.id !== service.id,
      );
      return {
        recentlyViewed: [service, ...filtered].slice(0, 20), // Keep max 20
      };
    }),

  resetFilters: () =>
    set({
      searchFilters: {...defaultSearchFilters},
      searchPage: 1,
    }),

  incrementSearchPage: () =>
    set((state: any) => ({
      searchPage: Math.min(state.searchPage + 1, state.searchTotalPages || 1),
    })),
});

// ============================
// ============================
// Combined Store
// ============================
export interface AppState
  extends AuthSlice,
    BookingSlice,
    ChatSlice,
    UISlice,
    SearchSlice {}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...createAuthSlice(set),
      ...createBookingSlice(set),
      ...createChatSlice(set),
      ...createUISlice(set),
      ...createSearchSlice(set, get),
    }),
    {
      name: 'workerscorner-storage',
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist auth state and recently viewed
      partialize: (state: AppState) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        colorScheme: state.colorScheme,
        searchFilters: state.searchFilters,
        searchLocation: state.searchLocation,
        recentlyViewed: state.recentlyViewed,
      }),
    },
  ),
);

// ============================
// Auth Selectors
// ============================
export const useAuthToken = () => useStore(state => state.token);
export const useAuthUser = () => useStore(state => state.user);
export const useIsAuthenticated = () =>
  useStore(state => state.isAuthenticated);
export const useUserRole = () =>
  useStore(state => state.user?.role as UserRole | undefined);
export const useProfileComplete = () =>
  useStore(state => state.profileComplete);
export const useVettingStatus = () => useStore(state => state.vettingStatus);
export const useProvider = () => useStore(state => state.provider);
export const useOutstandingBalance = () =>
  useStore(state => state.outstandingBalance);
export const useDocuments = () => useStore(state => state.documents);

// ============================
// Booking & Chat Selectors
// ============================
export const useBookings = () => useStore(state => state.bookings);
export const useThreads = () => useStore(state => state.threads);
export const useUnreadTotal = () => useStore(state => state.unreadTotal);
export const useActiveBooking = () => useStore(state => state.activeBooking);

// ============================
// UI Selectors
// ============================
export const useColorScheme = () => useStore(state => state.colorScheme);
export const useIsLoading = () => useStore(state => state.isLoading);
export const useError = () => useStore(state => state.error);

// ============================
// Search Selectors
// ============================
export const useSearchResults = () => useStore(state => state.searchResults);
export const useSearchFilters = () => useStore(state => state.searchFilters);
export const useSearchLocation = () => useStore(state => state.searchLocation);
export const useIsSearching = () => useStore(state => state.isSearching);
export const useSelectedService = () => useStore(state => state.selectedService);
export const useRecentlyViewed = () => useStore(state => state.recentlyViewed);
export const useSearchPagination = () =>
  useStore(state => ({
    page: state.searchPage,
    totalPages: state.searchTotalPages,
    total: state.searchTotal,
  }));

export default useStore;
