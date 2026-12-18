/**
 * Invite link tracking for joinfides.com. No cookies, no storage beyond the
 * existing fides_invite_code key: each visit gets a random click id that
 * rides along to the store and back into the app, so a page view, a store
 * click, a first open and a claim can be joined in PostHog.
 *
 *   iOS:     the full invite link (with ?c=) is copied to the clipboard; the
 *            app reads it on first open only when the clipboard holds a link.
 *   Android: the Play Store referrer carries code=<CODE>&c=<CLICK>, which the
 *            app reads with the Play Install Referrer API (no clipboard).
 */

const APP_ID = 'id6761725633'
const PACKAGE = 'com.liaxo.fides'
// App Store campaign links need the provider token from App Store Connect
// (Analytics > Campaigns). Without it Apple ignores ct, so it's optional.
const APPSTORE_PT = (import.meta.env.VITE_APPSTORE_PT as string | undefined)?.trim() || ''

export type Platform = 'ios' | 'android' | 'unknown'

export function makeClickId(): string {
  const bytes = new Uint8Array(9)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('')
}

export function inviteLink(code: string, clickId: string): string {
  return `https://joinfides.com/i/${encodeURIComponent(code)}?c=${clickId}`
}

export function iosStoreUrl(campaign: string): string {
  const params = new URLSearchParams({ ct: campaign.slice(0, 40), mt: '8' })
  if (APPSTORE_PT) params.set('pt', APPSTORE_PT)
  return `https://apps.apple.com/us/app/fides-catholic-faith/${APP_ID}?${params}`
}

export function playStoreUrls(referrer: string | null) {
  const ref = referrer ? `&referrer=${encodeURIComponent(referrer)}` : ''
  const web = `https://play.google.com/store/apps/details?id=${PACKAGE}${ref}`
  const intent =
    `intent://details?id=${PACKAGE}${ref}#Intent;scheme=market;package=com.android.vending;` +
    `S.browser_fallback_url=${encodeURIComponent(web)};end`
  return { web, intent }
}

/** The referrer value the app's parseInstallReferrer reads. */
export function inviteReferrer(code: string, clickId: string): string {
  return `code=${code}&c=${clickId}`
}

/**
 * Copies the invite link. Writes it as a URL too where the browser allows,
 * so iOS reports a link on the clipboard (the app only reads when it does).
 */
export async function copyInviteLink(link: string): Promise<void> {
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([link], { type: 'text/plain' }),
          'text/uri-list': new Blob([link], { type: 'text/uri-list' }),
        }),
      ])
      return
    }
  } catch {
    /* fall through: some browsers reject text/uri-list */
  }
  try {
    await navigator.clipboard.writeText(link)
  } catch {
    /* best effort; the app has a code screen as the fallback */
  }
}

type TrackBody = {
  event: 'store_click' | 'invite_page_view'
  platform: Platform
  page: string
  invite_code?: string
  click_id?: string
  utm_source?: string | null
  utm_medium?: string | null
  utm_campaign?: string | null
}

/** Logs to /api/downloads/track, which writes the table and PostHog. */
export function track(body: TrackBody): void {
  const payload = JSON.stringify({ ...body, referrer: document.referrer || null })
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/downloads/track', new Blob([payload], { type: 'application/json' }))
      return
    }
  } catch {
    /* fall through */
  }
  void fetch('/api/downloads/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
  }).catch(() => {})
}
