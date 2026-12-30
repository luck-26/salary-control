// app.js — Salary Control v9 (Illustrated Step-by-Step Tutorial + Local-Device Privacy Banner + Currency Selector + Mobile-Friendly + Listener Fix)
let currentMonth = "2026-12";
let currentCurrency = localStorage.getItem("sc_currency") || "JOD";
let currentWeekIndex = 1;
let isLocked = false;
let currentWeeklyElementId = null;

const TUT_TITLES = [
  "Set Your Currency & Monthly Salary",
  "Create Categories & Salary Elements",
  "Plan Weekly Sub-Elements",
  "Log Daily Expenses",
  "Private & Local — Back Up Your Data"
];
let currentTutStep = 0;

const fmt = (n) => Number(n || 0).toFixed(2);
const pad = (n) => String(n).padStart(2, "0");
const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

function getMonthWeeks(yearMonth) {
  const [y, m] = yearMonth.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const weeks = [];
  let currentWeek = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m - 1, d);
    const dow = dt.getDay();
    const iso = `${y}-${pad(m)}-${pad(d)}`;
    const dayName = dt.toLocaleDateString("en-US", { weekday: "short" });
    currentWeek.push({ day: d, iso, dayName });
    if (dow === 6 || d === daysInMonth) {
      weeks.push({ weekNumber: weeks.length + 1, days: currentWeek });
      currentWeek = [];
    }
  }
  return weeks;
}

function getDefaultWeekForMonth(yearMonth) {
  const now = new Date();
  const nowYM = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const weeks = getMonthWeeks(yearMonth);
  if (yearMonth === nowYM) {
    const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const found = weeks.find((w) => w.days.some((d) => d.iso === todayIso));
    if (found) return found.weekNumber;
  }
  return 1;
}

document.addEventListener("DOMContentLoaded", async () => {
  await seedIfEmpty();
  currentWeekIndex = getDefaultWeekForMonth(currentMonth);
  ensureNewMonthModalExists();
  bindEvents();
  initOnboarding();
  await renderAll();
});

function renderTutorialStep(step) {
  currentTutStep = Math.max(0, Math.min(TUT_TITLES.length - 1, step));
  document.getElementById("tutStepBadge").textContent = `Step ${currentTutStep + 1} of ${TUT_TITLES.length}`;
  document.getElementById("tutStepTitle").textContent = TUT_TITLES[currentTutStep];

  document.querySelectorAll(".tut-slide").forEach((el, idx) => {
    el.classList.toggle("hidden", idx !== currentTutStep);
  });

  document.querySelectorAll(".tut-dot").forEach((dot, idx) => {
    dot.classList.toggle("active", idx === currentTutStep);
  });

  document.getElementById("tutPrevBtn").disabled = currentTutStep === 0;
  document.getElementById("tutNextBtn").textContent = currentTutStep === TUT_TITLES.length - 1 ? "Got it!" : "Next";
}

function initOnboarding() {
  const banner = document.getElementById("privacyBanner");
  if (localStorage.getItem("sc_privacy_dismissed") === "1" && banner) {
    banner.classList.add("hidden");
  }

  // Build progress dots
  const dotsWrap = document.getElementById("tutDots");
  dotsWrap.innerHTML = "";
  TUT_TITLES.forEach((title, idx) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "tut-dot";
    dot.title = `Step ${idx + 1}: ${title}`;
    dot.addEventListener("click", () => renderTutorialStep(idx));
    dotsWrap.appendChild(dot);
  });

  renderTutorialStep(0);

  if (localStorage.getItem("sc_tutorial_done") !== "1") {
    document.getElementById("tutorialModal").classList.remove("hidden");
  }

  document.getElementById("dismissPrivacyBtn")?.addEventListener("click", () => {
    banner.classList.add("hidden");
    localStorage.setItem("sc_privacy_dismissed", "1");
  });

  const openTutorial = () => {
    renderTutorialStep(0);
    document.getElementById("tutorialModal").classList.remove("hidden");
  };
  document.getElementById("helpBtn")?.addEventListener("click", openTutorial);
  document.getElementById("footerHelpBtn")?.addEventListener("click", openTutorial);

  document.getElementById("tutPrevBtn")?.addEventListener("click", () => {
    renderTutorialStep(currentTutStep - 1);
  });

  document.getElementById("tutNextBtn")?.addEventListener("click", () => {
    if (currentTutStep < TUT_TITLES.length - 1) {
      renderTutorialStep(currentTutStep + 1);
    } else {
      if (document.getElementById("dontShowTutorialChk").checked) {
        localStorage.setItem("sc_tutorial_done", "1");
      }
      document.getElementById("tutorialModal").classList.add("hidden");
    }
  });
}

