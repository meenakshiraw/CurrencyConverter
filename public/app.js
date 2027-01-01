
const $ = (id) => document.getElementById(id);

const state = {
  currencies: [],
  rate: null,
  rateDate: "",
  pairRequest: 0,
  ratesRequest: 0,
  pairTimer: null,
  searchTimer: null,
  dropdowns: {}
};

const FLAG_REGION = {
  USD:"US", EUR:"EU", GBP:"GB", INR:"IN", AED:"AE", JPY:"JP", CAD:"CA",
  AUD:"AU", CHF:"CH", CNY:"CN", SGD:"SG", NZD:"NZ", HKD:"HK", KRW:"KR",
  THB:"TH", MYR:"MY", IDR:"ID", PHP:"PH", BDT:"BD", PKR:"PK", LKR:"LK",
  NPR:"NP", SAR:"SA", QAR:"QA", KWD:"KW", BHD:"BH", OMR:"OM", ZAR:"ZA",
  BRL:"BR", MXN:"MX", TRY:"TR", RUB:"RU", SEK:"SE", NOK:"NO", DKK:"DK",
  PLN:"PL", CZK:"CZ", HUF:"HU", ILS:"IL", EGP:"EG", NGN:"NG", KES:"KE",
  AFN:"AF", ALL:"AL", AMD:"AM", ANG:"CW", AOA:"AO", ARS:"AR", AWG:"AW",
  AZN:"AZ", BAM:"BA", BGN:"BG", BOB:"BO", BSD:"BS", BTN:"BT", BWP:"BW",
  BYN:"BY", BZD:"BZ", CLP:"CL", COP:"CO", CRC:"CR", CUP:"CU", CVE:"CV",
  DJF:"DJ", DOP:"DO", DZD:"DZ", ETB:"ET", FJD:"FJ", GEL:"GE", GHS:"GH",
  GMD:"GM", GNF:"GN", GTQ:"GT", GYD:"GY", HNL:"HN", HTG:"HT", IQD:"IQ",
  IRR:"IR", JMD:"JM", JOD:"JO", KGS:"KG", KHR:"KH", KMF:"KM", KPW:"KP",
  KYD:"KY", KZT:"KZ", LAK:"LA", LBP:"LB", LKR:"LK", LRD:"LR", LSL:"LS",
  LYD:"LY", MAD:"MA", MDL:"MD", MGA:"MG", MKD:"MK", MMK:"MM", MNT:"MN",
  MOP:"MO", MRU:"MR", MUR:"MU", MVR:"MV", MWK:"MW", MZN:"MZ", NAD:"NA",
  NGN:"NG", NIO:"NI", PAB:"PA", PEN:"PE", PGK:"PG", PYG:"PY", RON:"RO",
  RSD:"RS", RWF:"RW", SBD:"SB", SCR:"SC", SDG:"SD", SOS:"SO", SRD:"SR",
  SSP:"SS", STN:"ST", SVC:"SV", SYP:"SY", SZL:"SZ", TJS:"TJ", TMT:"TM",
  TND:"TN", TOP:"TO", TTD:"TT", TWD:"TW", TZS:"TZ", UAH:"UA", UGX:"UG",
  UYU:"UY", UZS:"UZ", VES:"VE", VND:"VN", VUV:"VU", WST:"WS", XAF:"CM",
  XCD:"AG", XOF:"SN", XPF:"PF", YER:"YE", ZMW:"ZM", ZWL:"ZW"
};

function flagFor(code) {
  const region = FLAG_REGION[code];
  if (!region) return "🌐";

  return String.fromCodePoint(
    ...[...region].map(char => 127397 + char.charCodeAt(0))
  );
}

function formatMoney(value, currency) {
  if (!Number.isFinite(value)) return "—";

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 4
    }).format(value);
  } catch {
    return `${value.toLocaleString()} ${currency}`;
  }
}

