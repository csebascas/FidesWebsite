<script setup lang="ts">
import PaperShell from '../components/PaperShell.vue'
</script>

<template>
  <PaperShell>
  <article class="legal">
    <h1>Privacy Policy</h1>
    <p class="updated">Last updated: December 19, 2026</p>

    <p>
      Fides ("we," "our," or "us") is committed to protecting your privacy.
      This Privacy Policy explains how we collect, use, and safeguard your
      information when you use the Fides mobile application (the "App").
    </p>

    <h2>1. Information We Collect</h2>
    <p>
      <strong>Account information.</strong> When you create an account, we collect
      your email address and authentication credentials. If you sign in with
      Apple, we receive only the information Apple provides (which may include a
      private relay email). If you sign in with Google, we receive your name,
      email address, and profile photo.
    </p>
    <p>
      <strong>Learning data.</strong> We collect information about your learning
      progress, including lessons completed, quiz responses, review schedules,
      streaks, XP earned, and saint unlocks. This data is used to personalize
      your experience and optimize your learning.
    </p>
    <p>
      <strong>Prayer journal entries.</strong> If you use the prayer journal
      feature, your intentions and reflections are stored in your account. This
      content is private to you and is never shared with third parties or used
      for advertising.
    </p>
    <p>
      <strong>AI debate content (Disputatio).</strong> Disputatio is an
      AI-powered feature where you practice apologetics by debating an AI
      "skeptic." When you take part in a round, the arguments you type or speak
      are sent to our AI providers to generate the skeptic's replies and to score
      your performance. We store a summary of each completed debate in your
      account — the topic, the persona you faced, the outcome, notes on the
      strongest and weakest points of your argument, and the resulting rating
      change — so you can review your history. We do not store the full
      turn-by-turn text of your arguments on our servers.
    </p>
    <p>
      <strong>Voice input.</strong> Disputatio lets you speak your arguments
      instead of typing. Your speech is converted to text by your device's
      built-in speech recognition (provided by Apple on iOS or Google on
      Android). Depending on your device and its settings, this transcription may
      happen entirely on your device or be processed by Apple or Google under
      their own privacy policies. Only the resulting text — not your raw audio —
      is sent to our servers. When you have voice replies enabled, the AI
      skeptic's reply text is sent to OpenAI to generate the spoken audio you
      hear.
    </p>
    <p>
      <strong>Device information.</strong> We collect device type, operating
      system version, app version, and push notification tokens to deliver
      notifications you have opted into.
    </p>
    <p>
      <strong>Crash and performance data.</strong> We use Sentry to collect
      crash reports and performance diagnostics. A report includes the error and
      stack trace, the screen you were on, app version, device model and
      operating system. It is linked to your account ID only, never your name or
      email. We strip typed text, screenshots and IP addresses before a report
      is sent. It is used solely to diagnose and fix bugs.
    </p>
    <p>
      <strong>Usage analytics.</strong> We use PostHog and Google Firebase
      Analytics to understand how the App is used, for example which screens
      are opened, which lessons are finished and where people stop during
      setup. Events are linked to your account ID, never your name or email.
      We do not record your screen, and we never send what you type (prayers,
      journal entries, notes, questions or searches) to these services.
    </p>
    <p>
      <strong>Email.</strong> We send account emails (such as sign-in codes and
      password resets) and, if you leave them on, a small number of other
      emails such as a welcome note and a Sunday letter. You can turn these off
      in the App or with the unsubscribe link in any of them. Emails are
      delivered by Resend.
    </p>
    <p>
      <strong>Our website.</strong> When you open an invite or download link on
      joinfides.com, we record the visit: device type, the browser's user agent,
      the referring page, the invite code if there is one, and an approximate
      location (country, region and city) derived from your IP address. We use
      this to count downloads and to give invite rewards to the right person.
      The website does not set advertising or tracking cookies.
    </p>
    <p>
      <strong>Local storage.</strong> Certain preferences and cached data
      (accessibility settings, streak state, onboarding progress) are stored
      locally on your device using MMKV and are never transmitted to our servers.
    </p>

    <h2>2. How We Use Your Information</h2>
    <ul>
      <li>To provide and maintain the App and your learning progress</li>
      <li>To schedule reviews and personalize your lesson queue</li>
      <li>To operate AI-powered features such as Disputatio — generating debate responses, converting speech to text and text to speech, and scoring your arguments</li>
      <li>To send push notifications you have opted into (streak reminders, review alerts)</li>
      <li>To process subscriptions and payments (handled by Apple and Google; we do not store payment information)</li>
      <li>To diagnose crashes and improve App stability via Sentry</li>
      <li>To understand how the App is used and improve it, via PostHog and Firebase Analytics</li>
      <li>To send account emails and, if you leave them on, other emails from Fides</li>
      <li>To count website visits and downloads and credit invite rewards</li>
      <li>To manage subscription paywalls via Superwall</li>
      <li>To respond to support requests</li>
    </ul>

    <h2>3. Legal Basis for Processing (GDPR)</h2>
    <p>
      If you are located in the European Economic Area (EEA), United Kingdom, or
      Switzerland, we process your personal data on the following legal bases:
    </p>
    <ul>
      <li><strong>Contract performance</strong> — to provide the App, maintain your account, and deliver subscription features you have purchased</li>
      <li><strong>Legitimate interests</strong> — to improve the App, diagnose crashes, and prevent fraud, where these interests are not overridden by your rights</li>
      <li><strong>Consent</strong> — to send push notifications and, where required, to process crash and analytics data. You may withdraw consent at any time</li>
      <li><strong>Legal obligation</strong> — to comply with applicable laws, such as tax and accounting requirements for subscription payments</li>
    </ul>

    <h2>4. Data Storage and Security</h2>
    <p>
      Your data is stored securely using Supabase (hosted on AWS). All data is
      encrypted at rest and in transit using TLS 1.2+. Authentication is handled
      through Supabase Auth with industry-standard practices including bcrypt
      password hashing and JWT tokens. We enforce row-level security policies so
      that users can only access their own data.
    </p>

    <h2>5. Third-Party Services</h2>
    <p>We share data with the following third-party processors:</p>
    <ul>
      <li><strong>Supabase</strong> (AWS US regions) — database, authentication, backend infrastructure, and edge functions</li>
      <li><strong>Anthropic</strong> (Claude) — AI processing for the Disputatio debate feature. The argument text you submit during a round is sent to Anthropic to generate the skeptic's replies and score your performance</li>
      <li><strong>OpenAI</strong> — text-to-speech, and where applicable speech-to-text, for Disputatio voice mode</li>
      <li><strong>Apple / Google</strong> — on-device or platform speech recognition when you use voice input, subject to their respective privacy policies</li>
      <li><strong>Sentry</strong> (US) — crash reporting and performance diagnostics</li>
      <li><strong>PostHog</strong> (US) — product analytics for the App and invite links on our website</li>
      <li><strong>Google Firebase</strong> — Analytics for app usage</li>
      <li><strong>Resend</strong> — email delivery</li>
      <li><strong>Vercel</strong> — hosting for joinfides.com</li>
      <li><strong>Superwall</strong> — paywall presentation and subscription event tracking</li>
      <li><strong>Apple App Store / Google Play Store</strong> — payment processing for subscriptions. We receive confirmation of purchase status but never see or store your payment details</li>
      <li><strong>Expo (EAS)</strong> — push notification delivery via Expo Push Service</li>
    </ul>
    <p>
      Our AI providers (Anthropic and OpenAI) process the content you submit
      only to return a response to you. Under our agreements with them, this
      content is not used to train their models. They may retain it transiently
      for abuse monitoring in accordance with their own policies.
    </p>
    <p>
      We do not sell, rent, or trade your personal information to any third
      party. We do not use your data for advertising. We do not participate in
      data broker networks.
    </p>

    <h2>6. International Data Transfers</h2>
    <p>
      Your data may be transferred to and processed in the United States, where
      our infrastructure providers (Supabase, Sentry, PostHog, Firebase, Expo, Resend, Vercel) operate. For users
      in the EEA/UK, these transfers are protected by Standard Contractual
      Clauses (SCCs) as adopted by the European Commission, or equivalent
      safeguards provided by our processors.
    </p>

    <h2>7. Data Retention</h2>
    <p>
      We retain your account data for as long as your account is active. If you
      delete your account, we will delete your personal data within 30 days.
      Crash reports are kept for up to 90 days. Anonymized, aggregated data (e.g.,
      total lesson completions) may be retained indefinitely. We may retain
      certain data longer where required by law (e.g., transaction records for
      tax purposes).
    </p>
    <p>
      Debate summaries from Disputatio are retained with your account and are
      deleted when you delete your account. Content sent to our AI providers to
      generate a response is retained only transiently by those providers under
      their own retention policies; we do not keep a copy of the raw arguments
      you submit.
    </p>

    <h2>8. Your Rights</h2>
    <p>Depending on your location, you may have the right to:</p>
    <ul>
      <li><strong>Access</strong> the personal data we hold about you</li>
      <li><strong>Rectify</strong> inaccurate or incomplete data</li>
      <li><strong>Delete</strong> your account and associated data ("right to erasure")</li>
      <li><strong>Port</strong> your data in a machine-readable format</li>
      <li><strong>Restrict or object</strong> to certain processing activities</li>
      <li><strong>Withdraw consent</strong> for push notifications or analytics at any time</li>
      <li><strong>Lodge a complaint</strong> with your local data protection authority</li>
    </ul>
    <p>
      <strong>For California residents (CCPA/CPRA):</strong> You have the right
      to know what personal information we collect, request deletion, and opt out
      of the sale of personal information. We do not sell personal information.
      To exercise any of these rights, contact us at
      <a href="mailto:support@joinfides.com">support@joinfides.com</a>.
    </p>

    <h2>9. Children's Privacy</h2>
    <p>
      Fides is not directed to children under 13 (or under 16 in the EEA). We do
      not knowingly collect personal information from children under these ages.
      If you believe we have inadvertently collected such information, please
      contact us and we will promptly delete it.
    </p>

    <h2>10. Push Notifications</h2>
    <p>
      We send push notifications only for features you have explicitly enabled
      (streak reminders, review alerts, achievement notifications). You can
      disable any or all notifications in the App's settings or through your
      device's system notification settings at any time.
    </p>

    <h2>11. Changes to This Policy</h2>
    <p>
      We may update this Privacy Policy from time to time. We will notify you of
      material changes by posting the updated policy in the App and updating the
      "Last updated" date above. For significant changes, we will provide
      additional notice (such as an in-app notification). Your continued use of
      the App after changes constitutes acceptance of the updated policy.
    </p>

    <h2>12. Contact Us</h2>
    <p>
      If you have questions about this Privacy Policy, wish to exercise your data
      rights, or need to reach our data protection contact, email us at
      <a href="mailto:support@joinfides.com">support@joinfides.com</a>.
    </p>
  </article>
  </PaperShell>
</template>

<style scoped>
.legal { max-width: 680px; margin: 0 auto; padding: clamp(40px, 8vw, 88px) 24px 96px; }
.legal h1 { font-family: var(--serif); font-weight: 400; font-size: clamp(40px, 6vw, 60px); line-height: 1.02; letter-spacing: -0.02em; margin: 0 0 14px; }
.updated { font-size: 13px; color: var(--ink-2); margin: 0 0 48px; padding-bottom: 28px; border-bottom: 1px solid var(--hair); }
.legal h2 { font-family: var(--serif); font-weight: 500; font-size: 24px; line-height: 1.2; letter-spacing: -0.01em; margin: 52px 0 14px; scroll-margin-top: 90px; }
.legal p, .legal li { font-size: 16px; line-height: 1.7; color: var(--ink-2); }
.legal p { margin: 0 0 16px; }
.legal ul { margin: 0 0 16px; padding-left: 20px; }
.legal li { margin-bottom: 6px; }
.legal li::marker { color: var(--lapis); }
.legal strong { color: var(--ink); font-weight: 600; }
.legal a { color: var(--lapis); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
.legal a:hover { color: var(--ink); }
</style>
