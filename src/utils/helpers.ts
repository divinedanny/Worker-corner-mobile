/**
 * WorkersCorner - Helper Utilities
 * Formatters, calculations, and utility functions
 */

// ============================
// Date/Time Formatters
// ============================

export const formatDate = (date: string | Date, format = 'medium'): string => {
  const d = typeof date === 'string' ? new Date(date) : date;

  if (isNaN(d.getTime())) return 'Invalid date';

  switch (format) {
    case 'short':
      return d.toLocaleDateString('en-ZW', {
        day: 'numeric',
        month: 'short',
      });
    case 'medium':
      return d.toLocaleDateString('en-ZW', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    case 'long':
      return d.toLocaleDateString('en-ZW', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    case 'relative':
      return getRelativeTime(d);
    default:
      return d.toISOString();
  }
};

export const formatTime = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('en-ZW', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDateTime = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${formatDate(d, 'medium')} at ${formatTime(d)}`;
};

export const getRelativeTime = (date: Date): string => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return formatDate(date, 'medium');
};

// ============================
// Currency Formatters
// ============================

export const formatCurrency = (
  amount: number,
  currency = 'USD',
): string => {
  return new Intl.NumberFormat('en-ZW', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
};

export const formatCurrencyShort = (amount: number, currency = 'USD'): string => {
  if (amount >= 1_000_000) {
    return `${currency} ${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `${currency} ${(amount / 1_000).toFixed(1)}K`;
  }
  return formatCurrency(amount, currency);
};

// ============================
// Distance Formatter
// ============================

export const formatDistance = (meters: number): string => {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
};

// ============================
// Duration Formatter
// ============================

export const formatDuration = (hours: number): string => {
  if (hours < 1) {
    const mins = Math.round(hours * 60);
    return `${mins} min${mins !== 1 ? 's' : ''}`;
  }
  if (hours === 1) return '1 hour';
  if (hours < 24) return `${hours} hours`;
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  if (remainingHours === 0) return `${days} day${days !== 1 ? 's' : ''}`;
  return `${days}d ${remainingHours}h`;
};

// ============================
// Rating Formatter
// ============================

export const formatRating = (rating: number, maxStars = 5): string => {
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 >= 0.5;
  const emptyStars = maxStars - fullStars - (halfStar ? 1 : 0);

  return (
    '★'.repeat(fullStars) +
    (halfStar ? '½' : '') +
    '☆'.repeat(emptyStars)
  );
};

// ============================
// Calculation Helpers
// ============================

export const calculateTotal = (
  rate: number,
  duration: number,
  priceType: string,
): number => {
  switch (priceType) {
    case 'HOURLY':
      return rate * duration;
    case 'DAILY':
      return rate * Math.ceil(duration / 24);
    case 'WEEKLY':
      return rate * Math.ceil(duration / (24 * 7));
    case 'MONTHLY':
      return rate * Math.ceil(duration / (24 * 30));
    default:
      return rate * duration;
  }
};

export const calculatePlatformFee = (total: number, feePercent = 10): number => {
  return (total * feePercent) / 100;
};

export const calculateNetAmount = (total: number, feePercent = 10): number => {
  return total - calculatePlatformFee(total, feePercent);
};

/**
 * Calculate cancellation fee
 * Fee applies if cancelled < 60 mins before and worker is ON_THE_MOVE
 */
export const calculateCancellationFee = (
  totalAmount: number,
  minutesUntilStart: number,
  workerOnTheMove: boolean,
): number => {
  if (!workerOnTheMove && minutesUntilStart >= 60) {
    return 0;
  }
  // 25% cancellation fee
  return totalAmount * 0.25;
};

// ============================
// String Helpers
// ============================

export const truncate = (str: string, maxLength: number): string => {
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength - 3) + '...';
};

export const capitalize = (str: string): string => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export const capitalizeWords = (str: string): string => {
  return str.replace(/\b\w/g, l => l.toUpperCase());
};

export const getInitials = (firstName: string, lastName: string): string => {
  return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
};

// ============================
// Color Helpers
// ============================

export const hexToRgba = (hex: string, alpha = 1): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// ============================
// Array Helpers
// ============================

export const groupBy = <T>(
  array: T[],
  keyGetter: (item: T) => string,
): Record<string, T[]> => {
  return array.reduce((acc, item) => {
    const key = keyGetter(item);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {} as Record<string, T[]>);
};

export const uniqueBy = <T>(array: T[], key: keyof T): T[] => {
  const seen = new Set();
  return array.filter(item => {
    const val = item[key];
    if (seen.has(val)) return false;
    seen.add(val);
    return true;
  });
};

// ============================
// Debounce / Throttle
// ============================

export const debounce = <T extends (...args: any[]) => void>(
  fn: T,
  delay: number,
): T => {
  let timeoutId: ReturnType<typeof setTimeout>;
  return ((...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  }) as T;
};

export const throttle = <T extends (...args: any[]) => void>(
  fn: T,
  limit: number,
): T => {
  let inThrottle = false;
  return ((...args: any[]) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  }) as T;
};

// ============================
// Deep clone (simple)
// ============================

export const deepClone = <T>(obj: T): T => {
  return JSON.parse(JSON.stringify(obj));
};
