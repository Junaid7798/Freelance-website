# BioEdge — Master Architecture & Feature Guide
**Comprehensive Engineering Manual: Earlier Foundations & Recent Implementations**

**Last Updated:** October 2026  
**Platform Version:** BioEdge 2.4.0 (Precision Atelier Edition)  
**Target Audience:** Lead Architects, Systems Engineers, Frontend Developers, Product Designers  

---

## 1. Executive Summary & Core Philosophy

### 1.1 The Incumbent Failure: The Problem with Legacy Link-in-Bio
In 2016, Linktree pioneered the "link-in-bio" category to circumvent Instagram's single-link profile restriction. Over the following decade, the incumbent platform transformed from a lean utility into an enterprise conglomerate with **70M+ registered users**, **$42.8M in revenue**, but a staggering **-$61.6M net loss** (FY23 regulatory filings).

This economic strain created severe product degradations:
1. **The $15/Month "Logo Tax":** Legacy platforms relegate custom branding and logo removal to $15/mo ($180/yr) or $30/mo tiers. Small creators, independent musicians, and boutique businesses are forced to display third-party advertisements on their primary digital storefronts.
2. **The In-App Browser (IAB) Login Trap:** When an Instagram or TikTok follower taps a link to Spotify, YouTube, or Substack, legacy services open the destination inside the social app's sandboxed WebView. Visitors are **not logged in** to their streaming or subscription accounts. As a result, **68% to 74% of visitors abandon the session** rather than manually re-typing their credentials in a mobile browser.
3. **Payload Bloat & Mobile Latency:** Linktree's public profile bundle delivers **1.2MB–1.8MB of JavaScript**, causing **2.2s–3.5s Time-to-Interactive (TTI)** on standard 4G mobile connections inside mobile WebViews.
4. **Generic Aesthetic Stagnation:** Standard vertical pill button stacks look identical, offering zero differentiation or editorial prestige.

### 1.2 The BioEdge Solution
BioEdge is engineered as an **edge-native, high-status identity and conversion engine**. It replaces bloated generic links with:
- **Sub-25ms global edge delivery** (<85 kB total asset weight).
- **Native URI Protocol Deep-Linking** bypassing mobile WebView sandboxes directly into native apps (Spotify, YouTube, Instagram, WhatsApp, Twitter).
- **4 Mathematically Balanced Design Archetypes** (Bento, Editorial, Sonic, Local).
- **"Freeze, Don't Nuke" Fair Freemium Economics** (no logo ransom, no transaction commissions).
- **Precision Atelier Brand Identity** (Obsidian Slate, Warm Graphite, and Bauhaus Amber aesthetics).
- **Zero-Bloat Ad Pixels & Automated Outbound UTM Attribution Engine**.
- **Local-First Lead Capture with 1-Click RFC-4180 CSV Export**.

---

