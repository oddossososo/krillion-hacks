(async () => {
  const STORAGE_KEY = "krillion_v6_daily";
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

  function getCategoryPool(promptText) {
    const l = (promptText || "").toLowerCase();
    if (/\b(country|countries|nation|nations)\b/.test(l)) return ALL_COUNTRIES;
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

  // Isolated Shadow DOM Rarity Picker so page styles/events never block clicks
  function askTargetTier() {
    return new Promise((resolve) => {
      const existing = document.getElementById("krillion-tier-host");
      if (existing) existing.remove();

      const host = document.createElement("div");
      host.id = "krillion-tier-host";
      Object.assign(host.style, {
        position: "fixed",
        inset: "0",
        zIndex: "2147483647",
        pointerEvents: "auto"
      });
      document.documentElement.appendChild(host);

      const shadow = host.attachShadow({ mode: "open" });

      const overlay = document.createElement("div");
      Object.assign(overlay.style, {
        position: "fixed",
        inset: "0",
        background: "rgba(3, 12, 24, 0.92)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "system-ui, -apple-system, sans-serif",
        pointerEvents: "auto"
      });

      const card = document.createElement("div");
      Object.assign(card.style, {
        background: "#07192c",
        border: "2px solid #0284c7",
        borderRadius: "16px",
        padding: "22px 24px",
        width: "320px",
        maxWidth: "90vw",
        boxShadow: "0 16px 40px rgba(0, 0, 0, 0.8)",
        color: "#f0f9ff",
        textAlign: "center"
      });

      const title = document.createElement("div");
      title.textContent = "🌊 Choose Target Dive Tier";
      Object.assign(title.style, {
        fontSize: "17px",
        fontWeight: "800",
        letterSpacing: "0.03em",
        marginBottom: "6px",
        color: "#38bdf8"
      });

      const sub = document.createElement("div");
      sub.textContent = "Select which rarity tier to play for this dive:";
      Object.assign(sub.style, {
        fontSize: "12px",
        color: "#94a3b8",
        marginBottom: "16px"
      });

      const tiers = [
        { id: "krillion", label: "🦐 Krillions", desc: "Top rarity (+100)", color: "#0284c7" },
        { id: "deepcut", label: "🎣 Deep Cuts", desc: "Second rarity (~85)", color: "#0d9488" },
        { id: "rare", label: "🦑 Rares", desc: "Mid-high rarity (~60)", color: "#7c3aed" },
        { id: "schooler", label: "🐟 Schoolers", desc: "Moderate rarity (~35)", color: "#d97706" },
        { id: "plankton", label: "🦠 Planktons", desc: "Most common (~10)", color: "#475569" }
      ];

      const btnWrap = document.createElement("div");
      Object.assign(btnWrap.style, {
        display: "flex",
        flexDirection: "column",
        gap: "9px"
      });

      tiers.forEach((t) => {
        const btn = document.createElement("button");
        btn.type = "button";
        Object.assign(btn.style, {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          width: "100%",
          padding: "11px 14px",
          borderRadius: "10px",
          border: "1px solid rgba(255,255,255,0.16)",
          background: t.color,
          color: "#ffffff",
          fontWeight: "700",
          fontSize: "14px",
          cursor: "pointer"
        });

        btn.onmouseenter = () => (btn.style.filter = "brightness(1.14)");
        btn.onmouseleave = () => (btn.style.filter = "none");
        btn.onclick = () => {
          host.remove();
          resolve(t);
        };

        const left = document.createElement("span");
        left.textContent = t.label;
        const right = document.createElement("span");
        right.textContent = t.desc;
        Object.assign(right.style, {
          fontSize: "11px",
          opacity: "0.85",
          fontWeight: "500"
        });

        btn.append(left, right);
        btnWrap.appendChild(btn);
      });

      card.append(title, sub, btnWrap);
      overlay.appendChild(card);
      shadow.appendChild(overlay);
    });
  }

  // Ask user first before modifying page or loading iframe
  const chosenTier = await askTargetTier();
  document.title = `${chosenTier.label} Mode`;

  const promptCache = new Map();

  const toTitleCase = (str) =>
    str
      .trim()
      .split(/\s+/)
      .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");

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

  function getFastWords(promptText) {
    if (promptCache.has(promptText)) return promptCache.get(promptText);

    const pool = getCategoryPool(promptText);
    const list = [];
    for (const word of pool) {
      if (passesPromptRules(word, promptText) && !list.includes(word)) {
        list.push(word);
      }
    }

    if (!/\b(country|countries|nation|nations)\b/i.test(promptText)) {
      const cleaned = (promptText || "")
        .toLowerCase()
        .replace(/name (a|an|the|something|someone|one|word for|type of|kind of)/g, "")
        .replace(/\(.*?\)/g, "")
        .replace(/[^a-z\s]/g, " ")
        .trim();

      if (cleaned) {
        fetch(`${API_BASE}?ml=${encodeURIComponent(cleaned)}&md=f&max=40`, {
          signal: AbortSignal.timeout(800)
        })
          .then((r) => (r.ok ? r.json() : []))
          .then((data) => {
            for (const item of data) {
              if (item.word && /^[a-zA-Z\s-]+$/.test(item.word) && passesPromptRules(item.word, promptText)) {
                const fmt = toTitleCase(item.word);
                if (!list.includes(fmt)) list.push(fmt);
              }
            }
          })
          .catch(() => {});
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
      document.title = "⏳ Loading Krillion...";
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
            setTimeout(resolve, 50);
            return;
          }
        }
        setTimeout(check, 16);
      };
      check();
    });

  await waitReady();

  function readAllTiersFromAccordion(li, promptText, myAnswer, myScore) {
    const entries = [];
    const seen = new Set();

    if (myAnswer && myScore && /^\d+$/.test(myScore)) {
      entries.push({ score: parseInt(myScore, 10), answer: myAnswer });
      seen.add(myAnswer.toLowerCase());
    }

    const badges = Array.from(li.querySelectorAll("span, div, p")).filter(
      (el) => el.children.length === 0 && /^\+\d+$/.test(el.textContent.trim())
    );

    for (const badge of badges) {
      const score = parseInt(badge.textContent.trim().slice(1), 10);
      const row = badge.closest("div, li");
      if (!row) continue;

      let answer = null;
      const titleEl = row.querySelector(
        "p.text-foam, p[class*='text-'], span[class*='text-'], div > p:first-child"
      );
      if (titleEl && titleEl !== badge) {
        const txt = titleEl.textContent.trim();
        if (txt && !/^\+\d+$/.test(txt) && !/other players|search all/i.test(txt)) {
          answer = txt;
        }
      }

      if (!answer) {
        const lines = row.innerText
          .split("\n")
          .map((l) => l.trim())
          .filter(
            (l) =>
              l &&
              !/^\+\d+$/.test(l) &&
              !/other players|search all/i.test(l) &&
              l.toLowerCase() !== promptText.toLowerCase()
          );
        answer = lines[0] || null;
      }

      if (answer && !seen.has(answer.toLowerCase())) {
        seen.add(answer.toLowerCase());
        entries.push({ score, answer });
      }
    }

    if (!entries.length) return null;

    entries.sort((a, b) => b.score - a.score);
    const n = entries.length;

    return {
      krillion: entries[0].answer,
      deepcut: entries[Math.min(1, n - 1)].answer,
      rare: entries[Math.floor((n - 1) * 0.5)].answer,
      schooler: entries[Math.max(0, n - 2)].answer,
      plankton: entries[n - 1].answer
    };
  }

  // Parallel "The Catch" Harvester: opens all 7 accordions simultaneously on frame 1
  async function harvestAllTiers(d) {
    document.title = "🔍 Harvesting All Tiers (Parallel)...";
    let btns = [];
    for (let i = 0; i < 250; i++) {
      btns = Array.from(d.querySelectorAll("li > button[aria-expanded]")).filter((b) =>
        /other players chose this/i.test(b.textContent)
      );
      if (btns.length >= 7) break;
      await sleep(15);
    }

    for (const btn of btns) {
      if (btn.getAttribute("aria-expanded") !== "true") {
        btn.click();
      }
    }

    const results = new Array(btns.length).fill(null);
    for (let f = 0; f < 300; f++) {
      while (isPaused()) await sleep(50);

      let completed = 0;
      for (let i = 0; i < btns.length; i++) {
        if (results[i]) {
          completed++;
          continue;
        }

        const btn = btns[i];
        const li = btn.parentElement;
        const promptText = btn.querySelector("p.uppercase")?.textContent.trim() || "";
        const myAnswer = btn.querySelector("p.text-foam")?.textContent.trim() || "";
        const myScore =
          btn.querySelector("span.tabular-nums:not(.text-lumen-cyan)")?.textContent.trim() || "";

        const hasDropdownScore = Array.from(li.querySelectorAll("span, div, p")).some(
          (el) => el.children.length === 0 && /^\+\d+$/.test(el.textContent.trim())
        );

        if (hasDropdownScore) {
          const tierMap = readAllTiersFromAccordion(li, promptText, myAnswer, myScore);
          if (tierMap) {
            results[i] = { p: promptText.toLowerCase(), tiers: tierMap };
            completed++;
          }
        }
      }

      if (completed >= btns.length) break;
      await sleep(15);
    }

    const out = results.map((res, i) => {
      if (res) return res;
      const btn = btns[i];
      const promptText = btn.querySelector("p.uppercase")?.textContent.trim() || "";
      const myAnswer = btn.querySelector("p.text-foam")?.textContent.trim() || "Water";
      return {
        p: promptText.toLowerCase(),
        tiers: {
          krillion: myAnswer,
          deepcut: myAnswer,
          rare: myAnswer,
          schooler: myAnswer,
          plankton: myAnswer
        }
      };
    });

    if (out.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ utcDate: TODAY_UTC, items: out }));
    }
    return out;
  }

  function runGame(isScout, savedItems, tierId) {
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

      function tick() {
        if (finished || isPaused()) return;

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
              const pool = getFastWords(promptText);
              answerText = pool[attemptOffset % pool.length];
            } else {
              const hit = savedItems.find(
                (x) => x.p && promptText.toLowerCase().includes(x.p)
              );
              const entry = hit || savedItems[idx];
              answerText = entry.tiers[tierId] || entry.tiers.krillion;
              idx++;
            }

            lastPrompt = promptText;
            autocorrectDone = false;
            document.title = `${isScout ? "⚡ Scout #" : `${chosenTier.label} #`}${isScout ? attemptOffset + 1 : idx}: ${answerText}`;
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
      document.title = "⚡ Fast Scouting...";
      await runGame(true, [], chosenTier.id);
    }
    saved = await harvestAllTiers(frame.contentDocument);
  }

  if (!saved.length) return;

  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key && key !== STORAGE_KEY) localStorage.removeItem(key);
  }
  sessionStorage.clear();

  frame.src = "https://krillion.io";
  await waitReady();

  await runGame(false, saved, chosenTier.id);
  playChime();
  document.title = `✅ ${chosenTier.label} Done!`;
})();
