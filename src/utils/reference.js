import { customAlphabet } from 'nanoid';
import { ORDER_REFERENCE_PREFIX, ORDER_REFERENCE_DIGITS } from './constants.js';

const generateDigits = customAlphabet('0123456789', ORDER_REFERENCE_DIGITS);

/** Creates a readable order reference such as PB-2026-48213. */
export const generateOrderReference = (date = new Date()) =>
  `${ORDER_REFERENCE_PREFIX}-${date.getFullYear()}-${generateDigits()}`;
