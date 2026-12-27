(async () => {
  const STORAGE_KEY = "krillion_v4_daily";
  const TODAY = new Date().toDateString();
  const API_BASE = "https://datamuse.com";

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isVisible = (el) => el && !el.disabled && el.offsetParent !== null;

  let pauseUntil = 0;
  const isPaused = () => performance.now() < pauseUntil;

  // Two-tone Web Audio completion chime
  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [523.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.14);
        osc.stop(ctx.currentTime + i * 0.14 + 0.36);
      });
    } catch (e) {}
  }

  // Dictionary helpers
  const promptCache = new Map();
  let coreBank = null;

  const getFreq = (item) => {
    const tag = (item.tags || []).find((t) => t.startsWith("f:"));
    return tag ? parseFloat(tag.slice(2)) : 0;
  };

  const toTitleCase = (str) =>
    str
      .trim()
      .split(/\s+/)
      .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");

  async function fetchJson(url) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
      return res.ok ? await res.json() : [];
    } catch (e) {
      return [];
    }
  }

  const coreBankPromise = (async () => {
    const data = await fetchJson(`${API_BASE}?ml=object&md=f&max=90`);
    coreBank = data
      .filter((item) => item.word && /^[a-zA-Z]+$/.test(item.word))
      .sort((a, b) => getFreq(b) - getFreq(a))
      .map((item) => toTitleCase(item.word));
    return coreBank;
  })();

  function passesPromptRules(word, promptText) {
    const singleWordOnly = /single word/i.test(promptText);
    const noRepeatedLetters = /no repeated letters/i.test(promptText);
    const startsMatch = promptText.match(/starts? with(?: the letter)? ["']?([a-z])["']?/i);
    const endsMatch = promptText.match(/ends? with(?: the letter)? ["']?([a-z])["']?/i);
    const lenMatch = promptText.match(/\b(\d+)[\s-]letter/i);

    const clean = word.toLowerCase().replace(/[^a-z]/g, "");
    if (singleWordOnly && /\s|-/.test(word)) return false;
    if (noRepeatedLetters && new Set(clean).size !== clean.length) return false;
    if (startsMatch && !clean.startsWith(startsMatch[1].toLowerCase())) return false;
    if (endsMatch && !clean.endsWith(endsMatch[1].toLowerCase())) return false;
    if (lenMatch && clean.length !== parseInt(lenMatch[1], 10)) return false;
    return true;
  }

  async function getDictWords(promptText) {
    if (promptCache.has(promptText)) return promptCache.get(promptText);

    const singleWordOnly = /single word/i.test(promptText);
    const startsMatch = promptText.match(/starts? with(?: the letter)? ["']?([a-z])["']?/i);
    const lenMatch = promptText.match(/\b(\d+)[\s-]letter/i);

    const cleaned = (promptText || "")
      .toLowerCase()
      .replace(/name (a|an|the|something|someone|one|word for|type of|kind of)/g, "")
      .replace(/\(.*?\)/g, "")
      .replace(/[^a-z\s]/g, " ")
      .trim();

    const list = [];
    let spellingParam = "";
    if (startsMatch || lenMatch) {
      const len = lenMatch ? parseInt(lenMatch[1], 10) : 6;
      spellingParam = `&sp=${startsMatch ? startsMatch[1].toLowerCase() : "?"}${"?".repeat(Math.max(1, len - 1))}`;
    }

    if (cleaned || spellingParam) {
      const query = `${cleaned ? `?ml=${encodeURIComponent(cleaned)}` : "?ml=thing"}${spellingParam}&md=f&max=70`;
      const data = await fetchJson(API_BASE + query);

      data
        .filter(
          (item) =>
            item.word &&
            /^[a-zA-Z\s-]+$/.test(item.word) &&
            (singleWordOnly || item.word.trim().split(/\s+/).length <= 2) &&
            getFreq(item) >= 1 &&
            passesPromptRules(item.word, promptText)
        )
        .sort((a, b) => getFreq(b) - getFreq(a))
        .forEach((item) => {
          const formatted = toTitleCase(item.word);
          if (!list.includes(formatted)) list.push(formatted);
        });
    }

    const backup = coreBank || (await coreBankPromise);
    for (const word of backup) {
      if (passesPromptRules(word, promptText) && !list.includes(word)) {
        list.push(word);
      }
    }

    if (!list.length) list.push("Water", "Dog", "Apple", "Blue", "Mars");
    promptCache.set(promptText, list);
    return list;
  }

  // Mount full-screen iframe so outer controller survives reloads
  document.body.innerHTML = "";
  document.body.style.margin = "0";
  document.body.style.overflow = "hidden";

  const frame = document.createElement("iframe");
  frame.src = "https://krillion.io";
  Object.assign(frame.style, {
    width: "100vw",
    height: "100vh",
    border: "none",
    display: "block"
  });
  document.body.appendChild(frame);

  function bindHumanWatch(win) {
    if (win._kBound) return;
    win._kBound = true;
    ["pointerdown", "keydown", "touchstart", "wheel"].forEach((ev) =>
      win.addEventListener(
        ev,
        (e) => {
          if (e.isTrusted) {
            pauseUntil = performance.now() + 3000;
            document.title = "⏸️ Paused (3s)";
          }
        },
        { capture: true, passive: true }
      )
    );
  }

  const waitReady = () =>
    new Promise((resolve) => {
      document.title = "⏳ Waiting for Krillion...";
      const check = () => {
        const d = frame.contentDocument;
        const w = frame.contentWindow;
        if (d && d.readyState === "complete" && d.body) {
          const hasUI =
            d.querySelector(
              "button.ds-begin-btn, input.ds-input, button.ds-next-btn, li > button[aria-expanded]"
            ) ||
            Array.from(d.querySelectorAll("a, button")).some(
              (el) => isVisible(el) && /play today.s daily|daily dive|dive in/i.test(el.textContent)
            );
          if (hasUI) {
            bindHumanWatch(w);
            setTimeout(resolve, 200);
            return;
          }
        }
        setTimeout(check, 30);
      };
      check();
    });

  await waitReady();

  function readOpenAccordion(li) {
    const badge = Array.from(li.querySelectorAll("span, div, p")).find(
      (el) => el.children.length === 0 && el.textContent.trim() === "+100"
    );
    if (!badge) return null;

    const row = badge.closest("div, li");
    if (!row) return null;

    const titleEl = row.querySelector(
      "p.text-foam, p[class*='text-'], span[class*='text-'], div > p:first-child"
    );
    if (titleEl && titleEl !== badge) {
      const txt = titleEl.textContent.trim();
      if (txt && txt !== "+100" && !/other players|search all/i.test(txt)) return txt;
    }

    const lines = row.innerText
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && l !== "+100" && !/other players|search all/i.test(l));
    return lines[0] || null;
  }

  async function harvestAnswers(d) {
    document.title = "🔍 Harvesting...";
    let btns = [];
    for (let i = 0; i < 250; i++) {
      btns = Array.from(d.querySelectorAll("li > button[aria-expanded]")).filter((b) =>
        /other players chose this/i.test(b.textContent)
      );
      if (btns.length >= 7) break;
      await sleep(20);
    }

    const out = [];
    for (let i = 0; i < btns.length; i++) {
      while (isPaused()) await sleep(50);

      const btn = btns[i];
      const li = btn.parentElement;
      const promptText = btn.querySelector("p.uppercase")?.textContent.trim() || "";
      const myAnswer = btn.querySelector("p.text-foam")?.textContent.trim();
      const myScore = btn
        .querySelector("span.tabular-nums:not(.text-lumen-cyan)")
        ?.textContent.trim();

      if (myScore === "100" && myAnswer) {
        out.push({ p: promptText.toLowerCase(), a: myAnswer });
        continue;
      }

      if (btn.getAttribute("aria-expanded") !== "true") btn.click();

      let topAnswer = null;
      for (let f = 0; f < 250; f++) {
        await sleep(10);
        topAnswer = readOpenAccordion(li);
        if (topAnswer) break;
      }
      if (topAnswer) out.push({ p: promptText.toLowerCase(), a: topAnswer });
    }

    if (out.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: TODAY, items: out }));
    }
    return out;
  }

  function runGame(isScout, savedItems) {
    return new Promise((resolve) => {
      const d = frame.contentDocument;
      const w = frame.contentWindow;
      const setVal = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;

      const typeValue = (input, val) => {
        setVal.call(input, val);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      };

      let idx = 0;
      let state = "IDLE";
      let busy = false;
      let attemptOffset = 0;
      let lastPrompt = "";
      let submittedAt = 0;
      let autocorrectDone = false;
      let finished = false;

      const finish = () => {
        if (finished) return;
        finished = true;
        observer.disconnect();
        clearInterval(interval);
        resolve();
      };

      async function tick() {
        if (finished || isPaused() || busy) return;

        const beginBtn = d.querySelector("button.ds-begin-btn");
        if (isVisible(beginBtn)) {
          if (state !== "BEGIN") {
            state = "BEGIN";
            beginBtn.click();
          }
          return;
        }

        const nextBtn = d.querySelector("button.ds-next-btn");
        if (isVisible(nextBtn)) {
          if (state !== "NEXT") {
            state = "NEXT";
            attemptOffset = 0;
            autocorrectDone = false;
            nextBtn.click();
          }
          return;
        }

        if (d.querySelectorAll("li > button[aria-expanded]").length >= 7) {
          finish();
          return;
        }

        const input = d.querySelector("input.ds-input");
        const diveBtn = d.querySelector("button.ds-dive-btn");
        const promptEl = d.querySelector("div.prompt");
        const promptText = promptEl ? promptEl.textContent.trim() : "";
        const btnText = diveBtn ? diveBtn.textContent.trim() : "";

        if (!beginBtn && !nextBtn && !input) {
          const playBtn = Array.from(d.querySelectorAll("a, button")).find(
            (el) =>
              isVisible(el) &&
              /play today.s daily|daily dive/i.test(el.textContent) &&
              !/logbook|archive|my krillion/i.test(el.textContent)
          );
          if (playBtn && state !== "DAILY_LINK") {
            state = "DAILY_LINK";
            playBtn.click();
          }
          return;
        }

        if (
          btnText.includes("…") ||
          btnText.includes("...") ||
          (state === "SUBMITTED" && diveBtn && diveBtn.disabled && performance.now() - submittedAt < 1200)
        ) {
          return;
        }

        if (isVisible(input) && diveBtn) {
          if (state === "SUBMITTED" && input.value === "") {
            state = "IDLE";
            attemptOffset = 0;
            autocorrectDone = false;
          }
          if (!promptText) return;

          const bodyLower = d.body.innerText.toLowerCase();

          // Accept autocorrect if prompted
          if (
            state === "SUBMITTED" &&
            !autocorrectDone &&
            (bodyLower.includes("did you mean") ||
              bodyLower.includes("use ") ||
              bodyLower.includes("accept") ||
              (!diveBtn.disabled && performance.now() - submittedAt > 120))
          ) {
            autocorrectDone = true;
            const acBtn = Array.from(d.querySelectorAll("button")).find(
              (b) =>
                isVisible(b) &&
                b !== diveBtn &&
                !b.className.includes("ds-") &&
                b.closest("form, main, [class*='dive']")
            );
            if (acBtn) acBtn.click();
            if (!diveBtn.disabled) diveBtn.click();
            return;
          }

          // Retry next dictionary candidate if rejected during scout
          const isError =
            state === "SUBMITTED" &&
            promptText === lastPrompt &&
            (bodyLower.includes("not in") ||
              bodyLower.includes("invalid") ||
              bodyLower.includes("try again") ||
              (input.value !== "" && performance.now() - submittedAt > 1400));

          if (isScout && isError) {
            typeValue(input, "");
            attemptOffset++;
            state = "IDLE";
            autocorrectDone = false;
            return;
          }

          if (input.value === "" && state !== "TYPED" && state !== "SUBMITTED") {
            if (!isScout && idx >= savedItems.length) {
              finish();
              return;
            }

            let answerText = "";
            if (isScout) {
              busy = true;
              const pool = await getDictWords(promptText);
              busy = false;
              answerText = pool[attemptOffset % pool.length];
            } else {
              const hit = savedItems.find(
                (x) => x.p && promptText.toLowerCase().includes(x.p)
              );
              answerText = hit ? hit.a : savedItems[idx].a;
              idx++;
            }

            lastPrompt = promptText;
            autocorrectDone = false;
            document.title = `${isScout ? "📖 Scout #" : "🦐 700 #"}${isScout ? attemptOffset + 1 : idx}: ${answerText}`;
            typeValue(input, answerText);
            state = "TYPED";
          } else if (state === "TYPED" && !diveBtn.disabled) {
            state = "SUBMITTED";
            submittedAt = performance.now();
            diveBtn.click();
          }
        }
      }

      const observer = new MutationObserver(tick);
      observer.observe(d.body, { childList: true, subtree: true, attributes: true });
      const interval = setInterval(tick, 16);
      tick();
    });
  }

  // Main pipeline
  const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  let saved = raw && raw.date === TODAY && Array.isArray(raw.items) ? raw.items : [];

  const doc1 = frame.contentDocument;
  const isEnd =
    doc1.querySelectorAll("li > button[aria-expanded]").length >= 7 ||
    /dive complete|the catch/i.test(doc1.body.innerText);

  if (saved.length < 7) {
    if (!isEnd) {
      document.title = "📖 Scouting...";
      await runGame(true, []);
    }
    saved = await harvestAnswers(frame.contentDocument);
  }

  if (!saved.length) return;

  // Clear all other localStorage keys while keeping today's answers
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key && key !== STORAGE_KEY) localStorage.removeItem(key);
  }
  sessionStorage.clear();

  frame.src = "about:blank";
  await sleep(100);
  frame.src = "https://krillion.io";
  await waitReady();

  await runGame(false, saved);
  playChime();
  document.title = "✅ 700/700 Done!";
})();
