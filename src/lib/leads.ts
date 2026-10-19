'use client';

import { isRecord } from './handles';

export interface StoredLead { id: string; username: string; email: string; capturedAt: string }
export interface CaptureResult { success: boolean; error?: string }

export async function captureLead(username: string, email: string): Promise<CaptureResult> {
  try {
    const response = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, email }) });
    const data: unknown = await response.json();
    if (!response.ok || !isRecord(data) || data.success !== true) return { success: false, error: isRecord(data) && typeof data.error === 'string' ? data.error : 'Could not subscribe. Please retry.' };
    return { success: true };
  } catch { return { success: false, error: 'Could not connect. Your email has not been submitted; please retry.' }; }
}

export async function saveLead(username: string, email: string): Promise<boolean> {
  return (await captureLead(username, email)).success;
}

export async function getStoredLeads(username: string): Promise<StoredLead[]> {
  const response = await fetch('/api/leads?username=' + encodeURIComponent(username), { cache: 'no-store' });
  const data: unknown = await response.json();
  if (!response.ok || !isRecord(data) || !Array.isArray(data.leads)) throw new Error(isRecord(data) && typeof data.error === 'string' ? data.error : 'Could not load subscribers.');
  return data.leads.map((lead: unknown) => {
    if (!isRecord(lead) || !['id', 'username', 'email', 'capturedAt'].every((key) => typeof lead[key] === 'string')) throw new Error('The server returned an invalid subscriber.');
    return { id: String(lead.id), username: String(lead.username), email: String(lead.email), capturedAt: String(lead.capturedAt) };
  });
}

export function leadsCsv(leads: StoredLead[]): string {
  const escape = (value: string): string => '"' + (/^[=+\-@]/.test(value) ? "'" + value : value).replace(/"/g, '""') + '"';
  return [['Lead ID', 'Username', 'Subscriber Email', 'Timestamp (UTC)'], ...leads.map((lead) => [lead.id, lead.username, lead.email, lead.capturedAt])].map((row) => row.map(escape).join(',')).join('\r\n');
}

export async function exportLeadsToCsv(username: string): Promise<number> {
  const response = await fetch('/api/leads?username=' + encodeURIComponent(username) + '&export=1', { cache: 'no-store' });
  const data: unknown = await response.json();
  if (!response.ok || !isRecord(data) || !Array.isArray(data.leads)) throw new Error(isRecord(data) && typeof data.error === 'string' ? data.error : 'Could not export subscribers.');
  const leads = data.leads.map((lead: unknown) => {
    if (!isRecord(lead) || !['id', 'username', 'email', 'capturedAt'].every((key) => typeof lead[key] === 'string')) throw new Error('The server returned an invalid subscriber.');
    return { id: String(lead.id), username: String(lead.username), email: String(lead.email), capturedAt: String(lead.capturedAt) };
  });
  if (!leads.length) return 0;
  const url = URL.createObjectURL(new Blob([leadsCsv(leads)], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = username + '-newsletter-leads.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return leads.length;
}
