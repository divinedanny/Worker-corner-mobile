/**
 * WorkersCorner - Review API Service
 * Worker reviews, ratings, and customer feedback
 */

import api from './api';
import {
  ApiResponse,
  PaginatedResponse,
} from '@types';

export interface Review {
  id: string;
  bookingId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerAvatar?: string;
  workerId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface WorkerReviewSummary {
  averageRating: number;
  totalReviews: number;
  fiveStars: number;
  fourStars: number;
  threeStars: number;
  twoStars: number;
  oneStar: number;
}

export interface SubmitReviewInput {
  bookingId: string;
  rating: number;
  comment: string;
}

const reviewApi = {
  /**
   * Get reviews for a worker
   * GET /users/:id/reviews
   */
  async getWorkerReviews(
    workerId: string,
    page = 1,
    limit = 10,
  ): Promise<PaginatedResponse<Review>> {
    const response = await api.get<ApiResponse<PaginatedResponse<Review>>>(
      `/users/${workerId}/reviews`,
      {
        params: {page, limit},
      },
    );
    return response.data.data;
  },

  /**
   * Get worker review summary (aggregated stats)
   * GET /users/:id/reviews/summary
   */
  async getWorkerReviewSummary(
    workerId: string,
  ): Promise<WorkerReviewSummary> {
    const response = await api.get<ApiResponse<WorkerReviewSummary>>(
      `/users/${workerId}/reviews/summary`,
    );
    return response.data.data;
  },

  /**
   * Submit a review for a completed booking
   * POST /reviews
   */
  async submitReview(data: SubmitReviewInput): Promise<Review> {
    const response = await api.post<ApiResponse<Review>>('/reviews', data);
    return response.data.data;
  },

  /**
   * Check if a booking can be reviewed
   * GET /reviews/can-review/:bookingId
   */
  async canReviewBooking(bookingId: string): Promise<{
    canReview: boolean;
    reason?: string;
  }> {
    const response = await api.get<
      ApiResponse<{canReview: boolean; reason?: string}>
    >(`/reviews/can-review/${bookingId}`);
    return response.data.data;
  },
};

export default reviewApi;
