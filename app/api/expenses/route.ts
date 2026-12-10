import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { BLUEPRINT_CATEGORIES } from '@/lib/blueprint';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
const resend = new Resend(process.env.RESEND_API_KEY);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const month = searchParams.get('month') || new Date().toISOString().slice(0, 7);

  const { data: expenses, error } = await supabase
    .from('expenses')
    .select('*')
    .gte('spent_date', `${month}-01`)
    .lte('spent_date', `${month}-31`)
    .order('spent_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: alerts } = await supabase
    .from('alert_logs')
    .select('*')
    .order('sent_at', { ascending: false })
    .limit(10);

  return NextResponse.json({ expenses: expenses || [], alerts: alerts || [] });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { category, merchant, amount, account, spent_date } = body;
    const numAmount = Number(amount);

    if (!category || !numAmount || numAmount <= 0) {
      return NextResponse.json({ error: 'Valid category and amount are required.' }, { status: 400 });
    }

    const { data: inserted, error } = await supabase
      .from('expenses')
      .insert([{ category, merchant: merchant || 'UPI Spend', amount: numAmount, account, spent_date }])
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Check category total for this month
    const monthPrefix = spent_date.slice(0, 7);
    const { data: rows } = await supabase
      .from('expenses')
      .select('amount')
      .eq('category', category)
      .gte('spent_date', `${monthPrefix}-01`)
      .lte('spent_date', `${monthPrefix}-31`);

    const totalSpent = (rows || []).reduce((sum, r) => sum + Number(r.amount), 0);
    const catConfig = BLUEPRINT_CATEGORIES.find((c) => c.name === category);
    let emailTriggered = false;

    if (catConfig && !catConfig.isTransfer && totalSpent >= catConfig.cap * 0.85) {
      const pct = Math.round((totalSpent / catConfig.cap) * 100);
      const subject = `⚠️ Budget Alert (${pct}%): ${category} at ₹${totalSpent} / ₹${catConfig.cap}`;

      await resend.emails.send({
        from: '35K Tracker <onboarding@resend.dev>',
        to: process.env.ALERT_EMAIL!,
        subject,
        html: `
          <div style="font-family: sans-serif; line-height: 1.5; color: #0f172a;">
            <h2 style="color: #b45309;">Category Limit Alert (${pct}%)</h2>
            <p>You logged <strong>₹${numAmount.toLocaleString('en-IN')}</strong> (${merchant || 'UPI'}) under <strong>${category}</strong>.</p>
            <p><strong>Month-to-Date Total:</strong> ₹${totalSpent.toLocaleString('en-IN')} of ₹${catConfig.cap.toLocaleString('en-IN')} cap.</p>
            <p style="color: #475569; font-size: 13px;">Keep SBI spending paced so your ₹20,200 HDFC savings & insurance transfers stay untouched.</p>
          </div>
        `,
      });

      await supabase.from('alert_logs').insert([{ alert_type: 'THRESHOLD_85', subject }]);
      emailTriggered = true;
    }

    return NextResponse.json({ expense: inserted, totalSpent, emailTriggered });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message || 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true });
}