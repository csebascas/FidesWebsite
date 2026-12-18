<template>
  <div class="partners">
    <header class="ph">
      <div>
        <h1 class="ph-title">Partners</h1>
        <p class="ph-sub">Codes, deals and links for the people who bring you users.</p>
      </div>
      <button class="btn-primary" @click="createOpen = true; expanded = null">New partner</button>
    </header>

    <section class="summary">
      <div class="sum"><span class="sum-n">{{ loading ? '—' : activeCount }}</span><span class="sum-l">Active partners</span></div>
      <div class="sum"><span class="sum-n">{{ loading ? '—' : totals.signups }}</span><span class="sum-l">Signups</span></div>
      <div class="sum"><span class="sum-n">{{ loading ? '—' : totals.joined }}</span><span class="sum-l">Started a plan</span></div>
      <div class="sum"><span class="sum-n accent">{{ loading ? '—' : totals.paid }}</span><span class="sum-l">Paid</span></div>
    </section>

    <section class="list">
      <div class="list-head">
        <div class="seg" role="tablist">
          <button :class="{ on: !showPaused }" @click="showPaused = false">Active</button>
          <button :class="{ on: showPaused }" @click="showPaused = true">All<span v-if="pausedCount" class="seg-n">{{ rows.length }}</span></button>
        </div>
        <span class="list-hint">Click a partner to edit their deal, links and details.</span>
      </div>

      <div class="tbl">
        <div class="tr th">
          <span>Partner</span><span>Code</span><span class="r">Signups</span><span class="r">Started</span><span class="r">Paid</span><span class="r">Conv.</span><span>Status</span>
        </div>
        <button
          v-for="row in visibleRows"
          :key="row.code"
          class="tr"
          :class="{ sel: expanded === row.code, off: !row.active }"
          @click="openPartner(row)"
        >
          <span class="who">
            <span class="av" :style="row.avatar_url ? { backgroundImage: `url(${row.avatar_url})` } : {}">{{ row.avatar_url ? '' : (row.creator_name || row.code)[0] }}</span>
            <span class="who-t"><span class="who-n">{{ row.creator_name }}</span><span v-if="row.creator_handle" class="who-h">{{ row.creator_handle }}</span></span>
          </span>
          <span><code class="code">{{ row.code }}</code></span>
          <span class="r tnum">{{ num(row.signups) }}</span>
          <span class="r tnum">{{ num(row.joined_pro) }}</span>
          <span class="r tnum strong">{{ num(row.paid_conversions) }}</span>
          <span class="r tnum">{{ row.pct_paid != null ? row.pct_paid + '%' : '—' }}</span>
          <span><span class="pill" :class="row.active ? 'pill-on' : 'pill-off'">{{ row.active ? 'Active' : 'Paused' }}</span></span>
        </button>
        <div v-if="!loading && visibleRows.length === 0" class="empty">No partners here yet.</div>
        <div v-if="loading" class="empty">Loading…</div>
      </div>
    </section>

    <!-- Drawer: one partner -->
    <transition name="drawer">
      <aside v-if="selected" class="drawer" :key="selected.code">
        <div class="dr-head">
          <span class="av lg" :style="selected.avatar_url ? { backgroundImage: `url(${selected.avatar_url})` } : {}">{{ selected.avatar_url ? '' : (selected.creator_name || selected.code)[0] }}</span>
          <div class="dr-id">
            <h2 class="dr-name">{{ selected.creator_name }}</h2>
            <span class="dr-meta"><code class="code">{{ selected.code }}</code><span v-if="selected.creator_handle"> · {{ selected.creator_handle }}</span></span>
          </div>
          <button class="x" aria-label="Close" @click="expanded = null">✕</button>
        </div>

        <div class="dr-body">
          <!-- Numbers -->
          <div class="block">
            <div class="mini">
              <div><span class="mini-n">{{ num(selected.signups) }}</span><span class="mini-l">Signups</span></div>
              <div><span class="mini-n">{{ num(selected.trials) }}</span><span class="mini-l">In trial</span></div>
              <div><span class="mini-n accent">{{ num(selected.paid_conversions) }}</span><span class="mini-l">Paid</span></div>
              <div><span class="mini-n">{{ num(selected.lapsed) }}</span><span class="mini-l">Free ended</span></div>
            </div>
            <div class="stack" :title="stackTitle(selected)">
              <span class="sg" :style="{ width: pctOf(selected.on_grant, selected.signups) + '%' }"></span>
              <span class="st" :style="{ width: pctOf(selected.trials, selected.signups) + '%' }"></span>
              <span class="sp" :style="{ width: pctOf(selected.paid_conversions, selected.signups) + '%' }"></span>
              <span class="sw" :style="{ width: pctOf(selected.lapsed, selected.signups) + '%' }"></span>
            </div>
            <div class="legend"><span><i class="sg"></i>Free Pro now</span><span><i class="st"></i>Trial</span><span><i class="sp"></i>Paid</span><span><i class="sw"></i>Free ended</span></div>
          </div>

          <!-- Links -->
          <div class="block">
            <h3 class="bt">Links</h3>
            <div class="linkrow">
              <div class="lr-t"><span class="lr-l">Invite link</span><span class="lr-v">joinfides.com/i/{{ selected.code }}</span></div>
              <button class="btn-ghost" @click="copyLink(selected.code)">{{ copied === selected.code ? 'Copied' : 'Copy' }}</button>
            </div>
            <div class="linkrow">
              <div class="lr-t">
                <span class="lr-l">Private partner page</span>
                <span v-if="pageLinks[selected.code]" class="lr-v">{{ pageLinks[selected.code] }}</span>
                <span v-else-if="linkSince[selected.code]" class="lr-v muted">Made {{ formatDate(linkSince[selected.code] || '') }}. It can't be shown again.</span>
                <span v-else class="lr-v muted">No link yet</span>
              </div>
              <button v-if="pageLinks[selected.code]" class="btn-ghost" @click="copyText(pageLinks[selected.code])">Copy</button>
              <button class="btn-ghost" :disabled="pageLinkBusy" @click="makePageLink(selected.code)">{{ linkSince[selected.code] || pageLinks[selected.code] ? 'New link' : 'Make link' }}</button>
            </div>
            <p v-if="pageLinks[selected.code]" class="note">Send this one now. It's shown once, and any older link stopped working.</p>
          </div>

          <!-- Deal -->
          <div class="block">
            <h3 class="bt">Deal</h3>
            <div v-for="d in dealsByCode[selected.code] || []" :key="d.id" class="deal" :class="{ ended: d.ends_on }">
              <div class="deal-t">
                <span>{{ dealSummary(d) }}</span>
                <span v-if="d.notes" class="deal-n">{{ d.notes }}</span>
              </div>
              <button class="btn-link" @click="startDealEdit(d)">Edit</button>
              <button v-if="!d.ends_on" class="btn-link" @click="endDeal(selected.code, d)">End</button>
            </div>
            <p v-if="!(dealsByCode[selected.code] || []).length" class="note">No deal yet.</p>
            <div class="form">
              <label class="f wide">Type
                <select v-model="dealForm.deal_type">
                  <option value="upfront_plus_share">Upfront + share of payments</option>
                  <option value="share_only">Share of payments only</option>
                  <option value="upfront_only">Upfront only</option>
                  <option value="per_install">Per install</option>
                  <option value="custom">Custom</option>
                </select>
              </label>
              <label class="f">Upfront $<input v-model="dealForm.upfront" inputmode="decimal" placeholder="20" /></label>
              <label class="f">Share %<input v-model="dealForm.pct" inputmode="decimal" placeholder="20" /></label>
              <label class="f">Months<input v-model="dealForm.months" inputmode="numeric" placeholder="1" /></label>
              <label v-if="dealForm.deal_type === 'per_install'" class="f">Per install $<input v-model="dealForm.perInstall" inputmode="decimal" placeholder="1" /></label>
              <label class="f wide">Notes<input v-model="dealForm.notes" placeholder="$20 per post + 20% of first payment" /></label>
            </div>
            <div class="actions">
              <span class="err" v-if="dealError">{{ dealError }}</span>
              <button v-if="editingDealId" class="btn-ghost" @click="cancelDealEdit">Cancel</button>
              <button class="btn-primary sm" :disabled="dealSaving" @click="saveDeal(selected.code)">{{ dealSaving ? 'Saving…' : (editingDealId ? 'Save deal' : 'Add deal') }}</button>
            </div>
          </div>

          <!-- Details -->
          <div class="block">
            <h3 class="bt">Details</h3>
            <div class="form">
              <label class="f wide">Name<input v-model="editForm.creator_name" /></label>
              <label class="f">Handle<input v-model="editForm.creator_handle" placeholder="@handle" /></label>
              <label class="f">Pro days for friends<input v-model="editForm.pro_days" placeholder="14" inputmode="numeric" /></label>
              <label class="f wide">Picture link<input v-model="editForm.avatar_url" placeholder="https://…" /></label>
            </div>
            <div class="actions">
              <span class="err" v-if="editError">{{ editError }}</span>
              <span class="ok" v-if="editSaved">Saved</span>
              <button class="btn-primary sm" :disabled="editSaving" @click="saveEdit(selected)">{{ editSaving ? 'Saving…' : 'Save details' }}</button>
            </div>
            <div class="linkrow">
              <div class="lr-t">
                <span class="lr-l">Their Fides account</span>
                <span class="lr-v" :class="{ muted: !selected.linked_user_id }">{{ selected.linked_user_id ? (selected.linked_display_name || (selected.linked_username ? '@' + selected.linked_username : shortId(selected.linked_user_id))) : 'Not linked' }}</span>
              </div>
              <button v-if="linkingCode !== selected.code" class="btn-ghost" @click="startLink(selected)">{{ selected.linked_user_id ? 'Change' : 'Link' }}</button>
              <button v-if="selected.linked_user_id && linkingCode !== selected.code" class="btn-link" @click="unlink(selected)">Unlink</button>
            </div>
            <div v-if="linkingCode === selected.code" class="picker">
              <div class="picker-in">
                <input v-model="linkSearch" placeholder="Search name, @username or user id" />
                <button class="btn-link" @click="cancelLink">Cancel</button>
              </div>
              <div v-if="linkSearch.trim()" class="picker-list">
                <button v-for="u in linkMatches" :key="u.id" class="picker-row" :disabled="linkSaving" @click="saveLink(selected, u.id)">
                  <span>{{ u.display_name || 'Pilgrim' }}</span><span v-if="u.username" class="muted">@{{ u.username }}</span><span class="muted mono">{{ shortId(u.id) }}</span>
                </button>
                <div v-if="linkMatches.length === 0" class="note">
                  <span v-if="usersLoadingList">Loading users…</span>
                  <template v-else>No match. <button v-if="isUuid(linkSearch)" class="btn-link" :disabled="linkSaving" @click="saveLink(selected, linkSearch.trim())">Link this id</button></template>
                </div>
              </div>
              <span v-if="linkError" class="err">{{ linkError }}</span>
            </div>
            <div class="linkrow">
              <div class="lr-t">
                <span class="lr-l">Status</span>
                <span class="lr-v">{{ selected.active ? 'Active: the code gives Pro to new sign-ups' : 'Paused: the code gives no Pro, history kept' }}</span>
              </div>
              <button class="btn-ghost" @click="toggleActive(selected)">{{ selected.active ? 'Pause' : 'Turn on' }}</button>
            </div>
          </div>

          <!-- Monthly content -->
          <div class="block">
            <h3 class="bt">Posts per month</h3>
            <div v-if="trackerLoading === selected.code" class="note">Loading…</div>
            <template v-else>
              <div v-for="m in trackerByCode[selected.code] || []" :key="m.id || m.month" class="mrow">
                <input v-model="m.month" type="month" class="mi month" @change="touchTracker(selected.code, m)" />
                <label class="mi-l">Posts<input v-model.number="m.posts" type="number" min="0" class="mi n" @change="touchTracker(selected.code, m)" /></label>
                <label class="mi-l">Stories<input v-model.number="m.stories" type="number" min="0" class="mi n" @change="touchTracker(selected.code, m)" /></label>
                <input v-model="m.notes" class="mi notes" placeholder="Notes" @change="touchTracker(selected.code, m)" />
                <button class="btn-link" :disabled="trackerSaving === m.id + '-' + m.month" @click="deleteTracker(selected.code, m)" aria-label="Delete month">✕</button>
              </div>
              <p v-if="!(trackerByCode[selected.code] || []).length" class="note">No months logged yet.</p>
              <div class="actions">
                <span v-if="(trackerByCode[selected.code] || []).length" class="note">{{ trackerTotals(selected.code).posts }} posts, {{ trackerTotals(selected.code).stories }} stories in all</span>
                <button class="btn-ghost" @click="addTrackerMonth(selected.code)">Add month</button>
                <button v-if="trackerDirty[selected.code]" class="btn-primary sm" :disabled="trackerSaving === selected.code" @click="saveTrackers(selected.code)">{{ trackerSaving === selected.code ? 'Saving…' : 'Save' }}</button>
              </div>
            </template>
          </div>

          <!-- People -->
          <div class="block">
            <h3 class="bt">People who joined <span class="bt-n">{{ (usersByCode[selected.code] || []).length }}</span></h3>
            <div v-if="usersLoading === selected.code" class="note">Loading…</div>
            <p v-else-if="!(usersByCode[selected.code] || []).length" class="note">No one has joined with this code yet.</p>
            <div v-else class="people">
              <div v-for="u in usersByCode[selected.code]" :key="u.user_id" class="person">
                <span class="p-n">{{ u.display_name || (u.username ? '@' + u.username : 'Pilgrim') }}</span>
                <span class="p-d">{{ formatDate(u.redeemed_at) }}</span>
                <span class="pill" :class="'st-' + u.status">{{ statusLabel(u.status) }}</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </transition>

    <!-- Drawer: new partner -->
    <transition name="drawer">
      <aside v-if="createOpen" class="drawer">
        <div class="dr-head">
          <div class="dr-id"><h2 class="dr-name">New partner</h2><span class="dr-meta">They get a code and an invite link right away.</span></div>
          <button class="x" aria-label="Close" @click="createOpen = false">✕</button>
        </div>
        <div class="dr-body">
          <div class="block">
            <div class="form">
              <label class="f">Code<input v-model="newCode" placeholder="RYAN" maxlength="32" @input="newCode = newCode.toUpperCase().replace(/[^0-9A-Z]/g, '')" /></label>
              <label class="f">Name<input v-model="newName" placeholder="Partner's name" /></label>
              <label class="f">Handle<input v-model="newHandle" placeholder="@handle" /></label>
              <label class="f">Pro days for friends<input v-model="newDays" placeholder="14" inputmode="numeric" /></label>
              <label class="f wide">Picture link<input v-model="newAvatar" placeholder="https://…" /></label>
            </div>
            <p class="note">People who join with this code get that many days of Pro and see the Pro unlocked screen with the partner's name. Blank means 14. A change applies to new sign-ups only.</p>
            <div class="actions">
              <span class="err" v-if="formError">{{ formError }}</span>
              <button class="btn-primary sm" :disabled="creating" @click="createCode">{{ creating ? 'Creating…' : 'Create partner' }}</button>
            </div>
          </div>
        </div>
      </aside>
    </transition>
    <div v-if="selected || createOpen" class="scrim" @click="expanded = null; createOpen = false"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { adminRpc } from '../../lib/supabase'

