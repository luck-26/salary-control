// db.js — Dexie.js IndexedDB setup for Salary Control (v9: empty by default, schema v2)
const db = new Dexie("SalaryControlDB");

db.version(2).stores({
  months: "id",
  categories: "++id, name",
  elements: "++id, monthId, categoryId",
  weeklyPlans: "++id, elementId, weekNumber, subItem",
  dailyColumns: "++id, monthId, elementId",
  dailyEntries: "++id, monthId, date, columnId"
});

// Intentionally starts completely empty per user preference.
async function seedIfEmpty() {
  const defaultMonth = "2026-12";
  const savedCurrency = localStorage.getItem("sc_currency") || "JOD";
  const existing = await db.months.get(defaultMonth);
  if (!existing) {
    await db.months.put({ id: defaultMonth, income: 0, currency: savedCurrency });
  }
}
