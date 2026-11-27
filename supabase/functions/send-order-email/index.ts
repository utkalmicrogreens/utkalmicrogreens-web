// Supabase Edge Function: send-order-email
// Runtime: Deno (deployed via `supabase functions deploy send-order-email`)
// Required Secrets (set in Supabase Dashboard → Edge Functions → Secrets):
//   RESEND_API_KEY     = re_...
//   RESEND_FROM_EMAIL  = Utkal Greens <orders@utkalgreens.in> (or Utkal Greens <onboarding@resend.dev> for testing)
//   OWNER_ALERT_EMAIL  = your-owner-email@gmail.com

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatINR(amount: number): string {
  return `₹${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;
}

interface OrderItemInput {
  productName: string;
  packSize: string;
  quantity: number;
  unitPriceINR: number;
}

interface OrderEmailBody {
  kind: 'order';
  orderId: string;
  orderType: 'solo' | 'bulk';
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  businessName?: string;
  gstin?: string;
  city: string;
  state: string;
  pinCode: string;
  schedule?: string;
  totalINR: number;
  items: OrderItemInput[];
}

interface InquiryEmailBody {
  kind: 'inquiry';
  inquiryType: string;
  name: string;
  businessName?: string;
  phone: string;
  stateName?: string;
  weeklyVolume?: string;
  message?: string;
}

type EmailRequestBody = OrderEmailBody | InquiryEmailBody;

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  to: string[];
  subject: string;
  html: string;
}) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: params.to,
      subject: params.subject,
      html: params.html,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Resend API error (${res.status}): ${errText}`);
  }
  return await res.json();
}

