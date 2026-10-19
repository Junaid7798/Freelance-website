import 'server-only';
import { getPublicAuthConfig, type PublicAuthConfig } from '../auth/config';
import { HttpError } from './http';

export type DataBackend = 'sqlite' | 'supabase';

export function dataBackend(): DataBackend {
  const value = process.env.FLOUGHT_DATA_BACKEND || 'sqlite';
  if (value !== 'sqlite' && value !== 'supabase') throw new Error('Choose sqlite or supabase for FLOUGHT_DATA_BACKEND.');
  return value;
}

export function requireSupabaseConfig(): PublicAuthConfig {
  const config = getPublicAuthConfig();
  if (!config) throw new Error('Supabase is not configured.');
  return config;
}

export function supabaseSecret(): string {
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!key) throw new Error('Configure the server-only Supabase secret key.');
  return key;
}

export function siteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (!configured && dataBackend() === 'supabase') throw new Error('Configure NEXT_PUBLIC_SITE_URL before enabling accounts.');
  const parsed = new URL(configured || 'http://localhost:3000');
  if (parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) throw new Error('Configure a site origin without a path or credentials.');
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Configure an HTTP or HTTPS site origin.');
  if (process.env.NODE_ENV === 'production' && dataBackend() === 'supabase' && parsed.protocol !== 'https:') throw new Error('Production accounts require an HTTPS site origin.');
  return parsed.origin;
}

export function assertWritesEnabled(): void {
  if (process.env.FLOUGHT_WRITE_MAINTENANCE === 'true') throw new HttpError(503, 'Changes are temporarily paused for maintenance. Please retry shortly.');
}
