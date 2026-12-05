// Liveness probe for Docker / the load balancer (cheap: no auth, no backend call)
export const dynamic = 'force-dynamic';

export function GET(): Response {
  return new Response('ok', { status: 200, headers: { 'Cache-Control': 'no-store' } });
}
