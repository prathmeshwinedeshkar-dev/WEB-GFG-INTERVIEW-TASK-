/* =========================================================
   GFG VIT Pune — Web Dev Interview Slot Tracker
   Application Logic (State, Storage, Filters, Timer, Modals)
   ========================================================= */

(() => {
  "use strict";

  const STORAGE_KEY = "gfg_vitp_webdev_slots_2026_v1";
  const THEME_KEY = "gfg_vitp_theme_v1";
  const VIEW_KEY = "gfg_vitp_view_v1";

  const STATUS_META = {
    waiting: { label: "Waiting", order: 2 },
    "in-progress": { label: "In Progress", order: 0 },
    completed: { label: "Completed", order: 1 },
    absent: { label: "Absent", order: 3 }
  };

  const STATUS_CYCLE = ["waiting", "in-progress", "completed", "absent"];

  /* ---------- Application State ---------- */
  const state = {
    candidates: loadCandidates(),
    search: "",
    batch: "all",
    status: "all",
    sort: "slot-asc",
    view: loadPreference(VIEW_KEY, window.innerWidth <= 680 ? "grid" : "table"),
    activeModalId: null,
    draftStatus: "waiting",
    draftRating: 0,
    undoStack: [],
    timerInterval: null,
    timerRunning: false,
    timerCandidateId: null
  };

  /* ---------- DOM References ---------- */
  const el = {
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    openAddModalBtn: document.getElementById("openAddModalBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    printBtn: document.getElementById("printBtn"),

    spotlightBadge: document.getElementById("spotlightBadge"),
    spotlightTimer: document.getElementById("spotlightTimer"),
    spotlightSlot: document.getElementById("spotlightSlot"),
    spotlightName: document.getElementById("spotlightName"),
    spotlightSub: document.getElementById("spotlightSub"),
    callOrCompleteBtn: document.getElementById("callOrCompleteBtn"),
    timerToggleBtn: document.getElementById("timerToggleBtn"),
    undoBtn: document.getElementById("undoBtn"),
    nextUpLabel: document.getElementById("nextUpLabel"),

    statTotal: document.getElementById("statTotal"),
    statCompleted: document.getElementById("statCompleted"),
    statActive: document.getElementById("statActive"),
    statWaiting: document.getElementById("statWaiting"),
    statAbsent: document.getElementById("statAbsent"),
    progressBar: document.getElementById("progressBar"),
    progressFill: document.getElementById("progressFill"),
    progressText: document.getElementById("progressText"),
    openResetModalBtn: document.getElementById("openResetModalBtn"),

    searchInput: document.getElementById("searchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    sortSelect: document.getElementById("sortSelect"),
    viewTableBtn: document.getElementById("viewTableBtn"),
    viewGridBtn: document.getElementById("viewGridBtn"),
    batchFilters: document.getElementById("batchFilters"),
    statusFilters: document.getElementById("statusFilters"),

    resultsCount: document.getElementById("resultsCount"),
    clearFiltersBtn: document.getElementById("clearFiltersBtn"),
    tableContainer: document.getElementById("tableContainer"),
    tableBody: document.getElementById("tableBody"),
    gridContainer: document.getElementById("gridContainer"),
    emptyState: document.getElementById("emptyState"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),

    // Detail modal
    detailModal: document.getElementById("detailModal"),
    detailAvatar: document.getElementById("detailAvatar"),
    detailSlot: document.getElementById("detailSlot"),
    detailBatch: document.getElementById("detailBatch"),
    detailModalName: document.getElementById("detailModalName"),
    modalTimerDisplay: document.getElementById("modalTimerDisplay"),
    modalTimerToggleBtn: document.getElementById("modalTimerToggleBtn"),
    modalTimerResetBtn: document.getElementById("modalTimerResetBtn"),
    modalStatusPicker: document.getElementById("modalStatusPicker"),
    modalStarPicker: document.getElementById("modalStarPicker"),
    clearRatingBtn: document.getElementById("clearRatingBtn"),
    modalNotesInput: document.getElementById("modalNotesInput"),
    deleteCandidateBtn: document.getElementById("deleteCandidateBtn"),
    saveDetailBtn: document.getElementById("saveDetailBtn"),

    // Add modal
    addModal: document.getElementById("addModal"),
    addCandidateForm: document.getElementById("addCandidateForm"),
    addNameInput: document.getElementById("addNameInput"),
    addNameError: document.getElementById("addNameError"),
    addBatchSelect: document.getElementById("addBatchSelect"),
    addNoteInput: document.getElementById("addNoteInput"),

    // Reset modal
    resetModal: document.getElementById("resetModal"),
    confirmResetBtn: document.getElementById("confirmResetBtn"),

    toastContainer: document.getElementById("toastContainer")
  };

  /* ---------- Persistence Helpers ---------- */
  function loadCandidates() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh dataset if storage is unavailable or corrupted
    }
    return createInitialCandidates();
  }

  function saveCandidates() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.candidates));
    } catch {
      // Silently ignore quota or privacy mode errors
    }
  }

  function loadPreference(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch {
      return fallback;
    }
  }

  function savePreference(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage errors
    }
  }

  /* ---------- Utility Helpers ---------- */
  function formatSlot(slot) {
    return String(slot).padStart(2, "0");
  }

  function formatDuration(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function getInitials(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function renderStars(rating) {
    if (!rating) return '<span class="stars-empty">—</span>';
    return `<span class="stars-inline" aria-label="${rating} out of 5 stars">${"★".repeat(rating)}${"☆".repeat(5 - rating)}</span>`;
  }

  function findCandidate(id) {
    return state.candidates.find((c) => c.id === id) || null;
  }

  function pushUndo(description) {
    state.undoStack.push({
      description,
      snapshot: JSON.stringify(state.candidates)
    });
    if (state.undoStack.length > 15) state.undoStack.shift();
    el.undoBtn.disabled = false;
  }

  function showToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    el.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("leaving");
      setTimeout(() => toast.remove(), 220);
    }, 2600);
  }

  /* ---------- Theme ---------- */
  function initTheme() {
    const savedTheme = loadPreference(THEME_KEY, null);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = savedTheme || (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    savePreference(THEME_KEY, next);
    showToast(`Switched to ${next} theme`);
  }

  /* ---------- Timer Logic ---------- */
  function startTimerFor(candidateId) {
    if (state.timerRunning && state.timerCandidateId === candidateId) return;
    stopTimer();
    const candidate = findCandidate(candidateId);
    if (!candidate) return;

    state.timerRunning = true;
    state.timerCandidateId = candidateId;
    state.timerInterval = setInterval(() => {
      const target = findCandidate(state.timerCandidateId);
      if (!target) {
        stopTimer();
        return;
      }
      target.durationSeconds += 1;
      saveCandidates();
      updateTimerDisplays();
    }, 1000);
    updateTimerDisplays();
  }

  function stopTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    state.timerRunning = false;
    updateTimerDisplays();
  }

  function updateTimerDisplays() {
    const activeCandidate = getSpotlightCandidate();
    el.spotlightTimer.textContent = activeCandidate
      ? formatDuration(activeCandidate.durationSeconds)
      : "00:00";

    const isSpotlightTimerRunning =
      state.timerRunning && activeCandidate && state.timerCandidateId === activeCandidate.id;
    el.timerToggleBtn.textContent = isSpotlightTimerRunning ? "Pause Timer" : "Start Timer";

    if (state.activeModalId) {
      const modalCandidate = findCandidate(state.activeModalId);
      if (modalCandidate) {
        el.modalTimerDisplay.textContent = formatDuration(modalCandidate.durationSeconds);
        const isModalRunning =
          state.timerRunning && state.timerCandidateId === modalCandidate.id;
        el.modalTimerToggleBtn.textContent = isModalRunning ? "Pause" : "Start";
      }
    }
  }

  /* ---------- Queue Helpers ---------- */
  function getSpotlightCandidate() {
    return state.candidates.find((c) => c.status === "in-progress") || null;
  }

  function getNextWaitingCandidate() {
    const ordered = [...state.candidates].sort((a, b) => a.slot - b.slot);
    return ordered.find((c) => c.status === "waiting") || null;
  }

  function setCandidateStatus(id, newStatus, silent = false) {
    const candidate = findCandidate(id);
    if (!candidate || candidate.status === newStatus) return;

    pushUndo(`Changed ${candidate.name} to ${STATUS_META[newStatus].label}`);

    // Keep only one candidate "in-progress" at a time for a clean live queue
    if (newStatus === "in-progress") {
      state.candidates.forEach((c) => {
        if (c.id !== id && c.status === "in-progress") {
          c.status = "waiting";
        }
      });
    }

    candidate.status = newStatus;

    if (newStatus === "in-progress") {
      startTimerFor(candidate.id);
    } else if (state.timerCandidateId === candidate.id) {
      stopTimer();
    }

    saveCandidates();
    renderAll();

    if (!silent) {
      showToast(`Slot ${formatSlot(candidate.slot)} (${candidate.name}) → ${STATUS_META[newStatus].label}`);
    }
  }

  function handleCallOrComplete() {
    const current = getSpotlightCandidate();
    const next = getNextWaitingCandidate();

    if (current) {
      pushUndo(`Completed ${current.name}`);
      current.status = "completed";
      if (state.timerCandidateId === current.id) stopTimer();

      if (next) {
        next.status = "in-progress";
        startTimerFor(next.id);
        showToast(`Done with ${current.name}. Calling Slot ${formatSlot(next.slot)}: ${next.name}`);
      } else {
        showToast(`Completed ${current.name}. All waiting candidates finished!`);
      }
      saveCandidates();
      renderAll();
      return;
    }

    if (next) {
      setCandidateStatus(next.id, "in-progress", true);
      showToast(`Now interviewing Slot ${formatSlot(next.slot)}: ${next.name}`);
    } else {
      showToast("No waiting candidates left in the queue!");
    }
  }

  function handleUndo() {
    const last = state.undoStack.pop();
    if (!last) return;
    stopTimer();
    state.candidates = JSON.parse(last.snapshot);
    saveCandidates();
    el.undoBtn.disabled = state.undoStack.length === 0;
    renderAll();
    showToast(`Undid: ${last.description}`);
  }

  /* ---------- Filtering & Sorting ---------- */
  function getFilteredCandidates() {
    const q = state.search.trim().toLowerCase();

    const filtered = state.candidates.filter((c) => {
      if (state.batch !== "all" && String(c.batch) !== state.batch) return false;
      if (state.status !== "all" && c.status !== state.status) return false;
      if (q) {
        const slotStr = String(c.slot);
        const paddedStr = formatSlot(c.slot);
        return (
          c.name.toLowerCase().includes(q) ||
          slotStr.includes(q) ||
          paddedStr.includes(q)
        );
      }
      return true;
    });

    filtered.sort((a, b) => {
      switch (state.sort) {
        case "slot-desc":
          return b.slot - a.slot;
        case "name-asc":
          return a.name.localeCompare(b.name);
        case "name-desc":
          return b.name.localeCompare(a.name);
        case "status":
          return (
            STATUS_META[a.status].order - STATUS_META[b.status].order ||
            a.slot - b.slot
          );
        case "slot-asc":
        default:
          return a.slot - b.slot;
      }
    });

    return filtered;
  }

  /* ---------- Rendering ---------- */
  function renderStats() {
    const total = state.candidates.length;
    const completed = state.candidates.filter((c) => c.status === "completed").length;
    const active = state.candidates.filter((c) => c.status === "in-progress").length;
    const waiting = state.candidates.filter((c) => c.status === "waiting").length;
    const absent = state.candidates.filter((c) => c.status === "absent").length;
    const pct = total ? Math.round(((completed + absent) / total) * 100) : 0;

    el.statTotal.textContent = total;
    el.statCompleted.textContent = completed;
    el.statActive.textContent = active;
    el.statWaiting.textContent = waiting;
    el.statAbsent.textContent = absent;
    el.progressFill.style.width = `${pct}%`;
    el.progressBar.setAttribute("aria-valuenow", String(pct));
    el.progressText.textContent = `${pct}% processed (${completed} completed${absent ? `, ${absent} absent` : ""})`;
  }

  function renderSpotlight() {
    const current = getSpotlightCandidate();
    const next = getNextWaitingCandidate();

    if (current) {
      el.spotlightBadge.textContent = "Live Interview";
      el.spotlightBadge.className = "spotlight-badge is-live";
      el.spotlightSlot.textContent = formatSlot(current.slot);
      el.spotlightName.textContent = current.name;
      el.spotlightSub.textContent = `Batch ${current.batch} · Web Dev Panel`;
      el.callOrCompleteBtn.textContent = next ? "Complete & Call Next" : "Mark Complete";
      el.callOrCompleteBtn.disabled = false;
      el.timerToggleBtn.disabled = false;
    } else if (next) {
      el.spotlightBadge.textContent = "Queue Ready";
      el.spotlightBadge.className = "spotlight-badge";
      el.spotlightSlot.textContent = "--";
      el.spotlightName.textContent = "No active candidate";
      el.spotlightSub.textContent = 'Press "Call Next" to start Slot ' + formatSlot(next.slot);
      el.callOrCompleteBtn.textContent = "Call Next Candidate";
      el.callOrCompleteBtn.disabled = false;
      el.timerToggleBtn.disabled = true;
    } else {
      el.spotlightBadge.textContent = "All Done";
      el.spotlightBadge.className = "spotlight-badge is-done";
      el.spotlightSlot.textContent = "✓";
      el.spotlightName.textContent = "All slots completed!";
      el.spotlightSub.textContent = "Export CSV to save the final report";
      el.callOrCompleteBtn.textContent = "Queue Finished";
      el.callOrCompleteBtn.disabled = true;
      el.timerToggleBtn.disabled = true;
    }

    el.nextUpLabel.textContent = next
      ? `Slot ${formatSlot(next.slot)} · ${next.name}`
      : "No one waiting";

    updateTimerDisplays();
  }

  function renderList() {
    const items = getFilteredCandidates();
    const total = state.candidates.length;
    const hasFilters = state.search.trim() !== "" || state.batch !== "all" || state.status !== "all";

    el.resultsCount.textContent = `Showing ${items.length} of ${total} candidate${total === 1 ? "" : "s"}`;
    el.clearFiltersBtn.hidden = !hasFilters;
    el.searchClearBtn.hidden = state.search.length === 0;

    if (items.length === 0) {
      el.tableContainer.hidden = true;
      el.gridContainer.hidden = true;
      el.emptyState.hidden = false;
      return;
    }

    el.emptyState.hidden = true;
    const isTable = state.view === "table";
    el.tableContainer.hidden = !isTable;
    el.gridContainer.hidden = isTable;

    el.viewTableBtn.classList.toggle("active", isTable);
    el.viewTableBtn.setAttribute("aria-pressed", String(isTable));
    el.viewGridBtn.classList.toggle("active", !isTable);
    el.viewGridBtn.setAttribute("aria-pressed", String(!isTable));

    if (isTable) {
      el.tableBody.innerHTML = items.map(buildTableRow).join("");
    } else {
      el.gridContainer.innerHTML = items.map(buildCard).join("");
    }
  }

  function buildTableRow(c) {
    const meta = STATUS_META[c.status];
    const quickActionLabel = c.status === "in-progress" ? "Complete" : c.status === "completed" ? "Reopen" : "Call";
    const quickActionStatus = c.status === "in-progress" ? "completed" : c.status === "completed" ? "waiting" : "in-progress";

    return `
      <tr class="${c.status === "in-progress" ? "row-active" : ""}">
        <td>
          <span class="slot-badge mono">${formatSlot(c.slot)}</span>
        </td>
        <td>
          <div class="candidate-cell">
            <span class="candidate-name">${escapeHtml(c.name)}</span>
            ${c.isCustom ? '<span class="custom-tag">Walk-in</span>' : ""}
            ${c.notes ? '<span class="note-dot" title="Has interviewer notes">Note</span>' : ""}
          </div>
        </td>
        <td>
          <span class="batch-tag">Batch ${c.batch}</span>
        </td>
        <td>
          <button
            type="button"
            class="status-pill ${c.status}"
            data-action="cycle-status"
            data-id="${c.id}"
            title="Click to cycle status"
          >
            ${meta.label}
          </button>
        </td>
        <td>${renderStars(c.rating)}</td>
        <td class="col-actions">
          <div class="row-actions">
            <button
              type="button"
              class="btn btn-secondary btn-xs"
              data-action="set-status"
              data-id="${c.id}"
              data-status="${quickActionStatus}"
            >
              ${quickActionLabel}
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              data-action="open-detail"
              data-id="${c.id}"
            >
              Details
            </button>
          </div>
        </td>
      </tr>
    `;
  }

  function buildCard(c) {
    const meta = STATUS_META[c.status];
    const quickActionLabel = c.status === "in-progress" ? "Complete" : c.status === "completed" ? "Reopen" : "Call";
    const quickActionStatus = c.status === "in-progress" ? "completed" : c.status === "completed" ? "waiting" : "in-progress";

    return `
      <article class="candidate-card ${c.status === "in-progress" ? "card-active" : ""}">
        <div class="card-head">
          <span class="slot-badge mono">${formatSlot(c.slot)}</span>
          <button
            type="button"
            class="status-pill ${c.status}"
            data-action="cycle-status"
            data-id="${c.id}"
            title="Click to cycle status"
          >
            ${meta.label}
          </button>
        </div>

        <div>
          <h3 class="card-title">${escapeHtml(c.name)}</h3>
          <div class="card-meta">
            <span>Batch ${c.batch}</span>
            ${c.isCustom ? '<span class="custom-tag">Walk-in</span>' : ""}
            ${c.durationSeconds > 0 ? `<span class="mono">· ${formatDuration(c.durationSeconds)}</span>` : ""}
          </div>
        </div>

        ${c.notes ? `<p class="card-note-preview">${escapeHtml(c.notes)}</p>` : ""}

        <div class="card-foot">
          <div>${renderStars(c.rating)}</div>
          <div class="row-actions">
            <button
              type="button"
              class="btn btn-secondary btn-xs"
              data-action="set-status"
              data-id="${c.id}"
              data-status="${quickActionStatus}"
            >
              ${quickActionLabel}
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              data-action="open-detail"
              data-id="${c.id}"
            >
              Notes
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderAll() {
    renderStats();
    renderSpotlight();
    renderList();
  }

  /* ---------- Modals ---------- */
  function openModal(backdrop) {
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeAllModals() {
    [el.detailModal, el.addModal, el.resetModal].forEach((m) => (m.hidden = true));
    state.activeModalId = null;
    document.body.style.overflow = "";
  }

  function openDetailModal(id) {
    const candidate = findCandidate(id);
    if (!candidate) return;

    state.activeModalId = id;
    state.draftStatus = candidate.status;
    state.draftRating = candidate.rating || 0;

    el.detailAvatar.textContent = getInitials(candidate.name);
    el.detailSlot.textContent = formatSlot(candidate.slot);
    el.detailBatch.textContent = candidate.isCustom ? `Batch ${candidate.batch} · Walk-in` : `Batch ${candidate.batch}`;
    el.detailModalName.textContent = candidate.name;
    el.modalNotesInput.value = candidate.notes || "";
    el.deleteCandidateBtn.hidden = !candidate.isCustom;

    syncModalStatusButtons();
    syncModalStars();
    updateTimerDisplays();
    openModal(el.detailModal);
  }

  function syncModalStatusButtons() {
    el.modalStatusPicker.querySelectorAll(".status-option").forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.value === state.draftStatus);
    });
  }

  function syncModalStars() {
    el.modalStarPicker.querySelectorAll(".star-btn").forEach((btn) => {
      const value = Number(btn.dataset.star);
      btn.classList.toggle("active", value <= state.draftRating);
    });
  }

  function saveDetailChanges() {
    const candidate = findCandidate(state.activeModalId);
    if (!candidate) return;

    pushUndo(`Updated ${candidate.name}`);
    const statusChanged = candidate.status !== state.draftStatus;

    if (state.draftStatus === "in-progress") {
      state.candidates.forEach((c) => {
        if (c.id !== candidate.id && c.status === "in-progress") {
          c.status = "waiting";
        }
      });
    }

    candidate.status = state.draftStatus;
    candidate.rating = state.draftRating;
    candidate.notes = el.modalNotesInput.value.trim();

    if (statusChanged && candidate.status !== "in-progress" && state.timerCandidateId === candidate.id) {
      stopTimer();
    }

    saveCandidates();
    renderAll();
    closeAllModals();
    showToast(`Saved evaluation for Slot ${formatSlot(candidate.slot)}`);
  }

  /* ---------- Export CSV ---------- */
  function exportToCsv() {
    const items = getFilteredCandidates();
    if (items.length === 0) {
      showToast("No rows to export for the current filter.");
      return;
    }

    const csvEscape = (value) => {
      const str = String(value ?? "");
      return `"${str.replace(/"/g, '""')}"`;
    };

    const header = ["Slot", "Candidate Name", "Batch", "Status", "Rating", "Duration (MM:SS)", "Notes"];
    const rows = items.map((c) => [
      formatSlot(c.slot),
      c.name,
      `Batch ${c.batch}`,
      STATUS_META[c.status].label,
      c.rating || "",
      formatDuration(c.durationSeconds || 0),
      c.notes || ""
    ]);

    const csvContent = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "gfg-vitp-webdev-interview-slots-2026-27.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    showToast(`Exported ${items.length} candidates to CSV`);
  }

  /* ---------- Event Listeners ---------- */
  function bindEvents() {
    el.themeToggleBtn.addEventListener("click", toggleTheme);
    el.exportCsvBtn.addEventListener("click", exportToCsv);
    el.printBtn.addEventListener("click", () => window.print());

    // Live Queue Controls
    el.callOrCompleteBtn.addEventListener("click", handleCallOrComplete);
    el.undoBtn.addEventListener("click", handleUndo);

    el.timerToggleBtn.addEventListener("click", () => {
      const current = getSpotlightCandidate();
      if (!current) return;
      if (state.timerRunning && state.timerCandidateId === current.id) {
        stopTimer();
      } else {
        startTimerFor(current.id);
      }
    });

    // Search
    el.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      renderList();
    });

    el.searchClearBtn.addEventListener("click", () => {
      state.search = "";
      el.searchInput.value = "";
      el.searchInput.focus();
      renderList();
    });

    // Sort
    el.sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderList();
    });

    // View toggle
    [el.viewTableBtn, el.viewGridBtn].forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.view;
        savePreference(VIEW_KEY, state.view);
        renderList();
      });
    });

    // Batch filters
    el.batchFilters.addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      state.batch = pill.dataset.batch;
      el.batchFilters.querySelectorAll(".pill").forEach((p) => p.classList.toggle("active", p === pill));
      renderList();
    });

    // Status filters
    el.statusFilters.addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      state.status = pill.dataset.status;
      el.statusFilters.querySelectorAll(".pill").forEach((p) => p.classList.toggle("active", p === pill));
      renderList();
    });

    // Clear filters
    const resetFilters = () => {
      state.search = "";
      state.batch = "all";
      state.status = "all";
      el.searchInput.value = "";
      el.batchFilters.querySelectorAll(".pill").forEach((p) => p.classList.toggle("active", p.dataset.batch === "all"));
      el.statusFilters.querySelectorAll(".pill").forEach((p) => p.classList.toggle("active", p.dataset.status === "all"));
      renderList();
    };
    el.clearFiltersBtn.addEventListener("click", resetFilters);
    el.emptyResetBtn.addEventListener("click", resetFilters);

    // Delegated actions for table & card views
    const handleListClick = (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const { action, id, status } = btn.dataset;

      if (action === "cycle-status") {
        const candidate = findCandidate(id);
        if (!candidate) return;
        const nextIndex = (STATUS_CYCLE.indexOf(candidate.status) + 1) % STATUS_CYCLE.length;
        setCandidateStatus(id, STATUS_CYCLE[nextIndex]);
      } else if (action === "set-status") {
        setCandidateStatus(id, status);
      } else if (action === "open-detail") {
        openDetailModal(id);
      }
    };
    el.tableBody.addEventListener("click", handleListClick);
    el.gridContainer.addEventListener("click", handleListClick);

    // Detail modal interactions
    el.modalStatusPicker.addEventListener("click", (e) => {
      const btn = e.target.closest(".status-option");
      if (!btn) return;
      state.draftStatus = btn.dataset.value;
      syncModalStatusButtons();
    });

    el.modalStarPicker.addEventListener("click", (e) => {
      const btn = e.target.closest(".star-btn");
      if (!btn) return;
      state.draftRating = Number(btn.dataset.star);
      syncModalStars();
    });

    el.clearRatingBtn.addEventListener("click", () => {
      state.draftRating = 0;
      syncModalStars();
    });

    el.modalTimerToggleBtn.addEventListener("click", () => {
      if (!state.activeModalId) return;
      if (state.timerRunning && state.timerCandidateId === state.activeModalId) {
        stopTimer();
      } else {
        startTimerFor(state.activeModalId);
      }
    });

    el.modalTimerResetBtn.addEventListener("click", () => {
      const candidate = findCandidate(state.activeModalId);
      if (!candidate) return;
      if (state.timerCandidateId === candidate.id) stopTimer();
      candidate.durationSeconds = 0;
      saveCandidates();
      updateTimerDisplays();
      showToast("Interview timer reset");
    });

    el.saveDetailBtn.addEventListener("click", saveDetailChanges);

    el.deleteCandidateBtn.addEventListener("click", () => {
      const candidate = findCandidate(state.activeModalId);
      if (!candidate || !candidate.isCustom) return;
      pushUndo(`Removed walk-in ${candidate.name}`);
      if (state.timerCandidateId === candidate.id) stopTimer();
      state.candidates = state.candidates.filter((c) => c.id !== candidate.id);
      saveCandidates();
      closeAllModals();
      renderAll();
      showToast(`Removed walk-in slot ${formatSlot(candidate.slot)}`);
    });

    // Add Walk-in modal
    el.openAddModalBtn.addEventListener("click", () => {
      el.addCandidateForm.reset();
      el.addNameError.hidden = true;
      openModal(el.addModal);
      setTimeout(() => el.addNameInput.focus(), 60);
    });

    el.addCandidateForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = el.addNameInput.value.trim();
      if (!name) {
        el.addNameError.hidden = false;
        el.addNameInput.focus();
        return;
      }

      pushUndo(`Added walk-in ${name}`);
      const maxSlot = state.candidates.reduce((max, c) => Math.max(max, c.slot), 0);
      const newSlot = maxSlot + 1;
      const newCandidate = {
        id: `custom-${Date.now()}`,
        slot: newSlot,
        name,
        batch: Number(el.addBatchSelect.value),
        status: "waiting",
        rating: 0,
        notes: el.addNoteInput.value.trim(),
        durationSeconds: 0,
        isCustom: true
      };

      state.candidates.push(newCandidate);
      saveCandidates();
      closeAllModals();
      renderAll();
      showToast(`Added ${name} at Slot ${formatSlot(newSlot)}`);
    });

    // Reset modal
    el.openResetModalBtn.addEventListener("click", () => openModal(el.resetModal));
    el.confirmResetBtn.addEventListener("click", () => {
      stopTimer();
      state.undoStack = [];
      el.undoBtn.disabled = true;
      state.candidates = createInitialCandidates();
      saveCandidates();
      closeAllModals();
      renderAll();
      showToast("All progress reset to original 103 slots");
    });

    // Close modals via button or backdrop click
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop || e.target.closest("[data-close-modal]")) {
          closeAllModals();
        }
      });
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllModals();
      } else if (
        e.key === "/" &&
        document.activeElement.tagName !== "INPUT" &&
        document.activeElement.tagName !== "TEXTAREA" &&
        document.activeElement.tagName !== "SELECT"
      ) {
        e.preventDefault();
        el.searchInput.focus();
      }
    });
  }

  /* ---------- Init ---------- */
  initTheme();
  bindEvents();
  renderAll();
})();
