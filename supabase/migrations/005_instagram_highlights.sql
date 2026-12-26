-- ==============================================================================
-- KAGGADU ADVENTURES — MIGRATION 005: PER-TREK / EVENT INSTAGRAM HIGHLIGHTS URL
-- Run safely in Supabase SQL Editor (idempotent; preserves all existing data).
-- ==============================================================================

ALTER TABLE public.adventures
  ADD COLUMN IF NOT EXISTS instagram_highlights_url TEXT;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS instagram_highlights_url TEXT;