function buildOrderHtml(body: OrderEmailBody): string {
  const rowsHtml = (body.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e5e0d5;font-size:14px;color:#1a1f1c;">
          <strong>${escapeHtml(item.productName)}</strong><br/>
          <span style="font-size:12px;color:#535d56;">${escapeHtml(item.quantity)} × ${escapeHtml(item.packSize)}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #e5e0d5;text-align:right;font-size:14px;font-weight:600;color:#1a1f1c;">
          ${formatINR(item.unitPriceINR * item.quantity)}
        </td>
      </tr>`
    )
    .join('');

  const isBulk = body.orderType === 'bulk';
  const recipient = isBulk && body.businessName ? body.businessName : body.customerName;

  return `
  <div style="background:#fbf9f4;padding:28px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1a1f1c;">
    <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e5e0d5;border-radius:16px;overflow:hidden;">
      <div style="background:#1b4332;padding:22px 24px;color:#ffffff;">
        <p style="margin:0;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#ebf2ec;">
          Utkal Greens · Bhubaneswar Farm Cold-Chain
        </p>
        <h1 style="margin:6px 0 0;font-size:22px;line-height:1.25;">
          ${isBulk ? 'Commercial Bulk Order Confirmed' : 'Harvest Order Confirmed'}
        </h1>
      </div>

      <div style="padding:24px;">
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#535d56;">
          Hi <strong style="color:#1a1f1c;">${escapeHtml(recipient)}</strong>, your order
          <strong style="color:#1b4332;">${escapeHtml(body.orderId)}</strong> is queued for our
          next <strong>5:00 AM IST dry-cut harvest</strong> and will dispatch chilled at 2°C–4°C.
        </p>

        <div style="background:#fbf9f4;border:1px solid #e5e0d5;border-radius:10px;padding:14px 16px;margin-bottom:18px;font-size:13px;line-height:1.6;">
          <div><strong>Delivery Address:</strong> ${escapeHtml(body.city)}, ${escapeHtml(body.state)} — ${escapeHtml(body.pinCode)}</div>
          <div><strong>Phone:</strong> ${escapeHtml(body.customerPhone)}</div>
          ${body.gstin ? `<div><strong>GSTIN:</strong> ${escapeHtml(body.gstin)} (0% GST Agricultural Produce)</div>` : '<div><strong>Tax Invoice:</strong> 0% GST Tax-Exempt Agricultural Produce</div>'}
          ${body.schedule ? `<div><strong>Schedule:</strong> ${escapeHtml(body.schedule)}</div>` : ''}
        </div>

        <table style="width:100%;border-collapse:collapse;">
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div style="margin-top:16px;padding-top:12px;display:flex;justify-content:space-between;font-size:16px;font-weight:700;color:#1a1f1c;">
          <span>Total Payable (0% GST)</span>
          <span style="float:right;color:#b83b1a;">${formatINR(body.totalINR)}</span>
        </div>

        <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e5e0d5;font-size:12px;color:#535d56;line-height:1.5;">
          Keep punnets dry at 2°C–4°C on your middle fridge shelf for 6–10 days of crispness.
          Need help? Reply on WhatsApp or email desk@utkalgreens.in.
        </p>
      </div>
    </div>
  </div>`;
}

function buildInquiryHtml(body: InquiryEmailBody): string {
  const digits = String(body.phone || '').replace(/\D/g, '');
  const waHref = digits ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}` : '';

  return `
  <div style="background:#fbf9f4;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1a1f1c;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e0d5;border-radius:14px;padding:24px;">
      <p style="margin:0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#b83b1a;">
        New Utkal Greens Lead · ${escapeHtml(body.inquiryType)}
      </p>
      <h2 style="margin:6px 0 14px;font-size:20px;color:#1a1f1c;">
        ${escapeHtml(body.businessName || body.name)}
      </h2>
      <div style="font-size:14px;line-height:1.7;color:#1a1f1c;">
        <div><strong>Contact Name:</strong> ${escapeHtml(body.name)}</div>
        ${body.businessName ? `<div><strong>Business / Kitchen:</strong> ${escapeHtml(body.businessName)}</div>` : ''}
        <div><strong>Phone / WhatsApp:</strong> ${escapeHtml(body.phone)}</div>
        ${body.stateName ? `<div><strong>City / State:</strong> ${escapeHtml(body.stateName)}</div>` : ''}
        ${body.weeklyVolume ? `<div><strong>Est. Weekly Volume:</strong> ${escapeHtml(body.weeklyVolume)}</div>` : ''}
        ${body.message ? `<div style="margin-top:10px;padding:12px;background:#fbf9f4;border:1px solid #e5e0d5;border-radius:8px;"><strong>Message:</strong><br/>${escapeHtml(body.message)}</div>` : ''}
      </div>
      ${
        waHref
          ? `<div style="margin-top:18px;">
              <a href="${waHref}" style="display:inline-block;background:#1b4332;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:8px;">
                Reply on WhatsApp
              </a>
            </div>`
          : ''
      }
    </div>
  </div>`;
}

// @ts-expect-error Deno global is provided by Supabase Edge Runtime
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  try {
    // @ts-expect-error Deno global is provided by Supabase Edge Runtime
    const apiKey = Deno.env.get('RESEND_API_KEY') || '';
    // @ts-expect-error Deno global is provided by Supabase Edge Runtime
    const fromEmail =
      Deno.env.get('RESEND_FROM_EMAIL') ||
      'Utkal Greens <onboarding@resend.dev>';
    // @ts-expect-error Deno global is provided by Supabase Edge Runtime
    const ownerEmail = Deno.env.get('OWNER_ALERT_EMAIL') || '';

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'RESEND_API_KEY secret is not configured in Supabase.',
        }),
        {
          status: 500,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    const body = (await req.json()) as EmailRequestBody;
    const sent: string[] = [];

    if (body.kind === 'order') {
      const html = buildOrderHtml(body);
      const subject = `Utkal Greens Order Confirmed · ${body.orderId} (${formatINR(body.totalINR)})`;

      if (body.customerEmail && body.customerEmail.includes('@')) {
        await sendViaResend({
          apiKey,
          from: fromEmail,
          to: [body.customerEmail.trim()],
          subject,
          html,
        });
        sent.push('customer');
      }

      if (ownerEmail && ownerEmail.includes('@')) {
        await sendViaResend({
          apiKey,
          from: fromEmail,
          to: [ownerEmail.trim()],
          subject: `[New ${body.orderType === 'bulk' ? 'B2B Bulk' : 'Solo'} Order] ${body.orderId} · ${formatINR(body.totalINR)}`,
          html,
        });
        sent.push('owner');
      }
    } else if (body.kind === 'inquiry') {
      if (ownerEmail && ownerEmail.includes('@')) {
        await sendViaResend({
          apiKey,
          from: fromEmail,
          to: [ownerEmail.trim()],
          subject: `[Utkal Greens Lead] ${body.inquiryType} — ${body.businessName || body.name}`,
          html: buildInquiryHtml(body),
        });
        sent.push('owner');
      }
    } else {
      return new Response(JSON.stringify({ error: 'Invalid email kind' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ ok: true, sent }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : 'Unexpected email error',
      }),
      {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  }
});
