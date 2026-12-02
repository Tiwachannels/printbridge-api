import { body, param, query } from 'express-validator';
import {
  MAX_MONEY,
  MAX_PAGE_SIZE,
  ORDER_STATUS_VALUES,
  PAYMENT_METHOD_VALUES,
  PAYMENT_TYPE_VALUES,
  ROLE_VALUES,
} from './constants.js';

/**
 * Validation rules, grouped by feature.
 * Each export is an array of express-validator chains that you pass to validate(...).
 */

const passwordRule = (field) =>
  body(field)
    .isString()
    .withMessage('Password is required')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter')
    .matches(/\d/)
    .withMessage('Password must contain at least one number');

const emailRule = (rule) =>
  rule
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 255 });

const nameRule = (rule) =>
  rule
    .isString()
    .withMessage('Name is required')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters');

const contactPersonRule = (rule) =>
  rule
    .isString()
    .withMessage('Contact Person is required')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters');

const textRule = (rule, label, max) =>
  rule
    .isString()
    .withMessage(`${label} must be text`)
    .bail()
    .trim()
    .isLength({ max })
    .withMessage(`${label} must be at most ${max} characters`);

const phoneRule = (rule) =>
  rule
    .isString()
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage('phone must be between 7 and 20 characters');

// Money is always a whole number of kobo.
const moneyRule = (rule, label) =>
  rule
    .isInt({ min: 1, max: MAX_MONEY })
    .withMessage(`${label} must be a whole number of kobo`)
    .toInt();

const dueDateRule = () =>
  body('dueDate')
    // null is allowed and means "remove the due date".
    .optional({ values: 'null' })
    .isISO8601()
    .withMessage('dueDate must be a date, for example 2026-12-10');

const uuidParam = (field = 'id') =>
  param(field).isUUID().withMessage('Id must be a valid UUID');

const paginationRules = () => [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: MAX_PAGE_SIZE })
    .withMessage(`limit must be between 1 and ${MAX_PAGE_SIZE}`),
  query('q')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('q must be at most 100 characters'),
];

// auth

export const registerRules = [
  nameRule(body('name')),
  emailRule(body('email')),
  passwordRule('password'),
  body('role')
    .optional()
    .isIn(ROLE_VALUES)
    .withMessage(`role must be one of: ${ROLE_VALUES.join(', ')}`),
];

export const loginRules = [
  emailRule(body('email')),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

// customers

export const createCustomerRules = [
  nameRule(body('name')),
  phoneRule(body('phone').optional()),
  emailRule(body('email').optional()),
  textRule(body('address').optional(), 'address', 255),
];

export const updateCustomerRules = [
  uuidParam(),
  nameRule(body('name').optional()),
  phoneRule(body('phone').optional()),
  emailRule(body('email').optional()),
  textRule(body('address').optional(), 'address', 255),
];

export const customerIdRules = [uuidParam()];
export const listCustomersRules = [...paginationRules()];

// vendors

export const createVendorRules = [
  nameRule(body('name')),
  contactPersonRule(body('contactPerson').optional()),
  phoneRule(body('phone').optional()),
  textRule(body('address').optional(), 'address', 255),
];

export const updateVendorRules = [
  uuidParam(),
  nameRule(body('name').optional()),
  contactPersonRule(body('contactPerson').optional()),
  phoneRule(body('phone').optional()),
  textRule(body('address').optional(), 'address', 255),
];

export const vendorIdRules = [uuidParam()];
export const listVendorsRules = [...paginationRules()];

// orders

export const createOrderRules = [
  body('customerId').isUUID().withMessage('customerId must be a valid UUID'),
  body('vendorId')
    .optional()
    .isUUID()
    .withMessage('vendorId must be a valid UUID'),
  textRule(body('title'), 'title', 200)
    .bail()
    .isLength({ min: 3 })
    .withMessage('title must be at least 3 characters'),
  body('quantity')
    .isInt({ min: 1, max: 10_000_000 })
    .withMessage('quantity must be a positive whole number')
    .toInt(),
  textRule(body('specs').optional(), 'specs', 2000),
  moneyRule(body('quoteAmount'), 'quoteAmount'),
  moneyRule(body('vendorCost').optional(), 'vendorCost'),
  dueDateRule(),
];

export const updateOrderRules = [
  uuidParam(),
  body('vendorId')
    .optional()
    .isUUID()
    .withMessage('vendorId must be a valid UUID'),
  moneyRule(body('vendorCost').optional(), 'vendorCost'),
  dueDateRule(),
];

export const orderIdRules = [uuidParam()];

export const listOrdersRules = [
  ...paginationRules(),
  query('status')
    .optional()
    .isIn(ORDER_STATUS_VALUES)
    .withMessage(`status must be one of: ${ORDER_STATUS_VALUES.join(', ')}`),
];

export const changeStatusRules = [
  uuidParam(),
  body('status')
    .isIn(ORDER_STATUS_VALUES)
    .withMessage(`status must be one of: ${ORDER_STATUS_VALUES.join(', ')}`),
  textRule(body('note').optional(), 'note', 255),
];

export const addPaymentRules = [
  uuidParam(),
  body('type')
    .isIn(PAYMENT_TYPE_VALUES)
    .withMessage(`type must be one of: ${PAYMENT_TYPE_VALUES.join(', ')}`),
  moneyRule(body('amount'), 'amount'),
  body('method')
    .isIn(PAYMENT_METHOD_VALUES)
    .withMessage(`method must be one of: ${PAYMENT_METHOD_VALUES.join(', ')}`),
];

//  ai

export const aiDraftRules = [
  body('text')
    .isString()
    .withMessage('text is required')
    .bail()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('text must be between 10 and 2000 characters'),
];

// admin

export const listUsersRules = [
  ...paginationRules(),
  query('role')
    .optional()
    .isIn(ROLE_VALUES)
    .withMessage(`role must be one of: ${ROLE_VALUES.join(', ')}`),
];

export const updateRoleRules = [
  uuidParam(),
  body('role')
    .isIn(ROLE_VALUES)
    .withMessage(`role must be one of: ${ROLE_VALUES.join(', ')}`),
];

export const updateStatusRules = [
  uuidParam(),
  body('isActive')
    .isBoolean({ strict: true })
    .withMessage('isActive must be true or false'),
];
