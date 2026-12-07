-- ==============================================================================
-- KAGGADU ADVENTURES — MIGRATION 004: BOOKING DETAILS & FITNESS REQUIREMENTS
-- Run safely in Supabase SQL Editor (idempotent; preserves all existing data).
-- ==============================================================================

ALTER TABLE public.adventures
  ADD COLUMN IF NOT EXISTS fitness_requirements TEXT;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS difficulty TEXT,
  ADD COLUMN IF NOT EXISTS duration TEXT,
  ADD COLUMN IF NOT EXISTS fitness_requirements TEXT,
  ADD COLUMN IF NOT EXISTS highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS itinerary JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS inclusions JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS exclusions JSONB NOT NULL DEFAULT '[]'::jsonb;
