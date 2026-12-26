-- ==============================================================================
-- KAGGADU ADVENTURES — BATCH-WISE SERIAL NUMBERS FOR REGISTRATIONS
-- Adds per-event batch_serial_number to registrations and volunteer_registrations
-- and backfills existing rows chronologically per event.
-- ==============================================================================

ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS batch_serial_number INTEGER;

ALTER TABLE public.volunteer_registrations
  ADD COLUMN IF NOT EXISTS batch_serial_number INTEGER;

WITH numbered_regs AS (
  SELECT
    id,
    ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY created_at ASC, id ASC) AS seq
  FROM public.registrations
)
UPDATE public.registrations r
SET batch_serial_number = n.seq
FROM numbered_regs n
WHERE r.id = n.id
  AND r.batch_serial_number IS NULL;

WITH numbered_vol_regs AS (
  SELECT
    id,
    ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY created_at ASC, id ASC) AS seq
  FROM public.volunteer_registrations
)
UPDATE public.volunteer_registrations vr
SET batch_serial_number = n.seq
FROM numbered_vol_regs n
WHERE vr.id = n.id
  AND vr.batch_serial_number IS NULL;

CREATE INDEX IF NOT EXISTS idx_registrations_event_batch_serial
  ON public.registrations (event_id, batch_serial_number);

CREATE INDEX IF NOT EXISTS idx_volunteer_registrations_event_batch_serial
  ON public.volunteer_registrations (event_id, batch_serial_number);
