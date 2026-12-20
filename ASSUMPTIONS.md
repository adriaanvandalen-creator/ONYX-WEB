# Choices made while building

## Look

- The first neon and chrome design was replaced with a realistic one built on photographs, at your request. The website uses near-black surfaces, with violet for main buttons, focus and selected items.
- Photos come from Unsplash and are credited. That licence does not cover car brands, badges and number plates that can be seen in them. Replace them with your own in-game screenshots when you can, the gallery first.
- Barlow replaced Inter as the text font. Staff cards show initials until you add portraits.
- From the animation skill, glass effects, ASCII art and Lottie were left out because they clash with real photos. The taste skill's rules were applied, but its scripts and hook were not installed or run.
- Visitors who ask their device for less motion get a calmer site. It tells them so once and offers to turn the animations on. The switch in the footer changes it later.
- The site has its own mouse pointer on public pages, as requested. Text fields, touch screens, high-contrast mode and the dashboard keep the normal one. The taste skill advises against replacing the pointer.

## Replace before launch

- The four highlights on the home page are my words, based on the feature texts. Change them under Settings, Highlights.
- The news posts, rules, questions and short staff descriptions are examples.
- The server is 18+. The age is one number in `lib/age.ts`; the application form, the checkout, the legal pages and every 18+ sign read it from there. Players state their own age, nobody checks a document.
- The rules come from the owner's document of December 2026. Wording is unchanged except for five typing errors and the ERP and nudity rule, which the owner changed to "allowed, but never in public". The rule "18+ Server" was added, and the box at the top of the document became the section "Before you play".
- The legal pages are drafts. The 7-day refund rule, closing the access of somebody who turns out to be under 18, and keeping financial records for 5 years are my choices. Have a lawyer read them.
- Add your server address, Discord invite and POPIA information officer in Settings.

## Money

- Prices include VAT. VAT on invoices is off until you switch it on.
- Moving to another package is a new checkout. The old one ends at once and unused days are not refunded.
- A missed renewal has 3 days of grace. The smallest charge is R5.00. A promo code applies to the first payment or to every payment.
- PayFast refunds are recorded as final as soon as they are requested.
- **Paystack's notification names and contents were written from memory and not checked against its documentation.** Test them in its sandbox first.
- With Paystack, the first payment is a normal card charge and the subscription starts on that card.

## Staff and data

- Owners add staff under Staff access, by Discord user ID and not by username, because usernames change hands. A hand-picked list replaces what a role allows.
- Somebody added before their first sign-in gets access the moment they sign in with Discord.
- An approved player gets an invite that works once, for 7 days, only for their Discord account. Discord does not let a bot message people outside the server, so it goes out by email and waits on their application page.
- Without a server address in Settings, the home page shows how to join instead of a live status.
- Owners are set with `OWNER_DISCORD_IDS`. Only owners change permissions or erase accounts.
- Extra permissions and a screen for features and questions were added to your list.
- Deleted accounts are made anonymous. Their invoices stay.
- "See their account" is read-only and is written to the audit log.
- Packages that were bought are archived, not deleted.

## Technical

- Tailwind 3.4 is used.
- The website uses MySQL or MariaDB, because that is what VibeGames offers. It was moved from PostgreSQL on 20 December 2026. The old data and code are in `backups`, which stays off GitHub because it holds account details.
- The entitlement API allows 30 calls a minute for each player, with a ceiling for the whole server, so a restart does not lock people out.
- FiveM does not report its queue or uptime. The `onyx_link` resource publishes both.
- `scripts/patch-next.mjs` corrects a fault in Next.js 15.5 after every install. Without it, a photo can stop loading for everybody when a visitor leaves at the wrong moment. The file says when it can be deleted.
- The cookie notice only appears when visitor counting is switched on (`ANALYTICS_SRC`). Without it, the only cookies are the ones sign-in needs.
- The Docker setup was checked by running the package it builds, on Windows. Docker itself was not available here.
- Players sign in with Discord only. The one exception is the test player from `.env`, whose password works under `npm run dev` on your own computer and is refused by every production build.
