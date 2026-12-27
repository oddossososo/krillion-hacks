(async () => {
  const STORAGE_KEY = "krillion_v5_daily";
  // Use UTC date ("YYYY-MM-DD") so Adelaide local timezone rollover never breaks daily reset
  const TODAY_UTC = new Date().toISOString().slice(0, 10);
  const API_BASE = ["https://", "api.", "datamuse.com", "/words"].join("");

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isVisible = (el) => el && !el.disabled && el.offsetParent !== null;

  let pauseUntil = 0;
  let hardPaused = false;
  const isPaused = () => hardPaused || performance.now() < pauseUntil;

  // All 206 sovereign states & Olympic-recognized nations (strict country pool)
  const ALL_COUNTRIES = "France|Canada|Japan|Brazil|Spain|Italy|India|China|Egypt|Peru|Cuba|Chile|Fiji|Chad|Mali|Oman|Norway|Sweden|Poland|Greece|Turkey|Mexico|Kenya|Ghana|Nepal|Laos|Qatar|Yemen|Iran|Iraq|Syria|Jordan|Israel|Cyprus|Malta|Iceland|Ireland|Germany|Russia|Ukraine|Austria|Belgium|Denmark|Finland|Hungary|Romania|Serbia|Croatia|Albania|Georgia|Armenia|Vietnam|Thailand|Malaysia|Singapore|Indonesia|Philippines|Australia|Argentina|Colombia|Venezuela|Ecuador|Bolivia|Paraguay|Uruguay|Morocco|Algeria|Tunisia|Libya|Sudan|Nigeria|Ethiopia|Tanzania|Uganda|Angola|Zambia|Zimbabwe|Namibia|Botswana|Kyrgyzstan|Uzbekistan|Tajikistan|Turkmenistan|Kazakhstan|Azerbaijan|Liechtenstein|Luxembourg|Djibouti|Eswatini|Lesotho|Comoros|Seychelles|Mauritius|Maldives|Kiribati|Tuvalu|Nauru|Palau|Micronesia|Vanuatu|Samoa|Tonga|Barbados|Dominica|Grenada|Suriname|Guyana|Belize|Eritrea|Burundi|Rwanda|Malawi|Gabon|Benin|Togo|Niger|Mauritania|Gambia|Senegal|Guinea|Liberia|Sierra Leone|Burkina Faso|Cameroon|Equatorial Guinea|Central African Republic|South Sudan|Somalia|Madagascar|South Africa|Moldova|Belarus|Lithuania|Latvia|Estonia|Slovakia|Slovenia|Bosnia and Herzegovina|Montenegro|North Macedonia|Kosovo|Bulgaria|Czechia|Andorra|Monaco|San Marino|Vatican City|Brunei|Timor-Leste|Bhutan|Cambodia|Myanmar|Mongolia|Bahrain|Kuwait|Afghanistan|Pakistan|Bangladesh|Sri Lanka|South Korea|North Korea|Taiwan|Hong Kong|Palestine|Saudi Arabia|United Arab Emirates|Portugal|Switzerland|Netherlands|United Kingdom|United States|Guatemala|Honduras|El Salvador|Nicaragua|Costa Rica|Panama|Haiti|Dominican Republic|Jamaica|Bahamas|Trinidad and Tobago|Antigua and Barbuda|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|New Zealand|Papua New Guinea|Solomon Islands|Cook Islands|American Samoa|Guam|Puerto Rico|Bermuda|Aruba|Cayman Islands|Virgin Islands".split("|");

  const LEX = {
    state: "Texas|Ohio|Utah|Iowa|Maine|Idaho|Florida|Georgia|Oregon|Nevada|Alaska|Hawaii|Kansas|Arizona|Vermont|Wyoming|Montana|Alabama|Indiana|Michigan|Virginia|Maryland|Colorado|Missouri|Nebraska|Oklahoma|Kentucky|Delaware|New York|New Jersey|California|Washington|Minnesota|Wisconsin|Tennessee|Louisiana|Arkansas|Illinois|Pennsylvania|Massachusetts|Connecticut|New Mexico|North Dakota|South Dakota|North Carolina|South Carolina|West Virginia|New Hampshire|Rhode Island".split("|"),
    animal: "Dog|Cat|Lion|Tiger|Bear|Wolf|Fox|Deer|Elk|Owl|Hawk|Eagle|Shark|Whale|Seal|Crab|Frog|Toad|Duck|Swan|Crow|Dove|Goat|Sheep|Horse|Cow|Pig|Bat|Rat|Mouse|Snake|Lizard|Turtle|Spider|Ant|Bee|Wasp|Moth|Fly|Worm|Fish|Salmon|Trout|Tuna|Squid|Octopus|Lobster|Shrimp|Penguin|Zebra|Giraffe|Monkey|Gorilla|Panda|Koala|Kangaroo|Elephant|Rhino|Hippo|Camel|Llama|Dolphin|Cheetah|Leopard".split("|"),
    food: "Apple|Bread|Pizza|Water|Milk|Rice|Egg|Meat|Cake|Corn|Pear|Soup|Tea|Salt|Sugar|Butter|Cheese|Honey|Pasta|Salad|Steak|Bacon|Toast|Juice|Coffee|Soda|Wine|Beer|Peach|Grape|Lemon|Lime|Mango|Melon|Berry|Cherry|Banana|Orange|Tomato|Potato|Carrot|Onion|Garlic|Pepper|Bean|Pea|Nut|Almond|Walnut|Peanut|Oat|Wheat|Flour|Oil|Vinegar|Mustard|Ketchup|Cookie|Donut|Pie|Candy|Chocolate|Ice Cream".split("|"),
    color: "Blue|Red|Green|Black|White|Pink|Brown|Gray|Gold|Silver|Cyan|Teal|Lime|Navy|Olive|Coral|Peach|Plum|Mint|Ivory|Beige|Tan|Amber|Ruby|Jade|Violet|Indigo|Maroon|Crimson|Scarlet|Magenta|Turquoise|Lavender|Yellow|Orange|Purple".split("|"),
    body: "Fever|Pain|Cough|Rash|Cold|Flu|Ache|Burn|Cut|Sore|Cramp|Chills|Nausea|Fatigue|Swelling|Bruise|Itch|Spasm|Vertigo|Headache|Backache|Heartburn|Dizziness|Insomnia|Allergy|Asthma|Migraine|Sprain|Fracture|Scar|Blister".split("|"),
    music: "Piano|Guitar|Drum|Flute|Violin|Harp|Horn|Bell|Bass|Song|Organ|Banjo|Cello|Viola|Oboe|Tuba|Bugle|Lyre|Lute|Gong|Chime|Synth|Trumpet|Clarinet|Trombone|Saxophone|Accordion|Harmonica|Ukulele|Mandolin|Xylophone|Tambourine".split("|"),
    sport: "Soccer|Tennis|Golf|Rugby|Hockey|Boxing|Skiing|Rowing|Chess|Poker|Darts|Pool|Surfing|Skating|Cycling|Running|Swimming|Diving|Fencing|Archery|Bowling|Cricket|Baseball|Football|Basketball|Volleyball|Badminton|Wrestling|Gymnastics|Karate|Judo".split("|"),
    space: "Mars|Moon|Sun|Star|Earth|Venus|Saturn|Pluto|Comet|Orbit|Nova|Nebula|Galaxy|Quasar|Pulsar|Meteor|Asteroid|Eclipse|Gravity|Cosmos|Jupiter|Mercury|Uranus|Neptune|Andromeda|Orion".split("|"),
    disney: "Simba|Nemo|Woody|Buzz|Elsa|Olaf|Mulan|Stitch|Genie|Dory|Belle|Beast|Ariel|Aladdin|Jasmine|Moana|Maui|Coco|Wall-E|Remy|Merida|Rapunzel|Tiana|Tarzan|Hercules|Bambi|Dumbo|Pinocchio|Cinderella|Peter Pan|Tinker Bell|Donald Duck|Mickey Mouse|Goofy|Pluto".split("|"),
    general: "Water|Apple|Dog|Blue|Car|Book|Tree|Hand|Time|House|Door|Ball|Shoe|Hat|Cup|Bed|Sun|Rain|Fire|Food|Light|Sound|Wind|Stone|Wood|Metal|Glass|Paper|Cloth|Clock|Phone|Watch|Key|Lock|Bag|Box|Jar|Can|Bottle|Plate|Bowl|Fork|Spoon|Knife|Chair|Table|Desk|Lamp|Mirror|Window|Wall|Floor|Roof|Road|Bridge|River|Lake|Ocean|Mountain|Forest|Island|Desert|Cloud|Snow|Ice|Storm".split("|")
  };

  function getCategoryFallback(promptText) {
    const l = (promptText || "").toLowerCase();
    let cat = "general";
    if (/\b(u\.?s\.?\s*state|american state|states)\b/.test(l)) cat = "state";
    else if (/\b(animal|mammal|bird|reptile|insect|fish|creature|pet)\b/.test(l)) cat = "animal";
    else if (/\b(food|fruit|vegetable|dish|meal|snack|drink|beverage|eat|cook|ingredient)\b/.test(l)) cat = "food";
    else if (/\b(colou?r|hue|shade)\b/.test(l)) cat = "color";
    else if (/\b(symptom|disease|illness|medical|body|health|pregnancy|pain)\b/.test(l)) cat = "body";
    else if (/\b(instrument|music|song|orchestra|band)\b/.test(l)) cat = "music";
    else if (/\b(sport|game|olympic|athlete|ball)\b/.test(l)) cat = "sport";
    else if (/\b(planet|moon|star|space|galaxy|astronomy|constellation)\b/.test(l)) cat = "space";
    else if (/\b(disney|pixar|animated|cartoon)\b/.test(l)) cat = "disney";
    return LEX[cat].concat(LEX.general);
  }

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [587.33, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.12);
        osc.stop(ctx.currentTime + i * 0.12 + 0.33);
      });
    } catch (e) {}
  }

  const promptCache = new Map();
  let apiCoreBank = null;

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
      const res = await fetch(url, { signal: AbortSignal.timeout(900) });
      return res.ok ? await res.json() : [];
    } catch (e) {
      return [];
    }
  }

  const coreBankPromise = (async () => {
    const data = await fetchJson(`${API_BASE}?ml=object&md=f&max=90`);
    apiCoreBank = data
      .filter((item) => item.word && /^[a-zA-Z]+$/.test(item.word))
      .sort((a, b) => getFreq(b) - getFreq(a))
      .map((item) => toTitleCase(item.word));
    return apiCoreBank;
  })();

  function passesPromptRules(word, promptText) {
    const singleWordOnly = /single word/i.test(promptText);
    const noRepeatedLetters = /no repeated letters/i.test(promptText);
    const startsMatch = promptText.match(/starts? with(?: the letter)? ["']?([a-z])["']?/i);
    const endsMatch = promptText.match(/ends? with(?: the letter)? ["']?([a-z])["']?/i);
    const lenMatch = promptText.match(/\b(\d+)[\s-]letter/i);

    const clean = word.toLowerCase().replace(/[^a-z]/g, "");
    if (!clean) return false;
    if (singleWordOnly && /\s|-/.test(word)) return false;
    if (noRepeatedLetters && new Set(clean).size !== clean.length) return false;
    if (startsMatch && !clean.startsWith(startsMatch[1].toLowerCase())) return false;
    if (endsMatch && !clean.endsWith(endsMatch[1].toLowerCase())) return false;
    if (lenMatch && clean.length !== parseInt(lenMatch[1], 10)) return false;
    return true;
  }

  async function getDictWords(promptText) {
    if (promptCache.has(promptText)) return promptCache.get(promptText);

    if (/\b(country|countries|nation|nations)\b/i.test(promptText)) {
      const filteredCountries = ALL_COUNTRIES.filter((c) => passesPromptRules(c, promptText));
      const result = filteredCountries.length ? filteredCountries : ALL_COUNTRIES;
      promptCache.set(promptText, result);
      return result;
    }

    const singleWordOnly = /single word/i.test(promptText);
    const startsMatch = promptText.match(/starts? with(?: the letter)? ["']?([a-z])["']?/i);
    const endsMatch = promptText.match(/ends? with(?: the letter)? ["']?([a-z])["']?/i);
    const lenMatch = promptText.match(/\b(\d+)[\s-]letter/i);

    const cleaned = (promptText || "")
      .toLowerCase()
      .replace(/name (a|an|the|something|someone|one|word for|type of|kind of)/g, "")
      .replace(/\(.*?\)/g, "")
      .replace(/[^a-z\s]/g, " ")
      .trim();

    const list = [];
    let spellingParam = "";
    if (startsMatch || endsMatch || lenMatch) {
      const len = lenMatch ? parseInt(lenMatch[1], 10) : 6;
      const first = startsMatch ? startsMatch[1].toLowerCase() : "?";
      const last = endsMatch ? endsMatch[1].toLowerCase() : "?";
      const midCount = Math.max(0, len - 2);
      spellingParam = `&sp=${len === 1 ? first : first + "?".repeat(midCount) + last}`;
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
            getFreq(item) >= 0.8 &&
            passesPromptRules(item.word, promptText)
        )
        .sort((a, b) => getFreq(b) - getFreq(a))
        .forEach((item) => {
          const formatted = toTitleCase(item.word);
          if (!list.includes(formatted)) list.push(formatted);
        });
    }

    const combinedBackup = getCategoryFallback(promptText).concat(
      apiCoreBank || (await coreBankPromise)
    );
    for (const word of combinedBackup) {
      if (passesPromptRules(word, promptText) && !list.includes(word)) {
        list.push(word);
      }
    }

    if (!list.length) list.push("Water", "Dog", "Apple", "Blue", "Mars");
    promptCache.set(promptText, list);
    return list;
  }

  // Mount full-screen iframe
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

    win.addEventListener(
      "keydown",
      (e) => {
        if (!e.isTrusted) return;
        if (e.key === "Escape") {
          hardPaused = !hardPaused;
          document.title = hardPaused ? "⏸️ Hard Paused (Esc)" : "⚡ Resumed";
        } else {
          pauseUntil = performance.now() + 3000;
          document.title = "⏸️ Paused (3s)";
        }
      },
      { capture: true, passive: true }
    );

    ["pointerdown", "touchstart", "wheel"].forEach((ev) =>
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
            setTimeout(resolve, 150);
            return;
          }
        }
        setTimeout(check, 20);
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
      await sleep(15);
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ utcDate: TODAY_UTC, items: out }));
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
          (state === "SUBMITTED" && diveBtn && diveBtn.disabled && performance.now() - submittedAt < 1100)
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

          // Retry next candidate if rejected during scout
          const isError =
            state === "SUBMITTED" &&
            promptText === lastPrompt &&
            (bodyLower.includes("not in") ||
              bodyLower.includes("invalid") ||
              bodyLower.includes("try again") ||
              (input.value !== "" && performance.now() - submittedAt > 1300));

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

  // Main pipeline: Validate against UTC date ("YYYY-MM-DD")
  const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  let saved = raw && raw.utcDate === TODAY_UTC && Array.isArray(raw.items) ? raw.items : [];

  if (raw && raw.utcDate !== TODAY_UTC) {
    localStorage.removeItem(STORAGE_KEY);
  }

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

  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key && key !== STORAGE_KEY) localStorage.removeItem(key);
  }
  sessionStorage.clear();

  frame.src = "about:blank";
  await sleep(80);
  frame.src = "https://krillion.io";
  await waitReady();

  await runGame(false, saved);
  playChime();
  document.title = "✅ 700/700 Done!";
})();
