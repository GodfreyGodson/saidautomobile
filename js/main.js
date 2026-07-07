/* =========================================================
   Naleng AutoPOS — Dashboard & POS JS
   Mobile-first | POS-grade | Multi-page safe
========================================================= */

/* =========================
   HELPERS
========================= */
const $ = (q, c = document) => c.querySelector(q);
const $$ = (q, c = document) => [...c.querySelectorAll(q)];
const body = document.body;

/* =========================
   FOOTER YEAR
========================= */
function setupFooterYear() {
  $("#year") && ($("#year").textContent = new Date().getFullYear());
}

/* =========================================================
   SIDEBAR FUNCTIONS
========================================================= */
function setupSidebar() {
  const sidebar = $("#sidebar");
  const sidebarToggle = $("#sidebarToggle");

  function toggleSidebar() {
    sidebar?.classList.toggle("open");
  }

  function closeUserDropdown() {
    const userDropdown = $("#userDropdown");
    userDropdown?.classList.remove("open");
  }

  sidebarToggle?.addEventListener("click", () => {
    toggleSidebar();
    closeUserDropdown();
  });

  document.addEventListener("click", e => {
    if (!sidebar || !sidebarToggle) return;
    if (sidebar.contains(e.target) || sidebarToggle.contains(e.target)) return;
    if (window.matchMedia("(max-width: 919px)").matches) {
      sidebar.classList.remove("open");
    }
  });
}

/* =========================================================
   THEME FUNCTIONS
========================================================= */
function setupTheme() {
  const THEME_KEY = "naleng_autopos_theme";
  const themeToggle = $("#themeToggle");

  function setTheme(mode) {
    body.classList.toggle("dark", mode === "dark");
    localStorage.setItem(THEME_KEY, mode);
  }

  // Initialize theme
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) setTheme(saved);
  else setTheme(
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  );

  themeToggle?.addEventListener("click", () => {
    setTheme(body.classList.contains("dark") ? "light" : "dark");
  });
}

/* =========================================================
   USER DROPDOWN & MODALS FUNCTIONS
========================================================= */
function setupUserDropdown() {
  const userMenuBtn = $("#userMenuBtn");
  const userDropdown = $("#userDropdown");

  function openUserDropdown() {
    userDropdown?.classList.add("open");
  }
  
  function closeUserDropdown() {
    userDropdown?.classList.remove("open");
  }

  userMenuBtn?.addEventListener("click", e => {
    e.stopPropagation();
    userDropdown?.classList.toggle("open");
  });

  document.addEventListener("click", e => {
    if (!userDropdown || !userMenuBtn) return;
    if (!userDropdown.contains(e.target) && !userMenuBtn.contains(e.target)) {
      closeUserDropdown();
    }
  });

  return { openUserDropdown, closeUserDropdown };
}

function setupModals() {
  const modalBackdrop = $("#modalBackdrop");
  const profileModal = $("#profileModal");
  const logoutModal = $("#logoutModal");
  const logoutError = $("#logoutError");

  function openModal(m) {
    if (!modalBackdrop || !m) return;
    modalBackdrop.hidden = false;
    m.style.display = "grid";
    m.setAttribute("aria-hidden", "false");
  }
  
  function closeModal(m) {
    if (!modalBackdrop || !m) return;
    m.style.display = "none";
    m.setAttribute("aria-hidden", "true");
    modalBackdrop.hidden = true;
  }

  $$("[data-close]").forEach(btn =>
    btn.addEventListener("click", () => {
      closeModal(profileModal);
      closeModal(logoutModal);
      if (logoutError) logoutError.hidden = true;
    })
  );

  $("#logoutCancel")?.addEventListener("click", () => {
    if (logoutError) {
      logoutError.hidden = false;
      setTimeout(() => {
        logoutError.hidden = true;
        if (logoutModal) closeModal(logoutModal);
      }, 1200);
    }
  });

  return { openModal, closeModal };
}

/* =========================================================
   SIDEBAR SEARCH FUNCTION
========================================================= */
function setupSidebarSearch() {
  $("#navSearch")?.addEventListener("input", e => {
    const q = e.target.value.toLowerCase();
    $$(".nav-link", $("#navLinks")).forEach(a => {
      a.style.display = a.textContent.toLowerCase().includes(q)
        ? "flex"
        : "none";
    });
  });
}