const LINK_BASE = 'https://joinfides.com/i/'

const loading = ref(true)
const rows = ref<any[]>([])
// Paused partners stay in the database with their history; they're just out of the way here.
const showPaused = ref(false)
const pausedCount = computed(() => rows.value.filter((r) => !r.active).length)
const activeCount = computed(() => rows.value.filter((r) => r.active).length)
const createOpen = ref(false)
const visibleRows = computed(() => (showPaused.value ? rows.value : rows.value.filter((r) => r.active)))

const newCode = ref('')
const newName = ref('')
const newHandle = ref('')
const newAvatar = ref('')
const newDays = ref('')
const creating = ref(false)
const formError = ref('')
const copied = ref('')

// ── Inline edit ──────────────────────────────────────────────────────────────
const editingCode = ref<string | null>(null)
const editForm = reactive<any>({
  creator_name: '',
  creator_handle: '',
  avatar_url: '',
  pro_days: '',
})
const editSaving = ref(false)
const editError = ref('')
const editSaved = ref(false)

function startEdit(row: any) {
  editingCode.value = row.code
  editError.value = ''
  editSaved.value = false
  editForm.creator_name = row.creator_name || ''
  editForm.creator_handle = row.creator_handle || ''
  editForm.avatar_url = row.avatar_url || ''
  editForm.pro_days = row.pro_days != null ? String(row.pro_days) : ''
}