function ensureNewMonthModalExists() {
  if (document.getElementById("newMonthModal")) return;
  const div = document.createElement("div");
  div.id = "newMonthModal";
  div.className = "modal hidden";
  div.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3>Start New Month</h3>
        <button type="button" class="close-btn" id="closeNewMonthBtn">&times;</button>
      </div>
      <p id="newMonthText" class="hint" style="margin-bottom: 16px; color: var(--text);"></p>
      <div class="modal-footer" style="justify-content: flex-end;">
        <button type="button" class="btn btn-secondary" id="startEmptyMonthBtn">Start Empty</button>
        <button type="button" class="btn btn-primary" id="copyStructureBtn">Yes, Copy Structure (No Data)</button>
      </div>
    </div>
  `;
  document.body.appendChild(div);
}

async function promptNewMonthIfEmpty(newMonth, sourceMonth) {
  const existingEls = await db.elements.where("monthId").equals(newMonth).toArray();
  if (existingEls.length > 0) return;

  const allEls = await db.elements.toArray();
  const monthsWithData = [...new Set(allEls.map((e) => e.monthId))].filter((m) => m !== newMonth).sort();
  if (monthsWithData.length === 0) return;

  const refMonth = monthsWithData.includes(sourceMonth)
    ? sourceMonth
    : monthsWithData[monthsWithData.length - 1];

  const modal = document.getElementById("newMonthModal");
  const text = document.getElementById("newMonthText");
  text.textContent = `You opened ${newMonth}, which has no elements yet. Do you want to copy the same salary separation (elements, categories, sub-elements, and daily log columns) from ${refMonth} without any amounts or daily data?`;
  modal.classList.remove("hidden");

  await new Promise((resolve) => {
    const closeModal = () => {
      modal.classList.add("hidden");
      resolve();
    };
    document.getElementById("closeNewMonthBtn").onclick = closeModal;
    document.getElementById("startEmptyMonthBtn").onclick = closeModal;
    document.getElementById("copyStructureBtn").onclick = async () => {
      await copyMonthStructure(refMonth, newMonth);
      closeModal();
    };
  });
}

async function copyMonthStructure(fromMonth, toMonth) {
  const [srcEls, srcCols, srcPlans] = await Promise.all([
    db.elements.where("monthId").equals(fromMonth).toArray(),
    db.dailyColumns.where("monthId").equals(fromMonth).toArray(),
    db.weeklyPlans.toArray()
  ]);

  const elIdMap = {};
  for (const el of srcEls) {
    const newElId = await db.elements.add({
      monthId: toMonth,
      name: el.name,
      categoryId: el.categoryId,
      expectedAmount: 0,
      actualPaid: 0
    });
    elIdMap[el.id] = newElId;

    const subs = [...new Set(srcPlans.filter((p) => p.elementId === el.id).map((p) => (p.subItem || "").trim()).filter(Boolean))];
    const subList = subs.length ? subs : [el.name];
    await db.weeklyPlans.bulkAdd(
      subList.map((sub) => ({
        elementId: newElId,
        weekNumber: 1,
        subItem: sub,
        expectedAmount: 0
      }))
    );
  }

  for (const col of srcCols) {
    const mappedElId = elIdMap[col.elementId];
    if (mappedElId) {
      await db.dailyColumns.add({
        monthId: toMonth,
        elementId: mappedElId,
        subItem: col.subItem || ""
      });
    }
  }
}

function bindEvents() {
  document.getElementById("monthSelect").addEventListener("change", async (e) => {
    if (!e.target.value) return;
    const prevMonth = currentMonth;
    currentMonth = e.target.value;
    currentWeekIndex = getDefaultWeekForMonth(currentMonth);
    await promptNewMonthIfEmpty(currentMonth, prevMonth);
    await renderAll();
  });

  const curSel = document.getElementById("currencySelect");
  curSel.value = currentCurrency;
  curSel.addEventListener("change", async (e) => {
    currentCurrency = e.target.value || "JOD";
    localStorage.setItem("sc_currency", currentCurrency);
    const monthRec = (await db.months.get(currentMonth)) || { id: currentMonth, income: 0 };
    await db.months.put({ id: currentMonth, income: monthRec.income, currency: currentCurrency });
    await renderSummary();
    await renderDailySheet();
    const flexCur = document.getElementById("flexGrandCurrency");
    if (flexCur) flexCur.textContent = currentCurrency;
  });

  document.getElementById("lockToggleBtn").addEventListener("click", () => {
    isLocked = !isLocked;
    updateLockUI();
    renderAll();
  });

  document.getElementById("salaryInput").addEventListener("change", async (e) => {
    if (isLocked) return;
    const val = Math.max(0, parseFloat(e.target.value) || 0);
    await db.months.put({ id: currentMonth, income: val, currency: currentCurrency });
    await renderSummary();
  });

  document.getElementById("addCategoryBtn").addEventListener("click", async () => {
    if (isLocked) return;
    await db.categories.add({ name: "New Category", color: "#546e7a" });
    await renderAll();
  });

  document.getElementById("addElementBtn").addEventListener("click", async () => {
    if (isLocked) return;
    const cats = await db.categories.toArray();
    const firstCatId = cats.length ? cats[0].id : 0;
    const name = "New Element";
    const newId = await db.elements.add({
      monthId: currentMonth,
      name,
      categoryId: firstCatId,
      expectedAmount: 0,
      actualPaid: 0
    });
    await db.weeklyPlans.add({ elementId: newId, weekNumber: 1, subItem: name, expectedAmount: 0 });
    await renderAll();
  });

  document.getElementById("addSubItemBtn").addEventListener("click", addWeeklySubItem);
  document.getElementById("addDailyColBtn").addEventListener("click", () => openDailyColModal(null));
  document.getElementById("colElementSelect").addEventListener("change", () => populateColSubItems(null));
  document.getElementById("dailyColForm").addEventListener("submit", saveDailyColumn);

  document.getElementById("exportBtn").addEventListener("click", exportBackup);
  document.getElementById("importInput").addEventListener("change", importBackup);

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.close).classList.add("hidden");
    });
  });

  // Event delegation for Daily Log header edit/delete buttons
  document.getElementById("dailyThead").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("[data-edit-col]");
    if (editBtn) {
      e.stopPropagation();
      if (isLocked) return;
      await openDailyColModal(Number(editBtn.dataset.editCol));
      return;
    }
    const delBtn = e.target.closest("[data-del-col]");
    if (delBtn) {
      e.stopPropagation();
      if (isLocked) return;
      const colId = Number(delBtn.dataset.delCol);
      await db.dailyEntries.where("columnId").equals(colId).delete();
      await db.dailyColumns.delete(colId);
      await syncAllActualsFromDaily();
      await renderAll();
    }
  });

  // Event delegation for Weekly Sheet header delete buttons
  document.getElementById("flexThead").addEventListener("click", async (e) => {
    const delBtn = e.target.closest("[data-del-sub]");
    if (!delBtn) return;
    e.stopPropagation();
    if (isLocked) return;
    const sub = delBtn.dataset.delSub;
    const plans = await db.weeklyPlans.where("elementId").equals(currentWeeklyElementId).toArray();
    const subItems = [...new Set(plans.map((p) => (p.subItem || "").trim()).filter(Boolean))];
    if (subItems.length <= 1) return;

    const toDel = plans.filter((p) => (p.subItem || "").trim() === sub).map((p) => p.id);
    await db.weeklyPlans.bulkDelete(toDel);

    const cols = await db.dailyColumns.where("elementId").equals(currentWeeklyElementId).toArray();
    for (const c of cols.filter((col) => (col.subItem || "").trim() === sub)) {
      await db.dailyEntries.where("columnId").equals(c.id).delete();
      await db.dailyColumns.delete(c.id);
    }
    await syncAllActualsFromDaily();
    await renderWeeklySheet();
  });
}

function updateLockUI() {
  const btn = document.getElementById("lockToggleBtn");
  const icon = document.getElementById("lockIcon");
  const label = document.getElementById("lockLabel");
  if (isLocked) {
    btn.classList.add("locked");
    btn.classList.remove("unlocked");
    icon.innerHTML = "&#x1F512;";
    label.textContent = "Locked";
  } else {
    btn.classList.remove("locked");
    btn.classList.add("unlocked");
    icon.innerHTML = "&#x1F513;";
    label.textContent = "Unlocked";
  }
  document.querySelectorAll(".edit-only-btn").forEach((b) => (b.disabled = isLocked));
  document.getElementById("salaryInput").disabled = isLocked;
  document.getElementById("currencySelect").disabled = isLocked;
}

async function renderAll() {
  updateLockUI();
  await renderCategories();
  await renderElements();
  await renderSummary();
  await renderDailySheet();
}

async function renderSummary() {
  const monthRec = (await db.months.get(currentMonth)) || { id: currentMonth, income: 0, currency: currentCurrency };
  if (monthRec.currency) {
    currentCurrency = monthRec.currency;
    document.getElementById("currencySelect").value = currentCurrency;
    localStorage.setItem("sc_currency", currentCurrency);
  }
  document.getElementById("salaryLabel").textContent = `Monthly Salary (${currentCurrency})`;
  document.getElementById("salaryInput").value = monthRec.income;

  const elements = await db.elements.where("monthId").equals(currentMonth).toArray();
  const totalExpected = elements.reduce((s, el) => s + Number(el.expectedAmount || 0), 0);
  const totalPaid = elements.reduce((s, el) => s + Number(el.actualPaid || 0), 0);

  const restExpected = monthRec.income - totalExpected;
  const restActual = monthRec.income - totalPaid;

  document.getElementById("totalExpected").textContent = `${fmt(totalExpected)} ${currentCurrency}`;
  document.getElementById("totalPaid").textContent = `${fmt(totalPaid)} ${currentCurrency}`;

  const restExpEl = document.getElementById("restExpected");
  restExpEl.textContent = `${fmt(restExpected)} ${currentCurrency}`;
  restExpEl.className = "stat-value " + (restExpected >= 0 ? "positive" : "negative");

  const restActEl = document.getElementById("restActual");
  restActEl.textContent = `${fmt(restActual)} ${currentCurrency}`;
  restActEl.className = "stat-value " + (restActual >= 0 ? "positive" : "negative");
}

async function renderCategories() {
  const cats = await db.categories.toArray();
  const container = document.getElementById("categoriesList");
  container.innerHTML = "";

  if (cats.length === 0) {
    container.innerHTML = `<span class="empty-hint">No categories yet. Click "+ Add Category" to create one.</span>`;
    return;
  }

  cats.forEach((cat) => {
    const chip = document.createElement("div");
    chip.className = "cat-chip";

    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.className = "cat-color-input";
    colorInput.value = cat.color;
    colorInput.disabled = isLocked;
    colorInput.addEventListener("change", async (e) => {
      await db.categories.update(cat.id, { color: e.target.value });
      await renderElements();
    });

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "cat-name-input";
    nameInput.value = cat.name;
    nameInput.disabled = isLocked;
    nameInput.addEventListener("change", async (e) => {
      await db.categories.update(cat.id, { name: e.target.value.trim() || "Unnamed" });
      await renderElements();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-del";
    delBtn.innerHTML = "&times;";
    delBtn.disabled = isLocked;
    delBtn.title = "Delete category";
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (isLocked) return;
      await db.categories.delete(cat.id);
      await renderAll();
    });

    chip.append(colorInput, nameInput, delBtn);
    container.appendChild(chip);
  });
}

async function renderElements() {
  const [elements, cats] = await Promise.all([
    db.elements.where("monthId").equals(currentMonth).toArray(),
    db.categories.toArray()
  ]);

  const tbody = document.getElementById("elementsTbody");
  tbody.innerHTML = "";

  if (elements.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-hint" style="text-align:center;padding:16px;">No elements yet. Click "+ Add Element" to get started.</td></tr>`;
    return;
  }

  elements.forEach((el) => {
    const diff = Number(el.expectedAmount || 0) - Number(el.actualPaid || 0);
    const tr = document.createElement("tr");

    const tdName = document.createElement("td");
    const nameWrap = document.createElement("div");
    nameWrap.className = "element-cell-wrap";

    const sheetBtn = document.createElement("button");
    sheetBtn.className = "icon-btn";
    sheetBtn.type = "button";
    sheetBtn.innerHTML = "&#x1F4C5;";
    sheetBtn.title = `Open weekly sheet for ${el.name}`;
    sheetBtn.addEventListener("click", () => openWeeklyModal(el.id));

    const nameInp = document.createElement("input");
    nameInp.type = "text";
    nameInp.className = "inline-input";
    nameInp.value = el.name;
    nameInp.disabled = isLocked;
    nameInp.addEventListener("change", async (e) => {
      const oldName = el.name;
      const newName = e.target.value.trim() || "Element";
      await db.elements.update(el.id, { name: newName });

      const plans = await db.weeklyPlans.where("elementId").equals(el.id).toArray();
      const subs = [...new Set(plans.map((p) => (p.subItem || "").trim()).filter(Boolean))];
      if (subs.length === 1 && subs[0] === oldName) {
        await Promise.all(plans.map((p) => db.weeklyPlans.update(p.id, { subItem: newName })));
        const cols = await db.dailyColumns.where("elementId").equals(el.id).toArray();
        await Promise.all(
          cols.filter((c) => c.subItem === oldName).map((c) => db.dailyColumns.update(c.id, { subItem: newName }))
        );
      }
      await renderAll();
    });

    nameWrap.append(sheetBtn, nameInp);
    tdName.appendChild(nameWrap);

    const tdCat = document.createElement("td");
    const catSel = document.createElement("select");
    catSel.className = "inline-select";
    catSel.disabled = isLocked;
    if (cats.length === 0) {
      const opt = document.createElement("option");
      opt.value = 0;
      opt.textContent = "— None —";
      catSel.appendChild(opt);
    } else {
      cats.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        if (c.id === el.categoryId) opt.selected = true;
        catSel.appendChild(opt);
      });
    }
    const activeCat = cats.find((c) => c.id === el.categoryId);
    if (activeCat) catSel.style.borderLeft = `6px solid ${activeCat.color}`;
    catSel.addEventListener("change", async (e) => {
      await db.elements.update(el.id, { categoryId: Number(e.target.value) });
      await renderElements();
    });
    tdCat.appendChild(catSel);

    const tdExp = document.createElement("td");
    tdExp.className = "num-input";
    tdExp.textContent = fmt(el.expectedAmount);
    tdExp.title = "Calculated automatically from this element's weekly sheet";

    const tdPaid = document.createElement("td");
    const paidInp = document.createElement("input");
    paidInp.type = "number";
    paidInp.step = "0.01";
    paidInp.min = "0";
    paidInp.className = "inline-input num-input";
    paidInp.value = fmt(el.actualPaid);
    paidInp.disabled = isLocked;
    paidInp.addEventListener("change", async (e) => {
      await db.elements.update(el.id, { actualPaid: Math.max(0, parseFloat(e.target.value) || 0) });
      await renderSummary();
      await renderElements();
    });
    tdPaid.appendChild(paidInp);

    const tdDiff = document.createElement("td");
    tdDiff.className = (diff >= 0 ? "positive" : "negative") + " num-input";
    tdDiff.textContent = fmt(diff);

    const tdDel = document.createElement("td");
    tdDel.className = "col-del";
    const delBtn = document.createElement("button");
    delBtn.className = "icon-del";
    delBtn.type = "button";
    delBtn.innerHTML = "&times;";
    delBtn.disabled = isLocked;
    delBtn.title = "Delete element";
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (isLocked) return;
      const cols = await db.dailyColumns.where("elementId").equals(el.id).toArray();
      for (const c of cols) {
        await db.dailyEntries.where("columnId").equals(c.id).delete();
      }
      if (cols.length) await db.dailyColumns.bulkDelete(cols.map((c) => c.id));
      await db.weeklyPlans.where("elementId").equals(el.id).delete();
      await db.elements.delete(el.id);
      await renderAll();
    });
    tdDel.appendChild(delBtn);

    tr.append(tdName, tdCat, tdExp, tdPaid, tdDiff, tdDel);
    tbody.appendChild(tr);
  });
}

