/**
 * WorkersCorner Classification & Role Constants
 * Centralized constants for the 3-tier classification system and user roles
 */

export enum Classification {
  PRIMARY = 'PRIMARY',
  SECONDARY = 'SECONDARY',
  TERTIARY = 'TERTIARY',
}

export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  INDIVIDUAL = 'INDIVIDUAL',
  PROVIDER = 'PROVIDER',
  ADMIN = 'ADMIN',
}

export enum VettingStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  NOT_SUBMITTED = 'NOT_SUBMITTED',
}

export enum BookingStatus {
  PENDING_ACCEPTANCE = 'PENDING_ACCEPTANCE',
  ACCEPTED = 'ACCEPTED',
  ON_THE_MOVE = 'ON_THE_MOVE',
  ARRIVED = 'ARRIVED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  DISPUTED = 'DISPUTED',
}

export enum MovementStatus {
  NOT_STARTED = 'NOT_STARTED',
  ON_THE_MOVE = 'ON_THE_MOVE',
  ARRIVED = 'ARRIVED',
}

export enum PaymentStatus {
  AWAITING_PAYMENT = 'AWAITING_PAYMENT',
  PAID = 'PAID',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum PriceType {
  HOURLY = 'HOURLY',
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
}

// Human-readable labels
export const ClassificationLabels: Record<Classification, string> = {
  [Classification.PRIMARY]: 'Primary (Domestic)',
  [Classification.SECONDARY]: 'Secondary (Professional)',
  [Classification.TERTIARY]: 'Tertiary (Executive)',
};

export const RoleLabels: Record<UserRole, string> = {
  [UserRole.CUSTOMER]: 'Customer',
  [UserRole.INDIVIDUAL]: 'Individual',
  [UserRole.PROVIDER]: 'Provider',
  [UserRole.ADMIN]: 'Admin',
};

export const VettingStatusLabels: Record<VettingStatus, string> = {
  [VettingStatus.PENDING]: 'Under Review',
  [VettingStatus.APPROVED]: 'Approved',
  [VettingStatus.REJECTED]: 'Rejected',
  [VettingStatus.NOT_SUBMITTED]: 'Not Submitted',
};

// Business rules helpers
export const isIndividualForced = (classification: Classification): boolean =>
  classification === Classification.PRIMARY;

export const isProviderRequired = (classification: Classification): boolean =>
  classification === Classification.SECONDARY || classification === Classification.TERTIARY;

export const getProfessionSkillLabel = (classification: Classification): string => {
  switch (classification) {
    case Classification.PRIMARY:
      return 'Skills';
    case Classification.SECONDARY:
    case Classification.TERTIARY:
      return 'Profession';
    default:
      return 'Profession / Skills';
  }
};
