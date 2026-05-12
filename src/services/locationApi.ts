/**
 * WorkersCorner - Location API Service
 * User location updates and external geocoding
 */

import api from './api';
import {ApiResponse} from '@types';

export interface LocationUpdateData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
}

export interface AddressComponent {
  street?: string;
  city?: string;
  suburb?: string;
  state?: string;
  country?: string;
  postalCode?: string;
}

export interface GeocodeResult {
  address: string;
  components: AddressComponent;
  latitude: number;
  longitude: number;
}

const locationApi = {
  /**
   * Update user's current location on the server
   * PUT /users/location
   */
  async updateLocation(data: LocationUpdateData): Promise<{
    success: boolean;
    updatedAt: string;
  }> {
    const response = await api.put<
      ApiResponse<{success: boolean; updatedAt: string}>
    >('/users/location', data);
    return response.data.data;
  },

  /**
   * Batch update location (for worker tracking during bookings)
   * POST /users/location/batch
   */
  async batchUpdateLocation(
    locations: LocationUpdateData[],
  ): Promise<{success: boolean; inserted: number}> {
    const response = await api.post<
      ApiResponse<{success: boolean; inserted: number}>
    >('/users/location/batch', {locations});
    return response.data.data;
  },

  /**
   * Get address from coordinates using external geocoding
   * Uses Nominatim (OpenStreetMap) as primary, with fallback
   */
  async getAddressFromCoords(
    lat: number,
    lng: number,
  ): Promise<string | null> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'WorkersCorner/1.0',
          },
        },
      );
      if (!response.ok) {
        throw new Error(`Geocoding failed: ${response.status}`);
      }
      const data = await response.json();
      return data.display_name || null;
    } catch (error) {
      console.warn('[locationApi] Reverse geocoding failed:', error);
      return null;
    }
  },

  /**
   * Get coordinates from address (forward geocoding)
   */
  async getCoordsFromAddress(
    address: string,
  ): Promise<GeocodeResult | null> {
    try {
      const encodedAddress = encodeURIComponent(address);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodedAddress}&limit=1`,
        {
          headers: {
            'User-Agent': 'WorkersCorner/1.0',
          },
        },
      );
      if (!response.ok) {
        throw new Error(`Forward geocoding failed: ${response.status}`);
      }
      const data = await response.json();
      if (data && data.length > 0) {
        const result = data[0];
        return {
          address: result.display_name,
          components: {},
          latitude: parseFloat(result.lat),
          longitude: parseFloat(result.lon),
        };
      }
      return null;
    } catch (error) {
      console.warn('[locationApi] Forward geocoding failed:', error);
      return null;
    }
  },

  /**
   * Get address components from coordinates
   */
  async getAddressComponents(
    lat: number,
    lng: number,
  ): Promise<AddressComponent | null> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'WorkersCorner/1.0',
          },
        },
      );
      if (!response.ok) {
        return null;
      }
      const data = await response.json();
      const addr = data.address || {};
      return {
        street: addr.road || addr.street,
        city: addr.city || addr.town || addr.village,
        suburb: addr.suburb,
        state: addr.state,
        country: addr.country,
        postalCode: addr.postcode,
      };
    } catch {
      return null;
    }
  },
};

export default locationApi;