async function openWeeklyModal(elementId) {
  currentWeeklyElementId = elementId;
  const el = await db.elements.get(elementId);
  if (!el) return;
  document.getElementById("weeklyModalTitle").textContent = `${el.name} — Weekly Sheet`;
  document.getElementById("newSubItemInput").disabled = isLocked;
  document.getElementById("addSubItemBtn").disabled = isLocked;
  document.getElementById("flexGrandCurrency").textContent = currentCurrency;
  await renderWeeklySheet();
  document.getElementById("weeklyModal").classList.remove("hidden");
}

async function addWeeklySubItem() {
  if (isLocked) return;
  const inp = document.getElementById("newSubItemInput");
  const sub = inp.value.trim();
  if (!sub) return;
  const existing = await db.weeklyPlans.where("elementId").equals(currentWeeklyElementId).toArray();
  if (existing.some((p) => (p.subItem || "").trim().toLowerCase() === sub.toLowerCase())) {
    alert(`Sub-element "${sub}" already exists.`);
    return;
  }
  const weeks = getMonthWeeks(currentMonth);
  await db.weeklyPlans.bulkAdd(
    weeks.map((w) => ({ elementId: currentWeeklyElementId, weekNumber: w.weekNumber, subItem: sub, expectedAmount: 0 }))
  );
  inp.value = "";
  await renderWeeklySheet();
}

