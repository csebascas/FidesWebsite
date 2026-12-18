// PostHog read side for the admin dashboard. Off (returns null) until
// POSTHOG_PERSONAL_KEY (personal key, Query: Read, Fides project only) and
// POSTHOG_PROJECT_ID are set in Vercel. Only counts come back: no person ids.

async function hogql(query: string): Promise<any[][] | null> {
  const key = process.env.POSTHOG_PERSONAL_KEY;
  const project = process.env.POSTHOG_PROJECT_ID;
  if (!key || !project || !/^\d+$/.test(project)) return null;
  // The app's ingest host (us.i.posthog.com) is not the query host (us.posthog.com).
  const ingest = process.env.POSTHOG_HOST || '';
  const derived = /eu\./.test(ingest) ? 'https://eu.posthog.com' : 'https://us.posthog.com';
  const host = (process.env.POSTHOG_API_HOST || derived).replace(/\/$/, '');
  try {
    const r = await fetch(`${host}/api/projects/${project}/query/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ query: { kind: 'HogQLQuery', query } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { results?: any[][] };
    return j.results ?? [];
  } catch {
    return null;
  }
}

export interface Insights {
  daily: { day: string; active: number; sessions: number; installs: number; lessons: number; onboarded: number }[];
  onboarding: { step: number; name: string; people: number }[];
  retention: { cohort: number; d1: number; d7: number } | null;
}

export async function fetchInsights(): Promise<Insights | null> {
  if (!process.env.POSTHOG_PERSONAL_KEY || !process.env.POSTHOG_PROJECT_ID) return null;
  const [daily, steps, ret] = await Promise.all([
    hogql(`select toString(toDate(timestamp)) as d, uniq(person_id), uniq(properties.$session_id),
        countIf(event = 'Application Installed'), countIf(event = 'lesson_completed'), uniqIf(person_id, event = 'onboarding_complete')
      from events where timestamp >= today() - 13 group by d order by d`),
    hogql(`select toInt(properties.step) as s, any(properties.step_name), uniq(person_id) from events
      where event = 'onboarding_step_view' and timestamp >= today() - 29 and properties.login_mode != true
      group by s order by s limit 40`),
    hogql(`select count(), countIf(has(days, addDays(d0, 1))), countIf(has(days, addDays(d0, 7))) from (
        select person_id, minIf(toDate(timestamp), event = 'Application Installed') as d0, groupUniqArray(toDate(timestamp)) as days
        from events where timestamp >= today() - 45 group by person_id)
      where d0 >= today() - 37 and d0 <= today() - 8`),
  ]);
  if (!daily && !steps && !ret) return null;
  const n = (v: unknown) => Number(v) || 0;
  return {
    daily: (daily ?? []).map((r) => ({ day: String(r[0]), active: n(r[1]), sessions: n(r[2]), installs: n(r[3]), lessons: n(r[4]), onboarded: n(r[5]) })),
    onboarding: (steps ?? []).map((r) => ({ step: n(r[0]), name: String(r[1] ?? ''), people: n(r[2]) })),
    retention: ret && ret[0] ? { cohort: n(ret[0][0]), d1: n(ret[0][1]), d7: n(ret[0][2]) } : null,
  };
}
