import type { Core } from '@strapi/strapi';
import path from 'node:path';

const graphEmailProviderPath = require.resolve(path.join(process.cwd(), 'src/providers/graph-email'));

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
	upload: {
		config: {
			sizeLimit: env.int('UPLOAD_SIZE_LIMIT', 256 * 1024 * 1024),
		},
	},
	email: {
		config: {
			provider: graphEmailProviderPath,
			providerOptions: {
				tenantId: env('MICROSOFT_TENANT_ID'),
				clientId: env('MICROSOFT_CLIENT_ID'),
				clientSecret: env('MICROSOFT_CLIENT_SECRET'),
				host: env('SMTP_HOST', 'smtp.office365.com'),
				port: env.int('SMTP_PORT', 587),
				secure: env.bool('SMTP_SECURE', false),
			},
			settings: {
				defaultFrom: env('MICROSOFT_DEFAULT_FROM', env('SMTP_FROM')),
				defaultReplyTo: env('MICROSOFT_DEFAULT_REPLY_TO', env('MICROSOFT_DEFAULT_FROM', env('SMTP_FROM'))),
			},
		},
	},
});

export default config;