async function saveEdit(row: any) {
  editError.value = ''
  editSaved.value = false
  const name = editForm.creator_name.trim()
  if (!name) {
    editError.value = 'Creator name is required.'
    return
  }
  let days: number | null = null
  if (editForm.pro_days.trim()) {
    const d = parseInt(editForm.pro_days, 10)
    if (!Number.isFinite(d) || d <= 0) {
      editError.value = 'Pro days must be a positive number (or blank for default).'
      return
    }
    days = d
  }
  const handle = editForm.creator_handle.trim() || null
  const avatar = editForm.avatar_url.trim() || null
  editSaving.value = true
  const { error } = await adminRpc({
    action: 'update',
    table: 'partner_codes',
    match: { code: row.code },
    data: {
      creator_name: name,
      creator_handle: handle,
      avatar_url: avatar,
      pro_days: days,
    },
  })
  editSaving.value = false
  if (error) {
    editError.value = error
    return
  }
  // Reflect locally
  row.creator_name = name
  row.creator_handle = handle
  row.avatar_url = avatar
  row.pro_days = days
  editSaved.value = true
  setTimeout(() => { editSaved.value = false }, 2000)
}

// Link-to-user editing: search users by name / @username / id, or paste a UUID.
const linkingCode = ref<string | null>(null)
const linkSearch = ref('')
const linkError = ref('')
const linkSaving = ref(false)
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// User directory for the search, loaded once on first link. Same select the
// Users tab uses, so the admin searches over the real accounts.
const linkUsers = ref<any[]>([])
const linkUsersLoaded = ref(false)
const usersLoadingList = ref(false)

