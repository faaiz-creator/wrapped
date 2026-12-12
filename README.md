# ✦ BRAND WRAPPED: The Founder Edition (2026)

A mobile-first, 9:16 interactive story web app that audits any brand’s public digital footprint using **Gemini AI (`gemini-2.5-flash`) + Google Search Grounding + Live Metadata Scraping**, transforming real 2026 launches, taglines, and positioning into a 6-slide celebratory recap ready to share on Instagram Stories and LinkedIn.

Built with a **Google AI Studio / Gemini 2026** dark obsidian interface, pixel-identical DOM-to-PNG story exports, and a **Firebase Firestore** waitlist for **jammie**.

---

## ✨ Key Features

- **10-Second Zero-Questionnaire Entry:** Enter a brand name, website URL, or Instagram `@handle`—no signup or 15-question survey required.
- **Real AI + Google Search Grounding (`/api/unwrap`):**
  - Scrapes public website metadata (`<title>`, meta descriptions, OpenGraph tags, `<h1>` headings) server-side via `cheerio`.
  - Runs **Gemini 2.5 Flash** with `googleSearch` grounding and strict JSON schema output to verify actual products, taglines, and 2026 milestones.
  - Displays verified source links inside an inspectable **Verified Brand Dossier** drawer on every slide.
- **6 Interactive 9:16 Story Slides:**
  1. **2026 Milestone & Impact:** Generative Gemini aura orb + real brand positioning.
  2. **2026 Superpower Split:** Playful, explicitly labeled personality split (e.g., *88% Relentless Innovation / 12% Obsessing Over Craft*).
  3. **Brand Archetype & Deep Spotlight:** Interactive holographic card with tap-to-flip 2026 highlight reveal.
  4. **2026 Craft & Signature Focus:** Public evidence of what the brand poured its energy into.
  5. **2026 Founder Honor Trophy:** Celebratory award with tactile story stamps (`🔥 So True`, `🚀 Proud Moment`, `🙌 Team Effort`).
  6. **2026 Brand Receipt & 2027 Vision:** All-in-one shareable summary receipt card + 1-click Instagram Story caption copy and `?ref=` referral challenge link.
- **Pixel-Identical 1080×1920 PNG Export:** Uses `html-to-image` to capture the exact live DOM card (hiding interactive buttons automatically during export) complete with the `✦ Made with jammie • brandwrapped.app` attribution badge.
- **Post-Reveal Jammie Waitlist (Firebase Firestore):** Introduces **jammie** only after Slide 6, saving founder emails and brand metadata into a write-only `jammie_waitlist` Firestore collection.

---

## 🛠 Tech Stack

- **Frontend:** Vanilla HTML5, CSS3 (Google AI Studio / Gemini 2026 Obsidian UI), ES Modules JavaScript, `html-to-image`
- **Backend:** Node.js, Express, `cheerio` (metadata extraction), `@google/genai` (`gemini-2.5-flash` + Google Search Grounding)
- **Database:** Firebase Cloud Firestore (`jammie_waitlist` collection)

---

## 📁 Project Structure

```text
brand-wrapped-founder-edition/
├── public/
│   ├── index.html        # Mobile-first 9:16 story viewer & post-reveal Jammie UI
│   ├── style.css         # Gemini 2026 Obsidian theme, gradients & export states
│   └── app.js            # Story navigation, html-to-image PNG export & Firebase Firestore
├── .vscode/
│   ├── launch.json       # VS Code Node.js debugger configuration
│   └── extensions.json   # Recommended VS Code extensions
├── server.js             # Express server, HTML metadata scraper & Gemini AI endpoint
├── firestore.rules       # One-way write-only Firestore security rules for waitlist
├── .env.example          # Environment variable template
├── package.json          # Project dependencies and scripts
└── README.md