async function renderWeeklySheet() {
  const el = await db.elements.get(currentWeeklyElementId);
  if (!el) return;
  const weeks = getMonthWeeks(currentMonth);
  let plans = await db.weeklyPlans.where("elementId").equals(currentWeeklyElementId).toArray();

  for (const p of plans) {
    if (!p.subItem || !String(p.subItem).trim()) {
      await db.weeklyPlans.update(p.id, { subItem: el.name });
      p.subItem = el.name;
    }
  }

  if (plans.length === 0) {
    await db.weeklyPlans.add({ elementId: currentWeeklyElementId, weekNumber: 1, subItem: el.name, expectedAmount: 0 });
    plans = await db.weeklyPlans.where("elementId").equals(currentWeeklyElementId).toArray();
  }

  const subItems = [...new Set(plans.map((p) => p.subItem.trim()).filter(Boolean))];

  const thead = document.getElementById("flexThead");
  const tbody = document.getElementById("flexTbody");
  const tfoot = document.getElementById("flexTfoot");
  thead.innerHTML = "";
  tbody.innerHTML = "";
  tfoot.innerHTML = "";

  const hRow = document.createElement("tr");
  const thWeek = document.createElement("th");
  thWeek.textContent = "Week";
  hRow.appendChild(thWeek);

  subItems.forEach((sub) => {
    const th = document.createElement("th");
    const div = document.createElement("div");
    div.className = "col-header-sub";

    const nameInp = document.createElement("input");
    nameInp.type = "text";
    nameInp.className = "sub-name-input";
    nameInp.value = sub;
    nameInp.disabled = isLocked;
    nameInp.title = "Edit sub-element name";
    nameInp.addEventListener("change", async (e) => {
      const newSub = e.target.value.trim();
      if (!newSub) {
        e.target.value = sub;
        return;
      }
      if (newSub.toLowerCase() !== sub.toLowerCase() && subItems.some((s) => s.toLowerCase() === newSub.toLowerCase())) {
        e.target.value = sub;
        return;
      }
      const toUpdate = plans.filter((p) => p.subItem.trim() === sub);
      await Promise.all(toUpdate.map((p) => db.weeklyPlans.update(p.id, { subItem: newSub })));
      const cols = await db.dailyColumns.where("elementId").equals(currentWeeklyElementId).toArray();
      await Promise.all(
        cols.filter((c) => (c.subItem || "").trim() === sub).map((c) => db.dailyColumns.update(c.id, { subItem: newSub }))
      );
      await renderWeeklySheet();
    });
    div.appendChild(nameInp);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "icon-del";
    del.innerHTML = "&times;";
    del.dataset.delSub = sub;
    del.disabled = isLocked || subItems.length <= 1;
    del.title = subItems.length <= 1 ? "Cannot delete last sub-element (rename it instead)" : `Delete "${sub}"`;
    div.appendChild(del);

    th.appendChild(div);
    hRow.appendChild(th);
  });

  const thTotal = document.createElement("th");
  thTotal.textContent = "Week Total";
  hRow.appendChild(thTotal);
  thead.appendChild(hRow);

  const colTotals = Object.fromEntries(subItems.map((s) => [s, 0]));
  let grandTotal = 0;

  weeks.forEach((w) => {
    const tr = document.createElement("tr");
    const first = w.days[0].day;
    const last = w.days[w.days.length - 1].day;
    const tdWeek = document.createElement("td");
    tdWeek.className = "day-cell";
    tdWeek.innerHTML = `Week ${w.weekNumber}<span class="day-date">${first}–${last}</span>`;
    tr.appendChild(tdWeek);

    let rowTotal = 0;
    subItems.forEach((sub) => {
      const rec = plans.find((p) => p.weekNumber === w.weekNumber && p.subItem.trim() === sub);
      const val = rec ? Number(rec.expectedAmount || 0) : 0;
      rowTotal += val;
      colTotals[sub] += val;

      const td = document.createElement("td");
      const inp = document.createElement("input");
      inp.type = "number";
      inp.step = "0.01";
      inp.min = "0";
      inp.className = "inline-input num-input";
      inp.value = val ? val : "";
      inp.placeholder = "0.00";
      inp.disabled = isLocked;
      inp.addEventListener("change", async (e) => {
        const newVal = Math.max(0, parseFloat(e.target.value) || 0);
        if (rec) {
          await db.weeklyPlans.update(rec.id, { expectedAmount: newVal });
        } else {
          await db.weeklyPlans.add({ elementId: currentWeeklyElementId, weekNumber: w.weekNumber, subItem: sub, expectedAmount: newVal });
        }
        await renderWeeklySheet();
      });
      td.appendChild(inp);
      tr.appendChild(td);
    });

    grandTotal += rowTotal;
    const tdTot = document.createElement("td");
    tdTot.className = "num-input";
    tdTot.innerHTML = `<strong>${fmt(rowTotal)}</strong>`;
    tr.appendChild(tdTot);
    tbody.appendChild(tr);
  });

  const fRow = document.createElement("tr");
  fRow.className = "totals-row";
  const tdTotLabel = document.createElement("td");
  tdTotLabel.textContent = "Total";
  fRow.appendChild(tdTotLabel);
  subItems.forEach((sub) => {
    const td = document.createElement("td");
    td.className = "num-input";
    td.textContent = fmt(colTotals[sub]);
    fRow.appendChild(td);
  });
  const tdGrand = document.createElement("td");
  tdGrand.className = "num-input";
  tdGrand.textContent = fmt(grandTotal);
  fRow.appendChild(tdGrand);
  tfoot.appendChild(fRow);

  document.getElementById("flexGrandTotal").textContent = fmt(grandTotal);
  document.getElementById("flexGrandCurrency").textContent = currentCurrency;
  await db.elements.update(currentWeeklyElementId, { expectedAmount: grandTotal });
  await renderElements();
  await renderSummary();
  await renderDailySheet();
}

