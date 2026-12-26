-- Run once in Supabase -> SQL Editor.
-- Supabase gives one database ("postgres"), so each microservice gets its own schema instead.
-- Tables are created by Hibernate (ddl-auto: update) on first start, via currentSchema=<schema> in DB_URL.
CREATE SCHEMA IF NOT EXISTS authdb;
CREATE SCHEMA IF NOT EXISTS appsdb;
CREATE SCHEMA IF NOT EXISTS prepdb;
