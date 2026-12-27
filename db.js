// db.js — Dexie.js IndexedDB setup for Salary Control (v5: starts completely empty)
const db = new Dexie("SalaryControlDB");

db.version(2).stores({
  months: "id",
  categories: "++id, name",
  elements: "++id, monthId, categoryId",
  weeklyPlans: "++id, elementId, weekNumber, subItem",
  dailyColumns: "++id, monthId, elementId",
  dailyEntries: "++id, monthId, date, columnId"
});

async function seedIfEmpty() {
  // Default is completely empty — no sample categories, elements, or columns are auto-added.
  // Only ensure the current month record exists with 0 income so the UI renders cleanly.
  const monthCount = await db.months.count();
  if (monthCount === 0) {
    await db.months.put({ id: "2026-12", income: 0, currency: "JOD" });
  }
}
