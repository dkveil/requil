import type { IncomingMessage } from 'node:http';

export type GuardRejection = { status: 403 | 415; error: string };

const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH']);
const JSON_MEDIA_TYPE = 'application/json';
const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

const hostnameOf = (host: string) => {
  try {
    return new URL(`http://${host}`).hostname;
  } catch (error) {
    return '';
  }
};

const originHost = (origin: string) => {
  try {
    return new URL(origin).host;
  } catch (error) {
    return '';
  }
};

const mediaTypeOf = (contentType: string | undefined) => (contentType ?? '').split(';')[0]?.trim().toLowerCase() ?? '';

export const guardApiRequest = (request: IncomingMessage): GuardRejection | null => {
  const host = request.headers.host ?? '';
  if (!LOOPBACK_HOSTNAMES.has(hostnameOf(host))) return { status: 403, error: `server address "${host}" is not allowed` };
  const { origin } = request.headers;
  if (origin && originHost(origin) !== host) return { status: 403, error: `request from a foreign site "${origin}"` };
  const method = request.method ?? 'GET';
  if (METHODS_WITH_BODY.has(method) && mediaTypeOf(request.headers['content-type']) !== JSON_MEDIA_TYPE) {
    return { status: 415, error: `Content-Type required: ${JSON_MEDIA_TYPE}` };
  }
  return null;
};
