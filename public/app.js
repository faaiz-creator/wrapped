import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA0U6tYaKNteYVoPl3j_zhiZ6rEpN9aGnc",
  authDomain: "jammie-waitlist.firebaseapp.com",
  databaseURL: "https://jammie-waitlist-default-rtdb.firebaseio.com",
  projectId: "jammie-waitlist",
  storageBucket: "jammie-waitlist.firebasestorage.app",
  messagingSenderId: "299624004463",
  appId: "1:299624004463:web:72fcce7db37d0ea012c69a",
  measurementId: "G-9P58L614GP"
};

const isFirebaseConfigured =
  Boolean(firebaseConfig.apiKey) && !firebaseConfig.apiKey.startsWith("YOUR_");
const db = isFirebaseConfigured ? getFirestore(initializeApp(firebaseConfig)) : null;

(() => {
  "use strict";

  const state = {
    category: "auto",
    soundOn: true,
    currentSlide: 0,
    deeperRoastActive: false,
    activeStamp: "",
    wrapped: null,
    sources: [],
    scraped: null,
    apiKey: localStorage.getItem("bw_gemini_key") || ""
  };

  const $ = (id) => document.getElementById(id);
  const on = (el, evt, fn) => {
    if (el) el.addEventListener(evt, fn);
  };

  function playTone(freq = 520, duration = 0.08) {
    if (!state.soundOn) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (_) {}
  }

  function showScreen(screenId) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    const target = $(screenId);
    if (target) target.classList.add("active");
  }

  // Category Pills
  document.querySelectorAll(".cat-pill").forEach((btn) => {
    on(btn, "click", () => {
      document.querySelectorAll(".cat-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.category = btn.dataset.cat || "auto";
      playTone(440, 0.05);
    });
  });

  // Sample Brand Chips
  document.querySelectorAll(".sample-chip").forEach((chip) => {
    on(chip, "click", () => {
      $("input-brand").value = chip.dataset.name || "";
      $("input-url").value = chip.dataset.url || "";
      playTone(580, 0.06);
    });
  });

  // Sound toggle
  on($("btn-sound"), "click", () => {
    state.soundOn = !state.soundOn;
    $("btn-sound").textContent = state.soundOn ? "🔊" : "🔇";
  });

  // API Modal
  on($("btn-api-settings"), "click", () => {
    $("modal-api-key").value = state.apiKey;
    $("api-modal").classList.remove("hidden");
  });
  on($("btn-close-api"), "click", () => $("api-modal").classList.add("hidden"));
  on($("btn-save-api"), "click", () => {
    state.apiKey = $("modal-api-key").value.trim();
    localStorage.setItem("bw_gemini_key", state.apiKey);
    $("api-modal").classList.add("hidden");
    playTone(660, 0.08);
  });

  // Audit Progress Animation
  function animateAuditSteps(label) {
    $("audit-target-label").textContent = `AUDITING ${label.toUpperCase()}`;
    const steps = document.querySelectorAll(".audit-step");
    steps.forEach((s, idx) => {
      s.classList.remove("active", "done");
      if (idx === 0) s.classList.add("active");
    });

    let current = 0;
    return setInterval(() => {
      if (current < steps.length - 1) {
        steps[current].classList.remove("active");
        steps[current].classList.add("done");
        current++;
        steps[current].classList.add("active");
      }
    }, 950);
  }

  async function runBrandAnalysis(brandName, handleOrUrl) {
    const payload = {
      brandName,
      handleOrUrl,
      categoryHint: state.category,
      apiKey: state.apiKey || undefined
    };

    const res = await fetch("/api/unwrap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const rawText = await res.text();
    let data = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          res.ok
            ? "Invalid JSON response from server."
            : `Server error (${res.status}). Make sure the backend server is running.`
        );
      }
    }
    if (!res.ok) {
      throw new Error((data && data.error) || `Brand audit failed (${res.status}). Make sure the backend server is running.`);
    }
    if (!data) {
      throw new Error("Empty response from server. Make sure the backend server is running.");
    }
    return data;
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function renderSlideVisuals(w) {
    const seed = hashSeed(w.brandName || "brand");
    const hue1 = seed % 360;
    const hue2 = (seed * 7 + 110) % 360;

    // Slide 1: Iridescent Aura Orb + Keyword Pills
    const auraStage = $("s1-aura-stage");
    if (auraStage) {
      auraStage.innerHTML = `
        <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
          <defs>
            <radialGradient id="auraGrad" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stop-color="hsl(${hue1}, 95%, 72%)" />
              <stop offset="55%" stop-color="hsl(${hue2}, 85%, 58%)" />
              <stop offset="100%" stop-color="rgba(15,23,42,0)" />
            </radialGradient>
          </defs>
          <circle cx="55" cy="55" r="48" fill="none" stroke="hsl(${hue1},90%,70%)" stroke-opacity="0.3" stroke-width="1.5" stroke-dasharray="6 4"/>
          <circle cx="55" cy="55" r="38" fill="none" stroke="hsl(${hue2},90%,70%)" stroke-opacity="0.45" stroke-width="1.5"/>
          <circle cx="55" cy="55" r="28" fill="url(#auraGrad)" />
        </svg>`;
    }
    const pillsEl = $("s1-pills");
    if (pillsEl) {
      const kws = Array.isArray(w.receiptKeywords) && w.receiptKeywords.length
        ? w.receiptKeywords
        : [w.category || "2026 Brand", "AI Audited", "Founder Energy"];
      pillsEl.innerHTML = kws
        .slice(0, 3)
        .map((k) => `<span class="aura-pill">✦ ${k}</span>`)
        .join("");
    }

    // Slide 2: Dual-Arc Radial Gauge + Spectrum Bar
    const pctA = Math.max(5, Math.min(95, Number(w.slide2_pctA) || 75));
    const pctB = 100 - pctA;
    const gaugeStage = $("s2-gauge-stage");
    if (gaugeStage) {
      const r = 42;
      const circ = 2 * Math.PI * r;
      const dashA = (pctA / 100) * circ;
      gaugeStage.innerHTML = `
        <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
          <circle cx="55" cy="55" r="${r}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="10"/>
          <circle cx="55" cy="55" r="${r}" fill="none" stroke="#60a5fa" stroke-width="10"
            stroke-dasharray="${dashA} ${circ}" stroke-linecap="round" transform="rotate(-90 55 55)"/>
          <text x="55" y="60" text-anchor="middle" fill="#fff" font-size="18" font-weight="800">${pctA}%</text>
        </svg>`;
    }
    if ($("s2-bar-a")) $("s2-bar-a").style.width = `${pctA}%`;
    if ($("s2-bar-b")) $("s2-bar-b").style.width = `${pctB}%`;

    // Slide 3: Holographic Rarity + Geometric Emblem
    if ($("s3-rarity")) {
      $("s3-rarity").textContent = w.rarityTag || "TOP 1% FOUNDER SPECIES";
    }
    const emblemStage = $("s3-emblem-stage");
    if (emblemStage) {
      const pts = 5 + (seed % 4);
      let poly = "";
      for (let i = 0; i < pts; i++) {
        const ang = (i * 2 * Math.PI) / pts - Math.PI / 2;
        const rad = i % 2 === 0 ? 28 : 14;
        poly += `${50 + rad * Math.cos(ang)},${40 + rad * Math.sin(ang)} `;
      }
      emblemStage.innerHTML = `
        <svg width="100" height="80" viewBox="0 0 100 80" aria-hidden="true">
          <polygon points="${poly.trim()}" fill="hsla(${hue1},85%,65%,0.25)" stroke="hsl(${hue1},90%,75%)" stroke-width="2"/>
          <circle cx="50" cy="40" r="8" fill="hsl(${hue2},90%,72%)"/>
        </svg>`;
    }

    // Slide 4: Kinetic Marquee + Loop Meter
    const repeatCount = 11 + (seed % 19);
    if ($("s4-loop-meter")) {
      $("s4-loop-meter").textContent = `🔁 ${repeatCount}x REPEATED`;
    }
    const marquee = $("s4-marquee");
    if (marquee) {
      const phrase = `${w.brandName} • ${w.slide4_obsession} • `;
      const line = `<div class="marquee-track">${phrase.repeat(4)}</div>`;
      marquee.innerHTML = line + line + line;
    }

    // Slide 5: Embossed Trophy SVG
    const trophyStage = $("s5-trophy-stage");
    if (trophyStage) {
      trophyStage.innerHTML = `
        <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true">
          <defs>
            <linearGradient id="tropGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#fde047"/>
              <stop offset="50%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#ec4899"/>
            </linearGradient>
          </defs>
          <path d="M22 14h32v16c0 10-7 18-16 18s-16-8-16-18V14z" fill="url(#tropGrad)"/>
          <path d="M22 18h-8c0 10 4 14 8 14M54 18h8c0 10-4 14-8 14" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <rect x="34" y="48" width="8" height="10" fill="#fbbf24"/>
          <rect x="24" y="58" width="28" height="6" rx="3" fill="url(#tropGrad)"/>
        </svg>`;
    }

    // Slide 6: 2026 Brand Receipt
    if ($("s6-receipt-brand")) $("s6-receipt-brand").textContent = w.brandName.toUpperCase();
    if ($("s6-receipt-rarity")) $("s6-receipt-rarity").textContent = w.rarityTag || "2026 WRAPPED";
    if ($("s6-receipt-arch")) $("s6-receipt-arch").textContent = w.slide3_archetype;
    if ($("s6-receipt-split")) $("s6-receipt-split").textContent = `${pctA}% / ${pctB}%`;
    if ($("s6-receipt-obs")) $("s6-receipt-obs").textContent = w.slide4_obsession;
    if ($("s6-receipt-award")) $("s6-receipt-award").textContent = w.slide5_award;
    const kwContainer = $("s6-receipt-keywords");
    if (kwContainer) {
      const kws = Array.isArray(w.receiptKeywords) ? w.receiptKeywords : [];
      kwContainer.innerHTML = kws.slice(0, 3).map((k) => `<span class="receipt-kw">#${k}</span>`).join("");
    }

    // Viral Story Caption Pill
    const capEl = $("caption-text");
    if (capEl) {
      capEl.textContent =
        w.storyCaption ||
        `2026 was all about building ${w.brandName}. Proud of our 2026 Brand Wrapped ✨ Unwrap yours →`;
    }
  }

  function renderSlides(result) {
    const w = result.wrapped;
    state.wrapped = w;
    state.sources = result.sources || [];
    state.scraped = result.scraped || null;
    state.currentSlide = 0;
    state.deeperRoastActive = false;
    state.activeStamp = "";

    $("s1-brand").textContent = w.brandName;
    $("s1-cat").textContent = w.category;
    $("s1-hook").textContent = w.slide1_hook;
    $("s1-sub").textContent = w.slide1_sub;

    $("s2-pct-a").textContent = `${w.slide2_pctA}%`;
    $("s2-label-a").textContent = w.slide2_labelA;
    $("s2-pct-b").textContent = `${w.slide2_pctB}%`;
    $("s2-label-b").textContent = w.slide2_labelB;
    $("s2-note").textContent = w.slide2_note;

    $("s3-archetype").textContent = w.slide3_archetype;
    $("s3-roast").textContent = w.slide3_roast;
    $("btn-flip-roast").textContent = "✨ Tap for 2026 Highlight";

    $("s4-obsession").textContent = w.slide4_obsession;
    $("s4-evidence").textContent = w.slide4_evidence;

    $("s5-award").textContent = w.slide5_award;
    $("s5-citation").textContent = w.slide5_citation;
    $("stamp-overlay").classList.add("hidden");

    $("s6-prediction").textContent = w.slide6_prediction;
    $("s6-sub").textContent = w.slide6_sub;

    $("jammie-brand-name").textContent = w.brandName;
    renderSlideVisuals(w);

    const sourcesHtml = state.sources.length
      ? state.sources
          .map((s) => `<li><a href="${s.uri}" target="_blank" rel="noopener">${s.title}</a></li>`)
          .join("")
      : "<li>Verified via Gemini Knowledge &amp; Public Metadata</li>";

    $("dossier-body").innerHTML = `
      <p><strong>Verified Brand:</strong> ${w.brandName} (${w.category})</p>
      <p><strong>Real Tagline / Positioning:</strong> ${w.tagline}</p>
      <p><strong>What They Actually Sell:</strong> ${w.productsSummary}</p>
      <p><strong>Public Brand Voice:</strong> ${w.brandVoice}</p>
      <p><strong>Grounded Sources:</strong></p>
      <ul style="padding-left:18px;font-size:12px;">${sourcesHtml}</ul>
    `;

    const prog = $("story-progress");
    prog.innerHTML = "";
    for (let i = 0; i < 6; i++) {
      const seg = document.createElement("div");
      seg.className = "prog-seg";
      seg.innerHTML = '<div class="prog-fill"></div>';
      prog.appendChild(seg);
    }

    goToSlide(0);
    showScreen("screen-story");
  }

  function goToSlide(index) {
    if (index < 0) index = 0;
    if (index > 5) {
      showScreen("screen-jammie");
      return;
    }
    state.currentSlide = index;
    playTone(460 + index * 55, 0.07);

    document.querySelectorAll(".story-slide").forEach((slide, idx) => {
      slide.classList.toggle("active", idx === index);
    });

    document.querySelectorAll(".prog-seg").forEach((seg, idx) => {
      seg.classList.toggle("completed", idx <= index);
    });
  }

  on($("unwrap-form"), "submit", async (e) => {
    e.preventDefault();
    const brandName = $("input-brand").value.trim();
    const handleOrUrl = $("input-url").value.trim();
    const errBox = $("entry-error");
    errBox.classList.add("hidden");

    if (!brandName && !handleOrUrl) {
      errBox.textContent = "Enter a brand name, website URL, or Instagram handle first.";
      errBox.classList.remove("hidden");
      return;
    }

    showScreen("screen-audit");
    const timer = animateAuditSteps(brandName || handleOrUrl);

    try {
      const result = await runBrandAnalysis(brandName, handleOrUrl);
      clearInterval(timer);
      renderSlides(result);
    } catch (err) {
      clearInterval(timer);
      showScreen("screen-entry");
      errBox.textContent = err.message;
      errBox.classList.remove("hidden");
    }
  });

  on($("tap-prev"), "click", () => goToSlide(state.currentSlide - 1));
  on($("tap-next"), "click", () => goToSlide(state.currentSlide + 1));
  on($("btn-restart"), "click", () => showScreen("screen-entry"));
  on($("btn-to-jammie"), "click", () => showScreen("screen-jammie"));
  on($("btn-replay-slides"), "click", () => {
    goToSlide(0);
    showScreen("screen-story");
  });
  on($("btn-unwrap-another"), "click", () => {
    $("input-brand").value = "";
    $("input-url").value = "";
    showScreen("screen-entry");
  });

  on($("btn-flip-roast"), "click", () => {
    if (!state.wrapped) return;
    state.deeperRoastActive = !state.deeperRoastActive;
    $("s3-roast").textContent = state.deeperRoastActive
      ? state.wrapped.slide3_deeperRoast
      : state.wrapped.slide3_roast;
    $("btn-flip-roast").textContent = state.deeperRoastActive
      ? "↩ Show Original Roast"
      : "🔥 Tap to Roast Deeper";
    playTone(620, 0.08);
  });

  document.querySelectorAll(".stamp-btn").forEach((btn) => {
    on(btn, "click", () => {
      state.activeStamp = btn.dataset.stamp || "";
      const overlay = $("stamp-overlay");
      overlay.textContent = state.activeStamp;
      overlay.classList.remove("hidden");
      playTone(700, 0.09);
    });
  });

  on($("btn-open-dossier"), "click", () => $("dossier-modal").classList.remove("hidden"));
  on($("btn-close-dossier"), "click", () => $("dossier-modal").classList.add("hidden"));

  on($("waitlist-form"), "submit", async (e) => {
    e.preventDefault();
    const emailInput = $("waitlist-email");
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const email = emailInput.value.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      alert("Please enter a valid email address.");
      return;
    }
    if (!isFirebaseConfigured || !db) {
      alert("Firebase is not configured yet. Add your Firebase keys in public/app.js.");
      return;
    }

    const origText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Joining...";
    }

    try {
      await addDoc(collection(db, "jammie_waitlist"), {
        email,
        brandName: state.wrapped?.brandName || "",
        brandCategory: state.wrapped?.category || "",
        brandArchetype: state.wrapped?.slide3_archetype || "",
        sourceUrlOrHandle: document.getElementById("input-url")?.value.trim() || "",
        referralSource: new URLSearchParams(window.location.search).get("ref") || "direct",
        createdAt: serverTimestamp()
      });

      $("waitlist-success").classList.remove("hidden");
      emailInput.value = "";
      playTone(780, 0.12);
    } catch (err) {
      alert(err.message || "Could not save waitlist signup. Please try again.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
  });

  // 3D Holographic Card Tilt (Slide 3)
  const holoCard = $("s3-holo-card");
  if (holoCard) {
    const updateTilt = (clientX, clientY) => {
      const rect = holoCard.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      holoCard.style.setProperty("--rx", `${((0.5 - y) * 14).toFixed(2)}deg`);
      holoCard.style.setProperty("--ry", `${((x - 0.5) * 14).toFixed(2)}deg`);
      holoCard.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      holoCard.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    };
    holoCard.addEventListener("mousemove", (e) => updateTilt(e.clientX, e.clientY));
    holoCard.addEventListener("touchmove", (e) => {
      if (e.touches[0]) updateTilt(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    holoCard.addEventListener("mouseleave", () => {
      holoCard.style.setProperty("--rx", "0deg");
      holoCard.style.setProperty("--ry", "0deg");
    });
  }

  // Capture Active Slide Directly via html-to-image
  async function captureActiveSlideBlob() {
    const activeSlide = document.querySelector(".story-slide.active");
    if (!activeSlide || !window.htmlToImage) {
      throw new Error("Slide capture is not ready.");
    }
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    activeSlide.classList.add("is-exporting");
    try {
      const blob = await window.htmlToImage.toBlob(activeSlide, {
        pixelRatio: 3,
        cacheBust: true
      });
      if (!blob) throw new Error("Failed to capture slide PNG.");
      return blob;
    } finally {
      activeSlide.classList.remove("is-exporting");
    }
  }

  function downloadBlobPng(blob) {
    const w = state.wrapped;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `${w.brandName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-wrapped-slide-${state.currentSlide + 1}.png`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  on($("btn-download-png"), "click", async () => {
    if (!state.wrapped) return;
    const blob = await captureActiveSlideBlob();
    downloadBlobPng(blob);
  });

  // 1-Tap Post to Story (Web Share API with PNG file + desktop fallback)
  on($("btn-post-story"), "click", async () => {
    if (!state.wrapped) return;
    const blob = await captureActiveSlideBlob();
    const caption = ($("caption-text") && $("caption-text").textContent) || "";
    const file = new File([blob], `${state.wrapped.brandName}-wrapped-2026.png`, { type: "image/png" });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `${state.wrapped.brandName} — 2026 Brand Wrapped`,
          text: caption,
          files: [file]
        });
        return;
      } catch (_) {}
    }

    downloadBlobPng(blob);
    if (caption && navigator.clipboard) {
      await navigator.clipboard.writeText(caption);
    }
    const btn = $("btn-post-story");
    if (btn) {
      btn.textContent = "✓ PNG Saved + Caption Copied!";
      setTimeout(() => { btn.textContent = "📸 Post to Story (1-Tap Share)"; }, 2200);
    }
  });

  // Copy Story Caption Pill
  on($("btn-copy-caption"), "click", async () => {
    const text = ($("caption-text") && $("caption-text").textContent) || "";
    if (!text) return;
    await navigator.clipboard.writeText(text);
    const btn = $("btn-copy-caption");
    if (btn) {
      btn.textContent = "✓ Copied!";
      setTimeout(() => { btn.textContent = "Copy Caption"; }, 1800);
    }
  });

  // Challenge a Founder Friend (1-Tap Native Share or Direct WhatsApp)
  async function handleChallenge(btn) {
    if (!state.wrapped) return;
    const url = `${window.location.origin}/?ref=${encodeURIComponent(state.wrapped.brandName)}`;
    const msg = `Just got ${state.wrapped.brandName} featured on 2026 Brand Wrapped ("${state.wrapped.slide3_archetype}") ✨ Your turn: ${url}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${state.wrapped.brandName} — 2026 Brand Wrapped`,
          text: msg,
          url
        });
        return;
      } catch (_) {}
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(msg);
    }
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = "✓ Opening WhatsApp + Copied!";
      setTimeout(() => { btn.textContent = orig; }, 2200);
    }
  }
  on($("btn-challenge-s6"), "click", () => handleChallenge($("btn-challenge-s6")));
  on($("btn-challenge-jammie"), "click", () => handleChallenge($("btn-challenge-jammie")));
})();