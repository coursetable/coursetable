import { createPublicKey, verify } from 'node:crypto';
import type express from 'express';
import z from 'zod';

import { TETHER_PUBLIC_KEY } from '../config.js';

const publicKey = TETHER_PUBLIC_KEY
  ? createPublicKey({
      key: Buffer.from(TETHER_PUBLIC_KEY, 'base64'),
      format: 'der',
      type: 'spki',
    })
  : null;

const ClaimsSchema = z.object({
  iss: z.literal('tether'),
  aud: z.literal('coursetable'),
  sub: z.string().regex(/^[a-z\d]{2,8}$/u),
  path: z.string(),
  exp: z.number(),
});

function readAssertion(token: string) {
  const [header, payload, signature] = token.split('.');
  if (!publicKey || !header || !payload || !signature) return null;
  const signed = verify(
    null,
    Buffer.from(`${header}.${payload}`),
    publicKey,
    Buffer.from(signature, 'base64url'),
  );
  if (!signed) return null;
  return ClaimsSchema.safeParse(
    JSON.parse(Buffer.from(payload, 'base64url').toString()),
  ).data;
}

export const authTether = (
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void => {
  if (!publicKey) {
    res.status(404).json({ error: 'NOT_FOUND' });
    return;
  }
  const token = /^Bearer (?<token>.+)$/u.exec(req.headers.authorization ?? '')
    ?.groups?.token;
  const claims = token ? readAssertion(token) : null;
  if (
    !claims ||
    claims.path !== req.originalUrl ||
    claims.exp < Date.now() / 1000
  ) {
    res.status(401).json({ error: 'INVALID_ASSERTION' });
    return;
  }
  res.locals.netId = claims.sub;
  next();
};