function shortId(id: string): string {
  return id ? id.slice(0, 8) + '…' : '—'
}

function isUuid(s: string): boolean {
  return UUID_RE.test((s || '').trim())
}

async function loadLinkUsers() {
  if (linkUsersLoaded.value || usersLoadingList.value) return
  usersLoadingList.value = true
  const { data } = await adminRpc({
    action: 'select',
    table: 'users',
    select: 'id, username, display_name',
    order: { column: 'created_at', ascending: false },
    limit: 5000,
  })
  linkUsers.value = data || []
  linkUsersLoaded.value = true
  usersLoadingList.value = false
}

const linkMatches = computed(() => {
  const q = linkSearch.value.trim().toLowerCase()
  if (!q) return []
  return linkUsers.value
    .filter(
      (u) =>
        (u.display_name || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.id || '').toLowerCase().includes(q),
    )
    .slice(0, 8)
})

function startLink(row: any) {
  linkError.value = ''
  linkSearch.value = ''
  linkingCode.value = row.code
  void loadLinkUsers()
}

function cancelLink() {
  linkingCode.value = null
  linkSearch.value = ''
  linkError.value = ''
}

async function saveLink(row: any, userId: string) {
  linkError.value = ''
  const id = (userId || '').trim()
  if (!UUID_RE.test(id)) {
    linkError.value = 'Pick a user from the list, or paste a valid UUID.'
    return
  }
  linkSaving.value = true
  const { error } = await adminRpc({
    action: 'update',
    table: 'partner_codes',
    match: { code: row.code },
    data: { linked_user_id: id },
  })
  linkSaving.value = false
  if (error) {
    linkError.value = /duplicate|unique/i.test(error)
      ? 'That user is already linked to another code.'
      : error
    return
  }
  cancelLink()
  await load() // refresh so the linked user's name shows
}

async function unlink(row: any) {
  const { error } = await adminRpc({
    action: 'update',
    table: 'partner_codes',
    match: { code: row.code },
    data: { linked_user_id: null },
  })
  if (!error) {
    row.linked_user_id = null
    row.linked_username = null
    row.linked_display_name = null
  }
}

// Drill-down: which creator is expanded, and the per-user list per code.
const expanded = ref<string | null>(null)
const selected = computed(() => rows.value.find((r) => r.code === expanded.value) || null)
const usersByCode = ref<Record<string, any[]>>({})
const usersLoading = ref<string | null>(null)

const dealsByCode = ref<Record<string, any[]>>({})
const dealForm = reactive({ deal_type: 'upfront_plus_share', upfront: '', pct: '', months: '', perInstall: '', notes: '' })
const dealSaving = ref(false)
const dealError = ref('')
const pageLinks = ref<Record<string, string>>({})
const pageLinkBusy = ref(false)

function dealSummary(d: any) {
  const parts: string[] = []
  if (d.upfront_cents) parts.push(`$${(d.upfront_cents / 100).toFixed(2).replace(/\.00$/, '')} upfront`)
  if (Number(d.revenue_share_pct)) parts.push(`${Number(d.revenue_share_pct)}% of payments` + (d.share_months ? ` for ${d.share_months} month${d.share_months === 1 ? '' : 's'}` : ''))
  if (d.per_install_cents) parts.push(`$${(d.per_install_cents / 100).toFixed(2)} per install`)
  return (parts.join(' + ') || d.deal_type) + ` (from ${d.starts_on}${d.ends_on ? `, ended ${d.ends_on}` : ''})`
}

async function loadDeals(code: string) {
  const { data } = await adminRpc({ action: 'select', table: 'partner_deals', match: { partner_code: code }, order: { column: 'created_at', ascending: false } })
  dealsByCode.value[code] = (data as any[]) || []
}

function toCents(v: string) {
  if (!v.trim()) return 0
  const n = Number(v.replace(/[$,]/g, ''))
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN
}

