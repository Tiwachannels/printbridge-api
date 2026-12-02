export const ROLES = Object.freeze({
  STAFF: 'staff',
  ADMIN: 'admin',
});

export const ROLE_VALUES = Object.values(ROLES);

export const ORDER_STATUS = Object.freeze({
  QUOTED: 'QUOTED',
  DEPOSIT_PAID: 'DEPOSIT_PAID',
  SENT_TO_VENDOR: 'SENT_TO_VENDOR',
  IN_PRODUCTION: 'IN_PRODUCTION',
  COLLECTED: 'COLLECTED',
  READY_FOR_PICKUP: 'READY_FOR_PICKUP',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
});

export const ORDER_STATUS_VALUES = Object.values(ORDER_STATUS);

// Which statuses may follow which. COMPLETED and CANCELLED are final.
export const ORDER_TRANSITIONS = Object.freeze({
  QUOTED: ['DEPOSIT_PAID', 'CANCELLED'],
  DEPOSIT_PAID: ['SENT_TO_VENDOR', 'CANCELLED'],
  SENT_TO_VENDOR: ['IN_PRODUCTION', 'CANCELLED'],
  IN_PRODUCTION: ['COLLECTED'],
  COLLECTED: ['READY_FOR_PICKUP'],
  READY_FOR_PICKUP: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
});

export const PAYMENT_TYPES = Object.freeze({
  DEPOSIT: 'DEPOSIT',
  BALANCE: 'BALANCE',
  REFUND: 'REFUND',
});

export const PAYMENT_TYPE_VALUES = Object.values(PAYMENT_TYPES);
export const PAYMENT_METHOD_VALUES = Object.freeze(['CASH', 'TRANSFER', 'POS']);

export const NOTIFICATION_STATUS = Object.freeze({
  SENT: 'SENT',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
});

export const ORDER_REFERENCE_PREFIX = 'PB';
export const ORDER_REFERENCE_DIGITS = 5;
export const MAX_REFERENCE_ATTEMPTS = 5;

// Money is whole kobo. This keeps amounts inside the range of a database INTEGER.
export const MAX_MONEY = 2_000_000_000;

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;
