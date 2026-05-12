/**
 * WorkersCorner - Form Validation Rules
 * Reusable validators for all forms in the app
 */

export interface ValidationError {
  field: string;
  message: string;
}

export type ValidatorFn<T> = (value: T, fieldName?: string) => string | null;

// ============================
// Field-level validators
// ============================

export const required = (value: any, fieldName = 'This field'): string | null => {
  if (value === null || value === undefined || value === '') {
    return `${fieldName} is required`;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return `${fieldName} is required`;
  }
  return null;
};

export const minLength = (min: number): ValidatorFn<string> => {
  return (value, fieldName = 'This field') => {
    if (!value) return null;
    if (value.length < min) {
      return `${fieldName} must be at least ${min} characters`;
    }
    return null;
  };
};

export const maxLength = (max: number): ValidatorFn<string> => {
  return (value, fieldName = 'This field') => {
    if (!value) return null;
    if (value.length > max) {
      return `${fieldName} must not exceed ${max} characters`;
    }
    return null;
  };
};

export const email = (value: string, fieldName = 'Email'): string | null => {
  if (!value) return null;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value)) {
    return `${fieldName} must be a valid email address`;
  }
  return null;
};

export const phone = (value: string, fieldName = 'Phone'): string | null => {
  if (!value) return null;
  // Zimbabwe phone format: +263XXXXXXXXX or 0XXXXXXXXX
  const phoneRegex = /^(\+263|0)[7][0-9]{8}$/;
  // Generic international format fallback
  const genericPhoneRegex = /^[+]?[0-9]{10,15}$/;
  if (!phoneRegex.test(value) && !genericPhoneRegex.test(value)) {
    return `${fieldName} must be a valid phone number`;
  }
  return null;
};

export const password = (value: string, fieldName = 'Password'): string | null => {
  if (!value) return null;
  if (value.length < 8) {
    return `${fieldName} must be at least 8 characters`;
  }
  // At least one uppercase, one lowercase, one number
  const hasUppercase = /[A-Z]/.test(value);
  const hasLowercase = /[a-z]/.test(value);
  const hasNumber = /[0-9]/.test(value);

  if (!hasUppercase || !hasLowercase || !hasNumber) {
    return `${fieldName} must contain at least one uppercase letter, one lowercase letter, and one number`;
  }
  return null;
};

export const matchField = (
  compareValue: string,
  fieldName = 'This field',
  compareFieldName = 'the other field',
): string | null => {
  if (!compareValue) return null;
  return null; // Compare in the form validator
};

export const number = (value: any, fieldName = 'This field'): string | null => {
  if (value === null || value === undefined || value === '') return null;
  if (isNaN(Number(value))) {
    return `${fieldName} must be a number`;
  }
  return null;
};

export const min = (minimum: number): ValidatorFn<number> => {
  return (value, fieldName = 'This field') => {
    if (value === null || value === undefined) return null;
    if (Number(value) < minimum) {
      return `${fieldName} must be at least ${minimum}`;
    }
    return null;
  };
};

export const max = (maximum: number): ValidatorFn<number> => {
  return (value, fieldName = 'This field') => {
    if (value === null || value === undefined) return null;
    if (Number(value) > maximum) {
      return `${fieldName} must not exceed ${maximum}`;
    }
    return null;
  };
};

// ============================
// Form-level validation
// ============================

export interface FormField {
  value: any;
  validators: ValidatorFn<any>[];
  fieldName: string;
}

export const validateForm = (
  fields: Record<string, FormField>,
): {isValid: boolean; errors: ValidationError[]} => {
  const errors: ValidationError[] = [];

  Object.entries(fields).forEach(([fieldKey, field]) => {
    for (const validator of field.validators) {
      const error = validator(field.value, field.fieldName);
      if (error) {
        errors.push({field: fieldKey, message: error});
        break; // Stop at first error per field
      }
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
};

// ============================
// Pre-built form validators
// ============================

export const validateLogin = (email: string, password: string) =>
  validateForm({
    email: {
      value: email,
      fieldName: 'Email',
      validators: [required, email],
    },
    password: {
      value: password,
      fieldName: 'Password',
      validators: [required],
    },
  });

export const validateRegistration = (
  firstName: string,
  lastName: string,
  email: string,
  phone: string,
  password: string,
  classification: string,
  industryTypeId: string,
  professionSkillId: string,
) =>
  validateForm({
    firstName: {
      value: firstName,
      fieldName: 'First name',
      validators: [required, minLength(2)],
    },
    lastName: {
      value: lastName,
      fieldName: 'Last name',
      validators: [required, minLength(2)],
    },
    email: {
      value: email,
      fieldName: 'Email',
      validators: [required, email],
    },
    phone: {
      value: phone,
      fieldName: 'Phone number',
      validators: [required, phone],
    },
    password: {
      value: password,
      fieldName: 'Password',
      validators: [required, password],
    },
    classification: {
      value: classification,
      fieldName: 'Classification',
      validators: [required],
    },
    industryTypeId: {
      value: industryTypeId,
      fieldName: 'Industry type',
      validators: [required],
    },
    professionSkillId: {
      value: professionSkillId,
      fieldName: 'Profession / Skills',
      validators: [required],
    },
  });

export const validateProfileCompletion = (
  bio: string,
  address: string,
  identityDocument: any,
) =>
  validateForm({
    bio: {
      value: bio,
      fieldName: 'Bio',
      validators: [required, minLength(50)],
    },
    address: {
      value: address,
      fieldName: 'Address',
      validators: [required, minLength(10)],
    },
    identityDocument: {
      value: identityDocument,
      fieldName: 'Identity document',
      validators: [required],
    },
  });

export const validateBooking = (
  serviceId: string,
  duration: number,
  location: any,
) =>
  validateForm({
    serviceId: {
      value: serviceId,
      fieldName: 'Service',
      validators: [required],
    },
    duration: {
      value: duration,
      fieldName: 'Duration',
      validators: [required, number, min(1)],
    },
    location: {
      value: location,
      fieldName: 'Location',
      validators: [required],
    },
  });

export default {
  required,
  minLength,
  maxLength,
  email,
  phone,
  password,
  number,
  min,
  max,
  validateForm,
  validateLogin,
  validateRegistration,
  validateProfileCompletion,
  validateBooking,
};
