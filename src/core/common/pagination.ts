/**
 * Pagination utilities for list endpoints
 * Provides standardized pagination response format
 */

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

/**
 * Create a paginated response object
 * @param data - Array of items
 * @param total - Total count of items
 * @param page - Current page number (1-indexed)
 * @param limit - Items per page
 * @returns Paginated response with metadata
 */
export function createPaginatedResponse<T>(
  data: T[],
  total: number,
  page: number = 1,
  limit: number = 10,
): PaginatedResponse<T> {
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * Calculate skip value for database queries
 * @param page - Current page number (1-indexed)
 * @param limit - Items per page
 * @returns Number of items to skip
 */
export function calculateSkip(page: number = 1, limit: number = 10): number {
  return (page - 1) * limit;
}

/**
 * Normalize pagination parameters
 * Ensures valid page and limit values
 * @param params - Raw pagination parameters
 * @returns Normalized pagination parameters
 */
export function normalizePaginationParams(params: PaginationParams): {
  page: number;
  limit: number;
} {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(Math.max(1, params.limit || 10), 100); // Max 100 items per page

  return { page, limit };
}