async function saveDeal(code: string) {
  dealError.value = ''
  const upfront = toCents(dealForm.upfront)
  const perInstall = toCents(dealForm.perInstall)
  const pct = dealForm.pct.trim() ? Number(dealForm.pct) : 0
  const months = dealForm.months.trim() ? parseInt(dealForm.months, 10) : null
  if (Number.isNaN(upfront) || Number.isNaN(perInstall)) { dealError.value = 'Dollar amounts must be numbers.'; return }
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) { dealError.value = 'Share % must be 0 to 100.'; return }
  if (months !== null && (!Number.isFinite(months) || months < 1 || months > 120)) { dealError.value = 'Months must be 1 to 120, or blank for as long as the deal runs.'; return }
  dealSaving.value = true
  const fields = {
      deal_type: dealForm.deal_type,
      upfront_cents: upfront,
      revenue_share_pct: pct,
      share_months: months,
      per_install_cents: perInstall,
      notes: dealForm.notes.trim() || null,
  }
  const { error } = editingDealId.value
    ? await adminRpc({ action: 'update', table: 'partner_deals', id: editingDealId.value, data: fields })
    : await adminRpc({ action: 'insert', table: 'partner_deals', data: { partner_code: code, ...fields } })
  dealSaving.value = false
  if (error) { dealError.value = error; return }
  cancelDealEdit()
  await loadDeals(code)
}

const linkSince = ref<Record<string, string | null>>({})
const editingDealId = ref<string | null>(null)

async function loadLinkStatus(code: string) {
  const { data } = await adminRpc({ action: 'partner_link_status', match: { code } })
  linkSince.value[code] = (data as any)?.active_since ?? null
}

function startDealEdit(d: any) {
  editingDealId.value = d.id
  Object.assign(dealForm, {
    deal_type: d.deal_type,
    upfront: d.upfront_cents ? String(d.upfront_cents / 100) : '',
    pct: Number(d.revenue_share_pct) ? String(Number(d.revenue_share_pct)) : '',
    months: d.share_months ? String(d.share_months) : '',
    perInstall: d.per_install_cents ? String(d.per_install_cents / 100) : '',
    notes: d.notes || '',
  })
}

function cancelDealEdit() {
  editingDealId.value = null
  Object.assign(dealForm, { deal_type: 'upfront_plus_share', upfront: '', pct: '', months: '', perInstall: '', notes: '' })
}

async function endDeal(code: string, d: any) {
  if (!confirm('End this deal today? It stays in the history, and new payments stop counting toward it.')) return
  const today = new Date().toISOString().slice(0, 10)
  const endsOn = d.starts_on > today ? d.starts_on : today
  const { error } = await adminRpc({ action: 'update', table: 'partner_deals', id: d.id, data: { ends_on: endsOn } })
  if (error) { dealError.value = error; return }
  await loadDeals(code)
}

async function makePageLink(code: string) {
  if ((linkSince.value[code] || pageLinks.value[code]) && !confirm('Make a new link? The link you sent before stops working.')) return
  pageLinkBusy.value = true
  const { data, error } = await adminRpc({ action: 'create_partner_link', match: { code } })
  pageLinkBusy.value = false
  if (error) { dealError.value = error; return }
  const token = (data as any)?.token
  if (token) {
    pageLinks.value[code] = `https://joinfides.com/partner/${token}`
    linkSince.value[code] = new Date().toISOString()
  }
}

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text) } catch { /* clipboard unavailable */ }
}

function openPartner(row: any) {
  createOpen.value = false
  if (expanded.value === row.code) { expanded.value = null; return }
  startEdit(row)
  toggleExpand(row.code)
}

async function toggleExpand(code: string) {
  expanded.value = code
  dealError.value = ''
  cancelDealEdit()
  loadDeals(code)
  loadLinkStatus(code)
  if (!usersByCode.value[code]) {
    usersLoading.value = code
    const { data } = await adminRpc({
      action: 'select',
      table: 'partner_referral_users',
      match: { code },
      order: { column: 'redeemed_at', ascending: false },
      limit: 500,
    })
    usersByCode.value = { ...usersByCode.value, [code]: data ?? [] }
    usersLoading.value = null
  }
  // Load the monthly tracker if not already loaded.
  if (!trackerByCode.value[code]) {
    await loadTrackers(code)
  }
}

function statusLabel(s: string): string {
  switch (s) {
    case 'paid':
      return 'Paid'
    case 'trial':
      return 'Trial'
    case 'on_grant':
      return 'On free Pro'
    case 'lapsed':
      return 'Free ended'
    default:
      return 'Signed up'
  }
}

function formatDate(d: string): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const totals = computed(() =>
  rows.value.reduce(
    (a, r) => ({
      creators: a.creators + 1,
      signups: a.signups + num(r.signups),
      joined: a.joined + num(r.joined_pro),
      paid: a.paid + num(r.paid_conversions),
    }),
    { creators: 0, signups: 0, joined: 0, paid: 0 },
  ),
)

function num(v: any): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function pctOf(v: any, total: any): number {
  const t = num(total)
  return t ? Math.round((num(v) / t) * 100) : 0
}

function stackTitle(row: any): string {
  return `On free Pro ${num(row.on_grant)} · In trial ${num(row.trials)} · Paid ${num(row.paid_conversions)} · Lapsed ${num(row.lapsed)}`
}

async function load() {
  loading.value = true
  const { data } = await adminRpc({
    action: 'select',
    table: 'partner_referral_stats',
    order: { column: 'signups', ascending: false },
    limit: 500,
  })
  rows.value = data ?? []
  loading.value = false
}

