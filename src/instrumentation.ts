import type { Instrumentation } from 'next';
import { reportServerError } from './lib/server/errorReport';

// Next calls this for every uncaught server error (render, route handler, server action, proxy). The reporter logs one
// scrubbed line and, only when SENTRY_DSN is set, sends a minimal event. It resolves within about two seconds and never throws.
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  try { await reportServerError(error, request, context); } catch { /* never throw from the error hook */ }
};
