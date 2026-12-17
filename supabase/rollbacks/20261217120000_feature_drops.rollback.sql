-- Rollback for 20261217120000_feature_drops.sql.
-- Removes the Feature Drop tables and every post and read mark in them.
-- Screenshots and videos stay in Vercel Blob under updates/ until deleted
-- there (Vercel dashboard, Storage, Blob, filter "updates/").
drop table if exists public.feature_drop_reads;
drop table if exists public.feature_drops;
