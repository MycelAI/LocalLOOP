// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import AjvCompiler from '@fastify/ajv-compiler';
import type { FastifyInstance, FastifySchemaCompiler } from 'fastify';

type Compiler = FastifySchemaCompiler<unknown>;

/**
 * Validate request bodies in this plugin context as sent.
 *
 * Fastify's default validator coerces types and strips undeclared keys, so an
 * invalid document (`quantity.value: null`) would be altered, stored and hashed
 * into the evidence log as if it were valid, and a misspelled search filter
 * would be ignored. Query strings, params and headers keep the default
 * behaviour, because they always arrive as strings.
 *
 * Call it after the context's schemas are registered.
 */
export function useStrictBodyValidation(app: FastifyInstance) {
  const factory = AjvCompiler();
  const schemas = app.getSchemas() as Parameters<typeof factory>[0];
  const body = factory(schemas, { customOptions: { coerceTypes: false, removeAdditional: false } }) as unknown as Compiler;
  const other = factory(schemas, { customOptions: {} }) as unknown as Compiler;
  app.setValidatorCompiler<unknown>((definition) => (definition.httpPart === 'body' ? body : other)(definition));
}
