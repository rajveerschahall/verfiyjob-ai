const chartInstances = new Map();

export const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));

export function formatDate(value) {
  if (!value) return "TBD";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "TBD";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "TBD";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "TBD";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function statusPill(status) {
  const s = String(status || "applied").toLowerCase();
  const map = {
    verified: "pill-green",
    active: "pill-green",
    live: "pill-green",
    shortlisted: "pill-amber",
    reviewing: "pill-blue",
    interview_scheduled: "pill-teal",
    scheduled: "pill-teal",
    offered: "pill-green",
    resolved: "pill-green",
    upcoming: "pill-blue",
    pending: "pill-amber",
    open: "pill-amber",
    applied: "pill-neutral",
    rejected: "pill-red",
    flagged: "pill-red",
    closed: "pill-neutral",
    dismissed: "pill-neutral",
  };
  const cls = map[s] || "pill-neutral";
  return `<span class="pill ${cls}">${esc(s.replace(/_/g, " "))}</span>`;
}

export function initials(name) {
  return String(name || "C")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function announce(text) {
  if (typeof document.ariaNotify === "function") {
    document.ariaNotify(text);
    return;
  }
  const live = document.getElementById("srAnnouncer");
  if (!live) return;
  live.textContent = "";
  requestAnimationFrame(() => {
    live.textContent = text;
  });
}

export function showDialogBanner(dialogId, message, type = "ok") {
  const banner = document.getElementById(`${dialogId}Banner`);
  if (!banner) return;
  banner.textContent = message;
  banner.className = `dlg-banner ${type === "err" ? "is-err" : "is-ok"}`;
  banner.hidden = false;
}

export function clearDialogBanner(dialogId) {
  const banner = document.getElementById(`${dialogId}Banner`);
  if (!banner) return;
  banner.hidden = true;
  banner.textContent = "";
}

export function showToast(message, type = "ok") {
  const openModal = document.querySelector("dialog[open]");
  if (openModal) {
    showDialogBanner(openModal.id, message, type);
    return;
  }

  const region = document.getElementById("toastRegion");
  if (!region) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type === "err" ? "is-err" : ""}`;
  toast.setAttribute("popover", "manual");

  const span = document.createElement("span");
  span.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "toast-close";
  closeBtn.textContent = "Close";

  toast.append(span, closeBtn);
  region.append(toast);

  const dismiss = () => {
    try {
      toast.hidePopover?.();
    } catch {
      // Ignore if already closed
    }
    toast.remove();
  };

  let timer = setTimeout(dismiss, 4200);
  const pause = () => clearTimeout(timer);
  const resume = () => {
    clearTimeout(timer);
    timer = setTimeout(dismiss, 2800);
  };

  toast.addEventListener("pointerenter", pause);
  toast.addEventListener("focusin", pause);
  toast.addEventListener("pointerleave", resume);
  toast.addEventListener("focusout", resume);
  closeBtn.addEventListener("click", dismiss);

  toast.showPopover?.();
  announce(message);
}

export function openDialog(dialogId, title, bodyHtml) {
  const dlg = document.getElementById(dialogId);
  if (!dlg) return;
  document.getElementById(`${dialogId}Title`).textContent = title;
  document.getElementById(`${dialogId}Body`).innerHTML = bodyHtml;
  clearDialogBanner(dialogId);
  if (!dlg.open) dlg.showModal();
}

export function closeDialog(dialogId) {
  const dlg = document.getElementById(dialogId);
  if (dlg?.open) dlg.close();
}

export function initDialogBehavior() {
  document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => closeDialog(btn.dataset.closeDialog));
  });

  document.querySelectorAll("dialog").forEach((dlg) => {
    dlg.addEventListener("close", () => {
      dlg.returnValue = "";
    });

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dlg.addEventListener("pointerdown", (e) => {
        pressedOutside = outside(e);
      });
      dlg.addEventListener("pointerup", (e) => {
        if (pressedOutside && outside(e)) dlg.close();
      });
    }
  });
}

export function renderChart(canvasId, config) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof window.Chart !== "function") return null;

  if (chartInstances.has(canvasId)) {
    chartInstances.get(canvasId).destroy();
    chartInstances.delete(canvasId);
  }

  const instance = new window.Chart(canvas, {
    ...config,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      ...(config.options || {}),
    },
  });
  chartInstances.set(canvasId, instance);
  return instance;
}
