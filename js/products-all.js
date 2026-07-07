document.addEventListener("DOMContentLoaded", () => {
  /* =====================================================
     MOCK DATA (add stable IDs)
  ===================================================== */
  const uid = () => "PRD-" + Math.random().toString(16).slice(2, 10).toUpperCase();

  let products = [
    {
      id: uid(),
      name: "Oil Filter – Toyota Hilux",
      buy: 32000, sell: 45000,
      category: "Parts",
      stock: 12,
      sku: "SKU-001",
      minStock: 5,
      desc: "Compatible with Hilux 2016–2022"
    },
    {
      id: uid(),
      name: "Engine Oil 20W-50 (4L)",
      buy: 58000, sell: 75000,
      category: "Lubricants",
      stock: 30,
      sku: "LUBE-204",
      minStock: 10,
      desc: "High performance oil for heavy duty engines."
    },
    {
      id: uid(),
      name: "Car Phone Holder",
      buy: 6000, sell: 12000,
      category: "Accessories",
      stock: 45,
      sku: "",
      minStock: 8,
      desc: "Universal phone holder, dashboard mount."
    }
  ];

  /* =====================================================
     ELEMENTS
  ===================================================== */
  const tbody = document.getElementById("productsBody");
  const cardsWrap = document.getElementById("productsCards");
  const emptyState = document.getElementById("productsEmpty");
  const searchInput = document.getElementById("productSearch");
  const countEl = document.getElementById("productsCount");

  const prevPageBtn = document.getElementById("prevPage");
  const nextPageBtn = document.getElementById("nextPage");
  const pageInfo = document.getElementById("pageInfo");

  // Modals/backdrop
  const backdrop = document.getElementById("modalBackdrop");

  const productFormModal = document.getElementById("productFormModal");
  const viewProductModal = document.getElementById("viewProductModal");
  const deleteProductModal = document.getElementById("deleteProductModal");
  const bulkDeleteModal = document.getElementById("bulkDeleteModal");

  // Bulk UI
  const bulkBar = document.getElementById("bulkBar");
  const bulkCountEl = document.getElementById("bulkSelectedCount");
  const selectAll = document.getElementById("selectAllProducts");
  const bulkDeleteBtn = document.getElementById("bulkDeleteBtn");
  const bulkDeleteMessage = document.getElementById("bulkDeleteMessage");
  const confirmBulkDelete = document.getElementById("confirmBulkDelete");

  // Single delete confirm
  const confirmDeleteProduct = document.getElementById("confirmDeleteProduct");
  const dpName = document.getElementById("dpName");
  const dpSKU = document.getElementById("dpSKU");

  // View fields
  const vpName = document.getElementById("vpName");
  const vpCategory = document.getElementById("vpCategory");
  const vpSKU = document.getElementById("vpSKU");
  const vpBuy = document.getElementById("vpBuy");
  const vpSell = document.getElementById("vpSell");
  const vpStock = document.getElementById("vpStock");
  const vpMinStock = document.getElementById("vpMinStock");
  const vpDesc = document.getElementById("vpDesc");
  const editFromViewBtn = document.getElementById("editFromViewBtn");

  // Form fields (add/edit modal)
  const pfIndex = document.getElementById("pfIndex");
  const pfName = document.getElementById("pfName");
  const pfBuy = document.getElementById("pfBuy");
  const pfSell = document.getElementById("pfSell");
  const pfCategory = document.getElementById("pfCategory");
  const pfStock = document.getElementById("pfStock");
  const pfSKU = document.getElementById("pfSKU");
  const pfMinStock = document.getElementById("pfMinStock");
  const pfDesc = document.getElementById("pfDesc");

  const productFormTitle = document.getElementById("productFormTitle");
  const pfSave = document.getElementById("pfSave");
  const pfClear = document.getElementById("pfClear");

  const errPfName = document.getElementById("errPfName");
  const errPfBuy = document.getElementById("errPfBuy");
  const errPfSell = document.getElementById("errPfSell");
  const errPfCategory = document.getElementById("errPfCategory");
  const errPfStock = document.getElementById("errPfStock");
  const pfDuplicateError = document.getElementById("pfDuplicateError");

  const openAddBtn = document.getElementById("openAddProduct");

  /* =====================================================
     STATE
  ===================================================== */
  const PAGE_SIZE = 7;
  let currentPage = 1;
  let filtered = [...products];

  // Bulk uses product IDs (stable)
  let selectedIds = new Set();

  // Single delete uses product ID (stable)
  let deleteId = null;

  // Keeps which item was opened in View (so Edit from View works)
  let viewedId = null;

  /* =====================================================
     HELPERS
  ===================================================== */
  const money = (n) => {
    const x = Number(n || 0);
    return x.toLocaleString("en-TZ") + " TZS";
  };

  function safeSKU(sku, name){
    if (sku && sku.trim()) return sku.trim();
    const base = (name || "ITEM").toUpperCase().replace(/[^A-Z0-9]+/g, "-").slice(0, 10);
    const rnd = Math.floor(100 + Math.random() * 900);
    return `${base}-${rnd}`;
  }

  function openModal(m){
    if(!m) return;
    m.setAttribute("aria-hidden","false");
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(m){
    if(!m) return;
    m.setAttribute("aria-hidden","true");

    // hide backdrop only if ALL are closed
    const anyOpen = [productFormModal, viewProductModal, deleteProductModal, bulkDeleteModal]
      .filter(Boolean)
      .some(modal => modal.getAttribute("aria-hidden") === "false");

    if(!anyOpen){
      backdrop.hidden = true;
      document.body.style.overflow = "";
    }
  }

  function closeAllModals(){
    closeModal(productFormModal);
    closeModal(viewProductModal);
    closeModal(deleteProductModal);
    closeModal(bulkDeleteModal);
  }

  function showErr(el, msg){
    if(!el) return;
    el.textContent = msg;
    el.hidden = false;
  }

  function clearErrs(){
    [errPfName, errPfBuy, errPfSell, errPfCategory, errPfStock].forEach(el => {
      if(!el) return;
      el.hidden = true;
      el.textContent = "";
    });
    if(pfDuplicateError) pfDuplicateError.hidden = true;
  }

  function getById(id){
    return products.find(p => p.id === id) || null;
  }

  function pageCount(){
    return Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  }

  function pageSlice(){
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }

  function syncPagination(){
    const total = pageCount();
    if(currentPage > total) currentPage = total;

    pageInfo.textContent = `Page ${currentPage} of ${total}`;
    prevPageBtn.disabled = currentPage <= 1;
    nextPageBtn.disabled = currentPage >= total;
  }

  function syncBulkUI(){
    if(!bulkCountEl || !bulkBar) return;
    bulkCountEl.textContent = String(selectedIds.size);
    bulkBar.hidden = selectedIds.size === 0;

    // update select-all based on visible page
    if(selectAll){
      const visibleIds = pageSlice().map(p => p.id);
      const allChecked = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
      selectAll.checked = allChecked;
      selectAll.indeterminate = !allChecked && visibleIds.some(id => selectedIds.has(id));
    }
  }

  /* =====================================================
     RENDER (TABLE + CARDS) – keep your design, add checkbox only
  ===================================================== */
  function render(){
    const list = pageSlice();

    countEl.textContent = String(filtered.length);
    emptyState.hidden = filtered.length !== 0;

    tbody.innerHTML = "";
    cardsWrap.innerHTML = "";

    // keep selection across paging/search (DON’T clear selectedIds)
    // but ensure UI reflects it
    list.forEach((p, i) => {
      const rowNo = (currentPage - 1) * PAGE_SIZE + i + 1;
      const checked = selectedIds.has(p.id) ? "checked" : "";

      // TABLE ROW (checkbox + keep existing actions)
      tbody.insertAdjacentHTML("beforeend", `
        <tr>
          <td class="chk-col">
            <input type="checkbox" class="product-check" data-id="${p.id}" ${checked}>
          </td>

          <td>${rowNo}</td>

          <td>
            <div style="font-weight:950">${p.name}</div>
            <div style="font-size:.78rem;font-weight:850;color:var(--muted)">
              ${p.desc ? (p.desc.length > 70 ? p.desc.slice(0, 70) + "…" : p.desc) : "No description"}
            </div>
          </td>

          <td>${p.category}</td>
          <td>${p.sku || "-"}</td>
          <td class="num">${money(p.buy)}</td>
          <td class="num">${money(p.sell)}</td>
          <td class="num">${p.stock}</td>

          <td>
            <div class="pos-row-actions">
              <button class="icon-action view-btn" data-id="${p.id}" title="View">
                <i class="fa-solid fa-eye"></i>
              </button>
              <button class="icon-action edit-btn" data-id="${p.id}" title="Edit">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button class="icon-action danger delete-btn" data-id="${p.id}" title="Delete">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `);

      // MOBILE CARD (checkbox + keep existing actions)
      cardsWrap.insertAdjacentHTML("beforeend", `
        <article class="product-card" style="position:relative;">
          <input type="checkbox" class="product-check" data-id="${p.id}" ${checked}
                 style="position:absolute;top:12px;right:12px;">

          <div class="product-name">${p.name}</div>

          <div class="product-kpis">
            <div class="kpi">
              <div class="k">Stock</div>
              <div class="v">${p.stock}</div>
            </div>
            <div class="kpi">
              <div class="k">Sell</div>
              <div class="v">${money(p.sell)}</div>
            </div>
          </div>

          <div class="product-card-actions">
            <button class="btn-action view-btn" data-id="${p.id}" aria-label="View">
              <i class="fa-solid fa-eye"></i>
            </button>
            <button class="btn-action edit-btn" data-id="${p.id}" aria-label="Edit">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="btn-action danger delete-btn" data-id="${p.id}" aria-label="Delete">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </article>
      `);
    });

    syncPagination();
    syncBulkUI();
  }

  /* =====================================================
     SEARCH (keep logic, but do not break IDs)
  ===================================================== */
  function applySearch(){
    const q = (searchInput.value || "").toLowerCase().trim();

    filtered = q.length < 2
      ? [...products]
      : products.filter(p =>
          (p.name || "").toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q)
        );

    currentPage = 1;
    render();
  }

  searchInput.addEventListener("input", applySearch);

  /* =====================================================
     PAGINATION
  ===================================================== */
  prevPageBtn.addEventListener("click", () => {
    currentPage = Math.max(1, currentPage - 1);
    render();
  });

  nextPageBtn.addEventListener("click", () => {
    currentPage = Math.min(pageCount(), currentPage + 1);
    render();
  });

  /* =====================================================
     OPEN ADD / EDIT FORM
  ===================================================== */
  function resetForm(){
    pfIndex.value = "-1";
    pfName.value = "";
    pfBuy.value = "";
    pfSell.value = "";
    pfCategory.value = "";
    pfStock.value = "";
    pfSKU.value = "";
    pfMinStock.value = "";
    pfDesc.value = "";
    clearErrs();
  }

  function validateForm(){
    clearErrs();
    let ok = true;

    const name = pfName.value.trim();
    const buy = Number(pfBuy.value);
    const sell = Number(pfSell.value);
    const category = pfCategory.value.trim();
    const stock = Number(pfStock.value);

    if(!name){ showErr(errPfName, "Product name is required."); ok = false; }
    if(!Number.isFinite(buy) || buy <= 0){ showErr(errPfBuy, "Buying price must be greater than 0."); ok = false; }
    if(!Number.isFinite(sell) || sell <= 0){ showErr(errPfSell, "Selling price must be greater than 0."); ok = false; }
    if(Number.isFinite(buy) && Number.isFinite(sell) && sell < buy){
      showErr(errPfSell, "Selling price should be ≥ buying price.");
      ok = false;
    }
    if(!category){ showErr(errPfCategory, "Select a category."); ok = false; }
    if(!Number.isFinite(stock) || stock < 0){ showErr(errPfStock, "Stock must be 0 or more."); ok = false; }

    // duplicate SKU check
    const idx = Number(pfIndex.value);
    const skuInput = (pfSKU.value || "").trim().toLowerCase();
    if(skuInput){
      const dupe = products.some((p, i) => i !== idx && (p.sku || "").trim().toLowerCase() === skuInput);
      if(dupe){
        if(pfDuplicateError) pfDuplicateError.hidden = false;
        ok = false;
      }
    }

    return ok;
  }

  function openAdd(){
    resetForm();
    if(productFormTitle){
      productFormTitle.innerHTML = `<i class="fa-solid fa-circle-plus"></i> Add Product`;
    }
    openModal(productFormModal);
    setTimeout(() => pfName.focus(), 50);
  }

  function openEditById(id){
    const p = getById(id);
    if(!p) return;

    resetForm();
    // store index for validation check only
    const idx = products.findIndex(x => x.id === id);
    pfIndex.value = String(idx);

    pfName.value = p.name || "";
    pfBuy.value = p.buy ?? "";
    pfSell.value = p.sell ?? "";
    pfCategory.value = p.category || "";
    pfStock.value = p.stock ?? "";
    pfSKU.value = p.sku || "";
    pfMinStock.value = (p.minStock ?? "") === null ? "" : (p.minStock ?? "");
    pfDesc.value = p.desc || "";

    if(productFormTitle){
      productFormTitle.innerHTML = `<i class="fa-solid fa-user-pen"></i> Edit Product`;
    }
    openModal(productFormModal);
    setTimeout(() => pfName.focus(), 50);
  }

  openAddBtn?.addEventListener("click", openAdd);

  pfClear?.addEventListener("click", () => {
    resetForm();
    setTimeout(() => pfName.focus(), 50);
  });

  pfSave?.addEventListener("click", () => {
    if(!validateForm()) return;

    const idx = Number(pfIndex.value);

    const payload = {
      name: pfName.value.trim(),
      buy: Number(pfBuy.value),
      sell: Number(pfSell.value),
      category: pfCategory.value.trim(),
      stock: Number(pfStock.value),
      sku: safeSKU(pfSKU.value, pfName.value),
      minStock: pfMinStock.value !== "" ? Number(pfMinStock.value) : null,
      desc: pfDesc.value.trim()
    };

    if(idx >= 0 && products[idx]){
      products[idx] = { ...products[idx], ...payload };
    }else{
      products.unshift({ id: uid(), ...payload });
    }

    applySearch();
    closeModal(productFormModal);
  });

  /* =====================================================
     VIEW MODAL
  ===================================================== */
  function openViewById(id){
    const p = getById(id);
    if(!p) return;

    viewedId = id;

    vpName.textContent = p.name;
    vpCategory.textContent = p.category;
    vpSKU.textContent = p.sku ? `SKU: ${p.sku}` : "SKU: Auto";
    vpBuy.textContent = money(p.buy);
    vpSell.textContent = money(p.sell);
    vpStock.textContent = String(p.stock);
    vpMinStock.textContent = p.minStock ?? "-";
    vpDesc.textContent = p.desc ? p.desc : "No description provided.";

    openModal(viewProductModal);
  }

  editFromViewBtn?.addEventListener("click", () => {
    if(!viewedId) return;
    closeModal(viewProductModal);
    setTimeout(() => openEditById(viewedId), 120);
  });

  /* =====================================================
     SINGLE DELETE MODAL
  ===================================================== */
  function openDeleteById(id){
    const p = getById(id);
    if(!p) return;

    deleteId = id;

    if(dpName) dpName.textContent = p.name;
    if(dpSKU) dpSKU.textContent = p.sku ? `SKU: ${p.sku}` : "SKU: Auto";

    openModal(deleteProductModal);
  }

  confirmDeleteProduct?.addEventListener("click", () => {
    if(!deleteId) return;

    // remove from products
    products = products.filter(p => p.id !== deleteId);

    // also remove from selectedIds (bulk)
    selectedIds.delete(deleteId);

    deleteId = null;
    applySearch();
    closeModal(deleteProductModal);
  });

  /* =====================================================
     BULK SELECT
     - selects visible items when selectAll is toggled
     - each checkbox uses data-id
  ===================================================== */
  document.addEventListener("change", (e) => {
    const cb = e.target;

    if(cb.classList && cb.classList.contains("product-check")){
      const id = cb.dataset.id;
      if(!id) return;

      cb.checked ? selectedIds.add(id) : selectedIds.delete(id);
      syncBulkUI();
      return;
    }

    if(selectAll && cb === selectAll){
      const visibleIds = pageSlice().map(p => p.id);

      if(selectAll.checked){
        visibleIds.forEach(id => selectedIds.add(id));
      }else{
        visibleIds.forEach(id => selectedIds.delete(id));
      }

      render(); // re-render updates both table & cards checkboxes
    }
  });

  /* =====================================================
     BULK DELETE
  ===================================================== */
  bulkDeleteBtn?.addEventListener("click", () => {
    if(selectedIds.size === 0) return;

    if(bulkDeleteMessage){
      bulkDeleteMessage.textContent =
        `You are about to delete ${selectedIds.size} selected products.`;
    }
    openModal(bulkDeleteModal);
  });

  confirmBulkDelete?.addEventListener("click", () => {
    if(selectedIds.size === 0) return;

    products = products.filter(p => !selectedIds.has(p.id));
    selectedIds.clear();

    applySearch();
    closeModal(bulkDeleteModal);
  });

  /* =====================================================
     ACTIONS: VIEW / EDIT / DELETE (delegated)
  ===================================================== */
  function handleActionClick(target){
    const viewBtn = target.closest(".view-btn");
    if(viewBtn){
      openViewById(viewBtn.dataset.id);
      return;
    }

    const editBtn = target.closest(".edit-btn");
    if(editBtn){
      openEditById(editBtn.dataset.id);
      return;
    }

    const delBtn = target.closest(".delete-btn");
    if(delBtn){
      openDeleteById(delBtn.dataset.id);
      return;
    }
  }

  tbody.addEventListener("click", (e) => handleActionClick(e.target));
  cardsWrap.addEventListener("click", (e) => handleActionClick(e.target));

  /* =====================================================
     CLOSE MODALS
  ===================================================== */
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => closeAllModals());
  });

  backdrop?.addEventListener("click", () => closeAllModals());

  document.addEventListener("keydown", (e) => {
    if(e.key === "Escape") closeAllModals();
  });

  /* =====================================================
     INIT
  ===================================================== */
  filtered = [...products];
  render();
});
