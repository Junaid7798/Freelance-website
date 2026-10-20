export type CloudflareConfig = { token: string; zoneId: string; target: string };

export function cloudflareConfig(): CloudflareConfig | null {
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const zoneId = process.env.CLOUDFLARE_ZONE_ID?.trim();
  if (!token || !zoneId) return null;
  const target = process.env.CLOUDFLARE_CUSTOM_HOSTNAME_TARGET?.trim() || 'customers.flought.com';
  return { token, zoneId, target };
}

export function cloudflareEnabled(): boolean {
  return cloudflareConfig() !== null;
}
