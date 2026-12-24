// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { CoreDpError } from './errors';

/**
 * Opaque cursor helpers shared by search and evidence listing. Format matches
 * profiles/core-dp/schemas/search-contract.schema.json's `cur_[A-Za-z0-9_-]{16,1024}`
 * pattern: a `cur_` prefix over base64url JSON, which is exactly Node's base64url
 * alphabet, so no further escaping is needed.
 */
export function encodeCursor(parts: Record<string, string | number>): string {
  // The contract requires at least 16 characters after the prefix. Every
  // cursor this service emits today is far longer, but pad defensively so a
  // small payload can never produce a cursor the request schema rejects. The
  // padding is trailing whitespace on the JSON side, which JSON.parse ignores.
  let json = JSON.stringify(parts);
  let encoded = Buffer.from(json, 'utf8').toString('base64url');
  while (encoded.length < 16) {
    json += ' ';
    encoded = Buffer.from(json, 'utf8').toString('base64url');
  }
  return `cur_${encoded}`;
}

export function decodeCursor<T = Record<string, string | number>>(cursor: string): T {
  // A malformed cursor is a client input error, not a server fault: throw a
  // CoreDpError directly so it maps to invalid_request/400 (non-retryable)
  // instead of falling through to the generic internal_error/500 wrapper,
  // which would also leak the raw engine error message to the client.
  if (!cursor.startsWith('cur_')) {
    throw new CoreDpError('invalid_request', 'Invalid cursor: missing cur_ prefix');
  }
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(cursor.slice('cur_'.length), 'base64url').toString('utf8'));
  } catch {
    payload = undefined;
  }
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new CoreDpError('invalid_request', 'Invalid cursor: malformed cursor payload');
  }
  return payload as T;
}

/** Escape a literal prefix for use in a LIKE pattern with ESCAPE '\'. */
export function escapeLikePrefix(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}
