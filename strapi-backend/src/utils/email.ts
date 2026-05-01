export function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

type SendHtmlEmailPayload = {
  to: string;
  subject: string;
  html: string;
  fromName?: string;
  fromEmail?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer;
    contentType?: string;
  }>;
};

type SendHtmlEmailResult = {
  ok: boolean;
  provider?: string;
  status?: number;
  sender?: string;
  recipientCount?: number;
};

export async function sendHtmlEmail(payload: SendHtmlEmailPayload): Promise<SendHtmlEmailResult> {
  if (!strapi?.plugin?.('email')) {
    throw new Error('Strapi email plugin is not available');
  }

  const fromEmail = payload.fromEmail || process.env.MICROSOFT_DEFAULT_FROM;

  const result = await strapi.plugin('email').service('email').send({
    from: fromEmail,
    to: payload.to,
    replyTo: process.env.MICROSOFT_DEFAULT_REPLY_TO || fromEmail,
    subject: payload.subject,
    html: payload.html,
    text: stripHtml(payload.html),
    attachments: payload.attachments,
  });

  if (result && typeof result === 'object' && 'ok' in result) {
    return result as SendHtmlEmailResult;
  }

  return {
    ok: true,
    provider: 'strapi-email',
  };
}