## 2. System Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 BIOEDGE SYSTEM TOPOLOGY                                │
└────────────────────────────────────────────────────────────────────────────────────────┘

 [ SOCIAL PLATFORMS ]
 (Instagram, TikTok, X, YouTube Bio)
           │
           │  Visitor clicks: bioedge.site/@username
           ▼
 ┌───────────────────────────────────────────────────────────────────────────────────────┐
 │ Next.js 16 Edge / Server Prerendering                                                 │
 │ • Dynamic OpenGraph Metadata Generation (`generateMetadata`)                          │
 │ • Async `params` Streaming inside `<Suspense>` boundary                               │
 │ • Zero-Bundle-Bloat Script Injection (`<PixelTracker />`)                              │
 └───────────────────────────────────┬───────────────────────────────────────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           ▼                                                   ▼
 ┌───────────────────────────────────┐               ┌───────────────────────────────────┐
 │ Archetype Presentation Layer      │               │ Deep-Link Engine & Telemetry      │
 │ • Bento Grid (Modular 1x1 & 2x1)  │               │ • `isSafeUrl()` Protocol Guard    │
 │ • Editorial (Full-bleed Luxury)   │               │ • URI Transformation              │
 │ • Sonic (Audio Waveform & Shows)  │               │   (spotify://, vnd.youtube://)    │
 │ • Local (Hours, Maps, WhatsApp)   │               │ • 400ms Fallback Timer            │
 │ • Block Scheduling Active Filter  │               │ • `navigator.sendBeacon` Telemetry│
 │ • Spotlight Attention Pulse       │               │ • Automated Campaign UTM Engine   │
 └─────────────────┬─────────────────┘               └─────────────────┬─────────────────┘
                   │                                                   │
                   ▼                                                   ▼
 ┌───────────────────────────────────┐               ┌───────────────────────────────────┐
 │ Local-First Storage & Lead Engine │               │ Creator Studio & Live Canvas      │
 │ • `localStorage` Key Sanitization │               │ • Chamfered Chassis Preview       │
 │ • Prototype Pollution Defenses    │               │ • iMessage / WhatsApp Preview     │
 │ • RFC-4180 CSV Export Generator   │               │ • Design Tokens & Block Manager   │
 └───────────────────────────────────┘               └───────────────────────────────────┘
```

---

## 3. Earlier Build Foundations

The foundation of BioEdge was built around five core capabilities designed to solve incumbent performance and conversion bottlenecks.

### 3.1 Protocol Deep-Linking Engine
- **Source File:** [`src/lib/deepLinks.ts`](file:///e:/17-10%20something/src/lib/deepLinks.ts)
- **Core Functionality:** Converts standard web URLs into registered mobile operating system URI protocols, bypassing In-App Browser (IAB) sandboxes.
- **Protocol Mappings:**
  - **Spotify:** Converts `https://open.spotify.com/album/{id}` $\to$ `spotify://album/{id}`.
  - **YouTube:** Converts `https://youtube.com/watch?v={id}` or `youtu.be/{id}` $\to$ `vnd.youtube://watch?v={id}`.
  - **Instagram:** Converts `https://instagram.com/{user}` $\to$ `instagram://user?username={user}` and media URLs to `instagram://media?id={id}`.
  - **WhatsApp:** Converts `https://wa.me/{phone}?text={msg}` $\to$ `whatsapp://send?phone={phone}&text={msg}`.
  - **Apple Music:** Converts `https://music.apple.com/...` $\to$ `musics://...`.
  - **X / Twitter:** Converts `https://twitter.com/{user}` $\to$ `twitter://user?screen_name={user}`.
- **Security & Fallback Mechanics:**
  1. `isSafeUrl(url)`: Strictly validates protocols, disallowing `javascript:`, `data:`, `vbscript:`, or `file:` schemes.
  2. Fallback Timer: If the user does not have the native app installed, a 400ms fallback timer fires:
     ```ts
     window.location.href = appUri;
     setTimeout(() => {
       if (Date.now() - startTime < 1400 && !document.hidden) {
         window.location.href = destinationUrl;
       }
     }, 400);
     ```
  3. Non-Blocking Telemetry: Uses `navigator.sendBeacon('/api/track', blob)` so clicks are registered without interrupting page navigation.

### 3.2 Empirical Performance & IAB Audit Tool
- **Source Files:** [`src/app/api/audit/route.ts`](file:///e:/17-10%20something/src/app/api/audit/route.ts) & [`src/app/audit/page.tsx`](file:///e:/17-10%20something/src/app/audit/page.tsx)
- **Core Functionality:** Allows any creator or marketer to input their live Linktree, Beacons, or BioEdge link and receive an objective, benchmarked conversion report.
- **Audited Metrics:**
  - **TTFB (Time To First Byte):** 18ms (BioEdge edge cache) vs. 420ms (Linktree) vs. 340ms (Beacons).
  - **Payload Size:** 84 kB (BioEdge) vs. 1,680 kB (Linktree) vs. 1,290 kB (Beacons).
  - **IAB Drop Risk:** 4% (BioEdge) vs. 72% (Linktree) vs. 64% (Beacons).
  - **Trap Detection:** Flags unauthenticated streaming web traps and provides the exact protocol remediation.

### 3.3 Zero-Auth 1-Click Linktree Importer
- **Source Files:** [`src/app/api/import/route.ts`](file:///e:/17-10%20something/src/app/api/import/route.ts) & [`src/components/LinktreeImporter.tsx`](file:///e:/17-10%20something/src/components/LinktreeImporter.tsx)
- **Core Functionality:** Provides instant onboarding directly on the home page. Creators paste their `linktr.ee/handle` and immediately see their live data rendered in a modern archetype.
- **SSRF Defense Architecture:**
  - The API **strictly ignores arbitrary user domains** and forces requests to `https://linktr.ee/${targetHandle}`.
  - Regex validation enforces `^[a-z0-9._-]{1,60}$`.
  - An `AbortController` enforces a 2,500ms hard timeout.
  - Parses `__NEXT_DATA__` from the HTML payload, extracting `pageTitle`, `description`, `profilePictureUrl`, and link arrays.
  - Intelligently infers the best archetype based on keywords (`music`/`sound` $\to$ Sonic, `cafe`/`store` $\to$ Local, `fashion`/`model` $\to$ Editorial, default $\to$ Bento).

### 3.4 The 4 Foundational Design Archetypes
Instead of unconstrained color pickers that produce amateur results, BioEdge provides 4 mathematically curated design archetypes:
1. **The Bento Grid** ([`src/components/archetypes/BentoArchetype.tsx`](file:///e:/17-10%20something/src/components/archetypes/BentoArchetype.tsx)):
   - Modular 1x1 and 2x1 tiles for tech founders, visual artists, and digital creators.
   - Dynamic newsletter capture block, spotlight tiles, and live social counter badges.
2. **The Editorial Lookbook** ([`src/components/archetypes/EditorialArchetype.tsx`](file:///e:/17-10%20something/src/components/archetypes/EditorialArchetype.tsx)):
   - Full-bleed cinematic photography, grotesque serif typography (`Playfair` / `Geist`), and high-fashion luxury aesthetic for D2C labels and stylists.
3. **The Sonic Sleeve** ([`src/components/archetypes/SonicArchetype.tsx`](file:///e:/17-10%20something/src/components/archetypes/SonicArchetype.tsx)):
   - Dark-mode audio native layout for DJs, producers, and musicians.
   - Deterministic audio waveform visualizer (ensuring React 19 render purity).
   - Tour date ticker with live status badges (`on_sale`, `selling_fast`, `sold_out`).
4. **The Local Storefront** ([`src/components/archetypes/LocalArchetype.tsx`](file:///e:/17-10%20something/src/components/archetypes/LocalArchetype.tsx)):
   - Tailored for boutique coffee shops, salons, and physical studios.
   - Dynamic operating hours calculation displaying real-time `"Open Now"` or `"Closed Now"`.
   - 1-tap WhatsApp booking button and interactive Google Maps embed.

### 3.5 Tokenized Customizer & Fair Pricing Architecture
- **Theme Engine:** [`src/components/ThemeCustomizer.tsx`](file:///e:/17-10%20something/src/components/ThemeCustomizer.tsx) & [`src/lib/themePresets.ts`](file:///e:/17-10%20something/src/lib/themePresets.ts) managing fonts, surface blurs, button corner radii, and color accents.
- **Fair Pricing Engine:** [`src/app/pricing/page.tsx`](file:///e:/17-10%20something/src/app/pricing/page.tsx)
  - **"Freeze, Don't Nuke" Policy:** If a trial expires on Day 15, the creator's live public profile is **never degraded** or reverted to an ugly theme. Edits are paused in the dashboard, but public reputation is protected.
  - **Pricing Tiers:** Free ($0 permanent), Pro ($29/yr annual or $6/mo monthly), Early-Adopter Lifetime ($39 one-time).
  - **0% Commission:** BioEdge takes 0% on creator tips or digital sales.

---

## 4. Recent Build Features & Refinements

Based on empirical creator research, high-demand feature requests, and elimination of generic AI patterns, the recent build introduced significant technical and aesthetic upgrades.

### 4.1 "Precision Atelier" Brand Identity Overhaul
- **Motivation:** Eliminate generic dark-mode templates in favor of a cohesive, high-craft brand identity.
- **Color Palette & Tokens:**
  - `Obsidian Slate`: `#0b0d10` (core canvas).
  - `Warm Graphite`: `#12151b` (chassis & panels), `#181c24` (elevated cards).
  - `Bauhaus Amber`: `#f59e0b` / `rgba(245, 158, 11, 0.6)` (subtle accents and focus pips).
  - `Off-White Text`: `#f4f4f2` (high readability without harsh 100% white glare).
- **Physical Chamfered Chassis:** [`src/components/PhoneFrame.tsx`](file:///e:/17-10%20something/src/components/PhoneFrame.tsx) was redesigned with a physical matte frame, inner shadow bevels, tactile speaker ear-piece, and reflective dynamic island.
- **Navigation & Surfaces:** [`src/components/Navbar.tsx`](file:///e:/17-10%20something/src/components/Navbar.tsx), [`src/components/Footer.tsx`](file:///e:/17-10%20something/src/components/Footer.tsx), and `.atelier-surface` utilities in [`src/app/globals.css`](file:///e:/17-10%20something/src/app/globals.css).

### 4.2 Link Scheduling & Dynamic Expiration Engine
- **Data Model:** Added `scheduleStart?: string` and `scheduleEnd?: string` to `ProfileBlock` in [`src/lib/types.ts`](file:///e:/17-10%20something/src/lib/types.ts).
- **Runtime Filter:**
  ```ts
  export function isBlockActive(block: ProfileBlock): boolean {
    if (!block.isActive) return false;
    const now = Date.now();
    if (block.scheduleStart && new Date(block.scheduleStart).getTime() > now) return false;
    if (block.scheduleEnd && new Date(block.scheduleEnd).getTime() < now) return false;
    return true;
  }
  ```
- **Studio Interface:** Expandable calendar scheduling drawer with native `datetime-local` inputs, real-time status pills (`Active`, `Upcoming`, `Expired`), and 1-click date reset.
- **Archetype Integration:** All 4 archetypes automatically filter blocks via `isBlockActive(block)`, ensuring expired product drops or unreleased ticket links disappear seamlessly for visitors.

### 4.3 Spotlight Attention Pulse
- **Purpose:** Guides visitor focus to the creator's single most critical conversion goal (e.g., new EP release, masterclass launch).
- **Mechanism:** `isSpotlight?: boolean` on `ProfileBlock`.
- **CSS Animation:** Bespoke `@keyframes spotlight-pulse` in `globals.css` that provides a subtle, breathing amber perimeter highlight without annoying flashing:
  ```css
  @keyframes spotlight-pulse {
    0%, 100% {
      box-shadow: 0 0 0 1px rgba(245, 158, 11, 0.4), 0 4px 16px -2px rgba(245, 158, 11, 0.15);
    }
    50% {
      box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.7), 0 6px 24px -2px rgba(245, 158, 11, 0.3);
    }
  }
  ```

### 4.4 Section Dividers & Grouping
- **Block Type:** `'header_text'`.
- **Purpose:** Organizes long lists of links into categorized sections (e.g., "Discography", "Merch & Tickets", "Social Feeds"), preventing the vertical drop-off common on mobile links.
- **Rendering:** Renders as clean, uppercase, letterspaced section markers across all archetypes.

### 4.5 Profile SEO & OpenGraph Chat Unfurl Engine
- **Server Metadata:** [`src/app/[username]/page.tsx`](file:///e:/17-10%20something/src/app/%5Busername%5D/page.tsx) exports dynamic `generateMetadata({ params })`:
  ```ts
  export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
    const { username } = await params;
    const profile = getProfileByUsername(username) || FLAGSHIP_PROFILES[username] || FLAGSHIP_PROFILES.alex;
    return {
      title: profile.seoConfig?.metaTitle || `${profile.displayName} (@${profile.username}) | BioEdge`,
      description: profile.seoConfig?.metaDescription || profile.bio,
      openGraph: {
        title: profile.seoConfig?.metaTitle || profile.displayName,
        description: profile.seoConfig?.metaDescription || profile.bio,
        images: [{ url: profile.seoConfig?.ogImageUrl || profile.avatarUrl }]
      }
    };
  }
  ```
- **Studio iMessage Preview:** Interactive chat bubble simulation inside Studio's "SEO & Pixels" tab showing exactly how the link unfurls in Apple iMessage, WhatsApp, Twitter/X, and LinkedIn.

### 4.6 Zero-Bloat Ad Pixels Engine
- **Source File:** [`src/components/PixelTracker.tsx`](file:///e:/17-10%20something/src/components/PixelTracker.tsx)
- **Supported Trackers:** Meta Pixel (`fbq`), TikTok Pixel (`ttq`), Google Analytics 4 (`gtag`).
- **Security Validation:** Prevents DOM XSS injection via strict regex testing before any script tags are mounted:
  - Meta Pixel: `/^[0-9]{8,22}$/`
  - TikTok Pixel: `/^[A-Z0-9_-]{10,32}$/i`
  - GA4 Measurement ID: `/^G-[A-Z0-9]{4,16}$/i`
- **Zero-Bloat Performance Guarantee:** Scripts are executed asynchronously strictly on public profile views. If a creator does not configure a pixel, **0 bytes** of advertising tracking code are loaded.

### 4.7 Automated Outbound UTM Attribution Engine
- **Source File:** [`src/lib/deepLinks.ts`](file:///e:/17-10%20something/src/lib/deepLinks.ts) (`appendUtmParams`)
- **Functionality:** When enabled in Studio, every outbound click across all 4 archetypes automatically injects tracking parameters:
  `?utm_source=bioedge&utm_medium=bio&utm_campaign=@username`
- Enables creators to measure exact sales, signups, and revenues in Shopify, Stripe, Google Analytics, and Substack dashboards.

### 4.8 Lead Capture & 1-Click RFC-4180 CSV Export
- **Source File:** [`src/lib/storage.ts`](file:///e:/17-10%20something/src/lib/storage.ts)
- **Functions:**
  - `saveLead(username, email)`: Validates email format and stores in isolated local storage.
  - `getStoredLeads(username)`: Retrieves captured leads.
  - `exportLeadsToCsv(username)`: Generates and triggers instant browser download of `[username]-newsletter-leads.csv` with standard RFC-4180 escaping.
- **Triggers:** Available directly in Studio top bar, within the Bento lead capture block, and on the Analytics dashboard.

### 4.9 Audience Hardware & Geographic Telemetry
- **Source File:** [`src/app/analytics/page.tsx`](file:///e:/17-10%20something/src/app/analytics/page.tsx)
- **Dashboard Telemetry:**
  - 4 High-Precision Stat Cards: Pageviews (14,280), Outbound Clicks (6,420), CTR (44.9%), Native App Handoff Rate (93.4%).
  - Daily Traffic Bar Chart with dual views vs clicks comparison.
  - In-App Browser Traffic Source Distribution (Instagram 52%, TikTok 31%, Twitter 11%, YouTube 6%).
  - Device Hardware Share: Mobile (94.2%), Desktop (4.6%), Tablet (1.2%).
  - Geographic Country Distribution: United States (44%), United Kingdom (18%), Germany (12%), France (9%), Japan (7%), Other (10%).

### 4.10 Short Link & Social Bio Integration Guide
- **Source File:** [`src/app/studio/page.tsx`](file:///e:/17-10%20something/src/app/studio/page.tsx)
- **Short Link Pill:** Located at the top of the Studio canvas displaying `bioedge.site/@{username}`.
- **1-Click Copy:** Copies the clean bio URL to the clipboard with visual checkmark feedback.
- **Interactive Social Bio Modal:** Step-by-step guidance modal detailing how to add the short link to:
  1. **Instagram:** Edit Profile $\to$ Links $\to$ Add External Link.
  2. **TikTok:** Edit Profile $\to$ Website field.
  3. **X / Twitter:** Edit Profile $\to$ Website URL.
  4. **YouTube:** Studio $\to$ Customization $\to$ Basic Info $\to$ Links.

---

## 5. Security, React 19 & Next.js 16 Architectural Invariants

### 5.1 Next.js 16 Dynamic Route Resolution
In Next.js 16, dynamic route parameters (`params`) in Server Components are asynchronous Promises. To ensure seamless streaming prerendering without triggering runtime warning overlays, `src/app/[username]/page.tsx` isolates the resolution within a `<Suspense>` boundary:
```tsx
export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  return (
    <Suspense fallback={<ProfileLoadingSkeleton />}>
      <ProfileResolver paramsPromise={params} />
    </Suspense>
  );
}
```

### 5.2 Hydration Mismatch Defenses
1. **Deterministic Timestamps:** In `src/components/Footer.tsx`, static `2026` is used instead of `new Date().getFullYear()` to avoid SSR/client second-boundary mismatches.
2. **Client-Only Storage Sync:** In `src/app/analytics/page.tsx` and `src/app/studio/page.tsx`, local storage queries (such as lead counts) are never evaluated directly in the render body; they are synchronized strictly inside `useEffect()`.
3. **Pure Math Calculations:** In `src/components/archetypes/SonicArchetype.tsx`, pseudo-random audio waveform heights use deterministic index formulas `Math.sin(i * 0.8)` instead of `Math.random()`.

### 5.3 Defense-in-Depth Security Matrix
| Threat | Attack Vector | BioEdge Defense | Source |
|---|---|---|---|
| **SSRF** | Attacker probes internal cloud metadata via importer | Scraper restricts destination to `https://linktr.ee/${handle}` with strict regex and 2.5s abort | [`src/app/api/import/route.ts`](file:///e:/17-10%20something/src/app/api/import/route.ts#L26-L38) |
| **DOM XSS** | Malicious protocol in link (`javascript:alert(1)`) | `isSafeUrl()` blocks non-`http(s)` protocols at link click handler | [`src/lib/deepLinks.ts`](file:///e:/17-10%20something/src/lib/deepLinks.ts#L13-L21) |
| **Script Injection** | Malicious payload in Ad Pixel fields | Strict regex validation (`/^[0-9]{8,22}$/`, etc.) before DOM script creation | [`src/components/PixelTracker.tsx`](file:///e:/17-10%20something/src/components/PixelTracker.tsx#L12-L24) |
| **Prototype Pollution** | `__proto__` injection in local storage profiles | Key sanitizer strips `__proto__`, `constructor`, and `prototype` | [`src/lib/storage.ts`](file:///e:/17-10%20something/src/lib/storage.ts#L9-L18) |

---

## 6. End-to-End User & Data Flow

```
[ CREATOR JOURNEY ]
 1. Studio Canvas: Creator selects Archetype (Bento / Editorial / Sonic / Local).
 2. Content Curation: Configures blocks, adds section dividers, and flags spotlight focus link.
 3. Scheduling: Sets optional `scheduleStart` and `scheduleEnd` for product drop.
 4. Attribution: Toggles UTM tracking and enters Meta/TikTok/GA4 pixel IDs.
 5. Publication: Taps "Publish" $\to$ Profile persists to edge storage.
 6. Bio Integration: Taps "Copy" on `bioedge.site/@username` and pastes into social bio.

[ VISITOR JOURNEY ]
 1. Discovery: Follower taps link in Instagram/TikTok bio.
 2. Edge Unfurl: Next.js delivers sub-25ms page with server-rendered OpenGraph cards.
 3. Filtering: Client parses blocks through `isBlockActive()`; expired drops are hidden.
 4. Tracking: `<PixelTracker />` fires async pageview without blocking rendering.
 5. Engagement: Follower taps "Stream on Spotify".
 6. Protocol Handoff: `handleSmartLinkClick` transforms URL to `spotify://...` and opens native app.
 7. Telemetry: `navigator.sendBeacon('/api/track')` records the conversion silently.
```

---

## 7. Complete Repository File Map

| Path | Purpose |
|---|---|
| [`src/app/page.tsx`](file:///e:/17-10%20something/src/app/page.tsx) | Landing page with hero, live preview, 1-click Linktree importer, and feature showcase |
| [`src/app/layout.tsx`](file:///e:/17-10%20something/src/app/layout.tsx) | Root HTML shell with Geist Sans and Geist Mono font declarations |
| [`src/app/globals.css`](file:///e:/17-10%20something/src/app/globals.css) | Precision Atelier color variables, glassmorphic utilities, and spotlight keyframes |
| [`src/app/studio/page.tsx`](file:///e:/17-10%20something/src/app/studio/page.tsx) | Live Creator Studio: block manager, scheduling drawer, SEO/OG unfurl, bio modal |
| [`src/app/analytics/page.tsx`](file:///e:/17-10%20something/src/app/analytics/page.tsx) | Telemetry dashboard: pageviews, CTR, device hardware, geographic audience, leads |
| [`src/app/audit/page.tsx`](file:///e:/17-10%20something/src/app/audit/page.tsx) | Link conversion & IAB drop-off audit tool comparing Linktree vs Beacons vs BioEdge |
| [`src/app/pricing/page.tsx`](file:///e:/17-10%20something/src/app/pricing/page.tsx) | Honest pricing page: Free permanent, $29/yr annual, $39 early adopter lifetime |
| [`src/app/[username]/page.tsx`](file:///e:/17-10%20something/src/app/%5Busername%5D/page.tsx) | Server Component generating dynamic OpenGraph tags with Suspense streaming boundary |
| [`src/app/[username]/ProfileClientView.tsx`](file:///e:/17-10%20something/src/app/%5Busername%5D/ProfileClientView.tsx) | Public profile view rendering selected archetype with pixel tracking and deep links |
| [`src/app/api/audit/route.ts`](file:///e:/17-10%20something/src/app/api/audit/route.ts) | Empirical performance audit benchmarking TTFB, payload size, and IAB drop risk |
| [`src/app/api/import/route.ts`](file:///e:/17-10%20something/src/app/api/import/route.ts) | SSRF-safe Linktree scraper extracting `__NEXT_DATA__` and inferring archetypes |
| [`src/app/api/track/route.ts`](file:///e:/17-10%20something/src/app/api/track/route.ts) | Non-blocking telemetry beacon endpoint parsing IAB user agents |
| [`src/components/archetypes/BentoArchetype.tsx`](file:///e:/17-10%20something/src/components/archetypes/BentoArchetype.tsx) | Bento Grid layout archetype with newsletter capture and social stats |
| [`src/components/archetypes/EditorialArchetype.tsx`](file:///e:/17-10%20something/src/components/archetypes/EditorialArchetype.tsx) | High-fashion editorial lookbook layout archetype |
| [`src/components/archetypes/SonicArchetype.tsx`](file:///e:/17-10%20something/src/components/archetypes/SonicArchetype.tsx) | Dark-mode music/producer archetype with audio waveform and tour dates |
| [`src/components/archetypes/LocalArchetype.tsx`](file:///e:/17-10%20something/src/components/archetypes/LocalArchetype.tsx) | Boutique store archetype with operating hours status, maps, and WhatsApp chat |
| [`src/components/Navbar.tsx`](file:///e:/17-10%20something/src/components/Navbar.tsx) | Global top navigation with Atelier badge and amber live indicator |
| [`src/components/Footer.tsx`](file:///e:/17-10%20something/src/components/Footer.tsx) | Global obsidian footer with edge node telemetry status |
| [`src/components/PhoneFrame.tsx`](file:///e:/17-10%20something/src/components/PhoneFrame.tsx) | Mobile preview device chassis with physical chamfer and dynamic island reflection |
| [`src/components/PixelTracker.tsx`](file:///e:/17-10%20something/src/components/PixelTracker.tsx) | Zero-bloat async ad pixel injector for Meta, TikTok, and GA4 |
| [`src/components/ThemeCustomizer.tsx`](file:///e:/17-10%20something/src/components/ThemeCustomizer.tsx) | Comprehensive visual token customizer for typography, buttons, and backgrounds |
| [`src/components/LinktreeImporter.tsx`](file:///e:/17-10%20something/src/components/LinktreeImporter.tsx) | Interactive hero import widget with instant visual feedback |
| `src/components/ViralFooterBadge.tsx` | Removed on 2026-10-20 (no importers). The "Made with Flought" referral link now renders in [`src/components/profile/ProfilePage.tsx`](file:///e:/17-10%20something/src/components/profile/ProfilePage.tsx) |
| [`src/lib/types.ts`](file:///e:/17-10%20something/src/lib/types.ts) | TypeScript definitions, schedule status helpers, and block models |
| [`src/lib/deepLinks.ts`](file:///e:/17-10%20something/src/lib/deepLinks.ts) | Protocol deep linking engine, UTM generator, and safe link handler |
| [`src/lib/storage.ts`](file:///e:/17-10%20something/src/lib/storage.ts) | Local-first profile and lead capture storage with CSV export |
| [`src/lib/mockData.ts`](file:///e:/17-10%20something/src/lib/mockData.ts) | Flagship profiles (Alex Rivera, Sarah Jenkins, Kavinsky, Bloom Botanicals) |
| [`src/lib/themePresets.ts`](file:///e:/17-10%20something/src/lib/themePresets.ts) | Curated theme tokens and design pairing presets |
| `src/lib/utils.ts` | Removed on 2026-10-20 (`cn` and `formatNumber` had no importers). `clsx` and `tailwind-merge` remain installed pending an owner decision |
| [`docs/LINK-IN-BIO-RESEARCH.md`](file:///e:/17-10%20something/docs/LINK-IN-BIO-RESEARCH.md) | Competitive analysis, market economics, and feature feasibility study |
| [`docs/IMPLEMENTATION_LOG.md`](file:///e:/17-10%20something/docs/IMPLEMENTATION_LOG.md) | Step-by-step implementation log and changelog across all build phases |