/* =========================================================
   POS FEEDBACK (BEEP + VIBRATION)
========================================================= */
function setupPOSFeedback() {
  let audioCtx;

  function posBeep() {
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.frequency.value = 880;
      g.gain.value = 0.08;
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + 0.07);
    } catch {}
  }

  function posVibrate() {
    navigator.vibrate?.(30);
  }

  return { posBeep, posVibrate };
}

/* =========================================================
   POS SALE LOGIC
========================================================= */
function setupPOSLogic() {
  const cartBox = $("#posCartItems");
  if (!cartBox) return;

  const subEl = $("#posSub");
  const taxEl = $("#posTax");
  const discEl = $("#posDisc");
  const totalEl = $("#posTotal");

  const discountInput = $("#posDiscount");
  const discountPctEl = $("#posDiscountPct");
  const taxRadios = $$('input[name="posTax"]');

  const cancelBtn = $("#posCancel");
  const sellBtn = $("#posSell");
  const msgBox = $("#posMessage");

  let cart = [];
  let cancelArmed = false;
  let cancelTimer = null;

  /* =========================
     MESSAGE HANDLER
  ========================= */
  function showMessage(type, text) {
    if (!msgBox) return;
    msgBox.className = `pos-message ${type}`;
    msgBox.innerHTML = `
      <i class="${
        type === "error"
          ? "fa-solid fa-circle-xmark"
          : type === "success"
          ? "fa-solid fa-circle-check"
          : "fa-solid fa-triangle-exclamation"
      }"></i>
      <span>${text}</span>
    `;
    msgBox.hidden = false;
    clearTimeout(msgBox._t);
    msgBox._t = setTimeout(() => {
      msgBox.hidden = true;
    }, 3000);
  }

  /* =========================
     RENDER CART
  ========================= */
  function renderCart() {
    cartBox.innerHTML = "";
    let subtotal = 0;

    if (!cart.length) {
      cartBox.innerHTML = `<p class="pos-empty">No items added</p>`;
    }

    cart.forEach((item, i) => {
      subtotal += item.price * item.qty;
      cartBox.innerHTML += `
        <div class="pos-cart-row">
          <div>${item.name}<br><small>TZS ${item.price.toLocaleString()}</small></div>
          <div class="pos-qty">
            <button data-i="${i}" data-d="-1">−</button>
            ${item.qty}
            <button data-i="${i}" data-d="1">+</button>
          </div>
        </div>`;
    });

    const discount = Math.min(+discountInput.value || 0, subtotal);
    const pct = subtotal ? (discount / subtotal) * 100 : 0;
    discountPctEl.textContent = discount ? `≈ ${pct.toFixed(1)}% discount` : "";

    const taxable = subtotal - discount;
    const tax =
      [...taxRadios].find(r => r.checked)?.value === "vat"
        ? taxable * 0.18
        : 0;

    subEl.textContent = subtotal.toLocaleString();
    discEl.textContent = discount.toLocaleString();
    taxEl.textContent = tax.toLocaleString();
    totalEl.textContent = (taxable + tax).toLocaleString();
  }

  /* =========================
     ADD TO CART
  ========================= */
  $$(".pos-stock-item").forEach(btn =>
    btn.addEventListener("click", () => {
      const name = btn.dataset.name;
      const price = +btn.dataset.price;
      const found = cart.find(i => i.name === name);
      found ? found.qty++ : cart.push({ name, price, qty: 1 });
      renderCart();
    })
  );

  cartBox.addEventListener("click", e => {
    const i = e.target.dataset.i;
    if (i == null) return;
    cart[i].qty += +e.target.dataset.d;
    if (cart[i].qty <= 0) cart.splice(i, 1);
    renderCart();
  });

  discountInput?.addEventListener("input", renderCart);
  taxRadios.forEach(r => r.addEventListener("change", renderCart));

  /* =========================
   STOCK SEARCH FILTER (FIXED)
========================= */
const stockSearch = $("#posStockSearch");
const stockList = $(".pos-stock-list");
const stockItems = $$(".pos-stock-item");

// Store original labels (important for re-highlighting)
stockItems.forEach(item => {
  const label = item.querySelector("span");
  item.dataset.label = label.textContent;
});

stockSearch?.addEventListener("input", () => {
  const q = stockSearch.value.trim().toLowerCase();
  let visibleCount = 0;

  stockItems.forEach(item => {
    const name = item.dataset.name.toLowerCase();
    const label = item.querySelector("span");
    const original = item.dataset.label;

    if (name.includes(q)) {
      item.style.display = "flex";
      visibleCount++;

      // Highlight match
      if (q) {
        label.innerHTML = original.replace(
          new RegExp(`(${q})`, "ig"),
          "<mark>$1</mark>"
        );
      } else {
        label.textContent = original;
      }
    } else {
      item.style.display = "none";
      label.textContent = original;
    }
  });

  // Empty state (inside stock list only)
  let empty = stockList.querySelector(".pos-stock-empty");
  if (!visibleCount && q) {
    if (!empty) {
      empty = document.createElement("div");
      empty.className = "pos-stock-empty";
      empty.textContent = "No matching products found";
      stockList.appendChild(empty);
    }
  } else if (empty) {
    empty.remove();
  }
});

  /* =========================
     CANCEL SALE (2-STEP CONFIRM)
  ========================= */
  cancelBtn?.addEventListener("click", () => {
    if (!cart.length) {
      showMessage("warn", "Nothing to cancel.");
      return;
    }

    if (!cancelArmed) {
      cancelArmed = true;
      showMessage("warn", "Are you sure you want to cancel this sale?");
      clearTimeout(cancelTimer);
      cancelTimer = setTimeout(() => {
        cancelArmed = false;
      }, 3000);
      return;
    }

    cancelArmed = false;
    clearTimeout(cancelTimer);

    cart = [];
    discountInput.value = "";
    discountPctEl.textContent = "";
    renderCart();

    showMessage("error", "Sale cancelled. Cart has been cleared.");
  });

  /* =========================
     COMPLETE SALE
  ========================= */
  sellBtn?.addEventListener("click", () => {
    if (!cart.length) {
      showMessage("error", "Cart is empty. Add a product to continue.");
      return;
    }

    showMessage("success", "Sale completed successfully.");
    cart = [];
    discountInput.value = "";
    discountPctEl.textContent = "";
    renderCart();
  });
}