function dateLabel(date) {
  if (!date) return "Date unavailable";

  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function currencyCode(item) {
  return typeof item === "string"
    ? item
    : (item.currency || item.code || item.iso_code || "");
}

function currencyName(item) {
  return typeof item === "string"
    ? item
    : (item.name || item.currency_name || item.code || "");
}

async function getJson(url) {
  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
}

function populateSelect(select, selected) {
  select.innerHTML = "";

  state.currencies.forEach(currency => {
    const option = document.createElement("option");

    option.value = currency.code;
    option.textContent = `${currency.code} – ${currency.name}`;
    option.selected = currency.code === selected;

    select.appendChild(option);
  });
}

/* SEARCHABLE CURRENCY DROPDOWNS */

function addDropdownStyles() {
  if ($("currencyDropdownStyles")) return;

  const style = document.createElement("style");
  style.id = "currencyDropdownStyles";

  style.textContent = `
    .currency-custom-wrapper {
      position: relative;
      width: 100%;
      min-width: 0;
    }

    .currency-custom-trigger {
      width: 100%;
      cursor: pointer;
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      white-space: nowrap;
      overflow: hidden;
    }

    .currency-custom-trigger-label {
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .currency-custom-arrow {
      flex-shrink: 0;
      margin-left: auto;
    }

    .currency-custom-menu {
      display: none;
      position: absolute;
      top: calc(100% + 2px);
      left: 0;
      width: 100%;
      min-width: 220px;
      background: #fff;
      border: 1px solid #cbdcf1;
      border-radius: 8px;
      box-shadow: 0 8px 22px rgba(16,43,102,.15);
      z-index: 9999;
      overflow: hidden;
    }

    .currency-custom-menu.open {
      display: block;
    }

    .currency-custom-search {
      display: block;
      width: calc(100% - 16px);
      margin: 8px;
      padding: 10px;
      border: 1px solid #cbdcf1;
      border-radius: 6px;
      outline: none;
      font: inherit;
      color: #102b66;
      background: #fff;
      box-sizing: border-box;
    }

    .currency-custom-search:focus {
      border-color: #0869ed;
    }

    .currency-custom-options {
      max-height: 240px;
      overflow-y: auto;
      overscroll-behavior: contain;
    }

    .currency-custom-option {
      display: flex;
      align-items: center;
      gap: 9px;
      width: 100%;
      padding: 10px 12px;
      border: 0;
      background: #fff;
      color: #102b66;
      text-align: left;
      font: inherit;
      cursor: pointer;
    }

    .currency-custom-option:hover,
    .currency-custom-option:focus {
      background: #eef5ff;
      outline: none;
    }

    .currency-custom-option.selected {
      background: #e8f1ff;
      font-weight: 600;
    }

    .currency-custom-flag {
      font-size: 19px;
      flex-shrink: 0;
    }

    .currency-custom-empty {
      padding: 12px;
      color: #61718d;
      font-size: 13px;
    }

    .currency-native-hidden {
      display: none !important;
    }
  `;

  document.head.appendChild(style);
}

function setupSearchableDropdown(select) {
  if (!select || state.dropdowns[select.id]) return;

  const originalStyle = getComputedStyle(select);

  const wrapper = document.createElement("div");
  wrapper.className = "currency-custom-wrapper";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "currency-custom-trigger";

  // Match the existing select's closed appearance.
  trigger.style.height = originalStyle.height;
  trigger.style.padding = originalStyle.padding;
  trigger.style.border = originalStyle.border;
  trigger.style.borderRadius = originalStyle.borderRadius;
  trigger.style.background = originalStyle.backgroundColor;
  trigger.style.color = originalStyle.color;
  trigger.style.font = originalStyle.font;
  trigger.style.boxSizing = originalStyle.boxSizing;

  const label = document.createElement("span");
  label.className = "currency-custom-trigger-label";

  const arrow = document.createElement("span");
  arrow.className = "currency-custom-arrow";
  arrow.textContent = "▾";

  trigger.append(label, arrow);

  const menu = document.createElement("div");
  menu.className = "currency-custom-menu";

  const search = document.createElement("input");
  search.type = "search";
  search.className = "currency-custom-search";
  search.placeholder = "Search country or currency...";
  search.autocomplete = "off";
  search.setAttribute("aria-label", "Search currencies");

  const options = document.createElement("div");
  options.className = "currency-custom-options";

  menu.append(search, options);

  select.parentNode.insertBefore(wrapper, select);
  wrapper.append(trigger, menu);
  wrapper.appendChild(select);

  select.classList.add("currency-native-hidden");

  const dropdown = {
    select,
    wrapper,
    trigger,
    label,
    menu,
    search,
    options
  };

  state.dropdowns[select.id] = dropdown;

  function updateTrigger() {
    const currency = state.currencies.find(
      item => item.code === select.value
    );

    if (currency) {
      // Show currency name only; the existing From/To flag elements display the flags.
      label.textContent = `${currency.code} – ${currency.name}`;
    } else {
      label.textContent = select.value;
    }

    trigger.setAttribute(
      "aria-label",
      `Selected currency ${select.value}. Open currency list`
    );
  }

  function renderOptions(query = "") {
    options.innerHTML = "";

    const normalizedQuery = query.trim().toLowerCase();

    const filtered = state.currencies.filter(currency => {
      return (
        currency.code.toLowerCase().includes(normalizedQuery) ||
        currency.name.toLowerCase().includes(normalizedQuery)
      );
    });

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "currency-custom-empty";
      empty.textContent = "No matching currencies found.";
      options.appendChild(empty);
      return;
    }

    filtered.forEach(currency => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "currency-custom-option";

      if (currency.code === select.value) {
        option.classList.add("selected");
      }

      const flag = document.createElement("span");
      flag.className = "currency-custom-flag";
      flag.textContent = flagFor(currency.code);

      const text = document.createElement("span");
      text.textContent = `${currency.code} – ${currency.name}`;

      // Keep flags inside the opened dropdown options.
      option.append(flag, text);

      option.addEventListener("click", () => {
        select.value = currency.code;

        // Keep existing change listeners working.
        select.dispatchEvent(new Event("change", {
          bubbles: true
        }));

        updateTrigger();
        closeAllCurrencyDropdowns();
      });

      options.appendChild(option);
    });
  }

  function openDropdown() {
    closeAllCurrencyDropdowns();

    menu.classList.add("open");
    trigger.setAttribute("aria-expanded", "true");

    search.value = "";
    renderOptions();

    search.focus();
  }

  trigger.addEventListener("click", () => {
    if (menu.classList.contains("open")) {
      closeAllCurrencyDropdowns();
    } else {
      openDropdown();
    }
  });

  search.addEventListener("input", () => {
    renderOptions(search.value);
  });

  select.addEventListener("change", updateTrigger);

  updateTrigger();
}