async function openDailyColModal(editingId = null) {
  if (isLocked) return;
  document.getElementById("colErrorMsg").classList.add("hidden");
  document.getElementById("editingColId").value = editingId !== null ? String(editingId) : "";

  const elements = await db.elements.where("monthId").equals(currentMonth).toArray();
  const elSel = document.getElementById("colElementSelect");
  if (elements.length === 0) {
    alert("Add at least one Salary Element first before adding a Daily Log column.");
    return;
  }
  elSel.innerHTML = elements.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join("");

  if (editingId !== null) {
    const col = await db.dailyColumns.get(Number(editingId));
    if (!col) return;
    document.getElementById("dailyColModalTitle").textContent = "Edit Daily Log Column";
    document.getElementById("dailyColSubmitBtn").textContent = "Save Changes";
    elSel.value = String(col.elementId);
    await populateColSubItems(col.subItem);
  } else {
    document.getElementById("dailyColModalTitle").textContent = "Add Daily Log Column";
    document.getElementById("dailyColSubmitBtn").textContent = "Add Column";
    await populateColSubItems(null);
  }

  document.getElementById("dailyColModal").classList.remove("hidden");
}

async function populateColSubItems(selectedSub = null) {
  const elementId = Number(document.getElementById("colElementSelect").value);
  const plans = await db.weeklyPlans.where("elementId").equals(elementId).toArray();
  const subs = [...new Set(plans.map((p) => (p.subItem || "").trim()).filter(Boolean))];
  const subSel = document.getElementById("colSubItemSelect");
  const subGroup = document.getElementById("colSubItemGroup");

  if (subs.length <= 1) {
    subGroup.style.display = "none";
    subSel.innerHTML = `<option value="${esc(subs[0] || "")}">${esc(subs[0] || "")}</option>`;
  } else {
    subGroup.style.display = "flex";
    subSel.innerHTML = subs.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
    if (selectedSub && subs.includes(selectedSub)) {
      subSel.value = selectedSub;
    }
  }
}

