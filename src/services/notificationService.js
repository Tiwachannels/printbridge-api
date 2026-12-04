import {
  orderConfirmedTemplate,
  orderReadyTemplate,
  sendEmail,
} from '../helpers/emailHelper.js';
import { Customer, Notification } from '../models/index.js';
import { NOTIFICATION_STATUS, ORDER_STATUS } from '../utils/constants.js';
import { logger } from '../utils/logger.js';

// Only these statuses send an email to the customer.
const TEMPLATES = Object.freeze({
  [ORDER_STATUS.DEPOSIT_PAID]: orderConfirmedTemplate,
  [ORDER_STATUS.READY_FOR_PICKUP]: orderReadyTemplate,
});

/**
 * Sends the email for a status and records the result in the notifications table.
 * It never throws for a mail problem: a failure is saved as FAILED and logged.
 */
export async function notifyCustomerOfStatus(order, status) {
  const template = TEMPLATES[status];
  if (!template) return null;

  const customer = await Customer.findByPk(order.customerId);
  const { subject, text, html } = template(order, customer);
  const record = {
    orderId: order.id,
    recipient: customer.email ?? '',
    subject,
  };

  if (!customer.email) {
    return Notification.create({
      ...record,
      status: NOTIFICATION_STATUS.SKIPPED,
      error: 'Customer has no email address',
    });
  }

  try {
    const { id } = await sendEmail({ to: customer.email, subject, text, html });
    return await Notification.create({
      ...record,
      status: NOTIFICATION_STATUS.SENT,
      providerId: id,
    });
  } catch (error) {
    logger.error('Failed to send order email', {
      orderId: order.id,
      error: error.message,
    });
    return Notification.create({
      ...record,
      status: NOTIFICATION_STATUS.FAILED,
      error: error.message,
    });
  }
}
