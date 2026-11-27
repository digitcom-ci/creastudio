-- ==============================================================================
-- BrandDA Studio — Schéma Supabase complet (PostgreSQL + RLS + Storage)
-- Exécutez ce script dans l'éditeur SQL de votre projet Supabase.
-- ==============================================================================

-- Extension UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. TABLE : companies_da
-- Stocke les profils de Direction Artistique verrouillés (JSONB) par entreprise.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.companies_da (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  sector TEXT NOT NULL DEFAULT 'Autre',
  da_profile JSONB NOT NULL,
  reference_poster_url TEXT NOT NULL,
  logo_url TEXT,
  is_public_preset BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_companies_da_user_id ON public.companies_da(user_id);

-- ------------------------------------------------------------------------------
-- 2. TABLE : generations
-- Historique des affiches statiques (PNG) et Stories Motion (MP4) générées.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  company_da_id UUID REFERENCES public.companies_da(id) ON DELETE SET NULL,
  prompt TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('9:16', '1:1')),
  copy_json JSONB NOT NULL,
  visual_prompt TEXT,
  visual_url TEXT NOT NULL,
  product_cutout_url TEXT,
  motion_bg_video_url TEXT,
  motion_plan_json JSONB,
  exported_png_url TEXT,
  exported_mp4_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_generations_user_id ON public.generations(user_id);
CREATE INDEX IF NOT EXISTS idx_generations_company_da_id ON public.generations(company_da_id);

-- ------------------------------------------------------------------------------
-- 3. TABLE : user_credits
-- Suivi des crédits de génération par utilisateur.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_credits (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  credits_remaining INTEGER NOT NULL DEFAULT 25 CHECK (credits_remaining >= 0),
  total_used INTEGER NOT NULL DEFAULT 0,
  plan TEXT NOT NULL DEFAULT 'starter',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fonction utilitaire pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_companies_da_updated_at ON public.companies_da;
CREATE TRIGGER trg_companies_da_updated_at
  BEFORE UPDATE ON public.companies_da
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_user_credits_updated_at ON public.user_credits;
CREATE TRIGGER trg_user_credits_updated_at
  BEFORE UPDATE ON public.user_credits
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Initialisation automatique des crédits à l'inscription d'un utilisateur
CREATE OR REPLACE FUNCTION public.handle_new_user_credits()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_credits (user_id, credits_remaining, total_used)
  VALUES (NEW.id, 25, 0)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created_credits ON auth.users;
CREATE TRIGGER on_auth_user_created_credits
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_credits();

-- Fonction RPC atomique pour décrémenter 1 crédit
CREATE OR REPLACE FUNCTION public.decrement_user_credit(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_remaining INTEGER;
BEGIN
  UPDATE public.user_credits
  SET
    credits_remaining = GREATEST(credits_remaining - 1, 0),
    total_used = total_used + 1,
    updated_at = NOW()
  WHERE user_id = p_user_id AND credits_remaining > 0
  RETURNING credits_remaining INTO v_remaining;

  RETURN COALESCE(v_remaining, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ------------------------------------------------------------------------------
-- 4. POLITIQUES RLS (Row Level Security)
-- ------------------------------------------------------------------------------
ALTER TABLE public.companies_da ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_credits ENABLE ROW LEVEL SECURITY;

-- Politiques companies_da
CREATE POLICY "Lire ses propres DA et les presets publics"
  ON public.companies_da FOR SELECT
  USING (auth.uid() = user_id OR is_public_preset = TRUE);

CREATE POLICY "Créer ses propres DA"
  ON public.companies_da FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Modifier ses propres DA"
  ON public.companies_da FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Supprimer ses propres DA"
  ON public.companies_da FOR DELETE
  USING (auth.uid() = user_id);

-- Politiques generations
CREATE POLICY "Lire son propre historique de générations"
  ON public.generations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Créer une génération pour soi"
  ON public.generations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Supprimer ses propres générations"
  ON public.generations FOR DELETE
  USING (auth.uid() = user_id);

-- Politiques user_credits
CREATE POLICY "Lire son solde de crédits"
  ON public.user_credits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Mettre à jour son solde de crédits"
  ON public.user_credits FOR UPDATE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKETS
-- Buckets : reference-posters, logos, generated-outputs
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('reference-posters', 'reference-posters', TRUE),
  ('logos', 'logos', TRUE),
  ('generated-outputs', 'generated-outputs', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Politiques de lecture publique et d'écriture authentifiée sur les buckets
CREATE POLICY "Lecture publique des assets BrandDA"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('reference-posters', 'logos', 'generated-outputs'));

CREATE POLICY "Upload authentifié dans les buckets BrandDA"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('reference-posters', 'logos', 'generated-outputs')
    AND (auth.role() = 'authenticated' OR auth.role() = 'service_role')
  );

CREATE POLICY "Suppression de ses propres fichiers"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('reference-posters', 'logos', 'generated-outputs')
    AND (auth.uid() = owner OR auth.role() = 'service_role')
  );