function closeAllCurrencyDropdowns() {
  Object.values(state.dropdowns).forEach(dropdown => {
    dropdown.menu.classList.remove("open");
    dropdown.trigger.setAttribute("aria-expanded", "false");
  });
}

function setupAllCurrencyDropdowns() {
  addDropdownStyles();

  setupSearchableDropdown($("fromCurrency"));
  setupSearchableDropdown($("toCurrency"));
  setupSearchableDropdown($("baseCurrency"));

  document.addEventListener("click", event => {
    const clickedInside = Object.values(state.dropdowns).some(
      dropdown => dropdown.wrapper.contains(event.target)
    );

    if (!clickedInside) {
      closeAllCurrencyDropdowns();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeAllCurrencyDropdowns();
    }
  });
}

function syncCurrencyDropdowns() {
  Object.values(state.dropdowns).forEach(dropdown => {
    const currency = state.currencies.find(
      item => item.code === dropdown.select.value
    );

    if (currency) {
      // Show currency name only; do not duplicate the From/To flag.
      dropdown.label.textContent = `${currency.code} – ${currency.name}`;
    }
  });
}

/* EXISTING CONVERTER FUNCTIONS */

function updateFlags() {
  $("fromFlag").textContent = flagFor($("fromCurrency").value);
  $("toFlag").textContent = flagFor($("toCurrency").value);

  syncCurrencyDropdowns();
}

function showError(message) {
  $("converterError").textContent = message;
  $("converterError").hidden = !message;
}

function calculate() {
  const amountText = $("amount").value;
  const amount = Number(amountText);

  if (
    amountText.trim() === "" ||
    !Number.isFinite(amount) ||
    amount < 0 ||
    state.rate === null
  ) {
    $("convertedAmount").textContent = "—";
    return;
  }

  $("convertedAmount").textContent = formatMoney(
    amount * state.rate,
    $("toCurrency").value
  );
}

