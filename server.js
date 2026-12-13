import "dotenv/config";
import express from "express";
import cors from "cors";
import * as cheerio from "cheerio";
import { GoogleGenAI } from "@google/genai";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

async function scrapeMetadata(handleOrUrl) {
  if (!handleOrUrl) return null;
  let url = handleOrUrl.trim();
  if (url.startsWith("@")) return null;
  if (!/^https?:\/\//i.test(url)) {
    if (!url.includes(".")) return null;
    url = `https://${url}`;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; BrandWrappedBot/1.0)" }
    });
    clearTimeout(timeout);
    if (!res.ok) return null;

    const html = await res.text();
    const $ = cheerio.load(html);
    const title = $("title").text().trim();
    const description =
      $('meta[name="description"]').attr("content")?.trim() ||
      $('meta[property="og:description"]').attr("content")?.trim() ||
      "";
    const h1 = $("h1").first().text().trim();

    return { url, title, description, h1 };
  } catch {
    return null;
  }
}

app.post("/api/unwrap", async (req, res) => {
  try {
    const { brandName, handleOrUrl, categoryHint, apiKey } = req.body || {};
    const keys = [apiKey, process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2].filter(Boolean);

    if (!keys.length) {
      return res.status(400).json({ error: "Missing GEMINI_API_KEY in .env or request." });
    }
    if (!brandName && !handleOrUrl) {
      return res.status(400).json({ error: "Provide a brand name, website URL, or handle." });
    }

    const scraped = await scrapeMetadata(handleOrUrl);

    const prompt = `You are an admiring, insightful brand strategist creating an inspiring, celebratory 6-slide "2026 Brand Wrapped" showcase.
Celebrate what this brand actually built, launched, and achieved in 2026. Use zero cynicism, zero insults, and zero negative sarcasm.
Brand Name: ${brandName || "Unknown"}
Website / Handle: ${handleOrUrl || "None"}
Category Hint: ${categoryHint || "Auto"}
Scraped Website Metadata: ${scraped ? JSON.stringify(scraped) : "None"}

Return ONLY valid JSON matching this exact schema:
{
  "brandName": "string",
  "category": "string",
  "tagline": "string",
  "productsSummary": "string",
  "brandVoice": "string",
  "slide1_hook": "celebratory 1-sentence 2026 milestone & impact hook",
  "slide1_sub": "inspiring subtitle highlighting flagship offerings or launches",
  "slide2_pctA": 88,
  "slide2_labelA": "positive superpower label (e.g. Relentless Innovation)",
  "slide2_pctB": 12,
  "slide2_labelB": "positive craft label (e.g. Obsessing Over Craft)",
  "slide2_note": "1-sentence playful brand-vibe estimate note",
  "slide3_archetype": "aspirational, prestigious 2-4 word title (e.g. The Category Architect)",
  "slide3_roast": "proud 2-sentence celebratory spotlight of what sets their 2026 work apart",
  "slide3_deeperRoast": "inspiring deep-dive takeaway about their 2026 execution",
  "slide4_obsession": "2-4 word signature 2026 craft & focus",
  "slide4_evidence": "1-2 sentence real public evidence from their site/offerings",
  "slide5_award": "celebratory, share-worthy 2026 Founder Honor title",
  "slide5_citation": "1-sentence proud citation",
  "slide6_prediction": "ambitious, visionary 2027 forecast",
  "slide6_sub": "short founder-proud closing line",
  "rarityTag": "TOP 0.8% CATEGORY LEADER",
  "receiptKeywords": ["trait one", "trait two", "trait three"],
  "storyCaption": "proud, founder-ready 1-sentence Instagram Story caption tailored to this brand (e.g. 2026 was all about building [brandName]. Proud of our 2026 Brand Wrapped ✨ Unwrap yours →)"
}`;

    let response = null;
    let lastErr = null;
    for (const k of keys) {
      try {
        const ai = new GoogleGenAI({ apiKey: k });
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: prompt,
          config: {
            responseMimeType: "application/json"
          }
        });
        break;
      } catch (err) {
        lastErr = err;
        const msg = String(err?.message || "");
        if (err?.status === 429 || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
          continue;
        }
        throw err;
      }
    }
    if (!response) throw lastErr || new Error("All Gemini API keys exhausted.");

    const text = response.text?.trim();
    if (!text) {
      return res.status(502).json({ error: "Empty response from Gemini API." });
    }

    const wrapped = JSON.parse(text);
    const sources = scraped?.url ? [{ title: scraped.title || scraped.url, uri: scraped.url }] : [];

    return res.json({ wrapped, sources, scraped });
  } catch (err) {
    console.error("Error in /api/unwrap:", err);
    return res.status(500).json({ error: err.message || "Failed to analyze brand." });
  }
});

app.post("/api/waitlist", async (req, res) => {
  try {
    const { email, brandName, category } = req.body || {};
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) {
      return res.status(500).json({ error: "FIREBASE_PROJECT_ID is not configured in .env." });
    }

    const apiKeyParam = process.env.FIREBASE_API_KEY ? `?key=${encodeURIComponent(process.env.FIREBASE_API_KEY)}` : "";
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/waitlist${apiKeyParam}`;

    const fbRes = await fetch(firestoreUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          email: { stringValue: email.trim().toLowerCase() },
          brandName: { stringValue: String(brandName || "") },
          category: { stringValue: String(category || "") },
          createdAt: { timestampValue: new Date().toISOString() }
        }
      })
    });

    if (!fbRes.ok) {
      const errBody = await fbRes.text();
      console.error("Firestore error:", errBody);
      return res.status(502).json({ error: "Failed to save to Firebase Firestore." });
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("Error in /api/waitlist:", err);
    return res.status(500).json({ error: err.message || "Waitlist signup failed." });
  }
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

export default app;
