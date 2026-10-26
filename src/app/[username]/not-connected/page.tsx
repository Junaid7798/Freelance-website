import { notFound } from 'next/navigation';

// Rewrite target for src/proxy.ts when a custom domain has no connected page. It reads no request data, so
// notFound() runs while the route is prerendered and the response is a real HTTP 404 (see ./not-found.tsx).
export default function NotConnected(): never {
  notFound();
}
