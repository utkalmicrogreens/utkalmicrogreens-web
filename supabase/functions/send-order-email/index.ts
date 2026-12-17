import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import { processNotification, notificationSettings } from './worker.ts';

Deno.serve(async (req: Request) => {
  const settings = notificationSettings(req, name => Deno.env.get(name));
  if (settings instanceof Response) return settings;
  const { apiKey, from, staff } = settings;
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  try {
    const job = await db.rpc('claim_notification');
    if (job.error) throw job.error;
    if (!job.data) return new Response(null, { status: 204 });
    await processNotification(job.data, staff, async (id, to, subject, text) => {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'Idempotency-Key': id },
        body: JSON.stringify({ from, to: [to], subject, text }),
      });
      if (!response.ok) throw new Error('Delivery unavailable');
    }, async id => {
      const { error } = await db.rpc('finish_notification', { job_id: id });
      if (error) throw error;
    });
    return new Response(null, { status: 204 });
  } catch {
    return new Response('Notification pending', { status: 503 });
  }
});