/* =========================================================
   ADD PRODUCT + BULK CSV (Validation + Preview + Import)
========================================================= */
function setupProductManagement() {
  // --- STOCK LIST on POS page (for auto-refresh) ---
  const stockList = document.querySelector(".pos-stock-list");
  const stockSearch = document.getElementById("posStockSearch");

  // If you have stock buttons already, we will maintain event delegation on the list
  // so newly added products become clickable without re-binding.
  const cartBox = document.getElementById("posCartItems"); // may exist on POS page
  let cart = []; // if you're using the POS sale logic elsewhere, keep that there.

  // --- ADD PRODUCT FORM ---
  const form = document.getElementById("posAddProductForm");
  const toast = document.getElementById("posToast");
  const clearBtn = document.getElementById("posClearProduct");

  if (!form) {
    // Not on add product page — but CSV template link or stock filter may still exist.
    // Keep stock search safe:
    if (stockSearch && stockList) initStockSearch(stockSearch, stockList);
    return;
  }

  const elName = document.getElementById("pName");
  const elCategory = document.getElementById("pCategory");
  const elPrice = document.getElementById("pPrice");
  const elStock = document.getElementById("pStock");
  const elSKU = document.getElementById("pSKU");
  const elMinStock = document.getElementById("pMinStock");
  const elDesc = document.getElementById("pDesc");

  // error slots
  const errName = document.getElementById("errName");
  const errCategory = document.getElementById("errCategory");
  const errPrice = document.getElementById("errPrice");
  const errStock = document.getElementById("errStock");

  // --- BULK CSV ---
  const csvFile = document.getElementById("posCsvFile");
  const csvClear = document.getElementById("posCsvClear");
  const csvImport = document.getElementById("posCsvImport");
  const csvTemplate = document.getElementById("posCsvTemplate");

  const csvPreview = document.getElementById("posCsvPreview");
  const csvRowsEl = document.getElementById("posCsvRows");
  const csvMeta = document.getElementById("posCsvMeta");
  const csvValidCount = document.getElementById("posCsvValidCount");
  const csvInvalidCount = document.getElementById("posCsvInvalidCount");

  // parsed state
  let csvParsed = { rows: [], valid: [], invalid: [] };

  /* =========================
     TOAST
  ========================= */
  function showToast(type, message) {
    if (!toast) return;
    toast.className = `pos-toast ${type}`;
    toast.innerHTML = `
      <i class="${
        type === "success" ? "fa-solid fa-circle-check" :
        type === "error" ? "fa-solid fa-circle-xmark" :
        "fa-solid fa-triangle-exclamation"
      }"></i>
      <span>${message}</span>
    `;
    toast.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (toast.hidden = true), 2800);
  }

  /* =========================
     INLINE VALIDATION
  ========================= */
  function setError(fieldEl, errorEl, msg) {
    const wrap = fieldEl.closest(".pos-field");
    if (!wrap) return;
    wrap.classList.add("has-error");
    errorEl.textContent = msg;
    errorEl.hidden = false;
  }
  function clearError(fieldEl, errorEl) {
    const wrap = fieldEl.closest(".pos-field");
    if (!wrap) return;
    wrap.classList.remove("has-error");
    errorEl.hidden = true;
    errorEl.textContent = "";
  }

  function isPositiveNumber(v) {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0;
  }

  function validateField(field) {
    if (field === elName) {
      const v = elName.value.trim();
      if (v.length < 2) return setError(elName, errName, "Enter a valid product name (min 2 characters)."), false;
      clearError(elName, errName); return true;
    }
    if (field === elCategory) {
      const v = elCategory.value.trim();
      if (!v) return setError(elCategory, errCategory, "Select a category."), false;
      clearError(elCategory, errCategory); return true;
    }
    if (field === elPrice) {
      if (!isPositiveNumber(elPrice.value) || Number(elPrice.value) <= 0)
        return setError(elPrice, errPrice, "Price must be a number greater than 0."), false;
      clearError(elPrice, errPrice); return true;
    }
    if (field === elStock) {
      if (!isPositiveNumber(elStock.value))
        return setError(elStock, errStock, "Stock must be 0 or more."), false;
      clearError(elStock, errStock); return true;
    }
    return true;
  }

  // live validation
  [elName, elCategory, elPrice, elStock].forEach(el => {
    el.addEventListener("input", () => validateField(el));
    el.addEventListener("blur", () => validateField(el));
    el.addEventListener("change", () => validateField(el));
  });

  /* =========================
     SKU AUTO GEN
  ========================= */
  function makeSKU(name) {
    const base = name
      .toUpperCase()
      .replace(/[^A-Z0-9 ]/g, "")
      .trim()
      .split(/\s+/)
      .slice(0, 3)
      .map(w => w.slice(0, 3))
      .join("-");
    const rand = String(Math.floor(Math.random() * 9000) + 1000);
    return (base || "SKU") + "-" + rand;
  }

  /* =========================
     STOCK AUTO-REFRESH
     (Adds a new product button into Available Stock list)
  ========================= */
  function addProductToStockUI(product) {
    if (!stockList) return;

    const btn = document.createElement("button");
    btn.className = "pos-stock-item";
    btn.type = "button";
    btn.dataset.name = product.name;
    btn.dataset.price = String(product.price);

    btn.innerHTML = `
      <span>${escapeHtml(product.name)}</span>
      <small>TZS ${Number(product.price).toLocaleString()}</small>
    `;

    stockList.prepend(btn); // newest on top

    // ensure search keeps working (we rely on event delegation + reindex highlighting)
    if (stockSearch) {
      stockSearch.dispatchEvent(new Event("input"));
    }
  }

  /* =========================
     STOCK SEARCH (KEEP WORKING)
  ========================= */
  if (stockSearch && stockList) initStockSearch(stockSearch, stockList);

  function initStockSearch(input, list) {
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      const items = [...list.querySelectorAll(".pos-stock-item")];
      let visible = 0;

      items.forEach(item => {
        const name = (item.dataset.name || "").toLowerCase();
        const label = item.querySelector("span");
        const original = item.dataset.name || "";

        if (!q || name.includes(q)) {
          item.style.display = "flex";
          visible++;

          // highlight
          if (q && label) {
            const safe = escapeHtml(original);
            const regex = new RegExp(`(${escapeRegex(q)})`, "ig");
            label.innerHTML = safe.replace(regex, "<mark>$1</mark>");
          } else if (label) {
            label.textContent = original;
          }
        } else {
          item.style.display = "none";
        }
      });

      let empty = list.querySelector(".pos-stock-empty");
      if (!visible && q) {
        if (!empty) {
          empty = document.createElement("div");
          empty.className = "pos-stock-empty";
          empty.textContent = "No matching products found";
          list.appendChild(empty);
        }
      } else if (empty) {
        empty.remove();
      }
    });
  }

  /* =========================
     SAVE PRODUCT (FORM SUBMIT)
  ========================= */
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const ok =
      validateField(elName) &
      validateField(elCategory) &
      validateField(elPrice) &
      validateField(elStock);

    if (!ok) {
      showToast("error", "Please fix the highlighted fields.");
      return;
    }

    const name = elName.value.trim();
    const category = elCategory.value.trim();
    const price = Number(elPrice.value);
    const stock = Number(elStock.value);
    const sku = elSKU.value.trim() || makeSKU(name);
    const minStock = elMinStock.value ? Number(elMinStock.value) : "";
    const description = elDesc.value.trim();

    // ✅ Here is where you'll POST to backend later.
    // For now we update UI stock instantly:
    addProductToStockUI({ name, price });

    showToast("success", `Saved: ${name} (TZS ${price.toLocaleString()})`);

    // reset (but keep category if you want)
    form.reset();
  });

  clearBtn?.addEventListener("click", () => {
    form.reset();
    [elName, elCategory, elPrice, elStock].forEach(el => validateField(el));
    showToast("warn", "Form cleared.");
  });

  /* =========================
     CSV TEMPLATE DOWNLOAD
  ========================= */
  if (csvTemplate) {
    const tpl = [
      "name,category,price,stock,sku,minStock,description",
      "Oil Filter (OEM),Parts,15000,25,SKU-OIL-1001,5,High quality OEM oil filter",
      "Engine Oil 5L,Lubricants,45000,40,SKU-OIL-2002,8,5 Litres engine oil",
      "Brake Pads,Parts,65000,18,SKU-BRK-3003,4,Front brake pads set",
    ].join("\n");

    csvTemplate.addEventListener("click", (e) => {
      e.preventDefault();
      const blob = new Blob([tpl], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      csvTemplate.href = url;
      // browser will use download attr already
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  /* =========================
     CSV PARSE + PREVIEW
  ========================= */
  csvFile?.addEventListener("change", async () => {
    const file = csvFile.files?.[0];
    resetCsvState();

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      showToast("error", "Please choose a .csv file.");
      csvFile.value = "";
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseCSV(text);
      const normalized = normalizeCsvRows(parsed);

      csvParsed = validateCsvRows(normalized);

      renderCsvPreview(csvParsed, file);
      csvImport.disabled = csvParsed.valid.length === 0;

      showToast("success", "CSV loaded. Review preview, then import.");
    } catch (err) {
      showToast("error", "Failed to read CSV. Check the file format.");
      csvFile.value = "";
    }
  });

  csvClear?.addEventListener("click", () => {
    csvFile.value = "";
    resetCsvState();
    showToast("warn", "CSV cleared.");
  });

  csvImport?.addEventListener("click", () => {
    if (!csvParsed.valid.length) {
      showToast("warn", "No valid rows to import.");
      return;
    }

    // import valid rows → update stock UI
    csvParsed.valid.forEach(p => addProductToStockUI({ name: p.name, price: p.price }));

    // you can also store to localStorage or send to backend here
    showToast("success", `Imported ${csvParsed.valid.length} product(s) into stock.`);
    resetCsvState();
    csvFile.value = "";
  });

  function resetCsvState() {
    csvParsed = { rows: [], valid: [], invalid: [] };
    if (csvPreview) csvPreview.hidden = true;
    if (csvRowsEl) csvRowsEl.innerHTML = "";
    if (csvMeta) csvMeta.textContent = "";
    if (csvValidCount) csvValidCount.textContent = "0 valid";
    if (csvInvalidCount) csvInvalidCount.textContent = "0 issues";
    if (csvImport) csvImport.disabled = true;
  }

  function renderCsvPreview(state, file) {
    if (!csvPreview || !csvRowsEl) return;
    csvPreview.hidden = false;

    csvMeta.textContent = `${file.name} • ${state.rows.length} row(s) detected`;
    csvValidCount.textContent = `${state.valid.length} valid`;
    csvInvalidCount.textContent = `${state.invalid.length} issues`;

    csvRowsEl.innerHTML = "";

    state.rows.slice(0, 80).forEach((r, idx) => {
      const isOk = !r._error;
      const status = isOk ? `<span class="pos-row-ok">OK</span>` : `<span class="pos-row-bad">${escapeHtml(r._error)}</span>`;

      csvRowsEl.insertAdjacentHTML("beforeend", `
        <tr>
          <td>${idx + 1}</td>
          <td>${escapeHtml(r.name || "")}</td>
          <td>${escapeHtml(r.category || "")}</td>
          <td>${r.price != null ? Number(r.price).toLocaleString() : ""}</td>
          <td>${r.stock != null ? Number(r.stock).toLocaleString() : ""}</td>
          <td>${status}</td>
        </tr>
      `);
    });

    if (state.rows.length > 80) {
      csvRowsEl.insertAdjacentHTML("beforeend", `
        <tr>
          <td colspan="6" style="color:var(--muted);font-weight:850;">
            Showing first 80 rows only (performance). Import will include all valid rows.
          </td>
        </tr>
      `);
    }
  }

  /* =========================
     CSV UTILITIES
  ========================= */

  // CSV parser with basic quote support
  function parseCSV(text) {
    const rows = [];
    let row = [];
    let cur = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (ch === '"' && inQuotes && next === '"') {
        cur += '"'; i++;
        continue;
      }
      if (ch === '"') {
        inQuotes = !inQuotes;
        continue;
      }
      if (ch === "," && !inQuotes) {
        row.push(cur.trim());
        cur = "";
        continue;
      }
      if ((ch === "\n" || ch === "\r") && !inQuotes) {
        if (cur.length || row.length) row.push(cur.trim());
        if (row.length) rows.push(row);
        row = [];
        cur = "";
        // skip \r\n
        if (ch === "\r" && next === "\n") i++;
        continue;
      }
      cur += ch;
    }
    if (cur.length || row.length) {
      row.push(cur.trim());
      rows.push(row);
    }
    return rows.filter(r => r.some(cell => cell !== ""));
  }

  // Convert to objects based on header row
  function normalizeCsvRows(rows) {
    if (!rows.length) return [];
    const header = rows[0].map(h => (h || "").toLowerCase().trim());
    const data = rows.slice(1);

    return data.map((r) => {
      const obj = {};
      header.forEach((key, i) => obj[key] = (r[i] ?? "").trim());
      // map expected names
      return {
        name: obj.name || obj.product || obj.productname || "",
        category: obj.category || "",
        price: obj.price || "",
        stock: obj.stock || obj.qty || "",
        sku: obj.sku || "",
        minStock: obj.minstock || obj.reorder || "",
        description: obj.description || obj.desc || ""
      };
    });
  }

  function validateCsvRows(list) {
    const out = { rows: [], valid: [], invalid: [] };

    list.forEach((r) => {
      const row = { ...r, _error: "" };

      if (!row.name || row.name.trim().length < 2) row._error = "Missing/invalid name";
      else if (!row.category) row._error = "Missing category";
      else if (!Number.isFinite(Number(row.price)) || Number(row.price) <= 0) row._error = "Invalid price";
      else if (!Number.isFinite(Number(row.stock)) || Number(row.stock) < 0) row._error = "Invalid stock";

      // normalize numeric
      row.price = row.price !== "" ? Number(row.price) : null;
      row.stock = row.stock !== "" ? Number(row.stock) : null;
      row.minStock = row.minStock !== "" ? Number(row.minStock) : null;

      out.rows.push(row);

      if (row._error) out.invalid.push(row);
      else out.valid.push(row);
    });

    return out;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, s => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[s]));
  }

  function escapeRegex(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
}