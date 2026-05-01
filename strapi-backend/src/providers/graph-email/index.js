const { ConfidentialClientApplication } = require('@azure/msal-node');

function extractEmailAddress(value) {
  if (!value) return '';

  const match = String(value).match(/<([^>]+)>/);
  return (match?.[1] || String(value)).trim();
}

function normalizeRecipients(value) {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value
      .flatMap((item) => String(item || '').split(','))
      .map((item) => extractEmailAddress(item))
      .filter(Boolean)
      .map((address) => ({ emailAddress: { address } }));
  }

  return String(value)
    .split(',')
    .map((item) => extractEmailAddress(item))
    .filter(Boolean)
    .map((address) => ({ emailAddress: { address } }));
}

function normalizeAttachments(value) {
  if (!Array.isArray(value) || value.length === 0) return undefined;

  return value
    .filter((attachment) => attachment?.filename && attachment?.content)
    .map((attachment) => ({
      '@odata.type': '#microsoft.graph.fileAttachment',
      filename: attachment.filename,
      name: attachment.filename,
      contentType: attachment.contentType || 'application/octet-stream',
      contentBytes: Buffer.isBuffer(attachment.content)
        ? attachment.content.toString('base64')
        : Buffer.from(attachment.content).toString('base64'),
    }));
}

function parseBoolean(value, defaultValue = false) {
  if (typeof value === 'boolean') return value;
  if (typeof value !== 'string') return defaultValue;

  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

function assertRequired(name, value) {
  if (!value) {
    throw new Error(`${name} is not configured`);
  }
}

function buildGraphError(status, bodyText) {
  const error = new Error(`Graph sendMail failed: ${status}${bodyText ? ` ${bodyText}` : ''}`);
  error.status = status;
  error.responseBody = bodyText;
  error.provider = 'microsoft-graph';
  return error;
}

module.exports = {
  init: (providerOptions = {}, settings = {}) => {
    const tenantId = providerOptions.tenantId;
    const clientId = providerOptions.clientId;
    const clientSecret = providerOptions.clientSecret;
    const saveToSentItems = parseBoolean(providerOptions.saveToSentItems, true);

    const msalClient = new ConfidentialClientApplication({
      auth: {
        clientId,
        authority: `https://login.microsoftonline.com/${tenantId}`,
        clientSecret,
      },
    });

    return {
      send: async (options) => {
        const sender = extractEmailAddress(options.from || settings.defaultFrom);

        assertRequired('MICROSOFT_TENANT_ID', tenantId);
        assertRequired('MICROSOFT_CLIENT_ID', clientId);
        assertRequired('MICROSOFT_CLIENT_SECRET', clientSecret);
        assertRequired('MICROSOFT_DEFAULT_FROM', sender);

        const tokenResponse = await msalClient.acquireTokenByClientCredential({
          scopes: ['https://graph.microsoft.com/.default'],
        });

        if (!tokenResponse?.accessToken) {
          throw new Error('Failed to acquire Microsoft Graph access token');
        }

        const toRecipients = normalizeRecipients(options.to);
        if (toRecipients.length === 0) {
          throw new Error('At least one recipient is required');
        }

        const message = {
          subject: options.subject,
          body: {
            contentType: options.html ? 'HTML' : 'Text',
            content: options.html || options.text || '',
          },
          toRecipients,
          ccRecipients: normalizeRecipients(options.cc),
          bccRecipients: normalizeRecipients(options.bcc),
        };

        const replyToRecipients = normalizeRecipients(options.replyTo || settings.defaultReplyTo);
        if (replyToRecipients.length > 0) {
          message.replyTo = replyToRecipients;
        }

        const attachments = normalizeAttachments(options.attachments);
        if (attachments?.length) {
          message.attachments = attachments;
        }

        const fromAddress = extractEmailAddress(options.from);
        if (fromAddress && fromAddress !== sender) {
          message.from = { emailAddress: { address: fromAddress } };
        }

        try {
          const response = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${tokenResponse.accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              message,
              saveToSentItems,
            }),
          });

          if (response.status !== 202) {
            const errorText = await response.text();
            throw buildGraphError(response.status, errorText);
          }

          return {
            ok: true,
            provider: 'microsoft-graph',
            status: response.status,
            sender,
            recipientCount: toRecipients.length,
          };
        } catch (error) {
          if (error instanceof Error && error.provider === 'microsoft-graph') {
            throw error;
          }

          const wrappedError = new Error(`Microsoft Graph send failed: ${error instanceof Error ? error.message : String(error)}`);
          wrappedError.provider = 'microsoft-graph';
          throw wrappedError;
        }
      },
    };
  },
};