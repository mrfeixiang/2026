(() => {
  const STORAGE_KEY = "ppi-dashboard-v1";
  const LANGS = ["ko", "zh", "en"];

  const defaultState = () => ({
    lang: detectLang(),
    filter: "all",
    activeDay: 1,
    done: [],
  });

  function detectLang() {
    const nav = (navigator.language || "en").toLowerCase();
    if (nav.startsWith("ko")) return "ko";
    if (nav.startsWith("zh")) return "zh";
    return "en";
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        ...defaultState(),
        ...parsed,
        done: Array.isArray(parsed.done) ? parsed.done.filter((n) => n >= 1 && n <= 21) : [],
        lang: LANGS.includes(parsed.lang) ? parsed.lang : detectLang(),
      };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();

  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lang: state.lang,
          filter: state.filter,
          activeDay: state.activeDay,
          done: state.done,
        }),
      );
    } catch {
      // Persistence is optional: keep in-memory UI working if storage is blocked or full.
    }
  }

  const $ = (sel) => document.querySelector(sel);

  function t() {
    return window.PPI_I18N[state.lang];
  }

  function phaseOf(day) {
    return window.PPI_PHASES[day - 1];
  }

  function weekOf(day) {
    if (day <= 7) return 1;
    if (day <= 14) return 2;
    return 3;
  }

  function filteredDays() {
    return Array.from({ length: 21 }, (_, i) => i + 1).filter((day) => {
      if (state.filter === "all") return true;
      if (state.filter === "w1") return weekOf(day) === 1;
      if (state.filter === "w2") return weekOf(day) === 2;
      if (state.filter === "w3") return weekOf(day) === 3;
      return true;
    });
  }

  function countDone(pred) {
    return state.done.filter(pred).length;
  }

  function renderStats() {
    const i18n = t();
    const done = state.done.length;
    $("#statDoneValue").textContent = `${done}/21`;
    $("#statDoneLabel").textContent = i18n.stats.done;
    $("#statW1Value").textContent = `${countDone((d) => weekOf(d) === 1)}/7`;
    $("#statW1Label").textContent = i18n.stats.week1;
    $("#statW2Value").textContent = `${countDone((d) => weekOf(d) === 2)}/7`;
    $("#statW2Label").textContent = i18n.stats.week2;
    $("#statW3Value").textContent = `${countDone((d) => weekOf(d) === 3)}/7`;
    $("#statW3Label").textContent = i18n.stats.week3;
    $("#progressFill").style.width = `${(done / 21) * 100}%`;
  }

  function renderChrome() {
    const i18n = t();
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : state.lang;
    document.title = i18n.meta.title;
    $("#brandMark").innerHTML = `${i18n.meta.brand.replace("PPI", '<span>PPI</span>')}`;
    $("#homeLink").textContent = i18n.nav.home;
    $("#heroTitle").textContent = i18n.meta.tagline;
    $("#heroSubtitle").textContent = i18n.meta.subtitle;
    $("#filterAll").textContent = i18n.nav.all;
    $("#filterW1").textContent = i18n.nav.week1;
    $("#filterW2").textContent = i18n.nav.week2;
    $("#filterW3").textContent = i18n.nav.week3;
    $("#resetBtn").textContent = i18n.nav.reset;
    $("#scheduleTitle").textContent = i18n.panels.schedule;
    $("#detailTitle").textContent = i18n.panels.detail;
    $("#benchmarkTitle").textContent = i18n.panels.benchmark;
    $("#benchmarkNote").textContent = i18n.panels.benchmarkNote;
    $("#statusTitle").textContent = i18n.panels.status;
    $("#weekCard1 h3").textContent = i18n.nav.week1;
    $("#weekCard1 p").textContent = i18n.panels.weeks.w1;
    $("#weekCard2 h3").textContent = i18n.nav.week2;
    $("#weekCard2 p").textContent = i18n.panels.weeks.w2;
    $("#weekCard3 h3").textContent = i18n.nav.week3;
    $("#weekCard3 p").textContent = i18n.panels.weeks.w3;

    const statusList = $("#statusList");
    statusList.innerHTML = "";
    i18n.panels.statusItems.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      statusList.appendChild(li);
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === state.lang));
    });

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.filter === state.filter));
    });
  }

  function renderDayList() {
    const i18n = t();
    const list = $("#dayList");
    list.innerHTML = "";
    filteredDays().forEach((day) => {
      const dayData = i18n.days[day - 1];
      const phase = phaseOf(day);
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `day-item${state.done.includes(day) ? " done" : ""}`;
      btn.setAttribute("aria-current", String(day === state.activeDay));
      btn.innerHTML = `
        <span class="day-num">${day}</span>
        <span class="day-title">${dayData.title}</span>
        <span class="day-phase">${i18n.phases[phase]}</span>
      `;
      btn.addEventListener("click", () => {
        state.activeDay = day;
        save();
        render();
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function renderDetail() {
    const i18n = t();
    const day = state.activeDay;
    const dayData = i18n.days[day - 1];
    const phase = phaseOf(day);
    const done = state.done.includes(day);
    const panel = $("#detailPanel");
    panel.classList.remove("swap");
    void panel.offsetWidth;
    panel.classList.add("swap");

    $("#dayHeading").textContent = `Day ${day} · ${dayData.title}`;
    $("#dayFocus").textContent = dayData.focus;
    $("#phasePill").textContent = i18n.phases[phase];
    $("#phasePill").className = `pill phase-${phase}`;
    $("#donePill").textContent = done ? "✓" : "•";
    $("#donePill").className = `pill${done ? " done" : ""}`;

    const fillList = (ul, items) => {
      ul.innerHTML = "";
      items.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        ul.appendChild(li);
      });
    };

    $("#readLabel").textContent = i18n.panels.read;
    $("#doLabel").textContent = i18n.panels.do;
    fillList($("#readList"), dayData.read);
    fillList($("#doList"), dayData.do);
    $("#outcomeLabel").textContent = i18n.panels.outcome;
    $("#outcomeText").textContent = dayData.outcome;

    const modelsWrap = $("#modelsWrap");
    const models = dayData.models || [];
    modelsWrap.hidden = models.length === 0;
    $("#modelsLabel").textContent = i18n.panels.models;
    const chips = $("#modelChips");
    chips.innerHTML = "";
    models.forEach((m) => {
      const span = document.createElement("span");
      span.className = "model-chip";
      span.textContent = m;
      chips.appendChild(span);
    });

    $("#toggleDone").textContent = done ? i18n.panels.markUndone : i18n.panels.markDone;
    $("#prevDay").textContent = i18n.panels.prev;
    $("#nextDay").textContent = i18n.panels.next;
    $("#prevDay").disabled = day <= 1;
    $("#nextDay").disabled = day >= 21;
  }

  function renderTable() {
    const i18n = t();
    const thead = $("#benchHead");
    thead.innerHTML = "";
    const tr = document.createElement("tr");
    i18n.table.headers.forEach((h) => {
      const th = document.createElement("th");
      th.textContent = h;
      tr.appendChild(th);
    });
    thead.appendChild(tr);

    const tbody = $("#benchBody");
    tbody.innerHTML = "";
    window.PPI_BENCHMARK.forEach((row) => {
      const r = document.createElement("tr");
      if (row[0] === "Ours") r.className = "ours";
      row.forEach((cell, idx) => {
        const td = document.createElement("td");
        td.textContent = cell;
        if (idx >= 2 && idx <= 8) td.className = "num";
        r.appendChild(td);
      });
      tbody.appendChild(r);
    });
  }

  function render() {
    renderChrome();
    renderStats();
    renderDayList();
    renderDetail();
    renderTable();
  }

  function bind() {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.dataset.lang;
        save();
        render();
      });
    });

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.dataset.filter;
        const days = filteredDays();
        if (!days.includes(state.activeDay)) state.activeDay = days[0] || 1;
        save();
        render();
      });
    });

    $("#resetBtn").addEventListener("click", () => {
      state.done = [];
      state.activeDay = 1;
      state.filter = "all";
      save();
      render();
    });

    $("#toggleDone").addEventListener("click", () => {
      const day = state.activeDay;
      if (state.done.includes(day)) {
        state.done = state.done.filter((d) => d !== day);
      } else {
        state.done = [...state.done, day].sort((a, b) => a - b);
      }
      save();
      render();
    });

    $("#prevDay").addEventListener("click", () => {
      state.activeDay = Math.max(1, state.activeDay - 1);
      save();
      render();
    });

    $("#nextDay").addEventListener("click", () => {
      state.activeDay = Math.min(21, state.activeDay + 1);
      save();
      render();
    });
  }

  bind();
  render();
})();
