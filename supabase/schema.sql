-- Run this once in your Supabase Dashboard -> SQL Editor

create table if not exists public.triage_emails (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.sales_leads (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.app_connections (
  id text primary key default 'default',
  data jsonb not null,
  secrets jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
