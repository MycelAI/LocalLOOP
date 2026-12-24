// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import type { FastifyInstance } from 'fastify';
import { INTEREST_RETENTION_MONTHS } from '../db/interest';
import { setNoStore } from '../httpCache';

const privacyPayload = {
  scope: 'Lab demo only',
  dataMinimization: [
    'Protocol payloads must avoid personal data (names, emails, phone numbers).',
    'Only organization identifiers and city names are permitted in demo payloads.',
    'Interest submissions are optional, and private unless the submitter asks for a public listing.',
  ],
  retention: `Interest submissions are deleted after ${INTEREST_RETENTION_MONTHS} months, or earlier on request; copies in backups expire within a further 16 days. Other lab demo records are kept only for validation. The evidence log is append-only and holds record identifiers, event types, timestamps and hashes, not payloads.`,
  notice: 'https://loop.urbnia.com/privacy/',
  contact: 'dev@mycel-ai.de',
};

export async function registerPrivacyRoutes(app: FastifyInstance) {
  app.get('/api/privacy', {
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            scope: { type: 'string' },
            dataMinimization: { type: 'array', items: { type: 'string' } },
            retention: { type: 'string' },
            notice: { type: 'string' },
            contact: { type: 'string' },
          },
        },
      },
    },
  }, async (_request, reply) => {
    setNoStore(reply);
    return privacyPayload;
  });
}

