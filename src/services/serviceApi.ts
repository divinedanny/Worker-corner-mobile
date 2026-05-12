/**
 * WorkersCorner - Service API Service
 * Service CRUD, search with filters, and status management
 */

import api from './api';
import {
  Service,
  ServiceInput,
  ApiResponse,
  PaginatedResponse,
  PriceType,
  Classification,
} from '@types';

export interface SearchServiceParams {
  lat: number;
  lng: number;
  radius_km?: number;
  profession?: string;
  skill?: string;
  classification?: Classification;
  industry_type_id?: string;
  profession_skill_id?: string;
  price_type?: PriceType;
  min_price?: number;
  max_price?: number;
  sort_by?: 'distance' | 'price_asc' | 'price_desc' | 'rating';
  page?: number;
  limit?: number;
}

export interface ServiceSearchResult extends Service {
  distance: number;
  workerRating: number;
  reviewCount: number;
}

export interface CreateServiceData {
  taxonomyId: string;
  priceType: PriceType;
  rate: number;
  description?: string;
  isAvailable?: boolean;
}

export interface UpdateServiceData {
  priceType?: PriceType;
  rate?: number;
  description?: string;
  isAvailable?: boolean;
}

const serviceApi = {
  /**
   * Search services with filters and geolocation
   * GET /services?lat=&lng=&radius_km=&...
   */
  async searchServices(
    params: SearchServiceParams,
  ): Promise<PaginatedResponse<ServiceSearchResult>> {
    const response = await api.get<
      ApiResponse<PaginatedResponse<ServiceSearchResult>>
    >('/services', {
      params: {
        ...params,
        radius_km: params.radius_km ?? 10,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      },
    });
    return response.data.data;
  },

  /**
   * Get service detail by ID
   * GET /services/:id
   */
  async getServiceDetail(
    id: string,
    lat?: number,
    lng?: number,
  ): Promise<ServiceSearchResult> {
    const response = await api.get<ApiResponse<ServiceSearchResult>>(
      `/services/${id}`,
      {
        params: lat && lng ? {lat, lng} : undefined,
      },
    );
    return response.data.data;
  },

  /**
   * Get my services (for logged-in talent)
   * GET /services/my-services
   */
  async getMyServices(): Promise<Service[]> {
    const response = await api.get<ApiResponse<Service[]>>('/services/my-services');
    return response.data.data;
  },

  /**
   * Create a new service (talent)
   * POST /services
   */
  async createService(data: CreateServiceData): Promise<Service> {
    const response = await api.post<ApiResponse<Service>>('/services', data);
    return response.data.data;
  },

  /**
   * Update a service (talent)
   * PUT /services/:id
   */
  async updateService(id: string, data: UpdateServiceData): Promise<Service> {
    const response = await api.put<ApiResponse<Service>>(`/services/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete a service (talent) - only if no active bookings
   * DELETE /services/:id
   */
  async deleteService(id: string): Promise<{success: boolean}> {
    const response = await api.delete<ApiResponse<{success: boolean}>>(
      `/services/${id}`,
    );
    return response.data.data;
  },

  /**
   * Toggle service active/inactive status
   * PATCH /services/:id/status
   */
  async toggleServiceStatus(
    id: string,
    isActive: boolean,
  ): Promise<Service> {
    const response = await api.patch<ApiResponse<Service>>(
      `/services/${id}/status`,
      {isActive},
    );
    return response.data.data;
  },

  /**
   * Get popular professions near location
   * GET /services/popular-professions
   */
  async getPopularProfessions(
    lat: number,
    lng: number,
    radius = 25,
  ): Promise<{profession: string; count: number; icon: string}[]> {
    const response = await api.get<
      ApiResponse<{profession: string; count: number; icon: string}[]>
    >('/services/popular-professions', {
      params: {lat, lng, radius},
    });
    return response.data.data;
  },

  /**
   * Get recently viewed services
   * GET /services/recently-viewed
   */
  async getRecentlyViewed(): Promise<ServiceSearchResult[]> {
    const response = await api.get<ApiResponse<ServiceSearchResult[]>>(
      '/services/recently-viewed',
    );
    return response.data.data;
  },
};

export default serviceApi;
