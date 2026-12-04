import { Resend } from 'resend';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { formatNaira } from '../utils/money.js';

/*
 * With RESEND_API_KEY set, emails are really sent through Resend.
 * Without it, the email is printed to the log
 */
const usingResend = Boolean(env.email.apiKey);
const resend = usingResend ? new Resend(env.email.apiKey) : null;

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const wrapHtml = (heading, bodyHtml) => `
  <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #222;">
    <h2>${heading}</h2>
    ${bodyHtml}
    <p style="color: #777; font-size: 12px; margin-top: 32px;">
      This message was sent by PrintBridge about your print order.
    </p>
  </div>`;

/** Returns the provider message id, or null when the email was only logged. */
export async function sendEmail({ to, subject, text, html }) {
  if (!usingResend) {
    logger.info(`[DEV EMAIL] to=${to} subject="${subject}"\n${text}`);
    return { id: null };
  }

  const { data, error } = await resend.emails.send({
    from: env.email.from,
    to,
    subject,
    text,
    html,
  });
  if (error) throw new Error(error.message);

  logger.info('Email sent', { to, subject, messageId: data.id });
  return { id: data.id };
}

export const orderConfirmedTemplate = (order, customer) => ({
  subject: `Order ${order.reference} confirmed`,
  text: `Hello ${customer.name},\n\nYour order ${order.reference} (${order.title}) is confirmed. We have received your deposit. Total: ${formatNaira(order.quoteAmount)}.\n`,
  html: wrapHtml(
    'Order confirmed',
    `<p>Hello ${escapeHtml(customer.name)}, your order <b>${escapeHtml(order.reference)}</b> (${escapeHtml(order.title)}) is confirmed. We have received your deposit.</p>
     <p>Total: ${formatNaira(order.quoteAmount)}</p>`,
  ),
});

export const orderReadyTemplate = (order, customer) => ({
  subject: `Order ${order.reference} is ready for pickup`,
  text: `Hello ${customer.name},\n\nYour order ${order.reference} is ready. Please come to the shop to inspect it and pay the balance.\n`,
  html: wrapHtml(
    'Your order is ready',
    `<p>Hello ${escapeHtml(customer.name)}, your order <b>${escapeHtml(order.reference)}</b> is ready. Please come to the shop to inspect it and pay the balance.</p>`,
  ),
});
