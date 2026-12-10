import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
const resend = new Resend(process.env.RESEND_API_KEY);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const isManualTest = searchParams.get('test') === 'true';
  const authHeader = req.headers.get('authorization');

  if (!isManualTest && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  // Keep Supabase free tier awake
  const { count } = await supabase.from('expenses').select('*', { count: 'exact', head: true });

  const now = new Date();
  const dayOfMonth = now.getUTCDate();
  const dayOfWeek = now.getUTCDay(); // 0 = Sunday

  if (isManualTest) {
    const subject = '✅ Test Alert: Your ₹35K Budget Tracker Email Works!';
    await resend.emails.send({
      from: '35K Tracker <onboarding@resend.dev>',
      to: process.env.ALERT_EMAIL!,
      subject,
      html: `<p>Your Next.js + Supabase + Resend pipeline is live. You will receive automated alerts when any category hits 85%, on the 1st of each month (Payday ₹20,200 transfer), and every Sunday night.</p>`,
    });
    await supabase.from('alert_logs').insert([{ alert_type: 'TEST_EMAIL', subject }]);
    return NextResponse.json({ ok: true, mode: 'test_sent' });
  }

  if (dayOfMonth === 1) {
    const subject = '💰 Payday Action (1st): Transfer ₹20,200 to HDFC Vault';
    await resend.emails.send({
      from: '35K Tracker <onboarding@resend.dev>',
      to: process.env.ALERT_EMAIL!,
      subject,
      html: `<p>Salary day! Move <strong>₹18,000</strong> to your HDFC Emergency Vault and <strong>₹2,200</strong> to your Health Insurance Reserve today, leaving <strong>₹14,800</strong> in SBI.</p>`,
    });
    await supabase.from('alert_logs').insert([{ alert_type: 'PAYDAY_CRON', subject }]);
  }

  if (dayOfWeek === 0) {
    const target = dayOfMonth <= 7 ? 8300 : dayOfMonth <= 14 ? 4800 : dayOfMonth <= 21 ? 2400 : 600;
    const subject = `📊 Sunday SBI Check: Expected Balance ≥ ₹${target.toLocaleString('en-IN')}`;
    await resend.emails.send({
      from: '35K Tracker <onboarding@resend.dev>',
      to: process.env.ALERT_EMAIL!,
      subject,
      html: `<p>Check your SBI balance tonight. To stay on pace for your ₹14,800 monthly living cap, your balance should be at least <strong>₹${target.toLocaleString('en-IN')}</strong>.</p>`,
    });
    await supabase.from('alert_logs').insert([{ alert_type: 'SUNDAY_CHECK', subject }]);
  }

  return NextResponse.json({ ok: true, rows: count });
}