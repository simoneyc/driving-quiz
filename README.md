# Taiwan Driving License Written Test — Categorized Practice

**Live site:** https://driving.sikuverse.com

An unofficial study site for the new Taiwan car driver's license written test. It covers the Highway Bureau's 2026 question bank (May 29, 2026 edition, 1,090 questions) plus the 10 hazard-perception video questions. The site and its questions are in Traditional Chinese.

## Features

- **Question bank by category**: fines, criminal liability, sign and gesture pictures, video questions, and everything else
- **Study notes**: a quick-reference table, a numbers sheet (ages, distances, durations, fine amounts, time limits), and license / plate suspension vs. revocation rules
- **Practice mode**: pick the question sets you want, with instant feedback
- **Mock exam**: 45 bank questions plus 5 video questions, 2 points each, 85 to pass, with a timer
- **Wrong-answer book, starred questions and exam history**: saved only in the visitor's browser (localStorage)
- **Anonymous comments on every question**: Turnstile bot protection, rate limiting and community reporting
- **Light and dark themes**, mobile-first layout

## Tech stack

- Plain HTML, CSS and JavaScript, with no framework and no build step
- [Cloudflare Workers](https://developers.cloudflare.com/workers/) with static assets for hosting
- [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite) to store comments
- [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) to keep bots out

## Project structure

```
public/            Static site (served as Worker static assets)
  index.html       Page shell and styles
  app.js           App logic: routing, practice, exam, comments
  notes.js         Study-note tables and the video questions
  data.json        The 1,090 parsed questions
  img/ video/      Question images and hazard-perception videos
  _headers         Security headers (CSP, HSTS, …) and cache rules
  admin.html       Comment moderation page
src/
  index.js         Worker entry: routes /api/* and serves video byte ranges
  api.js           Comment API
schema.sql         D1 tables
wrangler.jsonc     Worker configuration
```

## Deployment

The repository is connected to Cloudflare Workers Builds, so every push to `main` runs `npx wrangler deploy`.

First-time setup:

1. Create a D1 database, run `schema.sql` in its console, and put its ID in `wrangler.jsonc`.
2. Create a Turnstile widget and put the site key in the `turnstile-sitekey` meta tag in `public/index.html`.
3. Add these Worker secrets: `TURNSTILE_SECRET`, `ADMIN_TOKEN` (at least 16 characters) and `RL_SALT`.

Run it locally with `npx wrangler dev`.

## Privacy

- Practice progress stays in the visitor's browser and is never sent to the server.
- Comments are always anonymous.
- IP addresses are never stored. Rate limiting uses a daily-rotating salted hash that is deleted after 24 hours.

## Disclaimer

This is an unofficial project with no affiliation with Taiwan's Highway Bureau (交通部公路局). Questions, answers, images and videos come from the bureau's public releases. Under Article 9 of Taiwan's Copyright Act, official exam questions are not subject to copyright. Always check the [official site](https://www.thb.gov.tw/) for the latest version.
