import { notFound } from 'next/navigation';

// Rewrite target for src/proxy.ts. It reads no request data, so notFound() runs while the route is
// prerendered and the response is a real HTTP 404 rendered with the profile not-found UI.
export default function UnpublishedProfile(): never {
  notFound();
}
