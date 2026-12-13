import * as cheerio from "cheerio";
import { GoogleGenAI, Type } from "@google/genai";

async function scrapeWebsiteSignals(rawUrl) {
  if (!rawUrl) return null;
  let url = rawUrl.trim();
  if (url.startsWith("@")) url = `https://www.instagram.com/${url.slice(1)}/`;
  else if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; BrandWrappedBot/1.0)" }
    });
    clearTimeout(timeout);
    if (!res.ok) return { url, status: res.status };

    const $ = cheerio.load(await res.text());
    return {
      url,
      title: $("title").first().text().trim().slice(0, 160),
      description: (
        $('meta[name="description"]').attr("content") ||
        $('meta[property="og:description"]').attr("content") ||
        ""
      ).trim().slice(0, 320),
      headings: $("h1").map((_, el) => $(el).text().trim()).get().filter(Boolean).slice(0, 3).join(" | ").slice(0, 220)
    };
  } catch (err) {
    return { url, note: "Scraped via Search Grounding" };
  }
}

const WRAPPED_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    brandName: { type: Type.STRING },
    category: { type: Type.STRING },
    tagline: { type: Type.STRING },
    productsSummary: { type: Type.STRING },
    brandVoice: { type: Type.STRING },
    rarityTag: { type: Type.STRING },
    receiptKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
    storyCaption: { type: Type.STRING },
    slide1_hook: { type: Type.STRING },
    slide1_sub: { type: Type.STRING },
    slide2_pctA: { type: Type.INTEGER },
    slide2_labelA: { type: Type.STRING },
    slide2_pctB: { type: Type.INTEGER },
    slide2_labelB: { type: Type.STRING },
    slide2_note: { type: Type.STRING },
    slide3_archetype: { type: Type.STRING },
    slide3_roast: { type: Type.STRING },
    slide3_deeperRoast: { type: Type.STRING },
    slide4_obsession: { type: Type.STRING },
    slide4_evidence: { type: Type.STRING },
    slide5_award: { type: Type.STRING },
    slide5_citation: { type: Type.STRING },
    slide6_prediction: { type: Type.STRING },
    slide6_sub: { type: Type.STRING }
  },
  required: [
    "brandName", "category", "tagline", "productsSummary", "brandVoice",
    "rarityTag", "receiptKeywords", "storyCaption",
    "slide1_hook", "slide1_sub", "slide2_pctA", "slide2_labelA", "slide2_pctB",
    "slide2_labelB", "slide2_note", "slide3_archetype", "slide3_roast",
    "slide3_deeperRoast", "slide4_obsession", "slide4_evidence",
    "slide5_award", "slide5_citation", "slide6_prediction", "slide6_sub"
  ]
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { brandName = "", handleOrUrl = "", categoryHint = "auto", apiKey } = req.body || {};
    const keys = [apiKey, process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2]
      .map((k) => (k || "").trim())
      .filter(Boolean);

    if (!keys.length) {
      return res.status(500).json({ error: "Server missing GEMINI_API_KEY in Vercel Environment Variables." });
    }

    const scraped = await scrapeWebsiteSignals(handleOrUrl);

    const prompt = `You are an inspiring, celebratory brand strategist creating "BRAND WRAPPED: 2026 Founder Edition".
Research the real brand below using Google Search and scraped metadata, then celebrate their real 2026 work, launches, and brand identity across 6 shareable slides.
- Brand Name: "${brandName || "(infer from URL/handle)"}"
- Website/Handle: "${handleOrUrl || "none"}"
- Category Hint: "${categoryHint}"
- Scraped Metadata: ${JSON.stringify(scraped || {})}
Rules: Be celebratory, positive, and founder-proud (no insults or negative cynicism). Verify real products and 2026 highlights via Google Search. Never invent revenue or customer numbers; keep Slide 2 percentages as playful brand-energy splits summing to 100.`;

    let response = null;
    let lastErr = null;
    for (const k of keys) {
      try {
        const ai = new GoogleGenAI({ apiKey: k });
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
            responseMimeType: "application/json",
            responseSchema: WRAPPED_SCHEMA,
            temperature: 0.75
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

    const parsed = JSON.parse(response.text);
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = chunks
      .filter((c) => c.web?.uri)
      .map((c) => ({ title: c.web.title || c.web.uri, uri: c.web.uri }))
      .slice(0, 5);

    return res.status(200).json({ wrapped: parsed, scraped, sources });
  } catch (err) {
    console.error("Vercel unwrap error:", err);
    return res.status(500).json({ error: err.message || "AI audit failed." });
  }
}