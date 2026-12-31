/**
 * Ergin Kaplan Sistem Defteri
 * Tarayıcıda çalışan, kayıtlar arası geçmiş (commit) tutan defter
 */

const STORAGE_KEY = "ergin-kaplan-sistem-defteri";
const HISTORY_KEY = "ergin-kaplan-sistem-defteri-history";

let entries = [];
let history = [];
let editingId = null;

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function shortHash() {
  return Math.random().toString(16).slice(2, 9);
}

function nowISO() {
  return new Date().toISOString();
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString("tr-TR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return iso;
  }
}

function load() {
  try {
    entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    entries = [];
    history = [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function addHistory(message, entryId, action) {
  history.unshift({
    id: uid(),
    hash: shortHash(),
    message: message || "Kayıt güncellendi",
    entryId,
    action,
    timestamp: nowISO()
  });
  if (history.length > 500) history = history.slice(0, 500);
}

const $ = (sel) => document.querySelector(sel);

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

function renderList(filterText = "", filterTag = "") {
  const list = $("#entry-list");
  const empty = $("#empty-state");
  list.innerHTML = "";

  let filtered = entries.slice().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  if (filterText) {
    const q = filterText.toLowerCase();
    filtered = filtered.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.body.toLowerCase().includes(q) ||
        (e.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  }
  if (filterTag) {
    filtered = filtered.filter((e) => (e.tags || []).includes(filterTag));
  }

  if (filtered.length === 0) {
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  filtered.forEach((e) => {
    const card = document.createElement("article");
    card.className = "entry-card";
    card.dataset.id = e.id;
    card.innerHTML = `
      <div class="entry-meta">
        <span>${formatDate(e.updatedAt)}</span>
        <span>v${e.version || 1}</span>
      </div>
      <h3>${escapeHtml(e.title)}</h3>
      <p class="entry-preview">${escapeHtml(e.body.slice(0, 160))}${e.body.length > 160 ? "…" : ""}</p>
      <div class="entry-tags">
        ${(e.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
      </div>
    `;
    card.addEventListener("click", () => openEdit(e.id));
    list.appendChild(card);
  });
}

function updateTagFilter() {
  const select = $("#filter-tag");
  const current = select.value;
  const tags = new Set();
  entries.forEach((e) => (e.tags || []).forEach((t) => tags.add(t)));
  select.innerHTML = `<option value="">Tüm etiketler</option>`;
  [...tags].sort().forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t;
    select.appendChild(opt);
  });
  select.value = current;
}

function openNew() {
  editingId = null;
  $("#modal-title").textContent = "Yeni Kayıt";
  $("#entry-title").value = "";
  $("#entry-body").value = "";
  $("#entry-tags").value = "";
  $("#entry-commit-msg").value = "";
  $("#btn-delete").classList.add("hidden");
  $("#modal").classList.remove("hidden");
  $("#entry-title").focus();
}

function openEdit(id) {
  const e = entries.find((x) => x.id === id);
  if (!e) return;
  editingId = id;
  $("#modal-title").textContent = "Kayıt Düzenle";
  $("#entry-title").value = e.title;
  $("#entry-body").value = e.body;
  $("#entry-tags").value = (e.tags || []).join(", ");
  $("#entry-commit-msg").value = "";
  $("#btn-delete").classList.remove("hidden");
  $("#modal").classList.remove("hidden");
}

function closeModal() {
  $("#modal").classList.add("hidden");
  editingId = null;
}

function handleSubmit(ev) {
  ev.preventDefault();
  const title = $("#entry-title").value.trim();
  const body = $("#entry-body").value.trim();
  const tagsRaw = $("#entry-tags").value.trim();
  const commitMsg = $("#entry-commit-msg").value.trim();
  const tags = tagsRaw
    ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean)
    : [];

  if (!title || !body) return;

  if (editingId) {
    const idx = entries.findIndex((x) => x.id === editingId);
    if (idx === -1) return;
    const prev = entries[idx];
    entries[idx] = {
      ...prev,
      title,
      body,
      tags,
      updatedAt: nowISO(),
      version: (prev.version || 1) + 1
    };
    addHistory(commitMsg || `Güncellendi: ${title}`, editingId, "update");
  } else {
    const id = uid();
    entries.push({
      id,
      title,
      body,
      tags,
      createdAt: nowISO(),
      updatedAt: nowISO(),
      version: 1
    });
    addHistory(commitMsg || `Oluşturuldu: ${title}`, id, "create");
  }

  save();
  updateTagFilter();
  renderList($("#search").value, $("#filter-tag").value);
  closeModal();
}

function deleteEntry() {
  if (!editingId) return;
  if (!confirm("Bu kaydı silmek istediğinize emin misiniz?")) return;
  const e = entries.find((x) => x.id === editingId);
  entries = entries.filter((x) => x.id !== editingId);
  addHistory(`Silindi: ${e ? e.title : editingId}`, editingId, "delete");
  save();
  updateTagFilter();
  renderList($("#search").value, $("#filter-tag").value);
  closeModal();
}

function renderHistory() {
  const list = $("#history-list");
  list.innerHTML = "";
  if (history.length === 0) {
    list.innerHTML = "<p style=\"color:var(--muted)\">Henüz geçmiş kaydı yok.</p>";
    return;
  }
  history.forEach((h) => {
    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `
      <div class="hash">${h.hash}</div>
      <div class="msg">${escapeHtml(h.message)}</div>
      <div class="time">${formatDate(h.timestamp)} · ${h.action}</div>
    `;
    list.appendChild(div);
  });
}

function exportData() {
  const data = {
    app: "Ergin Kaplan Sistem Defteri",
    exportedAt: nowISO(),
    entries,
    history
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ergin-kaplan-sistem-defteri-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (Array.isArray(data.entries)) entries = data.entries;
      if (Array.isArray(data.history)) history = data.history;
      save();
      updateTagFilter();
      renderList();
      alert("İçe aktarma tamamlandı.");
    } catch {
      alert("Geçersiz dosya.");
    }
  };
  reader.readAsText(file);
}

function seedDemo() {
  if (entries.length > 0 && !confirm("Mevcut kayıtların üzerine örnek veri eklensin mi?")) return;

  const samples = [
    { title: "Sistem başlatma notu", body: "İlk kurulum ve temel ayarlar tamamlandı.", tags: ["sistem"] },
    { title: "Günlük kontrol", body: "Loglar ve servis durumları kontrol edildi.", tags: ["görev", "sistem"] },
    { title: "Yedekleme", body: "Haftalık yedek alındı ve doğrulandı.", tags: ["sistem"] },
    { title: "Fikir notu", body: "Yeni bir araç için taslak düşünceler.", tags: ["not"] },
    { title: "Hata düzeltmesi", body: "Küçük bir hata giderildi ve test edildi.", tags: ["sistem"] }
  ];

  samples.forEach((s, i) => {
    const id = uid();
    const t = new Date(Date.now() - (samples.length - i) * 3600000).toISOString();
    entries.push({
      id,
      title: s.title,
      body: s.body,
      tags: s.tags,
      createdAt: t,
      updatedAt: t,
      version: 1
    });
    addHistory(`Oluşturuldu: ${s.title}`, id, "create");
  });

  // Ek geçmiş kayıtları (demo için çok sayıda)
  for (let i = 0; i < 50; i++) {
    addHistory(`Demo commit #${i + 1}`, null, "demo");
  }

  save();
  updateTagFilter();
  renderList();
  alert("Örnek kayıtlar ve geçmiş eklendi.");
}

function toggleTheme() {
  const html = document.documentElement;
  const next = html.getAttribute("data-theme") === "light" ? "dark" : "light";
  if (next === "light") html.setAttribute("data-theme", "light");
  else html.removeAttribute("data-theme");
  localStorage.setItem("ergin-kaplan-theme", next);
}

function initTheme() {
  const saved = localStorage.getItem("ergin-kaplan-theme");
  if (saved === "light") document.documentElement.setAttribute("data-theme", "light");
}

function init() {
  load();
  initTheme();
  updateTagFilter();
  renderList();

  $("#btn-new").addEventListener("click", openNew);
  $("#btn-cancel").addEventListener("click", closeModal);
  $("#btn-delete").addEventListener("click", deleteEntry);
  $("#entry-form").addEventListener("submit", handleSubmit);
  $("#btn-history").addEventListener("click", () => {
    renderHistory();
    $("#history-modal").classList.remove("hidden");
  });
  $("#btn-close-history").addEventListener("click", () => {
    $("#history-modal").classList.add("hidden");
  });
  $("#btn-export").addEventListener("click", exportData);
  $("#btn-theme").addEventListener("click", toggleTheme);

  $("#search").addEventListener("input", (e) => {
    renderList(e.target.value, $("#filter-tag").value);
  });
  $("#filter-tag").addEventListener("change", (e) => {
    renderList($("#search").value, e.target.value);
  });

  $("#modal").addEventListener("click", (e) => {
    if (e.target.id === "modal") closeModal();
  });
  $("#history-modal").addEventListener("click", (e) => {
    if (e.target.id === "history-modal") $("#history-modal").classList.add("hidden");
  });

  const importInput = document.createElement("input");
  importInput.type = "file";
  importInput.accept = ".json,application/json";
  importInput.style.display = "none";
  importInput.addEventListener("change", () => {
    if (importInput.files[0]) importData(importInput.files[0]);
    importInput.value = "";
  });
  document.body.appendChild(importInput);

  const btnImport = document.createElement("button");
  btnImport.className = "btn";
  btnImport.textContent = "İçe Aktar";
  btnImport.addEventListener("click", () => importInput.click());
  $(".header-actions").insertBefore(btnImport, $("#btn-theme"));

  const btnSeed = document.createElement("button");
  btnSeed.className = "btn";
  btnSeed.textContent = "Demo Veri";
  btnSeed.title = "Örnek kayıtlar ekle";
  btnSeed.addEventListener("click", seedDemo);
  $(".header-actions").insertBefore(btnSeed, $("#btn-theme"));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal();
      $("#history-modal").classList.add("hidden");
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "n") {
      e.preventDefault();
      openNew();
    }
  });
}

document.addEventListener("DOMContentLoaded", init);
