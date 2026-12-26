-- =============================================================================
-- Rental OS — 5 Production Features Migration (Idempotent)
-- Run once in your Supabase SQL Editor.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. UNIQUE TENANT CODE (profiles.tenant_code + SECURITY DEFINER RPC)
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS tenant_code TEXT;

CREATE OR REPLACE FUNCTION public.generate_tenant_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chars CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  part1 TEXT := '';
  part2 TEXT := '';
  raw_bytes BYTEA := gen_random_bytes(8);
  i INT;
  candidate TEXT;
BEGIN
  LOOP
    part1 := '';
    part2 := '';
    raw_bytes := gen_random_bytes(8);
    FOR i IN 0..3 LOOP
      part1 := part1 || substr(chars, (get_byte(raw_bytes, i) % length(chars)) + 1, 1);
      part2 := part2 || substr(chars, (get_byte(raw_bytes, i + 4) % length(chars)) + 1, 1);
    END LOOP;
    candidate := 'TNT-' || part1 || '-' || part2;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE tenant_code = candidate);
  END LOOP;
  RETURN candidate;
END;
$$;

-- Backfill existing tenant profiles
UPDATE public.profiles
SET tenant_code = public.generate_tenant_code()
WHERE role = 'tenant' AND tenant_code IS NULL;

-- Unique partial index on tenant_code
CREATE UNIQUE INDEX IF NOT EXISTS profiles_tenant_code_unique_idx
  ON public.profiles (tenant_code)
  WHERE tenant_code IS NOT NULL;

-- Trigger to auto-assign tenant_code on new tenant profile creation
CREATE OR REPLACE FUNCTION public.assign_tenant_code_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.role = 'tenant' AND (NEW.tenant_code IS NULL OR btrim(NEW.tenant_code) = '') THEN
    NEW.tenant_code := public.generate_tenant_code();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_tenant_code ON public.profiles;
CREATE TRIGGER trg_assign_tenant_code
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_tenant_code_trigger();

