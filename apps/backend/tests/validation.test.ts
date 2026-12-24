// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { describe, expect, it } from 'bun:test';
import { validateInterest } from '../src/validation';

describe('validateInterest', () => {
  it('accepts a valid payload', () => {
    const payload = {
      name: 'Jane Doe',
      organization: 'Circular Labs',
      role: 'Ops Lead',
      country: 'DE',
      city: 'Munich',
      website: 'https://example.com',
      email: 'jane@example.com',
      message: 'Interested in pilots.',
      shareEmail: true,
      consentPublic: true,
    };

    const result = validateInterest(payload);
    expect(result.ok).toBe(true);
  });

  it('is private when no public listing is requested', () => {
    const result = validateInterest({ name: 'Jane Doe' });
    expect(result.ok && result.data.consentPublic).toBe(false);
    expect(result.ok).toBe(true);
  });

  it('accepts only http and https websites', () => {
    for (const website of ['http://example.com', 'https://example.com/a?b=c']) {
      expect(validateInterest({ name: 'Jane Doe', website }).ok).toBe(true);
    }
    for (const website of ['javascript:alert(1)', 'data:text/html,x', 'ftp://example.com']) {
      expect(validateInterest({ name: 'Jane Doe', website }).ok).toBe(false);
    }
  });

  it('rejects honeypot', () => {
    const result = validateInterest({ name: 'Jane Doe', consentPublic: true, honey: 'bot' });
    expect(result.ok).toBe(false);
  });

  it('treats empty optional strings as omitted', () => {
    const result = validateInterest({
      name: 'Jane Doe',
      consentPublic: true,
      organization: '',
      role: '  ',
      country: '',
      city: '',
      website: '',
      email: '',
      message: '',
      honey: '',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.organization).toBeUndefined();
      expect(result.data.website).toBeUndefined();
      expect(result.data.email).toBeUndefined();
      expect(result.data).not.toHaveProperty('honey');
    }
  });
});