async function createCode() {
  formError.value = ''
  const code = newCode.value.trim().toUpperCase()
  if (!/^[0-9A-Z]{3,32}$/.test(code)) {
    formError.value = 'Code must be 3–32 letters/numbers.'
    return
  }
  if (!newName.value.trim()) {
    formError.value = 'Creator name is required.'
    return
  }
  let days: number | null = null
  if (newDays.value.trim()) {
    const d = parseInt(newDays.value, 10)
    if (!Number.isFinite(d) || d <= 0) {
      formError.value = 'Pro days must be a positive number (or blank for default).'
      return
    }
    days = d
  }
  creating.value = true
  const { error } = await adminRpc({
    action: 'insert',
    table: 'partner_codes',
    data: {
      code,
      creator_name: newName.value.trim(),
      creator_handle: newHandle.value.trim() || null,
      avatar_url: newAvatar.value.trim() || null,
      pro_days: days,
    },
  })
  creating.value = false
  if (error) {
    formError.value = /duplicate|already exists|unique/i.test(error)
      ? 'That code already exists.'
      : error
    return
  }
  newCode.value = ''
  newName.value = ''
  newHandle.value = ''
  newAvatar.value = ''
  newDays.value = ''
  createOpen.value = false
  await load()
}

async function toggleActive(row: any) {
  const next = !row.active
  const { error } = await adminRpc({
    action: 'update',
    table: 'partner_codes',
    match: { code: row.code },
    data: { active: next },
  })
  if (!error) row.active = next
}

async function copyLink(code: string) {
  try {
    await navigator.clipboard.writeText(LINK_BASE + code)
    copied.value = code
    setTimeout(() => {
      if (copied.value === code) copied.value = ''
    }, 1500)
  } catch {
    /* clipboard unavailable */
  }
}

// ── Monthly tracker ──────────────────────────────────────────────────────────
// Each creator (code) has a list of {id?, month, posts, stories, notes} rows.
// New (unsaved) rows have id = null. `dirty` tracks which codes have unsaved
// changes so the Save button only shows when needed.

interface TrackerRow {
  id: string | null
  month: string
  posts: number
  stories: number
  notes: string | null
  _dirty?: boolean
  _deleted?: boolean
}

const trackerByCode = ref<Record<string, TrackerRow[]>>({})
const trackerLoading = ref<string | null>(null)
const trackerDirty = ref<Record<string, boolean>>({})
const trackerSaving = ref<string | null>(null) // holds "code" or "id-month"

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7) // YYYY-MM
}

async function loadTrackers(code: string) {
  trackerLoading.value = code
  const { data } = await adminRpc({
    action: 'select',
    table: 'partner_monthly_content',
    match: { code },
    order: { column: 'month', ascending: false },
    limit: 200,
  })
  trackerByCode.value = {
    ...trackerByCode.value,
    [code]: (data ?? []).map((r: any) => ({
      id: r.id,
      month: r.month,
      posts: r.posts ?? 0,
      stories: r.stories ?? 0,
      notes: r.notes ?? null,
    })),
  }
  trackerLoading.value = null
}

function addTrackerMonth(code: string) {
  const list = trackerByCode.value[code] || []
  // Default to the current month, but skip it if already present.
  const m = currentMonth()
  if (!list.some((r) => r.month === m && !r._deleted)) {
    list.push({ id: null, month: m, posts: 0, stories: 0, notes: null, _dirty: true })
    trackerByCode.value = { ...trackerByCode.value, [code]: list }
  }
  trackerDirty.value = { ...trackerDirty.value, [code]: true }
}

function touchTracker(code: string, row: TrackerRow) {
  row._dirty = true
  trackerDirty.value = { ...trackerDirty.value, [code]: true }
}

async function deleteTracker(code: string, row: TrackerRow) {
  const key = (row.id || 'new') + '-' + row.month
  trackerSaving.value = key
  if (row.id) {
    await adminRpc({
      action: 'delete',
      table: 'partner_monthly_content',
      id: row.id,
    })
  }
  const list = (trackerByCode.value[code] || []).filter(
    (r) => r !== row,
  )
  trackerByCode.value = { ...trackerByCode.value, [code]: list }
  trackerSaving.value = null
}

async function saveTrackers(code: string) {
  trackerSaving.value = code
  const list = trackerByCode.value[code] || []
  for (const row of list) {
    if (!row._dirty) continue
    // Validate
    if (!/^\d{4}-\d{2}$/.test(row.month)) continue
    const posts = Math.max(0, Number(row.posts) || 0)
    const stories = Math.max(0, Number(row.stories) || 0)
    const payload = {
      code,
      month: row.month,
      posts,
      stories,
      notes: (row.notes || '').trim() || null,
    }
    if (row.id) {
      // Update existing
      const { error } = await adminRpc({
        action: 'update',
        table: 'partner_monthly_content',
        id: row.id,
        data: { posts, stories, notes: payload.notes },
      })
      if (error) { trackerSaving.value = null; return }
    } else {
      // Insert — check for (code, month) collision first.
      const { data: existing } = await adminRpc({
        action: 'select',
        table: 'partner_monthly_content',
        match: { code, month: row.month },
        limit: 1,
      })
      if (existing && existing.length) {
        // Month already exists for this code — update it instead.
        const existingId = existing[0].id
        const { error } = await adminRpc({
          action: 'update',
          table: 'partner_monthly_content',
          id: existingId,
          data: { posts, stories, notes: payload.notes },
        })
        if (error) { trackerSaving.value = null; return }
        row.id = existingId
      } else {
        const { data, error } = await adminRpc({
          action: 'insert',
          table: 'partner_monthly_content',
          data: payload,
        })
        if (error) { trackerSaving.value = null; return }
        if (data?.id) row.id = data.id
      }
    }
    row._dirty = false
  }
  trackerSaving.value = null
  trackerDirty.value = { ...trackerDirty.value, [code]: false }
}

