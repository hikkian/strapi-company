import { sendHtmlEmail } from '../../../../utils/email';

const RESOURCE_UID = 'api::library-resource.library-resource';
const SUBSCRIBER_UID = 'api::newsletter-subscriber.newsletter-subscriber';

function sanitize(value: unknown, maxLength = 10000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function renderTemplate(template: string, params: { name: string; title: string; description: string }): string {
  return template
    .split('{{name}}').join(params.name)
    .split('{{title}}').join(params.title)
    .split('{{description}}').join(params.description);
}

function fallbackTemplate(title: string, description: string): string {
  return `
    <div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#1f2937;max-width:640px;margin:0 auto;">
      <h2 style="margin:0 0 16px;">Новый материал в библиотеке Company</h2>
      <p style="margin:0 0 10px;"><strong>${title}</strong></p>
      <p style="margin:0;">${description || 'В библиотеке появился новый материал.'}</p>
    </div>
  `;
}

async function sendResourceNewsletter(resource: any): Promise<void> {
  if (!resource?.id) return;
  if (!resource?.publishedAt) return;
  if (resource?.newsletter_delivery_status !== 'ready') return;
  if (resource?.notification_sent_at) return;

  const subscribers = await strapi.db.query(SUBSCRIBER_UID).findMany({
    where: { subscriptionStatus: 'active' },
    select: ['email'],
  });

  if (!Array.isArray(subscribers) || subscribers.length === 0) {
    await strapi.db.query(RESOURCE_UID).update({
      where: { id: resource.id },
      data: {
        notification_sent_at: new Date(),
        newsletter_delivery_status: 'sent',
      },
    });
    strapi.log.info(`[library-resource] No active subscribers for resource #${resource.id}`);
    return;
  }

  const title = sanitize(resource.newsletter_subject, 300) || sanitize(resource.title, 300) || 'Новый материал';
  const description = sanitize(resource.description, 3000);
  const template = sanitize(resource.email_html, 20000);

  let sent = 0;
  let failed = 0;

  for (const subscriber of subscribers) {
    const to = sanitize(subscriber?.email, 254).toLowerCase();
    if (!to) continue;

    const recipientName = to.split('@')[0] || 'коллега';
    const html = template
      ? renderTemplate(template, { name: recipientName, title, description })
      : fallbackTemplate(title, description);

    try {
      await sendHtmlEmail({
        to,
        subject: `Новый материал в библиотеке: ${title}`,
        html,
      });
      sent += 1;
    } catch (error: any) {
      failed += 1;
      strapi.log.error(`[library-resource] Newsletter send failed for ${to}: ${error?.message || 'unknown error'}`);
    }
  }

  await strapi.db.query(RESOURCE_UID).update({
    where: { id: resource.id },
    data: {
      notification_sent_at: new Date(),
      newsletter_delivery_status: 'sent',
    },
  });

  strapi.log.info(`[library-resource] Newsletter finished for resource #${resource.id}. Sent: ${sent}, failed: ${failed}`);
}

export default {
  async afterCreate(event: any) {
    await sendResourceNewsletter(event?.result);
  },

  async afterUpdate(event: any) {
    await sendResourceNewsletter(event?.result);
  },
};
