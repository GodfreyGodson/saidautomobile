/* ==================================================
   PURCHASE REQUEST – Naleng AutoPOS (WORKING)
================================================== */

(() => {
  "use strict";

  let purchaseItems = [];
  let editIndex = null;

  /* ===== ELEMENTS ===== */
  const rows = document.getElementById("purchaseRows");
  const itemModal = document.getElementById("purchaseItemModal");
  const removeModal = document.getElementById("removePurchaseModal");
  const backdrop = document.getElementById("modalBackdrop");

  const addBtn = document.getElementById("addManualItem");
  const saveBtn = document.getElementById("savePurchaseItem");
  const confirmRemoveBtn = document.getElementById("confirmRemoveItem");
  const submitBtn = document.getElementById("submitPurchaseRequest");

  /* Inputs */
  const prName = document.getElementById("prName");
  const prCategory = document.getElementById("prCategory");
  const prStock = document.getElementById("prStock");
  const prQty = document.getElementById("prQty");
  const prReason = document.getElementById("prReason");

  const removeItemName = document.getElementById("removeItemName");

  if (!rows || !itemModal || !removeModal || !backdrop) {
    console.warn("purchase.js: Missing required DOM elements. Check IDs in HTML.");
    return;
  }

  /* ===== MODAL HELPERS ===== */
  function openModal(m) {
    backdrop.hidden = false;
    backdrop.setAttribute("aria-hidden", "false");
    m.setAttribute("aria-hidden", "false");
  }

  function closeModals() {
    backdrop.hidden = true;
    backdrop.setAttribute("aria-hidden", "true");
    [itemModal, removeModal].forEach(m => m.setAttribute("aria-hidden", "true"));
    editIndex = null;
  }

  // close buttons
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", closeModals);
  });

  // click outside
  backdrop.addEventListener("click", closeModals);

  // ESC close
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModals();
  });

  /* ==================================================
     FALLBACK MOCK DATA (IF NO stockData AVAILABLE)
  =================================================== */
  const fallbackLowStock = [
    { name: "Engine Oil 20W-50 (4L)", category: "Lubricants", stock: 4, minStock: 10 },
    { name: "Coolant 5L – Total", category: "Lubricants", stock: 3, minStock: 6 },
    { name: "Air Filter – Nissan Navara", category: "Parts", stock: 7, minStock: 7 }
  ];

  /* ===== LOAD LOW STOCK (from stockData if exists, else fallback) ===== */
  const source = (window.stockData && Array.isArray(window.stockData))
    ? window.stockData
    : (typeof window.stockData !== "undefined" && Array.isArray(stockData))
      ? stockData
      : fallbackLowStock;

  source
    .filter(i => typeof i.stock === "number" && typeof i.minStock === "number" && i.stock <= i.minStock)
    .forEach(i => {
      const exists = purchaseItems.some(x => x.name === i.name);
      if (!exists) {
        purchaseItems.push({
          name: i.name,
          category: i.category || "",
          stock: i.stock,
          qty: Math.max(i.minStock * 2, 1),
          reason: "Low stock refill"
        });
      }
    });

  /* ===== RENDER ===== */
  function render() {
    rows.innerHTML = "";

    if (!purchaseItems.length) {
      rows.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center;color:var(--muted);padding:1rem">
            No items added yet. Click <b>Add Item</b> to create a purchase request.
          </td>
        </tr>
      `;
      return;
    }

    purchaseItems.forEach((i, idx) => {
      rows.innerHTML += `
        <tr>
          <td data-label="#">${idx + 1}</td>
          <td data-label="Item"><b>${escapeHtml(i.name)}</b></td>
          <td data-label="Category">${escapeHtml(i.category || "-")}</td>
          <td data-label="Current Stock">${i.stock ?? "-"}</td>
          <td data-label="Requested Qty">${i.qty}</td>
          <td data-label="Reason">${escapeHtml(i.reason || "-")}</td>
          <td data-label="Actions" class="align-right">
            <div class="pos-actions">
              <button class="pos-action-btn edit" data-action="edit" data-idx="${idx}" aria-label="Edit item">
                <i class="fa-regular fa-pen-to-square"></i>
              </button>
              <button class="pos-action-btn delete" data-action="remove" data-idx="${idx}" aria-label="Remove item">
                <i class="fa-regular fa-trash-can"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    });
  }

  // safer HTML
  function escapeHtml(str) {
    return String(str || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  /* ===== TABLE ACTIONS (event delegation - reliable) ===== */
  rows.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const idx = Number(btn.dataset.idx);
    const action = btn.dataset.action;

    if (Number.isNaN(idx)) return;

    if (action === "edit") {
      editItem(idx);
    }

    if (action === "remove") {
      removeItem(idx);
    }
  });

  /* ===== ADD ===== */
  addBtn?.addEventListener("click", () => {
    editIndex = null;
    prName.value = "";
    prCategory.value = "";
    prStock.value = "";
    prQty.value = 1;
    prReason.value = "Manual request";
    openModal(itemModal);
  });

  /* ===== EDIT ===== */
  function editItem(i) {
    editIndex = i;
    const d = purchaseItems[i];

    prName.value = d.name || "";
    prCategory.value = d.category || "";
    prStock.value = (d.stock ?? "") === null ? "" : d.stock ?? "";
    prQty.value = d.qty ?? 1;
    prReason.value = d.reason || "";

    openModal(itemModal);
  }

  /* ===== SAVE (ADD/EDIT) ===== */
  saveBtn?.addEventListener("click", () => {
    const name = prName.value.trim();
    const qty = Number(prQty.value);

    if (!name) {
      alert("Item name is required.");
      prName.focus();
      return;
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      alert("Requested quantity must be 1 or more.");
      prQty.focus();
      return;
    }

    const data = {
      name,
      category: prCategory.value.trim(),
      stock: prStock.value !== "" ? Number(prStock.value) : null,
      qty,
      reason: prReason.value.trim()
    };

    if (editIndex !== null && purchaseItems[editIndex]) {
      purchaseItems[editIndex] = data;
    } else {
      purchaseItems.push(data);
    }

    closeModals();
    render();
  });

  /* ===== REMOVE ===== */
  function removeItem(i) {
    editIndex = i;
    removeItemName.textContent = purchaseItems[i]?.name || "this item";
    openModal(removeModal);
  }

  confirmRemoveBtn?.addEventListener("click", () => {
    if (editIndex === null) return;
    purchaseItems.splice(editIndex, 1);
    closeModals();
    render();
  });

  /* ===== SUBMIT ===== */
  submitBtn?.addEventListener("click", () => {
    if (!purchaseItems.length) {
      alert("No items to submit. Add at least one item.");
      return;
    }

    console.log("PURCHASE REQUEST:", purchaseItems);

    alert(
      `Purchase Request submitted successfully!\n\nTotal Items: ${purchaseItems.length}`
    );
  });

  /* INIT */
  closeModals();
  render();
})();