async function loadPairRate(showLoading = true) {
  const from = $("fromCurrency").value;
  const to = $("toCurrency").value;

  const requestId = ++state.pairRequest;

  showError("");

  if (from === to) {
    state.rate = 1;
    state.rateDate = new Date().toISOString().slice(0, 10);

    updateRateLine();
    calculate();
    return;
  }

  if (showLoading) {
    $("convertedAmount").textContent = "Updating…";
  }

  try {
    const data = await getJson(
      `/api/rate?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
    );

    if (requestId !== state.pairRequest) return;

    state.rate = Number(data.rate);
    state.rateDate = data.date || "";

    updateRateLine();
    calculate();

  } catch (error) {
    if (requestId !== state.pairRequest) return;

    state.rate = null;
    state.rateDate = "";

    $("rateText").textContent = "Exchange rate unavailable";
    $("updatedText").textContent = "";

    calculate();
    showError(error.message);
  }
}

function updateRateLine() {
  const from = $("fromCurrency").value;
  const to = $("toCurrency").value;

  $("rateText").textContent = state.rate === null
    ? "Exchange rate unavailable"
    : `1 ${from} = ${state.rate.toLocaleString(undefined, {
        maximumFractionDigits: 6
      })} ${to}`;

  $("updatedText").textContent =
    `Updated: ${dateLabel(state.rateDate)}`;
}

function setTab(tab) {
  const isRates = tab === "rates";

  $("converterPanel").hidden = isRates;
  $("ratesPanel").hidden = !isRates;

  $("converterTab").classList.toggle("active", !isRates);
  $("ratesTab").classList.toggle("active", isRates);

  $("converterTab").setAttribute("aria-selected", String(!isRates));
  $("ratesTab").setAttribute("aria-selected", String(isRates));

  if (isRates) loadRates();
}

async function loadRates() {
  const base = $("baseCurrency").value || "USD";
  const requestId = ++state.ratesRequest;

  $("ratesBody").innerHTML =
    '<tr><td colspan="3">Loading exchange rates…</td></tr>';

  $("rateColumn").textContent = `Rate for 1 ${base}`;
  $("ratesError").hidden = true;

  try {
    const data = await getJson(
      `/api/rates?base=${encodeURIComponent(base)}`
    );

    if (requestId !== state.ratesRequest) return;

    const rows = Array.isArray(data) ? data : [];
    const query = $("currencySearch").value.trim().toLowerCase();

    const filtered = rows.filter(item => {
      const code = item.quote || item.currency || "";

      const name = state.currencies.find(
        currency => currency.code === code
      )?.name || "";

      return (
        code.toLowerCase().includes(query) ||
        name.toLowerCase().includes(query)
      );
    });

    $("ratesBody").innerHTML = "";

    filtered.forEach(item => {
      const code = item.quote || item.currency || "";

      const name = state.currencies.find(
        currency => currency.code === code
      )?.name || code;

      const row = document.createElement("tr");
      const currencyCell = document.createElement("td");
      const codeCell = document.createElement("td");
      const rateCell = document.createElement("td");

      currencyCell.textContent = `${flagFor(code)} ${name}`;
      codeCell.textContent = code;

      rateCell.textContent = Number(item.rate).toLocaleString(
        undefined,
        { maximumFractionDigits: 6 }
      );

      row.append(currencyCell, codeCell, rateCell);
      $("ratesBody").appendChild(row);
    });

    if (!filtered.length) {
      $("ratesBody").innerHTML =
        '<tr><td colspan="3" class="empty-state">No matching currencies found.</td></tr>';
    }

    const date = rows[0]?.date;

    $("ratesDate").textContent = date
      ? `Provider rate date: ${dateLabel(date)}`
      : "Provider did not return a rate date.";

  } catch (error) {
    if (requestId !== state.ratesRequest) return;

    $("ratesBody").innerHTML =
      '<tr><td colspan="3">Rates could not be loaded.</td></tr>';

    $("ratesError").textContent = error.message;
    $("ratesError").hidden = false;
  }
}

async function loadPopularRates() {
  const cards = [...document.querySelectorAll(".popular-card")];

  for (const card of cards) {
    const from = card.dataset.from;
    const to = card.dataset.to;
    const label = card.querySelector("small");

    try {
      const data = await getJson(`/api/rate?from=${from}&to=${to}`);

      label.textContent =
        `1 ${from} = ${Number(data.rate).toLocaleString(undefined, {
          maximumFractionDigits: 4
        })} ${to}`;

    } catch {
      label.textContent = "Rate currently unavailable";
    }
  }
}

/* INITIALIZATION */

async function init() {
  // Start every page load with an amount of 1.
  $("amount").value = "1";

  try {
    const raw = await getJson("/api/currencies");

    const list = Array.isArray(raw)
      ? raw
      : Object.entries(raw).map(([currency, name]) => ({
          currency,
          name
        }));

    state.currencies = list
      .map(item => ({
        code: currencyCode(item),
        name: currencyName(item)
      }))
      .filter(item => item.code)
      .sort((a, b) => a.code.localeCompare(b.code));

    const pairMatch = window.location.pathname.match(
      /^\/([a-z]{3})-to-([a-z]{3})\/?$/i
    );

    const requestedFrom = pairMatch
      ? pairMatch[1].toUpperCase()
      : "USD";

    const requestedTo = pairMatch
      ? pairMatch[2].toUpperCase()
      : "INR";

    const available = new Set(
      state.currencies.map(item => item.code)
    );

    populateSelect(
      $("fromCurrency"),
      available.has(requestedFrom) ? requestedFrom : "USD"
    );

    populateSelect(
      $("toCurrency"),
      available.has(requestedTo) ? requestedTo : "INR"
    );

    populateSelect($("baseCurrency"), "USD");

    // Add search inside the opened dropdown lists.
    setupAllCurrencyDropdowns();

    updateFlags();

    await loadPairRate();
    loadPopularRates();

  } catch (error) {
    showError(error.message);
    $("convertedAmount").textContent = "Unavailable";
  }
}

/* EXISTING EVENT LISTENERS */

$("fromCurrency").addEventListener("change", () => {
  updateFlags();
  loadPairRate();
});

$("toCurrency").addEventListener("change", () => {
  updateFlags();
  loadPairRate();
});

$("amount").addEventListener("input", calculate);

$("swapButton").addEventListener("click", () => {
  const oldFrom = $("fromCurrency").value;

  $("fromCurrency").value = $("toCurrency").value;
  $("toCurrency").value = oldFrom;

  updateFlags();
  loadPairRate();
});

$("refreshPair").addEventListener("click", () => loadPairRate());

$("converterTab").addEventListener("click", () => setTab("converter"));
$("ratesTab").addEventListener("click", () => setTab("rates"));

$("baseCurrency").addEventListener("change", loadRates);

$("refreshRates").addEventListener("click", loadRates);

$("currencySearch").addEventListener("input", () => {
  clearTimeout(state.searchTimer);
  state.searchTimer = setTimeout(loadRates, 250);
});

document.querySelectorAll("[data-tab-link]").forEach(link => {
  link.addEventListener("click", () => {
    setTab(link.dataset.tabLink);
  });
});

document.querySelectorAll(".popular-card").forEach(card => {
  card.addEventListener("click", () => {
    $("fromCurrency").value = card.dataset.from;
    $("toCurrency").value = card.dataset.to;

    updateFlags();
    setTab("converter");
    loadPairRate();

    $("converter").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  });
});

/* MOBILE NAVIGATION */

$("menuToggle").addEventListener("click", () => {
  const open = $("navLinks").classList.toggle("open");

  $("menuToggle").setAttribute("aria-expanded", String(open));

  $("menuToggle").setAttribute(
    "aria-label",
    open ? "Close navigation" : "Open navigation"
  );
});

$("navLinks").addEventListener("click", event => {
  const clickedLink = event.target.closest("a");

  if (!clickedLink || !$("navLinks").contains(clickedLink)) return;

  $("navLinks").classList.remove("open");

  $("menuToggle").setAttribute("aria-expanded", "false");
  $("menuToggle").setAttribute("aria-label", "Open navigation");
});

/* AUTOMATIC RATE REFRESH */

setInterval(() => loadPairRate(false), 60 * 60 * 1000);

init();