document.addEventListener("DOMContentLoaded", () => {

  /* =====================================================
     DATA SOURCE (MOCK)
  ===================================================== */
  const customers = [
    { id: "CUS-0001", name: "John Mwakasege", phone: "0744760112", email: "john@email.com", type: "Partner" },
    { id: "CUS-0002", name: "Amina Juma", phone: "0788123456", email: "", type: "Walk-in" },
    { id: "CUS-0003", name: "Kassim Motors", phone: "0712345678", email: "sales@kassim.co.tz", type: "Partner" }
  ];

  /* =====================================================
     CORE ELEMENTS
  ===================================================== */
  const tbody = document.getElementById("customersBody");
  const searchInput = document.getElementById("customerSearch");
  const emptyState = document.getElementById("customersEmpty");
  const backdrop = document.getElementById("modalBackdrop");

  /* =====================================================
     MODALS
  ===================================================== */
  const editModal = document.getElementById("editCustomerModal");
  const viewModal = document.getElementById("viewCustomerModal");
  const deleteModal = document.getElementById("deleteCustomerModal");

  /* ----- Edit ----- */
  const editIndex = document.getElementById("editIndex");
  const editName = document.getElementById("editName");
  const editPhone = document.getElementById("editPhone");
  const editEmail = document.getElementById("editEmail");
  const editType = document.getElementById("editType");
  const saveEditBtn = document.getElementById("saveEditCustomer");
  const duplicateError = document.getElementById("editDuplicateError");

  /* ----- View ----- */
  const viewName = document.getElementById("viewName");
  const viewPhone = document.getElementById("viewPhone");
  const viewEmail = document.getElementById("viewEmail");
  const viewType = document.getElementById("viewType");
  const editFromViewBtn = document.getElementById("editFromViewBtn");

  /* ----- Delete ----- */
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
     RENDER TABLE
  ===================================================== */
  function renderCustomers(list){
    tbody.innerHTML = "";

    if(list.length === 0){
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;

    list.forEach((c, i) => {
      tbody.insertAdjacentHTML("beforeend", `
        <tr>
          <td data-label="ID" class="customer-id">${c.id}</td>
          <td data-label="Name">${c.name}</td>
          <td data-label="Phone">${c.phone}</td>
          <td data-label="Email">${c.email || "-"}</td>
          <td data-label="Type">
            <span class="customer-type ${c.type.toLowerCase()}">${c.type}</span>
          </td>
          <td data-label="Actions">
            <div class="pos-row-actions">
              <button class="edit-btn" data-index="${i}" title="Edit">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button class="view-btn" data-index="${i}" title="View">
                <i class="fa-solid fa-eye"></i>
              </button>
              <button class="delete-btn" data-index="${i}" title="Delete">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `);
    });
  }

  renderCustomers(customers);

  /* =====================================================
     SEARCH (2+ LETTERS)
  ===================================================== */
  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim().toLowerCase();

    if(q.length < 2){
      renderCustomers(customers);
      return;
    }

    renderCustomers(
      customers.filter(c =>
        c.id.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.email && c.email.toLowerCase().includes(q))
      )
    );
  });

  /* =====================================================
     TABLE ACTIONS (EDIT | VIEW | DELETE)
  ===================================================== */
  tbody.addEventListener("click", (e) => {

    /* ---------- EDIT ---------- */
    const editBtn = e.target.closest(".edit-btn");
    if(editBtn){
      const i = Number(editBtn.dataset.index);
      const c = customers[i];

      editIndex.value = i;
      editName.value = c.name;
      editPhone.value = c.phone;
      editEmail.value = c.email;
      editType.value = c.type;

      duplicateError.hidden = true;
      editPhone.classList.remove("pos-duplicate");
      editEmail.classList.remove("pos-duplicate");

      openModal(editModal);
      return;
    }

    /* ---------- VIEW ---------- */
    const viewBtn = e.target.closest(".view-btn");
    if(viewBtn){
      const i = Number(viewBtn.dataset.index);
      const c = customers[i];

      viewName.textContent = `${c.name} (${c.id})`;
      viewPhone.textContent = c.phone;
      viewEmail.textContent = c.email || "Not provided";
      viewType.textContent = c.type;
      viewType.className = `customer-type ${c.type.toLowerCase()}`;

      openModal(viewModal);

      editFromViewBtn.onclick = () => {
        closeModal(viewModal);
        setTimeout(() => {
          document.querySelector(`.edit-btn[data-index="${i}"]`)?.click();
        }, 150);
      };
      return;
    }

    /* ---------- DELETE ---------- */
    const deleteBtn = e.target.closest(".delete-btn");
    if(deleteBtn){
      deleteIndex = Number(deleteBtn.dataset.index);
      const c = customers[deleteIndex];

      deleteName.textContent = c.name;
      deleteId.textContent = `Customer ID: ${c.id}`;

      openModal(deleteModal);
      return;
    }
  });

  /* =====================================================
     SAVE EDIT (DUPLICATE CHECK)
  ===================================================== */
  saveEditBtn.addEventListener("click", () => {
    const i = Number(editIndex.value);
    const phone = editPhone.value.trim();
    const email = editEmail.value.trim();

    const duplicate = customers.some((c, idx) =>
      idx !== i && (c.phone === phone || (email && c.email === email))
    );

    if(duplicate){
      duplicateError.hidden = false;
      editPhone.classList.add("pos-duplicate");
      editEmail.classList.add("pos-duplicate");
      return;
    }

    customers[i] = {
      ...customers[i],
      name: editName.value.trim(),
      phone,
      email,
      type: editType.value
    };

    closeModal(editModal);
    renderCustomers(customers);
  });

  /* =====================================================
     CONFIRM DELETE
  ===================================================== */
  confirmDeleteBtn.addEventListener("click", () => {
    if(deleteIndex === null) return;

    customers.splice(deleteIndex, 1);
    deleteIndex = null;

    closeModal(deleteModal);
    renderCustomers(customers);
  });

  /* =====================================================
     GLOBAL CLOSE HANDLERS
  ===================================================== */
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => {
      closeModal(editModal);
      closeModal(viewModal);
      closeModal(deleteModal);
    });
  });

  backdrop.addEventListener("click", () => {
    closeModal(editModal);
    closeModal(viewModal);
    closeModal(deleteModal);
  });

  document.addEventListener("keydown", e => {
    if(e.key === "Escape"){
      closeModal(editModal);
      closeModal(viewModal);
      closeModal(deleteModal);
    }
  });

});