async function saveDailyColumn(e) {
  e.preventDefault();
  const editingId = document.getElementById("editingColId").value;
  const elementId = Number(document.getElementById("colElementSelect").value);
  const subItem = document.getElementById("colSubItemSelect").value || "";
  const errEl = document.getElementById("colErrorMsg");

  const existingCols = await db.dailyColumns.where("monthId").equals(currentMonth).toArray();
  const duplicate = existingCols.find(
    (c) =>
      c.id !== Number(editingId || 0) &&
      c.elementId === elementId &&
      (c.subItem || "").toLowerCase() === subItem.toLowerCase()
  );

  if (duplicate) {
    errEl.textContent = "This element/sub-element column is already added to the daily log.";
    errEl.classList.remove("hidden");
    return;
  }

  errEl.classList.add("hidden");
  if (editingId) {
    await db.dailyColumns.update(Number(editingId), { elementId, subItem });
  } else {
    await db.dailyColumns.add({ monthId: currentMonth, elementId, subItem });
  }

  document.getElementById("dailyColModal").classList.add("hidden");
  await syncAllActualsFromDaily();
  await renderAll();
}

async function renderDailySheet() {
  const weeks = getMonthWeeks(currentMonth);
  if (currentWeekIndex > weeks.length) currentWeekIndex = 1;
  const activeWeek = weeks.find((w) => w.weekNumber === currentWeekIndex) || weeks[0];

  const bar = document.getElementById("weekButtonsBar");
  bar.innerHTML = "";
  weeks.forEach((w) => {
    const first = w.days[0].day;
    const last = w.days[w.days.length - 1].day;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "week-btn" + (w.weekNumber === activeWeek.weekNumber ? " active" : "");
    btn.innerHTML = `Week ${w.weekNumber}<span class="week-btn-sub">${first}–${last}</span>`;
    btn.addEventListener("click", () => {
      currentWeekIndex = w.weekNumber;
      renderDailySheet();
    });
    bar.appendChild(btn);
  });

  const [elements, columns, entries, allPlans] = await Promise.all([
    db.elements.where("monthId").equals(currentMonth).toArray(),
    db.dailyColumns.where("monthId").equals(currentMonth).toArray(),
    db.dailyEntries.where("monthId").equals(currentMonth).toArray(),
    db.weeklyPlans.toArray()
  ]);

  const elMap = Object.fromEntries(elements.map((e) => [e.id, e]));
  const monthElIds = new Set(elements.map((e) => e.id));

  const thead = document.getElementById("dailyThead");
  const tbody = document.getElementById("dailyTbody");
  const tfoot = document.getElementById("dailyTfoot");
  thead.innerHTML = "";
  tbody.innerHTML = "";
  tfoot.innerHTML = "";

  const hRow = document.createElement("tr");
  const thDay = document.createElement("th");
  thDay.textContent = "Day";
  hRow.appendChild(thDay);

  columns.forEach((col) => {
    const elObj = elMap[col.elementId];
    const elName = elObj ? elObj.name : "Element";
    const elSubs = [...new Set(allPlans.filter((p) => p.elementId === col.elementId).map((p) => (p.subItem || "").trim()).filter(Boolean))];
    const showSubHeader = elSubs.length > 1 && col.subItem && col.subItem.toLowerCase() !== elName.toLowerCase();

    const th = document.createElement("th");
    if (showSubHeader) {
      const topDiv = document.createElement("div");
      topDiv.className = "col-header-el";
      topDiv.textContent = elName;
      th.appendChild(topDiv);
    }

    const titleWrap = document.createElement("div");
    titleWrap.className = "col-header-sub";
    const labelSpan = document.createElement("span");
    labelSpan.className = "col-header-label";
    labelSpan.textContent = showSubHeader ? col.subItem : elName;
    titleWrap.appendChild(labelSpan);

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "icon-edit-col";
    editBtn.innerHTML = "&#x270E;";
    editBtn.dataset.editCol = String(col.id);
    editBtn.disabled = isLocked;
    editBtn.title = "Change column element/sub-element";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-del";
    delBtn.innerHTML = "&times;";
    delBtn.dataset.delCol = String(col.id);
    delBtn.disabled = isLocked;
    delBtn.title = "Delete column";

    titleWrap.append(editBtn, delBtn);
    th.appendChild(titleWrap);
    hRow.appendChild(th);
  });

  const thDayTotal = document.createElement("th");
  thDayTotal.textContent = "Day Total";
  hRow.appendChild(thDayTotal);
  thead.appendChild(hRow);

  const colTotals = Object.fromEntries(columns.map((c) => [c.id, 0]));
  let weekSpent = 0;

  activeWeek.days.forEach((d) => {
    const tr = document.createElement("tr");
    const tdDay = document.createElement("td");
    tdDay.className = "day-cell";
    tdDay.innerHTML = `${d.dayName}<span class="day-date">${d.day}/${currentMonth.split("-")[1]}</span>`;
    tr.appendChild(tdDay);
    let dayTotal = 0;

    columns.forEach((col) => {
      const rec = entries.find((e) => e.date === d.iso && e.columnId === col.id);
      const val = rec ? Number(rec.amount || 0) : 0;
      dayTotal += val;
      colTotals[col.id] += val;

      const td = document.createElement("td");
      const inp = document.createElement("input");
      inp.type = "number";
      inp.step = "0.01";
      inp.min = "0";
      inp.className = "inline-input num-input";
      inp.value = val ? val : "";
      inp.placeholder = "0.00";
      inp.disabled = isLocked;
      inp.addEventListener("change", async (e) => {
        const newVal = Math.max(0, parseFloat(e.target.value) || 0);
        if (rec) {
          await db.dailyEntries.update(rec.id, { amount: newVal });
        } else {
          await db.dailyEntries.add({ monthId: currentMonth, date: d.iso, columnId: col.id, amount: newVal });
        }
        await syncAllActualsFromDaily();
        await renderElements();
        await renderSummary();
        await renderDailySheet();
      });
      td.appendChild(inp);
      tr.appendChild(td);
    });

    weekSpent += dayTotal;
    const tdDayTot = document.createElement("td");
    tdDayTot.className = "num-input";
    tdDayTot.innerHTML = `<strong>${fmt(dayTotal)}</strong>`;
    tr.appendChild(tdDayTot);
    tbody.appendChild(tr);
  });

  const fRow = document.createElement("tr");
  fRow.className = "totals-row";
  const tdWeekLabel = document.createElement("td");
  tdWeekLabel.textContent = `Week ${activeWeek.weekNumber} Total`;
  fRow.appendChild(tdWeekLabel);
  columns.forEach((col) => {
    const td = document.createElement("td");
    td.className = "num-input";
    td.textContent = fmt(colTotals[col.id]);
    fRow.appendChild(td);
  });
  const tdGrand = document.createElement("td");
  tdGrand.className = "num-input";
  tdGrand.textContent = fmt(weekSpent);
  fRow.appendChild(tdGrand);
  tfoot.appendChild(fRow);

  const weekExpected = allPlans
    .filter((p) => monthElIds.has(p.elementId) && p.weekNumber === activeWeek.weekNumber)
    .reduce((s, p) => s + Number(p.expectedAmount || 0), 0);
  const weekSaved = weekExpected - weekSpent;

  document.getElementById("weeklyRollupBox").innerHTML = `
    <span><strong>Week ${activeWeek.weekNumber} Expected:</strong> ${fmt(weekExpected)} ${currentCurrency}</span>
    <span><strong>Week ${activeWeek.weekNumber} Spent:</strong> ${fmt(weekSpent)} ${currentCurrency}</span>
    <span class="${weekSaved >= 0 ? "positive" : "negative"}"><strong>Saved / On Hand:</strong> ${fmt(weekSaved)} ${currentCurrency}</span>
  `;
}

