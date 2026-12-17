type Job = {
  id: string;
  kind: 'orders' | 'inquiries';
  audience: 'buyer' | 'staff';
  record: { reference: string; total?: number; email?: string; type?: string } | null;
};

export async function processNotification(job: Job, staffEmail: string,
  send: (id: string, to: string, subject: string, text: string) => Promise<void>,
  finish: (id: string) => Promise<void>) {
  if (!job.record) throw new Error('Saved record unavailable');
  const buyer = job.audience === 'buyer';
  const to = buyer ? job.record.email : staffEmail;
  if (!to || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to)) throw new Error('Invalid recipient');
  const { reference, total } = job.record;
  const inquiry = job.kind === 'inquiries';
  const subject = inquiry ? 'New Utkal Greens inquiry' : 'Utkal Greens order received';
  const text = inquiry
    ? `A new inquiry is available in the farm desk. Reference ${reference}.`
    : `Order ${reference} has been received. ₹${total} is due on delivery.`;
  await send(job.id, to, subject, text);
  await finish(job.id);
}

export function notificationSettings(req: Request, env: (name: string) => string | undefined) {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  const secret = env('NOTIFICATION_WORKER_SECRET');
  if (!secret || req.headers.get('x-worker-secret') !== secret) return new Response(null, { status: 403 });
  const apiKey = env('RESEND_API_KEY');
  const from = env('RESEND_FROM_EMAIL');
  const staff = env('OWNER_ALERT_EMAIL');
  if (!apiKey || !from || !staff) return new Response('Sender unavailable', { status: 503 });
  return { apiKey, from, staff };
}
