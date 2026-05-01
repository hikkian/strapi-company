import { Agent, Dispatcher } from 'undici';

const truthyValues = new Set(['1', 'true', 'yes', 'on']);

export function isTruthyEnv(value: string | undefined): boolean {
  return truthyValues.has(String(value || '').toLowerCase());
}

export function shouldAllowInsecureOutboundTls(): boolean {
  return isTruthyEnv(process.env.ALLOW_INSECURE_OUTBOUND_TLS);
}

export function getOutboundDispatcher(): Dispatcher | undefined {
  if (!shouldAllowInsecureOutboundTls()) {
    return undefined;
  }

  return new Agent({ connect: { rejectUnauthorized: false } });
}