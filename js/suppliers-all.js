document.addEventListener("DOMContentLoaded", () => {

  /* =====================================================
     DATA SOURCE (MOCK SUPPLIERS)
  ===================================================== */
  const suppliers = [
    {
      id: "SUP-0001",
      name: "Kassim Motors Ltd",
      phone: "0712345678",
      email: "sales@kassim.co.tz",
      category: "Spare Parts"
    },
    {
      id: "SUP-0002",
      name: "TotalEnergies Tanzania",
      phone: "0755889900",
      email: "info@total.co.tz",
      category: "Lubricants"
    },
    {
      id: "SUP-0003",
      name: "AutoZone Supplies",
      phone: "0788112233",
      email: "",
      category: "General Supplier"
    }
  ];

  /* =====================================================
     CORE ELEMENTS
  ===================================================== */
  const tbody = document.getElementById("customersBody");
  const searchInput = document.getElementById("customerSearch");
  const emptyState = document.getElementById("customersEmpty");
  const backdrop = document.getElementById("modalBackdrop");

  /* =====================================================
     MODALS (REUSED STRUCTURE)
  ===================================================== */
  const editModal = document.getElementById("editCustomerModal");
  const viewModal = document.getElementById("viewCustomerModal");
  const deleteModal = document.getElementById("deleteCustomerModal");

  const editIndex = document.getElementById("editIndex");
  const editName = document.getElementById("editName");
  const editPhone = document.getElementById("editPhone");
  const editEmail = document.getElementById("editEmail");
  const editType = document.getElementById("editType"); // reuse as category
  const saveEditBtn = document.getElementById("saveEditCustomer");

  const viewName = document.getElementById("viewName");
  const viewPhone = document.getElementById("viewPhone");
  const viewEmail = document.getElementById("viewEmail");
  const viewType = document.getElementById("viewType");

  const deleteName = document.getElementById("deleteCustomerName");
  const deleteId = document.getElementById("deleteCustomerId");
  const confirmDeleteBtn = document.getElementById("confirmDeleteCustomer");

  let deleteIndex = null;

  /* =====================================================
     MODAL HELPERS
  ===================================================== */
  function openModal(modal){
    modal.setAttribute("aria-hidden", "false");
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(modal){
    modal.setAttribute("aria-hidden", "true");
    backdrop.hidden = true;
    document.body.style.overflow = "";
  }

  /* =====================================================
     RENDER SUPPLIERS
  ===================================================== */
  function renderSuppliers(list){
    tbody.innerHTML = "";

    if(list.length === 0){
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;

    list.forEach((s, i) => {
      tbody.insertAdjacentHTML("beforeend", `
        <tr>
          <td data-label="ID">${s.id}</td>
          <td data-label="Supplier">${s.name}</td>
          <td data-label="Phone">${s.phone}</td>
          <td data-label="Email">${s.email || "-"}</td>
          <td data-label="Category">${s.category}</td>
          <td data-label="Actions">
            <div class="pos-row-actions">
              <button class="edit-btn" data-index="${i}">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button class="view-btn" data-index="${i}">
                <i class="fa-solid fa-eye"></i>
              </button>
              <button class="delete-btn" data-index="${i}">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `);
    });
  }

  renderSuppliers(suppliers);

  /* =====================================================
     SEARCH
  ===================================================== */
  searchInput.addEventListener("input", () => {
    const q = searchInput.value.toLowerCase().trim();

    if(q.length < 2){
      renderSuppliers(suppliers);
      return;
    }

    renderSuppliers(
      suppliers.filter(s =>
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.phone.includes(q) ||
        (s.email && s.email.toLowerCase().includes(q))
      )
    );
  });

  /* =====================================================
     TABLE ACTIONS
  ===================================================== */
  tbody.addEventListener("click", e => {

    const editBtn = e.target.closest(".edit-btn");
    const viewBtn = e.target.closest(".view-btn");
    const deleteBtn = e.target.closest(".delete-btn");

    if(editBtn){
      const i = editBtn.dataset.index;
      const s = suppliers[i];

      editIndex.value = i;
      editName.value = s.name;
      editPhone.value = s.phone;
      editEmail.value = s.email;
      editType.value = s.category;

      openModal(editModal);
      return;
    }

    if(viewBtn){
      const s = suppliers[viewBtn.dataset.index];

      viewName.textContent = `${s.name} (${s.id})`;
      viewPhone.textContent = s.phone;
      viewEmail.textContent = s.email || "Not provided";
      viewType.textContent = s.category;

      openModal(viewModal);
      return;
    }

    if(deleteBtn){
      deleteIndex = deleteBtn.dataset.index;
      const s = suppliers[deleteIndex];

      deleteName.textContent = s.name;
      deleteId.textContent = `Supplier ID: ${s.id}`;

      openModal(deleteModal);
    }
  });

  /* =====================================================
     CONFIRM DELETE
  ===================================================== */
  confirmDeleteBtn.addEventListener("click", () => {
    suppliers.splice(deleteIndex, 1);
    closeModal(deleteModal);
    renderSuppliers(suppliers);
  });

  /* =====================================================
     CLOSE HANDLERS
  ===================================================== */
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => {
      closeModal(editModal);
      closeModal(viewModal);
      closeModal(deleteModal);
    });
  });

});
