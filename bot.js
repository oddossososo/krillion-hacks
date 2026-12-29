(async () => {
  const STORAGE_KEY = "krillion_v11_smart";
  const LEGACY_STORAGE_KEY = "krillion_v9_smart";
  const SESSION_ANSWER_KEY = "krillion_v11_answer_sheet";
  // Daily Dive content rolls over at 03:30 Adelaide time, not UTC midnight.
  const getGameDayKey = () => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Australia/Adelaide",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date()).reduce((out, part) => {
      out[part.type] = part.value;
      return out;
    }, {});
    let day = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
    if (Number(parts.hour) < 3 || (Number(parts.hour) === 3 && Number(parts.minute) < 30)) {
      day.setUTCDate(day.getUTCDate() - 1);
    }
    return day.toISOString().slice(0, 10);
  };
  const GAME_DAY = getGameDayKey();
  const API_BASE = ["https://", "api.", "datamuse.com", "/words"].join("");
  // Keep the exact game route the user launched the script from.
  const GAME_URL = window.location.href;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isVisible = (el) => el && !el.disabled && el.offsetParent !== null;

  let pauseUntil = 0;
  let hardPaused = false;
  let botActing = false;
  const isPaused = () => hardPaused || performance.now() < pauseUntil;

  const botDo = (fn) => {
    botActing = true;
    try {
      return fn();
    } finally {
      setTimeout(() => {
        botActing = false;
      }, 30);
    }
  };

  // All 206 sovereign states & Olympic-recognized nations (strict country pool)
  const ALL_COUNTRIES = "Kyrgyzstan|Uzbekistan|Tajikistan|Turkmenistan|Kazakhstan|Azerbaijan|Liechtenstein|Luxembourg|Djibouti|Eswatini|Lesotho|Comoros|Seychelles|Mauritius|Maldives|Kiribati|Tuvalu|Nauru|Palau|Micronesia|Vanuatu|Samoa|Tonga|Barbados|Dominica|Grenada|Suriname|Guyana|Belize|Eritrea|Burundi|Rwanda|Malawi|Gabon|Benin|Togo|Niger|Mauritania|Gambia|Senegal|Guinea|Liberia|Sierra Leone|Burkina Faso|Cameroon|Equatorial Guinea|Central African Republic|South Sudan|Somalia|Madagascar|Moldova|Belarus|Lithuania|Latvia|Estonia|Slovakia|Slovenia|Bosnia and Herzegovina|Montenegro|North Macedonia|Kosovo|Bulgaria|Czechia|Andorra|Monaco|San Marino|Vatican City|Brunei|Timor-Leste|Bhutan|Cambodia|Myanmar|Mongolia|Bahrain|Kuwait|Afghanistan|Pakistan|Bangladesh|Sri Lanka|South Korea|North Korea|Taiwan|Hong Kong|Palestine|Saudi Arabia|United Arab Emirates|Portugal|Switzerland|Netherlands|United Kingdom|United States|Guatemala|Honduras|El Salvador|Nicaragua|Costa Rica|Panama|Haiti|Dominican Republic|Jamaica|Bahamas|Trinidad and Tobago|Antigua and Barbuda|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|New Zealand|Papua New Guinea|Solomon Islands|Cook Islands|American Samoa|Guam|Puerto Rico|Bermuda|Aruba|Cayman Islands|Virgin Islands|France|Canada|Japan|Brazil|Spain|Italy|India|China|Egypt|Peru|Cuba|Chile|Fiji|Chad|Mali|Oman|Norway|Sweden|Poland|Greece|Turkey|Mexico|Kenya|Ghana|Nepal|Laos|Qatar|Yemen|Iran|Iraq|Syria|Jordan|Israel|Cyprus|Malta|Iceland|Ireland|Germany|Russia|Ukraine|Austria|Belgium|Denmark|Finland|Hungary|Romania|Serbia|Croatia|Albania|Georgia|Armenia|Vietnam|Thailand|Malaysia|Singapore|Indonesia|Philippines|Australia|Argentina|Colombia|Venezuela|Ecuador|Bolivia|Paraguay|Uruguay|Morocco|Algeria|Tunisia|Libya|Sudan|Nigeria|Ethiopia|Tanzania|Uganda|Angola|Zambia|Zimbabwe|Namibia|Botswana|South Africa".split("|");

  const LEX = {
    state: "Wyoming|Vermont|Delaware|Rhode Island|Montana|North Dakota|South Dakota|Alaska|Idaho|Maine|New Hampshire|Nebraska|New Mexico|Hawaii|West Virginia|Utah|Kansas|Arkansas|Mississippi|Iowa|Nevada|Connecticut|Oklahoma|Oregon|Kentucky|Louisiana|Alabama|South Carolina|Minnesota|Colorado|Wisconsin|Maryland|Missouri|Indiana|Tennessee|Massachusetts|Arizona|Washington|Virginia|New Jersey|Michigan|North Carolina|Georgia|Ohio|Illinois|Pennsylvania|New York|Florida|Texas|California".split("|"),
    animal: "Axolotl|Pangolin|Narwhal|Platypus|Cassowary|Okapi|Quokka|Capybara|Tapir|Wombat|Echidna|Ocelot|Lemur|Manatee|Albatross|Pelican|Flamingo|Stingray|Barracuda|Chameleon|Iguana|Gecko|Salamander|Tarantula|Scorpion|Dog|Cat|Lion|Tiger|Bear|Wolf|Fox|Deer|Owl|Hawk|Eagle|Shark|Whale|Seal|Crab|Frog|Duck|Swan|Crow|Horse|Cow|Pig|Bat|Snake|Turtle|Spider|Ant|Bee|Fish|Penguin|Zebra|Giraffe|Monkey|Gorilla|Panda|Koala|Kangaroo|Elephant|Dolphin|Cheetah".split("|"),
    food: "Quince|Persimmon|Kumquat|Lychee|Durian|Rambutan|Tamarind|Artichoke|Kohlrabi|Rutabaga|Parsnip|Fennel|Cardamom|Saffron|Turmeric|Couscous|Polenta|Gnocchi|Brioche|Focaccia|Baklava|Ceviche|Fondue|Apple|Bread|Pizza|Water|Milk|Rice|Egg|Meat|Cake|Corn|Pear|Soup|Tea|Salt|Sugar|Butter|Cheese|Honey|Pasta|Salad|Steak|Bacon|Toast|Juice|Coffee|Peach|Grape|Lemon|Lime|Mango|Melon|Berry|Cherry|Banana|Orange|Tomato|Potato|Carrot|Onion|Garlic|Cookie|Donut|Pie|Candy|Chocolate".split("|"),
    color: "Vermilion|Chartreuse|Cerulean|Magenta|Periwinkle|Turquoise|Burgundy|Ochre|Indigo|Crimson|Scarlet|Amber|Teal|Mauve|Coral|Violet|Cyan|Maroon|Olive|Ivory|Blue|Red|Green|Black|White|Pink|Brown|Gray|Gold|Silver|Navy|Peach|Plum|Mint|Beige|Tan|Ruby|Jade|Lavender|Yellow|Orange|Purple".split("|"),
    body: "Vertigo|Tinnitus|Jaundice|Edema|Anemia|Myopia|Sciatica|Eczema|Psoriasis|Asthma|Migraine|Nausea|Fatigue|Fever|Pain|Cough|Rash|Cold|Flu|Ache|Burn|Cut|Sore|Cramp|Chills|Swelling|Bruise|Itch|Spasm|Headache|Backache|Heartburn|Dizziness|Insomnia|Allergy|Sprain|Fracture|Scar|Blister".split("|"),
    music: "Harpsichord|Theremin|Ocarina|Balalaika|Didgeridoo|Ukulele|Mandolin|Accordion|Xylophone|Oboe|Bassoon|Clarinet|Trombone|Cello|Violin|Flute|Trumpet|Guitar|Piano|Drum|Harp|Horn|Bell|Bass|Organ|Banjo|Viola|Tuba|Bugle|Lyre|Lute|Gong|Chime|Synth|Saxophone|Harmonica|Tambourine".split("|"),
    sport: "Badminton|Lacrosse|Fencing|Curling|Biathlon|Decathlon|Water Polo|Handball|Squash|Cricket|Rugby|Archery|Rowing|Hockey|Tennis|Soccer|Golf|Boxing|Skiing|Chess|Poker|Darts|Pool|Surfing|Skating|Cycling|Running|Swimming|Diving|Bowling|Baseball|Football|Basketball|Volleyball|Wrestling|Gymnastics|Karate|Judo".split("|"),
    space: "Ganymede|Enceladus|Callisto|Europa|Triton|Phobos|Deimos|Proxima Centauri|Andromeda|Betelgeuse|Sirius|Nebula|Quasar|Pulsar|Asteroid|Comet|Neptune|Uranus|Saturn|Jupiter|Mercury|Venus|Mars|Moon|Sun|Star|Earth|Pluto|Orbit|Nova|Galaxy|Meteor|Eclipse|Gravity|Cosmos|Orion".split("|"),
    disney: "Ben Ali Gator|Yzma|Kronk|Gaston|Maleficent|Jafar|Scar|Ursula|Hades|Cruella|Stitch|Wall-E|Remy|Moana|Mulan|Simba|Nemo|Woody|Buzz|Elsa|Olaf|Genie|Dory|Belle|Beast|Ariel|Aladdin|Jasmine|Maui|Coco|Merida|Rapunzel|Tiana|Tarzan|Hercules|Bambi|Dumbo|Pinocchio|Cinderella|Peter Pan|Tinker Bell".split("|"),
    general: "Astrolabe|Sextant|Obelisk|Pendulum|Telescope|Compass|Barometer|Hourglass|Sundial|Metronome|Kaleidoscope|Abacus|Anvil|Bellows|Chisel|Calipers|Water|Apple|Dog|Blue|Car|Book|Tree|Hand|Time|House|Door|Ball|Shoe|Hat|Cup|Bed|Sun|Rain|Fire|Food|Light|Sound|Wind|Stone|Wood|Metal|Glass|Paper|Cloth|Clock|Phone|Watch|Key|Lock|Bag|Box|Jar|Can|Bottle|Plate|Bowl|Fork|Spoon|Knife|Chair|Table|Desk|Lamp|Mirror|Window|Wall|Floor|Roof|Road|Bridge|River|Lake|Ocean|Mountain|Forest|Island|Desert|Cloud|Snow|Ice|Storm".split("|")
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

  const CATCH_TIERS = [
    { id: "all", label: "All", aliases: [], score: null },
    { id: "krillion", label: "Krillion", aliases: ["One in a krillion"], score: 100 },
    { id: "deepcut", label: "Deep Cut", aliases: [], score: 85 },
    { id: "rare", label: "Rare", aliases: [], score: 60 },
    { id: "schooler", label: "Schooler", aliases: [], score: 30 },
    { id: "plankton", label: "Plankton", aliases: [], score: 10 }
  ];

  // Per-question rarity picker.
  function askQuestionTiers() {
    return new Promise((resolve) => {
      const existing = document.getElementById("krillion-tier-host");
      if (existing) existing.remove();
      const host = document.createElement("div");
      host.id = "krillion-tier-host";
      Object.assign(host.style, { position: "fixed", inset: "0", zIndex: "2147483647" });
      document.documentElement.appendChild(host);
      const shadow = host.attachShadow({ mode: "open" });
      const overlay = document.createElement("div");
      Object.assign(overlay.style, {
        position: "fixed", inset: "0", background: "rgba(3,12,24,.94)",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "system-ui,sans-serif", overflowY: "auto", padding: "16px"
      });
      const card = document.createElement("div");
      Object.assign(card.style, {
        background: "#07192c", border: "2px solid #0284c7", borderRadius: "16px",
        padding: "20px", width: "390px", maxWidth: "94vw", color: "#f0f9ff",
        boxShadow: "0 16px 40px rgba(0,0,0,.8)"
      });
      const title = document.createElement("div");
      title.textContent = "🌊 Choose a rarity for each question";
      Object.assign(title.style, { fontSize: "18px", fontWeight: "800", color: "#38bdf8", marginBottom: "6px" });
      const sub = document.createElement("div");
      sub.textContent = "Set Q1–Q7 independently. Each question is scanned only for its selected rarity.";
      Object.assign(sub.style, { fontSize: "12px", color: "#94a3b8", marginBottom: "14px", lineHeight: "1.45" });
      const tiers = [
        { id: "krillion", label: "Krillion (+100)" },
        { id: "deepcut", label: "Deep Cut (+85)" },
        { id: "rare", label: "Rare (+60)" },
        { id: "schooler", label: "Schooler (+30)" },
        { id: "plankton", label: "Plankton (+10)" }
      ];
      const isResume = sessionStorage.getItem("krillion_v11_resume_after_scan") === "1";
      let initial = null;
      if (isResume) {
        try { initial = JSON.parse(sessionStorage.getItem("krillion_v11_pending_tiers") || "null"); } catch {}
        sessionStorage.removeItem("krillion_v11_resume_after_scan");
        sessionStorage.removeItem("krillion_v11_pending_tiers");
      } else {
        sessionStorage.removeItem("krillion_v11_pending_tiers");
      }
      const selects = [];
      for (let i = 0; i < 7; i++) {
        const row = document.createElement("label");
        Object.assign(row.style, { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", margin: "8px 0", fontSize: "13px", fontWeight: "700" });
        const name = document.createElement("span");
        name.textContent = "Question " + (i + 1);
        const select = document.createElement("select");
        Object.assign(select.style, { flex: "1", maxWidth: "205px", padding: "8px", borderRadius: "8px", color: "#f0f9ff", background: "#12304a", border: "1px solid #45647e" });
        tiers.forEach((tier) => {
          const option = document.createElement("option");
          option.value = tier.id;
          option.textContent = tier.label;
          select.appendChild(option);
        });
        select.value = tiers.some(t => t.id === initial?.[i]) ? initial[i] : "deepcut";
        selects.push(select);
        row.append(name, select);
        card.appendChild(row);
      }
      const randomButton = document.createElement("button");
      randomButton.type = "button";
      randomButton.textContent = "🎲 Randomize all 7 rarities";
      Object.assign(randomButton.style, { width: "100%", marginTop: "14px", padding: "10px", border: "1px solid #38bdf8", borderRadius: "10px", background: "#12304a", color: "#bae6fd", fontWeight: "800", fontSize: "13px", cursor: "pointer" });
      randomButton.onclick = () => {
        // Choose each question's rarity independently, then let the existing
        // verified scan and automatic dive flow run normally.
        selects.forEach((select) => {
          select.selectedIndex = Math.floor(Math.random() * tiers.length);
        });
      };

      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Save choices & auto-play";
      Object.assign(button.style, { width: "100%", marginTop: "14px", padding: "12px", border: "0", borderRadius: "10px", background: "#0284c7", color: "white", fontWeight: "800", fontSize: "14px", cursor: "pointer" });
      button.onclick = () => {
        const questionTiers = selects.map(select => select.value);
        sessionStorage.setItem("krillion_v11_pending_tiers", JSON.stringify(questionTiers));
        host.remove();
        resolve(questionTiers);
      };
      card.prepend(title, sub);
      card.append(randomButton, button);
      overlay.appendChild(card);
      shadow.appendChild(overlay);
    });
  }

  const questionTierIds = await askQuestionTiers();
  const questionTiers = questionTierIds.map((id) => CATCH_TIERS.find((tier) => tier.id === id));
  if (questionTiers.some((tier) => !tier || tier.score == null)) throw new Error("A question rarity could not be resolved.");
  const chosenTier = questionTiers[0];
  const selectedCatchTier = chosenTier;
  document.title = "Custom rarity mix";
  const promptCache = new Map();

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

  async function getSmartScoutWords(promptText, targetTierId) {
    const cacheKey = `${targetTierId}:${promptText}`;
    if (promptCache.has(cacheKey)) return promptCache.get(cacheKey);

    const preferRare = targetTierId === "krillion" || targetTierId === "deepcut";
    const isCountry = /\b(country|countries|nation|nations)\b/i.test(promptText);

    if (isCountry) {
      let countries = ALL_COUNTRIES.filter((c) => passesPromptRules(c, promptText));
      if (!countries.length) countries = ALL_COUNTRIES;
      if (!preferRare) countries = [...countries].reverse();
      promptCache.set(cacheKey, countries);
      return countries;
    }

    const singleWordOnly = /single word/i.test(promptText);
    const startsMatch = promptText.match(/starts? with(?: the letter)? ["']?([a-z])["']?/i);
    const endsMatch = promptText.match(/ends? with(?: the letter)? ["']?([a-z])["']?/i);
    const lenMatch = promptText.match(/\b(\d+)[\s-]letter/i);

    const topic = (promptText || "")
      .toLowerCase()
      .replace(/name (a|an|the|something|someone|one|word for|type of|kind of|thing that|person who)/g, "")
      .replace(/\b(single words? only|no repeated letters|starts? with.*|ends? with.*|\d+[\s-]letters?)\b/g, "")
      .replace(/\(.*?\)/g, "")
      .replace(/[^a-z\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    let spellingParam = "";
    if (startsMatch || endsMatch || lenMatch) {
      const len = lenMatch ? parseInt(lenMatch[1], 10) : 6;
      const first = startsMatch ? startsMatch[1].toLowerCase() : "?";
      const last = endsMatch ? endsMatch[1].toLowerCase() : "?";
      const midCount = Math.max(0, len - 2);
      spellingParam = `&sp=${len === 1 ? first : first + "?".repeat(midCount) + last}`;
    }

    const ranked = [];
    if (topic || spellingParam) {
      try {
        const query = `${topic ? `?ml=${encodeURIComponent(topic)}` : "?ml=object"}${spellingParam}&md=fp&max=80`;
        const res = await fetch(API_BASE + query, { signal: AbortSignal.timeout(950) });
        if (res.ok) {
          const data = await res.json();
          const valid = data.filter((item) => {
            if (!item.word || !/^[a-zA-Z\s-]+$/.test(item.word)) return false;
            const wc = item.word.trim().split(/\s+/).length;
            if (singleWordOnly && (wc > 1 || /-/.test(item.word))) return false;
            if (!singleWordOnly && wc > 2) return false;
            const f = getFreq(item);
            if (preferRare && (f < 0.4 || f > 18)) return false;
            if (!preferRare && f < 2) return false;
            return passesPromptRules(item.word, promptText);
          });

          valid.sort((a, b) => {
            const aNoun = (a.tags || []).includes("n") ? 1 : 0;
            const bNoun = (b.tags || []).includes("n") ? 1 : 0;
            if (aNoun !== bNoun) return bNoun - aNoun;
            return preferRare ? getFreq(a) - getFreq(b) : getFreq(b) - getFreq(a);
          });

          for (const item of valid) {
            const fmt = toTitleCase(item.word);
            if (!ranked.includes(fmt)) ranked.push(fmt);
          }
        }
      } catch (e) {}
    }

    let localPool = getCategoryPool(promptText).filter((w) => passesPromptRules(w, promptText));
    if (!preferRare) localPool = [...localPool].reverse();
    for (const w of localPool) {
      if (!ranked.includes(w)) ranked.push(w);
    }

    if (!ranked.length) ranked.push("Water", "Dog", "Apple", "Blue", "Mars");
    promptCache.set(cacheKey, ranked);
    return ranked;
  }


  // v11 intelligence layer: isolated storage, feedback learning, candidate validation,
  // confidence scoring, telemetry, and a lightweight control dashboard.
  const v11_MEMORY_KEY = "krillion_v11_learning";
  const v11_STATS_KEY = "krillion_v11_stats";
  const safeRead = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
    catch { return fallback; }
  };
  const learning = safeRead(v11_MEMORY_KEY, { accepted: {}, rejected: {}, tierEvidence: {} });
  const stats = safeRead(v11_STATS_KEY, {
    startedAt: Date.now(), attempts: 0, accepted: 0, rejected: 0,
    cacheHits: 0, apiHits: 0, recoveries: 0, lastAction: "Starting"
  });
  let answerOnlyStorageMode = false;
  const persistv11 = () => {
    if (answerOnlyStorageMode) return;
    try {
      localStorage.setItem(v11_MEMORY_KEY, JSON.stringify(learning));
      localStorage.setItem(v11_STATS_KEY, JSON.stringify(stats));
    } catch { stats.lastAction = "Storage unavailable"; }
  };
  const promptKey = (s) => (s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  const recordFeedback = (kind, prompt, answer) => {
    const p = promptKey(prompt), a = (answer || "").toLowerCase().trim();
    if (!p || !a) return;
    learning[kind][p] ||= {};
    learning[kind][p][a] = (learning[kind][p][a] || 0) + 1;
    stats[kind === "accepted" ? "accepted" : "rejected"]++;
    stats.lastAction = (kind === "accepted" ? "Accepted: " : "Rejected: ") + answer;
    persistv11();
  };
  const candidateConfidence = (prompt, answer, tier) => {
    const p = promptKey(prompt), a = (answer || "").toLowerCase().trim();
    const good = learning.accepted[p]?.[a] || 0;
    const bad = learning.rejected[p]?.[a] || 0;
    const evidence = learning.tierEvidence[p]?.[tier]?.[a] || 0;
    return Math.max(0, Math.min(99, (passesPromptRules(answer, prompt) ? 58 : 0)
      + Math.min(24, good * 8) + Math.min(18, evidence * 6) - Math.min(50, bad * 16)));
  };
  const validv11Candidate = (answer, prompt) => {
    if (!answer || !passesPromptRules(answer, prompt)) return false;
    const clean = answer.trim();
    if (clean.length > 48 || /https?:|www\\./i.test(clean)) return false;
    if (/\\b(country|countries|nation|nations)\\b/i.test(prompt)) {
      return ALL_COUNTRIES.some(x => x.toLowerCase() === clean.toLowerCase());
    }
    return true;
  };
  const rememberTierEvidence = (prompt, tiers) => {
    const p = promptKey(prompt);
    if (!p || !tiers) return;
    learning.tierEvidence[p] ||= {};
    for (const [tier, answer] of Object.entries(tiers)) {
      if (!answer) continue;
      learning.tierEvidence[p][tier] ||= {};
      const a = answer.toLowerCase();
      learning.tierEvidence[p][tier][a] = (learning.tierEvidence[p][tier][a] || 0) + 1;
    }
    persistv11();
  };
  const baseScout = getSmartScoutWords;
  getSmartScoutWords = async function(prompt, tier) {
    const words = await baseScout(prompt, tier);
    const valid = [...new Set(words)].filter(w => validv11Candidate(w, prompt));
    valid.sort((a, b) => candidateConfidence(prompt, b, tier) - candidateConfidence(prompt, a, tier));
    return valid.length ? valid : words.filter(w => passesPromptRules(w, prompt));
  };

  let v11Dashboard;
  function renderv11Dashboard() {
    const body = v11Dashboard?.querySelector("[data-v11-stats]");
    if (!body) return;
    const elapsed = Math.max(1, Math.round((Date.now() - stats.startedAt) / 1000));
    body.textContent = `Status: ${hardPaused ? "Paused" : "Running"}
Attempts: ${stats.attempts} · Accepted: ${stats.accepted} · Rejected: ${stats.rejected}
Cache hits: ${stats.cacheHits} · API results: ${stats.apiHits}
Recoveries: ${stats.recoveries} · Runtime: ${elapsed}s
Last: ${stats.lastAction}`;
  }
  function mountv11Dashboard() {
    v11Dashboard?.remove();
    const panel = document.createElement("section");
    panel.id = "krillion-v11-dashboard";
    Object.assign(panel.style, {
      position: "fixed", zIndex: "2147483646", right: "12px", bottom: "12px",
      width: "min(290px,calc(100vw - 24px))", padding: "12px",
      borderRadius: "12px", border: "1px solid #0284c7",
      background: "rgba(3,18,35,.96)", color: "#e0f2fe",
      font: "12px/1.45 system-ui,sans-serif", whiteSpace: "pre-line",
      boxShadow: "0 8px 30px #0008"
    });
    const heading = document.createElement("strong");
    heading.textContent = "⚡ KRILLION v11 INTELLIGENCE";
    heading.style.color = "#38bdf8";
    const body = document.createElement("div");
    body.dataset.v11Stats = "1";
    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;gap:6px;margin-top:8px";
    const pause = document.createElement("button");
    pause.textContent = "Pause / Resume";
    pause.onclick = () => { hardPaused = !hardPaused; stats.lastAction = hardPaused ? "Paused by user" : "Resumed"; renderv11Dashboard(); };
    const hide = document.createElement("button");
    hide.textContent = "Hide";
    hide.onclick = () => panel.remove();
    for (const b of [pause, hide]) b.style.cssText = "border:1px solid #075985;border-radius:7px;background:#0c4a6e;color:white;padding:5px 8px;cursor:pointer";
    controls.append(pause, hide);
    panel.append(heading, body, controls);
    document.documentElement.appendChild(panel);
    v11Dashboard = panel;
    renderv11Dashboard();
  }
  mountv11Dashboard();
  const v11DashboardTimer = setInterval(renderv11Dashboard, 1000);
  window.addEventListener("error", () => { stats.lastAction = "Page error detected"; persistv11(); });
  window.addEventListener("unhandledrejection", () => { stats.lastAction = "Async error detected"; persistv11(); });

  // Operate directly on the current Krillion tab: no popup and no iframe.
  const frame = {
    get contentDocument() { return document; },
    get contentWindow() { return window; },
    set src(url) { window.location.href = url; }
  };

  function bindHumanWatch(win) {
    if (win._kBound) return;
    win._kBound = true;

    win.addEventListener(
      "keydown",
      (e) => {
        if (!e.isTrusted || botActing) return;
        if (e.key === "Escape") {
          hardPaused = !hardPaused;
          document.title = hardPaused ? "⏸️ Hard Paused (Esc)" : "⚡ Resumed";
        } else {
          pauseUntil = performance.now() + 2500;
          document.title = "⏸️ Paused (2.5s)";
        }
      },
      { capture: true, passive: true }
    );

    ["pointerdown", "touchstart"].forEach((ev) =>
      win.addEventListener(
        ev,
        (e) => {
          if (!e.isTrusted || botActing) return;
          pauseUntil = performance.now() + 2500;
          document.title = "⏸️ Paused (2.5s)";
        },
        { capture: true, passive: true }
      )
    );
  }

  function getCatchRoundButtons(d) {
    if (!d) return [];
    const expandable = Array.from(
      d.querySelectorAll("li > button[aria-expanded], [role='listitem'] > button[aria-expanded]")
    );
    if (expandable.length >= 7) return expandable;

    const scoredButtons = Array.from(d.querySelectorAll("li button")).filter((b) => {
      const txt = b.textContent || "";
      return (
        /\+\d+/.test(txt) &&
        /\b(krillion|deep cut|rare|schooler|plankton|players chose|other players)\b/i.test(txt)
      );
    });
    return scoredButtons.length >= 7 ? scoredButtons : [];
  }

  function isCatchScreen(d) {
    return getCatchRoundButtons(d).length >= 7;
  }

  const waitReady = () =>
    new Promise((resolve, reject) => {
      document.title = "⏳ Waiting for Krillion game window...";
      const started = performance.now();
      const check = () => {
        const d = document;
        const w = window;
        if (!w || !d) {
          if (performance.now() - started > 15000) {
            reject(new Error("Cannot access the Krillion game window. Check that the popup stayed open and that both pages are on krillion.io."));
            return;
          }
          setTimeout(check, 100);
          return;
        }
        if (performance.now() - started > 20000) {
          const page = d?.body?.innerText?.slice(0, 180).replace(/\s+/g, " ") || "No page content";
          reject(new Error("Krillion opened, but the game screen was not detected within 20 seconds. Current page: " + page + ". Open the Daily Dive page first, then run the script again."));
          return;
        }
        if (d && d.readyState === "complete" && d.body) {
          const hasUI =
            d.querySelector("button.ds-begin-btn, input.ds-input, button.ds-next-btn") ||
            isCatchScreen(d) ||
            Array.from(d.querySelectorAll("a, button")).some(
              (el) => isVisible(el) && /play today.s daily|daily dive|dive in/i.test(el.textContent)
            );
          if (hasUI) {
            bindHumanWatch(w);
            setTimeout(resolve, 60);
            return;
          }
        }
        setTimeout(check, 16);
      };
      check();
    });

  await waitReady();

  function readAllTiersFromAccordion(li, promptText, myAnswer, myScore, myRarityLabel) {
    const entries = [];
    const seen = new Set();
    const explicitTiers = {};

    const mapRarityTag = (label, answer) => {
      if (!label || !answer) return;
      const l = label.toLowerCase();
      if (l.includes("krillion")) explicitTiers.krillion = answer;
      else if (l.includes("deep cut")) explicitTiers.deepcut = answer;
      else if (l.includes("rare")) explicitTiers.rare = answer;
      else if (l.includes("schooler")) explicitTiers.schooler = answer;
      else if (l.includes("plankton")) explicitTiers.plankton = answer;
    };

    if (myAnswer && myScore && /^\d+$/.test(myScore)) {
      const s = parseInt(myScore, 10);
      entries.push({ score: s, answer: myAnswer });
      seen.add(myAnswer.toLowerCase());
      mapRarityTag(myRarityLabel, myAnswer);
    }

    const badges = Array.from(li.querySelectorAll("span, div, p")).filter(
      (el) => el.children.length === 0 && /^\+\d+$/.test(el.textContent.trim())
    );

    for (const badge of badges) {
      const score = parseInt(badge.textContent.trim().slice(1), 10);
      const row = badge.closest("div, li");
      if (!row) continue;

      const rowText = row.innerText || "";
      const rarityMatch = rowText.match(/\b(krillion|deep cut|rare|schooler|plankton)\b/i);

      let answer = null;
      const titleEl = row.querySelector(
        "p.text-foam, p[class*='text-'], span[class*='text-'], div > p:first-child"
      );
      if (titleEl && titleEl !== badge) {
        const txt = titleEl.textContent.trim();
        if (
          txt &&
          !/^\+\d+$/.test(txt) &&
          !/^(krillion|deep cut|rare|schooler|plankton)$/i.test(txt) &&
          !/other players|players chose|search all/i.test(txt)
        ) {
          answer = txt;
        }
      }

      if (!answer) {
        const lines = rowText
          .split("\n")
          .map((l) => l.trim())
          .filter(
            (l) =>
              l &&
              !/^\+\d+$/.test(l) &&
              !/^(krillion|deep cut|rare|schooler|plankton)$/i.test(l) &&
              !/other players|players chose|search all/i.test(l) &&
              l.toLowerCase() !== promptText.toLowerCase()
          );
        answer = lines[0] || null;
      }

      if (answer) {
        if (rarityMatch) mapRarityTag(rarityMatch[1], answer);
        if (!seen.has(answer.toLowerCase())) {
          seen.add(answer.toLowerCase());
          entries.push({ score, answer });
        }
      }
    }

    if (!entries.length) return null;

    entries.sort((a, b) => b.score - a.score);
    const n = entries.length;

    return {
      krillion: explicitTiers.krillion || entries[0].answer,
      deepcut: explicitTiers.deepcut || entries[Math.min(1, n - 1)].answer,
      rare: explicitTiers.rare || entries[Math.floor((n - 1) * 0.5)].answer,
      schooler: explicitTiers.schooler || entries[Math.max(0, n - 2)].answer,
      plankton: explicitTiers.plankton || entries[n - 1].answer
    };
  }

  // The Catch: harvest every answer exposed by each rarity filter.
  const catchAnswerKey = (answer) => (answer || "").toLowerCase().replace(/\s+/g, " ").trim();

  function findCatchPanel(roundButton) {
    // Return the smallest ancestor that contains the complete rarity-filter
    // group. Requiring the whole group avoids mistaking unrelated buttons for
    // the Catch panel.
    const expected = ["all", "krillion", "deep cut", "rare", "schooler", "plankton"];
    let node = roundButton;
    for (let depth = 0; node && depth < 10; depth++, node = node.parentElement) {
      const labels = Array.from(node.querySelectorAll?.("button[aria-pressed]") || [])
        .map((button) => (button.textContent || "").replace(/\s+/g, " ").trim().toLowerCase())
        .map((label) => label.replace(/\s+\d[\d,]*.*$/, ""));
      const found = new Set(labels);
      if (expected.every((name) => found.has(name))) return node;
    }
    return roundButton.parentElement || roundButton;
  }

  function catchFilterButton(panel, tier) {
    const normalizeLabel = (button) => {
      // Filter buttons include dynamic counts, e.g. "Deep Cut 1,105".
      // Match the stable label, not the changing count or nested icon text.
      return (button.textContent || "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\s+[\d,]+$/, "")
        .trim()
        .toLowerCase();
    };

    const wanted = [tier.label, ...(tier.aliases || [])].map((name) =>
      name.replace(/\s+/g, " ").trim().toLowerCase()
    );

    return Array.from(panel.querySelectorAll("button[aria-pressed]")).find((button) =>
      wanted.includes(normalizeLabel(button))
    );
  }

  function findCatchAnswerPanel(roundButton) {
    // Q7 has no rarity filters. Resolve the Answers list belonging to this
    // exact expanded question, not the first list found in a broad ancestor.
    for (let node = roundButton?.parentElement, depth = 0;
      node && depth < 12; node = node.parentElement, depth++) {
      const lists = Array.from(node.querySelectorAll?.('ul[aria-label="Answers"]') || []);
      if (lists.length === 1) return lists[0];
      if (lists.length > 1) {
        // Prefer the list whose nearest containing question card is this
        // expanded round; stop before climbing into a container of siblings.
        const ownCard = roundButton.closest("li");
        const ownLists = lists.filter((list) => ownCard?.contains(list));
        if (ownLists.length === 1) return ownLists[0];
        return lists[0];
      }
    }
    return null;
  }

  function catchAnswerList(panel) {
    // Accept either the exact Answers <ul> or a container holding it.
    if (panel?.matches?.('ul[aria-label="Answers"]')) return panel;
    return panel?.querySelector('ul[aria-label="Answers"]') || null;
  }

  function catchScrollableAreas(panel) {
    const list = catchAnswerList(panel);
    if (!list || !panel) return [];

    // The Answers <ul> contains the rows, but the captured DOM shows the
    // actual scrolling element is a wrapper around that list. Walk upward
    // from the list first, then inspect the panel for the scrollable wrapper.
    const candidates = [];
    for (let node = list; node && node !== panel.parentElement; node = node.parentElement) {
      if (!panel.contains(node)) break;
      candidates.push(node);
      if (node === panel) break;
    }
    candidates.push(...Array.from(panel.querySelectorAll("*")));
    const unique = [...new Set(candidates)];
    return unique.filter((el) => {
      if (el.clientHeight <= 0 || el.scrollHeight <= el.clientHeight + 4) return false;
      let overflowY = "";
      try { overflowY = getComputedStyle(el).overflowY; } catch {}
      return overflowY === "auto" || overflowY === "scroll" || el.scrollHeight > el.clientHeight * 1.5;
    }).sort((a, b) => {
      // Prefer the closest scroll wrapper around the answer list.
      const da = (() => { let n = list, d = 0; while (n && n !== a && d < 20) { n = n.parentElement; d++; } return n === a ? d : 999; })();
      const db = (() => { let n = list, d = 0; while (n && n !== b && d < 20) { n = n.parentElement; d++; } return n === b ? d : 999; })();
      return da - db;
    });
  }

  function extractQ7DeepCutAnswer(panel, promptText) {
    const list = catchAnswerList(panel);
    if (!list) return null;

    // Q7's answer list is ordered by rarity: row 2 is always Deep Cut.
    // Read its visible answer text directly; Q7 rows may not expose score badges.
    const rows = Array.from(list.children).filter((row) => row.tagName === "LI");
    const secondRow = rows[1];
    const answer = (secondRow?.querySelector("span.text-foam")?.textContent || "")
      .replace(/\\s+/g, " ")
      .trim();

    if (!answer || answer.length > 180 || answer.toLowerCase() === promptText.toLowerCase()) {
      return null;
    }
    return { answer, score: 85, tier: "deepcut" };
  }

  function extractUnfilteredCatchRows(panel, promptText) {
    const list = catchAnswerList(panel);
    if (!list) return [];

    // In an unfiltered Answers list, row order is the rarity order:
    // +100 (One in a Krillion), +85 (Deep Cut), +60, +30, +10.
    const scores = [100, 85, 60, 30, 10];
    const scoreToTier = { 100: "krillion", 85: "deepcut", 60: "rare", 30: "schooler", 10: "plankton" };
    const found = [];
    const seen = new Set();

    Array.from(list.children).filter((row) => row.tagName === "LI").forEach((row, index) => {
      const score = scores[index];
      if (score == null) return;
      const answer = (row.querySelector("span.text-foam")?.textContent ||
        Array.from(row.querySelectorAll("span")).map((el) => el.textContent || "")
          .find((value) => value.trim() && !/^\\+?\\s*(?:100|85|60|30|10)$/.test(value.trim())) || "")
        .replace(/\\s+/g, " ")
        .trim();
      if (!answer || answer.length > 180 || answer.toLowerCase() === promptText.toLowerCase()) return;
      const key = catchAnswerKey(answer);
      if (seen.has(key)) return;
      seen.add(key);
      found.push({ answer, score, tier: scoreToTier[score] });
    });
    return found;
  }

  function extractCatchRows(panel, promptText, tier) {
    const list = catchAnswerList(panel);
    if (!list) return [];

    const found = [];
    const seen = new Set();
    const scoreToTier = { 100: "krillion", 85: "deepcut", 60: "rare", 30: "schooler", 10: "plankton" };

    for (const row of Array.from(list.children)) {
      if (row.tagName !== "LI") continue;

      // Current Catch markup varies between questions: answer text may be a
      // span, paragraph, or nested div, and score badges may not be spans.
      const rowText = (row.innerText || row.textContent || "")
        .replace(/\\s+/g, " ").trim();
      const scoreMatch = rowText.match(/(?:^|\\s)\\+\\s*(100|85|60|30|10)(?=\\s|$)/);
      let score = scoreMatch ? Number(scoreMatch[1]) : null;

      const answerCandidates = Array.from(row.querySelectorAll(
        "span.text-foam, p.text-foam, [class~='text-foam'], p, span, div"
      )).map((el) => (el.innerText || el.textContent || "").replace(/\\s+/g, " ").trim())
        .filter((value) => value && value.length <= 180 &&
          !/^\\+?\\s*(?:100|85|60|30|10)$/.test(value) &&
          !/^(?:krillion|deep cut|rare|schooler|plankton)$/i.test(value) &&
          !/other players chose|players chose|search all|^all \\d/i.test(value));

      let answer = answerCandidates.find((value) =>
        !value.toLowerCase().includes(promptText.toLowerCase())
      ) || "";

      // Fallback to row text with score and player-count fragments removed.
      if (!answer && rowText) {
        answer = rowText
          .replace(/\\+\\s*(?:100|85|60|30|10)\\b/g, "")
          .replace(/\\b[\\d,]+\\s+other players chose this\\b/gi, "")
          .replace(/\\s+/g, " ").trim();
      }

      if (!answer || answer.length > 180 || answer.toLowerCase() === promptText.toLowerCase()) continue;
      if (score == null) {
        // A selected rarity filter itself is authoritative when a score badge
        // is omitted by the current page layout.
        if (tier?.score != null) score = tier.score;
        else continue;
      }
      if (![100, 85, 60, 30, 10].includes(score)) continue;

      const key = catchAnswerKey(answer);
      if (seen.has(key)) continue;
      seen.add(key);
      found.push({ answer, score, tier: scoreToTier[score] || tier?.id });
    }
    return found;
  }

  async function harvestTierAnswers(roundIndex, promptText, tier) {
    // The accordion is opened once by harvestAllTiers. Never click its
    // question button here: doing so can close the panel before the filter
    // is reached. Wait for the filter group, then click the requested filter.
    const currentRoundButton = () => getCatchRoundButtons(document)[roundIndex] || null;
    let roundButton = currentRoundButton();
    if (!roundButton || roundButton.getAttribute("aria-expanded") !== "true") return [];

    let panel = null;
    let filter = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      roundButton = currentRoundButton();
      if (!roundButton || roundButton.getAttribute("aria-expanded") !== "true") {
        await sleep(50);
        continue;
      }
      panel = findCatchPanel(roundButton);
      filter = catchFilterButton(panel, tier);
      if (filter && isVisible(filter)) break;
      await sleep(50);
    }
    if (!filter || !isVisible(filter)) {
      stats.lastAction = "Q" + (roundIndex + 1) + " " + tier.label + ": filter not found in open panel";
      return [];
    }

    // Confirm selection rather than assuming .click() succeeded. Reacquire
    // after React replaces the filter buttons.
    if (filter.getAttribute("aria-pressed") !== "true") {
      botDo(() => filter.click());
      let selected = false;
      for (let attempt = 0; attempt < 40; attempt++) {
        await sleep(50);
        roundButton = currentRoundButton();
        if (!roundButton || roundButton.getAttribute("aria-expanded") !== "true") continue;
        panel = findCatchPanel(roundButton);
        filter = catchFilterButton(panel, tier);
        if (filter?.getAttribute("aria-pressed") === "true") {
          selected = true;
          break;
        }
      }
      if (!selected) {
        stats.lastAction = "Q" + (roundIndex + 1) + " " + tier.label + ": click did not select filter";
        return [];
      }
    }

    // Only the highest-ranked visible answer is needed for each rarity.
    // Large tiers can contain tens of thousands of rows; do not crawl them.
    await sleep(180);
    roundButton = currentRoundButton();
    panel = roundButton ? findCatchPanel(roundButton) : null;
    const firstMatch = extractCatchRows(panel, promptText, tier)
      .find((item) => tier.score == null || item.score === tier.score);
    return firstMatch ? [firstMatch] : [];
  }

  async function harvestAllTiers(d, targetTiers) {
    document.title = "🔍 Harvesting selected Catch rarity...";
    let btns = [];
    for (let i = 0; i < 300; i++) {
      btns = getCatchRoundButtons(d);
      if (btns.length >= 7) break;
      await sleep(20);
    }
    if (btns.length < 7) {
      stats.lastAction = "The Catch was not fully available; found " + btns.length + " rounds";
      return [];
    }

    const out = [];
    for (let i = 0; i < 7; i++) {
      while (isPaused()) await sleep(60);
      const targetTier = targetTiers[i];
      // Refresh the accordion buttons for every question: opening a row or
      // changing a rarity filter can cause the framework to replace the DOM.
      const btn = getCatchRoundButtons(d)[i];
      if (!btn) continue;
      const promptText =
        btn.querySelector("p.uppercase")?.textContent.trim() ||
        btn.innerText.split("\n")[0]?.trim() ||
        "";
      if (!promptText) continue;

      // Open each question exactly once. Reacquire it while waiting so a
      // framework re-render cannot leave us clicking a stale button.
      let openedBtn = getCatchRoundButtons(d)[i];
      if (openedBtn?.getAttribute("aria-expanded") !== "true") {
        botDo(() => openedBtn?.click());
      }
      for (let wait = 0; wait < 40; wait++) {
        await sleep(50);
        openedBtn = getCatchRoundButtons(d)[i];
        if (openedBtn?.getAttribute("aria-expanded") === "true") break;
      }
      if (!openedBtn || openedBtn.getAttribute("aria-expanded") !== "true") {
        stats.lastAction = "Q" + (i + 1) + ": couldn't open question panel";
        renderv11Dashboard();
        continue;
      }

      const answers = [];
      // Prefer the score badges already present in the expanded Answers list.
      // This list can expose several rarity tiers at once; requiring a filter
      // click first caused valid answers to be missed on some daily questions.
      const answerPanel = findCatchAnswerPanel(openedBtn);
      const visibleScoredRows = extractCatchRows(answerPanel, promptText, targetTier);
      const exactVisibleMatch = visibleScoredRows.find((item) => item.score === targetTier.score);

      if (exactVisibleMatch) {
        answers.push(exactVisibleMatch);
        stats.lastAction = "Q" + (i + 1) + " " + targetTier.label + ": found exact visible score row";
        renderv11Dashboard();
      } else {
        const filterPanel = findCatchPanel(openedBtn);
        const hasRarityFilters = CATCH_TIERS.some((tier) =>
          tier.id !== "all" && catchFilterButton(filterPanel, tier)
        );

        if (!hasRarityFilters) {
          // No filter controls: rows are ordered from rarest to most common.
          answers.push(...extractUnfilteredCatchRows(answerPanel, promptText));
          stats.lastAction = "Q" + (i + 1) + ": no rarity filters; captured " + answers.length + " ordered answers";
          renderv11Dashboard();
        } else {
          const batch = await harvestTierAnswers(i, promptText, targetTier);
          answers.push(...batch);
          stats.lastAction = "Q" + (i + 1) + " " + targetTier.label + ": filter fallback captured " + batch.length;
          renderv11Dashboard();
        }
      }

      const unique = [...new Map(
        answers.map((item) => [catchAnswerKey(item.answer), item])
      ).values()].sort((a, b) => b.score - a.score);

      const tiers = {};
      for (const tier of CATCH_TIERS) {
        const match = unique.find((item) => item.score === tier.score);
        if (match) tiers[tier.id] = match.answer;
      }

      // Do not copy the revealed answer into missing rarity tiers.
      // Doing so falsely marked an incomplete scan as complete.

      out.push({
        p: promptText.toLowerCase(),
        questionTierId: targetTier.id,
        tiers,
        answers: unique.map(({ answer, score, tier }) => ({ answer, score, tier }))
      });
    }

    if (out.length) {
      for (const item of out) rememberTierEvidence(item.p, item.tiers);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ gameDay: GAME_DAY, items: out }));
      stats.lastAction = "Harvested " + out.length + " Catch questions / " +
        out.reduce((sum, item) => sum + (item.answers?.length || 0), 0) + " answer records";
      persistv11();
    }
    return out;
  }

  function runGame(isScout, savedItems, tierId) {
    return new Promise((resolve) => {
      const d = document;
      const w = window;
      const setVal = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;

      const typeValue = (input, val) => {
        botDo(() => {
          setVal.call(input, val);
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        });
      };

      let idx = 0;
      let state = "IDLE";
      let busy = false;
      let attemptOffset = 0;
      let lastPrompt = "";
      let lastAnswer = "";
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
            botDo(() => beginBtn.click());
          }
          return;
        }

        const nextBtn = d.querySelector("button.ds-next-btn");
        if (isVisible(nextBtn)) {
          if (state !== "NEXT") {
            if (state === "SUBMITTED" && lastPrompt && lastAnswer) recordFeedback("accepted", lastPrompt, lastAnswer);
            state = "NEXT";
            attemptOffset = 0;
            autocorrectDone = false;
            botDo(() => nextBtn.click());
          }
          return;
        }

        if (isCatchScreen(d)) {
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
            botDo(() => playBtn.click());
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
            botDo(() => {
              if (acBtn) acBtn.click();
              if (!diveBtn.disabled) diveBtn.click();
            });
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
            recordFeedback("rejected", lastPrompt, lastAnswer);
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
              const pool = await getSmartScoutWords(promptText, tierId);
              busy = false;
              answerText = pool[attemptOffset % pool.length];
              if (!validv11Candidate(answerText, promptText)) {
                attemptOffset++;
                busy = false;
                return;
              }
            } else {
              const hit = savedItems.find(
                (x) => x.p && promptText.toLowerCase().includes(x.p)
              );
              const entry = hit || savedItems[idx];
              const entryTierId = entry.questionTierId || tierId;
              answerText = entry.tiers[entryTierId] || entry.tiers.krillion;
              idx++;
            }

            lastPrompt = promptText;
            lastAnswer = answerText;
            stats.lastAction = `Candidate confidence ${candidateConfidence(promptText, answerText, tierId)}%`;
            autocorrectDone = false;
            document.title = `${isScout ? "🧠 Smart Scout #" : `${chosenTier.label} #`}${isScout ? attemptOffset + 1 : idx}: ${answerText}`;
            typeValue(input, answerText);
            state = "TYPED";
          } else if (state === "TYPED" && !diveBtn.disabled) {
            state = "SUBMITTED";
            submittedAt = performance.now();
            stats.attempts++;
            stats.lastAction = `Submitted: ${input.value}`;
            persistv11();
            botDo(() => diveBtn.click());
          }
        }
      }

      const observer = new MutationObserver(tick);
      observer.observe(d.body, { childList: true, subtree: true, attributes: true });
      const interval = setInterval(tick, 16);
      tick();
    });
  }

  // Never clear the site's localStorage: Krillion may keep dive/completion
  // state there. Only pause this bot's own persistence during the replay.
  const clearAllLocalStorage = () => {
    answerOnlyStorageMode = true;
    stats.lastAction = "Kept Krillion localStorage intact; bot persistence paused for replay";
    return true;
  };

  // A cache is valid only when all seven questions contain actual harvested
  // answer rows for every rarity score. A question count alone is not enough.
  const REQUIRED_SCORES = [100, 85, 60, 30, 10];
  const isCompleteCatchCache = (items, tiers) =>
    Array.isArray(items) && items.length === 7 && items.every((item, index) => {
      const tier = tiers[index];
      return tier && (item.answers || []).some((answer) => Number(answer.score) === tier.score);
    });

  // Scout -> verify every tier -> store the answer sheet in sessionStorage -> clear localStorage -> refresh.
  let raw = null;
  try { raw = JSON.parse(sessionStorage.getItem(SESSION_ANSWER_KEY) || "null"); } catch {}
  if (!raw) raw = safeRead(STORAGE_KEY, null);
  if (!raw) {
    const legacy = safeRead(LEGACY_STORAGE_KEY, null);
    if (legacy?.gameDay === GAME_DAY && Array.isArray(legacy.items)) raw = legacy;
  }
  let saved = raw && raw.gameDay === GAME_DAY && Array.isArray(raw.items) ? raw.items : [];
  const cacheComplete = isCompleteCatchCache(saved, questionTiers);
  if (cacheComplete) {
    stats.cacheHits++;
    stats.lastAction = "Verified complete answer cache; skipping Scout scan";
  } else {
    stats.lastAction = "Answer cache incomplete; Scout scan required";
    saved = [];
  }

  if (raw && raw.gameDay !== GAME_DAY) localStorage.removeItem(STORAGE_KEY);

  if (!cacheComplete) {
    const doc1 = document;
    if (!isCatchScreen(doc1)) {
      document.title = "🧠 Smart Scouting: reaching The Catch...";
      await runGame(true, [], chosenTier.id);
    }
    document.title = "🔍 Scanning seven questions for " + chosenTier.label + "...";
    saved = await harvestAllTiers(document, questionTiers);
    if (!isCompleteCatchCache(saved, questionTiers)) {
      const missing = saved.map((item, i) =>
        (item.answers || []).some((answer) => Number(answer.score) === questionTiers[i]?.score)
          ? null
          : `Q${i + 1}: missing ${questionTiers[i]?.label} (+${questionTiers[i]?.score})`
      ).filter(Boolean);
      stats.lastAction = "Scan incomplete — " + (missing.join(", ") || "fewer than 7 questions") + ". Not starting the target dive.";
      renderv11Dashboard();
      document.title = "⚠️ Catch scan incomplete — retry needed";
      return;
    }
  }

  // First pass: keep the verified sheet in sessionStorage, clear ALL localStorage,
  // and refresh this same tab. Refresh ends this console execution, so paste the
  // loader again after reload; it will resume from the saved answer sheet.
  if (!cacheComplete) {
    const payload = { gameDay: GAME_DAY, items: saved };
    sessionStorage.setItem(SESSION_ANSWER_KEY, JSON.stringify(payload));
    // Mark the next injection as a verified continuation; this marker is set
    // only after all seven questions pass the selected rarity-score check.
    sessionStorage.setItem("krillion_v11_pending_tiers", JSON.stringify(questionTierIds));
    sessionStorage.setItem("krillion_v11_resume_after_scan", "1");
    if (!clearAllLocalStorage()) {
      sessionStorage.removeItem("krillion_v11_resume_after_scan");
      throw new Error("Could not clear localStorage; refusing to refresh.");
    }
    document.title = "✅ Answer sheet verified and localStorage cleared — continuing to auto-play.";
    // Continue in this same execution. Reloading here would terminate the
    // console-injected script and force the user to paste the loader again.
  }

  // Second pass: keep localStorage empty. If this tab is already at The Catch
  // (the dive was completed before Scout was run), use the page's own Descend
  // control to start another dive before submitting the cached answers.
  answerOnlyStorageMode = true;
  clearAllLocalStorage();

  if (isCatchScreen(document)) {
    const descendButton = Array.from(document.querySelectorAll("button, a"))
      .find((el) => isVisible(el) && /^descend(?:\s|$)/i.test((el.textContent || "").trim()));
    if (descendButton) {
      stats.lastAction = "At The Catch already — clicking Descend to replay with the saved answers";
      renderv11Dashboard();
      botDo(() => descendButton.click());
      for (let attempt = 0; attempt < 200; attempt++) {
        await sleep(50);
        if (!isCatchScreen(document)) break;
      }
    }
  }

  // Do not start the selected-tier dive unless the answer sheet passed verification.
  await runGame(false, saved, chosenTier.id);
  playChime();
  stats.lastAction = "Custom rarity mix run complete";
  persistv11();
  renderv11Dashboard();
  document.title = "✅ Custom rarity mix done!";
})();