-- Secure RPC so landlords cannot query/enumerate all tenant codes
CREATE OR REPLACE FUNCTION public.link_tenant_by_code(
  p_unit_id UUID,
  p_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_unit RECORD;
  v_tenant RECORD;
  v_clean_code TEXT := upper(btrim(COALESCE(p_code, '')));
  v_due_date DATE := (CURRENT_DATE + INTERVAL '5 days')::DATE;
BEGIN
  IF v_caller IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Authentication required.');
  END IF;

  IF v_clean_code = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please enter a tenant code.');
  END IF;

  SELECT id, landlord_id, tenant_id, rent
  INTO v_unit
  FROM public.units
  WHERE id = p_unit_id AND landlord_id = v_caller;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Unit not found or access denied.');
  END IF;

  IF v_unit.tenant_id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This unit already has an assigned tenant.');
  END IF;

  SELECT id, name, email, role
  INTO v_tenant
  FROM public.profiles
  WHERE tenant_code = v_clean_code AND role = 'tenant';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid tenant code. Please double-check and try again.');
  END IF;

  IF EXISTS (SELECT 1 FROM public.units WHERE tenant_id = v_tenant.id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This tenant is already assigned to another unit.');
  END IF;

  UPDATE public.units
  SET tenant_id = v_tenant.id
  WHERE id = v_unit.id;

  INSERT INTO public.payments (unit_id, tenant_id, amount, due_date)
  VALUES (v_unit.id, v_tenant.id, v_unit.rent, v_due_date);

  RETURN jsonb_build_object(
    'ok', true,
    'tenant_id', v_tenant.id,
    'tenant_name', v_tenant.name
  );
END;
$$;

REVOKE ALL ON FUNCTION public.link_tenant_by_code(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.link_tenant_by_code(UUID, TEXT) TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. LEASE & DOCUMENTS VAULT (documents table + private rental-documents bucket)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  landlord_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Lease', 'ID Proof', 'Rules', 'Inspection', 'Other')),
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS documents_unit_id_idx ON public.documents(unit_id, created_at DESC);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Unit members can view documents" ON public.documents;
CREATE POLICY "Unit members can view documents"
  ON public.documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.units u
      WHERE u.id = documents.unit_id
        AND (u.landlord_id = auth.uid() OR u.tenant_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Unit members can upload documents" ON public.documents;
CREATE POLICY "Unit members can upload documents"
  ON public.documents FOR INSERT
  WITH CHECK (
    uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.units u
      WHERE u.id = documents.unit_id
        AND (u.landlord_id = auth.uid() OR u.tenant_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Landlord or uploader can delete documents" ON public.documents;
CREATE POLICY "Landlord or uploader can delete documents"
  ON public.documents FOR DELETE
  USING (
    uploaded_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.units u
      WHERE u.id = documents.unit_id AND u.landlord_id = auth.uid()
    )
  );

-- Private Storage bucket: rental-documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('rental-documents', 'rental-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: path format "<unit_id>/<timestamp>-<filename>"
DROP POLICY IF EXISTS "Unit members read rental-documents" ON storage.objects;
CREATE POLICY "Unit members read rental-documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'rental-documents'
    AND EXISTS (
      SELECT 1 FROM public.units u
      WHERE u.id::text = (storage.foldername(name))[1]
        AND (u.landlord_id = auth.uid() OR u.tenant_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Unit members upload rental-documents" ON storage.objects;
CREATE POLICY "Unit members upload rental-documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'rental-documents'
    AND EXISTS (
      SELECT 1 FROM public.units u
      WHERE u.id::text = (storage.foldername(name))[1]
        AND (u.landlord_id = auth.uid() OR u.tenant_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Landlord or owner deletes rental-documents" ON storage.objects;
CREATE POLICY "Landlord or owner deletes rental-documents"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'rental-documents'
    AND (
      owner = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.units u
        WHERE u.id::text = (storage.foldername(name))[1]
          AND u.landlord_id = auth.uid()
      )
    )
  );

-- -----------------------------------------------------------------------------
-- 3. LANDLORD NOTICES & PROOF OF DELIVERY
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.units(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Rule Update', 'Maintenance', 'Policy', 'General')),
  is_important BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notices_landlord_idx ON public.notices(landlord_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notices_unit_idx ON public.notices(unit_id);

CREATE TABLE IF NOT EXISTS public.notice_acknowledgements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id UUID NOT NULL REFERENCES public.notices(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  acknowledged_at TIMESTAMPTZ,
  UNIQUE (notice_id, tenant_id)
);

CREATE INDEX IF NOT EXISTS notice_ack_tenant_idx ON public.notice_acknowledgements(tenant_id);

ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notice_acknowledgements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Landlords manage own notices" ON public.notices;
CREATE POLICY "Landlords manage own notices"
  ON public.notices FOR ALL
  USING (landlord_id = auth.uid())
  WITH CHECK (landlord_id = auth.uid());

DROP POLICY IF EXISTS "Tenants view applicable notices" ON public.notices;
CREATE POLICY "Tenants view applicable notices"
  ON public.notices FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.units u
      WHERE u.tenant_id = auth.uid()
        AND u.landlord_id = notices.landlord_id
        AND (notices.unit_id IS NULL OR notices.unit_id = u.id)
    )
  );

DROP POLICY IF EXISTS "Landlords view acknowledgements for own notices" ON public.notice_acknowledgements;
CREATE POLICY "Landlords view acknowledgements for own notices"
  ON public.notice_acknowledgements FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.notices n
      WHERE n.id = notice_acknowledgements.notice_id
        AND n.landlord_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Tenants view own acknowledgements" ON public.notice_acknowledgements;
CREATE POLICY "Tenants view own acknowledgements"
  ON public.notice_acknowledgements FOR SELECT
  USING (tenant_id = auth.uid());

DROP POLICY IF EXISTS "Tenants insert own acknowledgements" ON public.notice_acknowledgements;
CREATE POLICY "Tenants insert own acknowledgements"
  ON public.notice_acknowledgements FOR INSERT
  WITH CHECK (
    tenant_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.notices n
      JOIN public.units u ON u.landlord_id = n.landlord_id
      WHERE n.id = notice_acknowledgements.notice_id
        AND u.tenant_id = auth.uid()
        AND (n.unit_id IS NULL OR n.unit_id = u.id)
    )
  );

DROP POLICY IF EXISTS "Tenants can set acknowledged_at once" ON public.notice_acknowledgements;
CREATE POLICY "Tenants can set acknowledged_at once"
  ON public.notice_acknowledgements FOR UPDATE
  USING (tenant_id = auth.uid() AND acknowledged_at IS NULL)
  WITH CHECK (tenant_id = auth.uid() AND acknowledged_at IS NOT NULL);

-- -----------------------------------------------------------------------------
-- 4. DIRECT IN-APP MESSAGING + REALTIME
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(btrim(content)) > 0),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_unit_created_idx ON public.messages(unit_id, created_at ASC);
CREATE INDEX IF NOT EXISTS messages_receiver_unread_idx ON public.messages(receiver_id) WHERE read_at IS NULL;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Unit participants read messages" ON public.messages;
CREATE POLICY "Unit participants read messages"
  ON public.messages FOR SELECT
  USING (sender_id = auth.uid() OR receiver_id = auth.uid());

DROP POLICY IF EXISTS "Unit participants send messages" ON public.messages;
CREATE POLICY "Unit participants send messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.units u
      WHERE u.id = messages.unit_id
        AND (
          (u.landlord_id = auth.uid() AND u.tenant_id = messages.receiver_id)
          OR
          (u.tenant_id = auth.uid() AND u.landlord_id = messages.receiver_id)
        )
    )
  );

DROP POLICY IF EXISTS "Receiver marks messages read" ON public.messages;
CREATE POLICY "Receiver marks messages read"
  ON public.messages FOR UPDATE
  USING (receiver_id = auth.uid())
  WITH CHECK (receiver_id = auth.uid());

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;