function trackerTotals(code: string): { posts: number; stories: number } {
  return (trackerByCode.value[code] || []).reduce(
    (a, r) => ({
      posts: a.posts + (Number(r.posts) || 0),
      stories: a.stories + (Number(r.stories) || 0),
    }),
    { posts: 0, stories: 0 },
  )
}

onMounted(load)
</script>

<style scoped>
.partners { max-width: 1040px; }

.ph { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; margin-bottom: 28px; }
.ph-title { font-family: var(--serif); font-weight: 400; font-size: 34px; line-height: 1.05; letter-spacing: -0.01em; margin: 0; color: var(--text); }
.ph-sub { margin: 8px 0 0; font-size: 14px; color: var(--text-2); }

.btn-primary { font-family: var(--sans); font-size: 13px; font-weight: 500; color: #EFEAE1; background: var(--text); border: 0; border-radius: 999px; padding: 10px 18px; cursor: pointer; transition: background .15s ease; white-space: nowrap; }
.btn-primary:hover:not(:disabled) { background: var(--gold); }
.btn-primary:disabled { opacity: .5; cursor: default; }
.btn-primary.sm { padding: 8px 15px; font-size: 12.5px; }
.btn-ghost { font-family: var(--sans); font-size: 12.5px; color: var(--text); background: transparent; border: 1px solid var(--line); border-radius: 999px; padding: 6px 13px; cursor: pointer; white-space: nowrap; transition: border-color .15s ease, background .15s ease; }
.btn-ghost:hover:not(:disabled) { border-color: var(--text-3); background: rgba(22,34,70,0.03); }
.btn-ghost:disabled { opacity: .5; cursor: default; }
.btn-link { font-family: var(--sans); font-size: 12.5px; color: var(--gold); background: none; border: 0; padding: 4px 2px; cursor: pointer; }
.btn-link:hover:not(:disabled) { text-decoration: underline; }

.summary { display: grid; grid-template-columns: repeat(4, 1fr); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); margin-bottom: 32px; }
.sum { padding: 18px 0 16px; display: flex; flex-direction: column; gap: 6px; }
.sum + .sum { padding-left: 22px; border-left: 1px solid var(--line); }
.sum-n { font-family: var(--serif); font-size: 30px; line-height: 1; color: var(--text); font-variant-numeric: tabular-nums; }
.sum-l, .mini-l, .lr-l { font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--text-3); }
.accent { color: var(--gold); }

.list-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
.list-hint { font-size: 12.5px; color: var(--text-3); }
.seg { display: inline-flex; padding: 3px; border-radius: 999px; background: rgba(22,34,70,0.06); }
.seg button { font-family: var(--sans); font-size: 12.5px; color: var(--text-2); background: none; border: 0; border-radius: 999px; padding: 6px 14px; cursor: pointer; display: inline-flex; gap: 6px; align-items: center; }
.seg button.on { background: var(--surface); color: var(--text); box-shadow: 0 1px 2px rgba(22,34,70,0.12); }
.seg-n { font-size: 11px; color: var(--text-3); }