async function syncAllActualsFromDaily() {
  const [columns, entries] = await Promise.all([
    db.dailyColumns.where("monthId").equals(currentMonth).toArray(),
    db.dailyEntries.where("monthId").equals(currentMonth).toArray()
  ]);
  const colToEl = Object.fromEntries(columns.map((c) => [c.id, c.elementId]));
  const sums = {};
  entries.forEach((e) => {
    const elId = colToEl[e.columnId];
    if (!elId) return;
    sums[elId] = (sums[elId] || 0) + Number(e.amount || 0);
  });
  const affectedEls = [...new Set(columns.map((c) => c.elementId))];
  for (const elId of affectedEls) {
    await db.elements.update(elId, { actualPaid: sums[elId] || 0 });
  }
}

async function exportBackup() {
  const data = {
    months: await db.months.toArray(),
    categories: await db.categories.toArray(),
    elements: await db.elements.toArray(),
    weeklyPlans: await db.weeklyPlans.toArray(),
    dailyColumns: await db.dailyColumns.toArray(),
    dailyEntries: await db.dailyEntries.toArray()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `salary-control-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

async function importBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    await db.transaction("rw", db.months, db.categories, db.elements, db.weeklyPlans, db.dailyColumns, db.dailyEntries, async () => {
      await Promise.all([
        db.months.clear(),
        db.categories.clear(),
        db.elements.clear(),
        db.weeklyPlans.clear(),
        db.dailyColumns.clear(),
        db.dailyEntries.clear()
      ]);
      if (data.months) await db.months.bulkAdd(data.months);
      if (data.categories) await db.categories.bulkAdd(data.categories);
      if (data.elements) await db.elements.bulkAdd(data.elements);
      if (data.weeklyPlans) await db.weeklyPlans.bulkAdd(data.weeklyPlans);
      if (data.dailyColumns) await db.dailyColumns.bulkAdd(data.dailyColumns);
      if (data.dailyEntries) await db.dailyEntries.bulkAdd(data.dailyEntries);
    });
    await renderAll();
    alert("Backup restored successfully!");
  } catch (err) {
    alert("Invalid backup file. Please choose a valid JSON export.");
  } finally {
    e.target.value = "";
  }
}
