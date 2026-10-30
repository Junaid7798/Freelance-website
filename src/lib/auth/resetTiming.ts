const RESET_REQUEST_FLOOR_MS = 400;

export async function padResetRequestDuration(startedMs: number): Promise<void> {
  const wait = RESET_REQUEST_FLOOR_MS - (Date.now() - startedMs);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
}

export async function padAuthRequestDuration(startedMs: number): Promise<void> {
  await padResetRequestDuration(startedMs);
}
