import * as Sentry from '@sentry/react';
import { toast } from 'sonner';
import type z from 'zod';
import { API_ENDPOINT } from '../../config';
import {
  bumpCatalogCacheBustToken,
  getCatalogCacheBustToken,
  isCatalogEndpoint,
} from '../../utilities/catalogCache';

type BaseFetchOptions = {
  breadcrumb: Sentry.Breadcrumb & {
    message: string;
    category: string;
  };
  cacheBust?: boolean;
  sensitiveBody?: boolean;
  /**
   * Receives the parsed error code. If it returns true, the error is considered
   * handled and no further reporting is done. Only HTTP errors can be handled.
   */
  handleErrorCode?: (errCode: string) => boolean;
  /**
   * When the API returns a JSON `{ error: "<code>" }` body, map that code to a
   * return value instead of using default toasts / throws. Used e.g. for 404
   * profile vs session expiry (both may use USER_NOT_FOUND).
   */
  mapHttpError?: { [errorCode: string]: unknown };
};

const isJsonParseError = (err: unknown) =>
  err instanceof SyntaxError ||
  (typeof err === 'object' &&
    err !== null &&
    Object.hasOwn(err, 'name') &&
    (err as { name?: string }).name === 'SyntaxError');

const buildApiUrl = (endpointSuffix: string, cacheBust: boolean) => {
  const url = new URL(`${API_ENDPOINT}/api${endpointSuffix}`);
  if (isCatalogEndpoint(endpointSuffix)) {
    const token = cacheBust
      ? bumpCatalogCacheBustToken()
      : getCatalogCacheBustToken();
    if (token) url.searchParams.set('cacheBust', token);
  }
  return url.toString();
};

function parseWithWarning<T extends z.ZodSchema<unknown>>(
  schema: T,
  data: unknown,
  breadcrumb: Sentry.Breadcrumb & {
    message: string;
    category: string;
  },
): z.infer<T> | undefined {
  const res = schema.safeParse(data);
  if (res.success) return res.data;
  Sentry.addBreadcrumb({
    level: 'info',
    ...breadcrumb,
  });
  Sentry.captureException(res.error);
  toast.error(
    `The server returned a response we cannot understand while ${breadcrumb.message.toLowerCase()}. Please try refreshing the page and/or reopening in a new tab.`,
  );
  return undefined;
}

/**
 * Performs a POST request to the API. No schema provided means no response body
 * is expected. In this case, it returns a boolean indicating whether the
 * request was successful (200 status code).
 */

export async function fetchAPI(
  endpointSuffix: string,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  options: BaseFetchOptions & ({ body: {} } | { method: 'POST' }),
): Promise<boolean>;
/**
 * Performs a GET request to the API. Returns a non-null value containing the
 * response body (without validation) if the request was successful, or
 * undefined if an error occurred.
 */
export async function fetchAPI(
  endpointSuffix: string,
  options: BaseFetchOptions,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
): Promise<{} | undefined>;
/**
 * Performs either a GET or POST request to the API, depending on whether a body
 * is present. A response body is expected and will be parsed.
 * Returns the parsed response if successful, or undefined if an error occurred.
 */
export async function fetchAPI<T extends z.ZodSchema>(
  endpointSuffix: string,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  options: BaseFetchOptions & { body?: {}; schema: T },
): Promise<z.infer<T> | undefined>;
export async function fetchAPI(
  endpointSuffix: string,
  options: BaseFetchOptions & {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    body?: {};
    method?: 'POST' | 'GET';
    schema?: z.ZodType<unknown>;
  },
): Promise<unknown> {
  const {
    body,
    method,
    schema,
    breadcrumb,
    handleErrorCode,
    mapHttpError,
    cacheBust,
    sensitiveBody,
  } = options;
  const payload = JSON.stringify(body);
  const isCatalogRequest = isCatalogEndpoint(endpointSuffix);
  const shouldCacheBust = Boolean(cacheBust);
  const fetchInit: RequestInit = body
    ? {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: payload,
      }
    : {
        method: method ?? 'GET',
        credentials: 'include',
      };
  if (isCatalogRequest && shouldCacheBust) fetchInit.cache = 'no-store';
  const noResExpected = !schema && fetchInit.method === 'POST';
  try {
    const res = await fetch(
      buildApiUrl(endpointSuffix, shouldCacheBust),
      fetchInit,
    );
    if (!res.ok) {
      let errorCode = '';
      // First: try to parse out a structured error code
      try {
        const parsedError = ((await res.json()) as { error?: unknown } | null)
          ?.error;
        errorCode = typeof parsedError === 'string' ? parsedError : '';
      } catch {}
      // Fall back to status text
      errorCode ||= res.statusText;
      if (mapHttpError && errorCode && Object.hasOwn(mapHttpError, errorCode))
        return mapHttpError[errorCode];
      // Handle common errors uniformly
      switch (errorCode) {
        case 'USER_NOT_FOUND':
          toast.info('Login expired. Please log in again.');
          return noResExpected ? false : undefined;
        case 'INVALID_REQUEST':
          toast.error(
            'The server did not understand this request. Please refresh the page and try again.',
          );
          return noResExpected ? false : undefined;
        default:
          // Let the handler handle it first
          if (handleErrorCode?.(errorCode))
            return noResExpected ? false : undefined;
          throw new Error(errorCode);
      }
    }
    // If no res body is expected, return early
    if (noResExpected) return true;
    try {
      const rawData: unknown = await res.json();
      // Only parse if a schema is provided
      if (!schema) return rawData;
      return parseWithWarning(schema, rawData, breadcrumb);
    } catch (err) {
      if (isCatalogRequest && !shouldCacheBust && isJsonParseError(err)) {
        return await fetchAPI(endpointSuffix, {
          ...options,
          cacheBust: true,
        });
      }
      throw err;
    }
  } catch (err) {
    Sentry.addBreadcrumb({
      level: 'info',
      ...breadcrumb,
      message:
        body && !sensitiveBody
          ? `${breadcrumb.message} ${payload}`
          : breadcrumb.message,
    });
    Sentry.captureException(err);
    toast.error(
      `Failed while ${breadcrumb.message.toLowerCase()}: ${String(err)}`,
    );
    return noResExpected ? false : undefined;
  }
}
