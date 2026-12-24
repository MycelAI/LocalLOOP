-- SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
-- SPDX-License-Identifier: MIT

-- Search ran on interests_search, a second copy of every listed entry that was
-- rebuilt on each submission and kept a deleted or unlisted entry until the
-- next one. A generated column is always current and has no second copy.
-- Images older than this migration read the dropped view: a rollback past it
-- has to recreate the view from 004b_interest_demo.sql first.
ALTER TABLE interests
  ADD COLUMN IF NOT EXISTS search_document tsvector
  GENERATED ALWAYS AS (
    to_tsvector('simple'::regconfig,
      coalesce(name, '') || ' ' || coalesce(organization, '') || ' ' ||
      coalesce(role, '') || ' ' || coalesce(country, '') || ' ' ||
      coalesce(city, '') || ' ' || coalesce(website, '') || ' ' ||
      coalesce(message, ''))
  ) STORED;

CREATE INDEX IF NOT EXISTS interests_search_document_gin ON interests USING GIN (search_document);

DROP MATERIALIZED VIEW IF EXISTS interests_search;
