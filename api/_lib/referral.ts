import type { SupabaseClient } from '@supabase/supabase-js';

export type ReferralTerms = { total: number; atSignup: number; afterFirstLesson: number };

/** Same split the database grants: (base * share) / 100 at sign-up, the rest after the first lesson. */
export function splitReferralDays(baseDays: number, sharePct: number): ReferralTerms {
  const total = Math.max(0, Math.floor(baseDays));
  const pct = Math.min(100, Math.max(0, Math.floor(sharePct)));
  const atSignup = Math.floor((total * pct) / 100);
  return { total, atSignup, afterFirstLesson: total - atSignup };
}

export async function getReferralTerms(supabase: SupabaseClient): Promise<ReferralTerms> {
  try {
    const { data } = await supabase.rpc('referral_config');
    const row = (Array.isArray(data) ? data[0] : data) as
      | { base_days?: number; signup_share_pct?: number }
      | null;
    return splitReferralDays(row?.base_days ?? 7, row?.signup_share_pct ?? 100);
  } catch {
    return splitReferralDays(7, 100);
  }
}

export function rewardSentence(t: ReferralTerms): string {
  if (t.total <= 0) return 'Join with this link to start learning.';
  const days = `${t.total} ${t.total === 1 ? 'day' : 'days'}`;
  if (t.atSignup > 0 && t.afterFirstLesson > 0) {
    return `Join with this link to get ${days} of Pro free: ${t.atSignup} when you sign up and ${t.afterFirstLesson} after your first lesson.`;
  }
  if (t.atSignup <= 0) return `Join with this link to get ${days} of Pro free after your first lesson.`;
  return `Join with this link to get ${days} of Pro free.`;
}