.tbl { border-top: 1px solid var(--line); }
.tr { display: grid; grid-template-columns: minmax(200px, 2.2fr) 1fr 0.8fr 0.8fr 0.7fr 0.7fr 0.9fr; align-items: center; gap: 12px; width: 100%; padding: 13px 10px; border: 0; border-bottom: 1px solid var(--line); background: none; text-align: left; font-family: var(--sans); font-size: 13.5px; color: var(--text); cursor: pointer; transition: background .12s ease; }
.tr:hover { background: rgba(22,34,70,0.035); }
.tr.sel { background: rgba(38,71,148,0.07); }
.tr.off { color: var(--text-3); }
.tr.th { cursor: default; padding-top: 10px; padding-bottom: 10px; font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--text-3); }
.tr.th:hover { background: none; }
.r { text-align: right; }
.tnum { font-variant-numeric: tabular-nums; }
.strong { font-weight: 600; }
.who { display: flex; align-items: center; gap: 11px; min-width: 0; }
.who-t { display: flex; flex-direction: column; min-width: 0; }
.who-n { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.who-h { font-size: 12px; color: var(--text-3); }
.av { width: 30px; height: 30px; flex: none; border-radius: 50%; background: var(--raised) center/cover no-repeat; display: grid; place-items: center; font-family: var(--serif); font-size: 14px; color: var(--text-2); text-transform: uppercase; }
.av.lg { width: 46px; height: 46px; font-size: 20px; }
.code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; letter-spacing: .02em; color: var(--text-2); background: rgba(22,34,70,0.05); padding: 2px 7px; border-radius: 6px; }
.pill { display: inline-block; font-size: 11.5px; padding: 3px 10px; border-radius: 999px; background: rgba(22,34,70,0.06); color: var(--text-2); white-space: nowrap; }
.pill-on { background: rgba(47,122,75,0.12); color: #2F7A4B; }
.pill-off { background: rgba(22,34,70,0.06); color: var(--text-3); }
.st-paid { background: rgba(38,71,148,0.12); color: var(--gold); }
.st-trial { background: rgba(47,122,75,0.12); color: #2F7A4B; }
.st-lapsed { color: var(--text-3); }
.empty { padding: 28px 10px; font-size: 13px; color: var(--text-3); }

.scrim { position: fixed; inset: 0; background: rgba(22,34,70,0.18); z-index: 40; }
.drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(520px, 100vw); z-index: 41; background: var(--bg); border-left: 1px solid var(--line); box-shadow: -18px 0 40px -20px rgba(22,34,70,0.25); display: flex; flex-direction: column; }
.drawer-enter-active, .drawer-leave-active { transition: transform .26s cubic-bezier(.2,.8,.2,1), opacity .2s ease; }
.drawer-enter-from, .drawer-leave-to { transform: translateX(24px); opacity: 0; }
.dr-head { display: flex; align-items: center; gap: 14px; padding: 22px 26px 18px; border-bottom: 1px solid var(--line); }
.dr-id { flex: 1; min-width: 0; }
.dr-name { font-family: var(--serif); font-weight: 400; font-size: 24px; margin: 0 0 4px; color: var(--text); }
.dr-meta { font-size: 12.5px; color: var(--text-3); }
.x { background: none; border: 0; font-size: 15px; color: var(--text-3); cursor: pointer; padding: 6px; border-radius: 8px; }
.x:hover { color: var(--text); background: rgba(22,34,70,0.05); }
.dr-body { overflow-y: auto; padding: 4px 26px 40px; }
.block { padding: 20px 0; border-bottom: 1px solid var(--line); }
.block:last-child { border-bottom: 0; }
.bt { font-family: var(--sans); font-size: 10.5px; font-weight: 500; letter-spacing: .14em; text-transform: uppercase; color: var(--text-3); margin: 0 0 12px; display: flex; gap: 8px; }
.bt-n { color: var(--text-2); }

.mini { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
.mini > div { display: flex; flex-direction: column; gap: 4px; }
.mini-n { font-family: var(--serif); font-size: 24px; line-height: 1; color: var(--text); font-variant-numeric: tabular-nums; }
.stack { display: flex; height: 6px; border-radius: 999px; overflow: hidden; background: rgba(22,34,70,0.08); }
.stack span { height: 100%; }
.sg { background: #9AA0B8; } .st { background: #2F7A4B; } .sp { background: #264794; } .sw { background: #D3CFC3; }
.legend { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 10px; font-size: 11.5px; color: var(--text-3); }
.legend i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; vertical-align: 0; }

.linkrow { display: flex; align-items: center; gap: 10px; padding: 10px 0; }
.linkrow + .linkrow { border-top: 1px dashed var(--line); }
.lr-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.lr-v { font-size: 13px; color: var(--text); overflow-wrap: anywhere; }
.muted { color: var(--text-3); }
.mono { font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; }
.note { font-size: 12.5px; color: var(--text-3); margin: 6px 0 0; line-height: 1.5; }

.deal { display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px; margin-bottom: 8px; border-radius: 12px; background: var(--surface); }
.deal.ended { opacity: .55; }
.deal-t { flex: 1; display: flex; flex-direction: column; gap: 3px; font-size: 13px; color: var(--text); }
.deal-n { font-size: 12px; color: var(--text-3); }

.form { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 14px; margin-top: 12px; }
.f { display: flex; flex-direction: column; gap: 6px; font-size: 11.5px; color: var(--text-2); }
.f.wide { grid-column: 1 / -1; }
.f input, .f select, .picker input, .mi { font-family: var(--sans); font-size: 13.5px; color: var(--text); background: var(--surface); border: 1px solid transparent; box-shadow: inset 0 0 0 1px var(--line); border-radius: 10px; padding: 9px 11px; outline: none; transition: box-shadow .15s ease; width: 100%; box-sizing: border-box; }
.f input:focus, .f select:focus, .picker input:focus, .mi:focus { box-shadow: inset 0 0 0 1.5px var(--gold); }
.actions { display: flex; align-items: center; justify-content: flex-end; gap: 10px; margin-top: 14px; }
.actions .note { margin: 0 auto 0 0; }
.err { font-size: 12.5px; color: #B3261E; margin-right: auto; }
.ok { font-size: 12.5px; color: #2F7A4B; }

.picker { margin: 4px 0 8px; }
.picker-in { display: flex; gap: 8px; align-items: center; }
.picker-list { margin-top: 6px; border-radius: 10px; background: var(--surface); overflow: hidden; }
.picker-row { display: flex; gap: 10px; width: 100%; padding: 9px 12px; border: 0; border-bottom: 1px solid var(--line); background: none; font-family: var(--sans); font-size: 13px; color: var(--text); text-align: left; cursor: pointer; }
.picker-row:hover { background: rgba(38,71,148,0.06); }

.mrow { display: grid; grid-template-columns: 130px 86px 86px 1fr auto; gap: 8px; align-items: end; margin-bottom: 8px; }
.mi-l { display: flex; flex-direction: column; gap: 4px; font-size: 10.5px; color: var(--text-3); }
.mi { padding: 7px 9px; font-size: 13px; }

.people { display: flex; flex-direction: column; }
.person { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; align-items: center; padding: 9px 0; border-bottom: 1px solid var(--line); font-size: 13px; }
.person:last-child { border-bottom: 0; }
.p-n { color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.p-d { color: var(--text-3); font-size: 12px; font-variant-numeric: tabular-nums; }

@media (max-width: 760px) {
  .ph { flex-direction: column; align-items: flex-start; }
  .summary { grid-template-columns: 1fr 1fr; }
  .sum:nth-child(3) { padding-left: 0; border-left: 0; }
  .tr { grid-template-columns: 1.6fr 0.6fr 0.6fr 0.8fr; }
  .tr > :nth-child(2), .tr > :nth-child(4), .tr > :nth-child(6) { display: none; }
  .list-hint { display: none; }
  .mrow { grid-template-columns: 1fr 1fr; }
}
</style>
