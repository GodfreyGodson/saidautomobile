document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("posRegisterCustomerForm");
  if (!form) return;

  /* =========================
     ELEMENTS
  ========================= */
  const cName = document.getElementById("cName");
  const cPhone = document.getElementById("cPhone");
  const cEmail = document.getElementById("cEmail");
  const cType = document.getElementById("cType");
  const cAddress = document.getElementById("cAddress");

  const errName = document.getElementById("errCName");
  const errPhone = document.getElementById("errCPhone");
  const errEmail = document.getElementById("errCEmail");
  const errType = document.getElementById("errCType");

  const clearBtn = document.getElementById("posClearCustomer");

  /* =========================
     MOCK STORAGE (replace with API)
  ========================= */
  const customerDB = JSON.parse(localStorage.getItem("customers") || "[]");

  /* =========================
     HELPERS
  ========================= */
  const showError = (field, errorEl, msg) => {
    field.closest(".pos-field").classList.add("has-error");
    errorEl.textContent = msg;
    errorEl.hidden = false;
  };

  const clearError = (field, errorEl) => {
    field.closest(".pos-field").classList.remove("has-error");
    errorEl.hidden = true;
  };

  const normalizePhone = (phone) =>
    phone.replace(/\s+/g, "").replace(/^0/, "255");

  const isValidTZPhone = (phone) =>
    /^(2557\d{8})$/.test(normalizePhone(phone));

  /* =========================
     INLINE VALIDATION
  ========================= */
  cName.addEventListener("input", () =>
    cName.value.trim()
      ? clearError(cName, errName)
      : showError(cName, errName, "Customer name is required")
  );

  cPhone.addEventListener("input", () =>
    isValidTZPhone(cPhone.value)
      ? clearError(cPhone, errPhone)
      : showError(cPhone, errPhone, "Use valid TZ format e.g. 0744xxxxxx")
  );

  cType.addEventListener("change", () =>
    cType.value
      ? clearError(cType, errType)
      : showError(cType, errType, "Customer type is required")
  );

  cEmail.addEventListener("blur", () => {
    if (!cEmail.value) return clearError(cEmail, errEmail);
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cEmail.value);
    valid
      ? clearError(cEmail, errEmail)
      : showError(cEmail, errEmail, "Invalid email address");
  });

  /* =========================
     DUPLICATE DETECTION
  ========================= */
  const isDuplicateCustomer = () => {
    const phone = normalizePhone(cPhone.value);
    const email = cEmail.value.trim().toLowerCase();

    return customerDB.find(
      (c) =>
        c.phone === phone ||
        (email && c.email && c.email === email)
    );
  };

  /* =========================
     SUBMIT HANDLER
  ========================= */
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    let valid = true;

    if (!cName.value.trim()) {
      showError(cName, errName, "Customer name is required");
      valid = false;
    }

    if (!isValidTZPhone(cPhone.value)) {
      showError(cPhone, errPhone, "Invalid phone number");
      valid = false;
    }

    if (!cType.value) {
      showError(cType, errType, "Select customer type");
      valid = false;
    }

    if (!valid) return;

    /* DUPLICATE CHECK */
    const duplicate = isDuplicateCustomer();
    if (duplicate) {
      alert(
        `⚠️ Customer already exists:\n\n${duplicate.name}\n${duplicate.phone}`
      );
      return;
    }

    /* =========================
       SAVE CUSTOMER
    ========================= */
    const newCustomer = {
      id: `CUS-${Date.now()}`,
      name: cName.value.trim(),
      phone: normalizePhone(cPhone.value),
      email: cEmail.value.trim().toLowerCase(),
      type: cType.value,
      address: cAddress.value.trim(),
      discount: cType.value === "Partner" ? 10 : 0, // 🔥 DISCOUNT RULE
      createdAt: new Date().toISOString()
    };

    customerDB.push(newCustomer);
    localStorage.setItem("customers", JSON.stringify(customerDB));

    /* =========================
       PARTNER BADGE FEEDBACK
    ========================= */
    if (newCustomer.type === "Partner") {
      alert("⭐ Partner customer saved (10% discount applied)");
    } else {
      alert("✅ Customer saved successfully");
    }

    /* =========================
       LIVE SEARCH HANDOFF
    ========================= */
    // Example: focus search input after save
    const customerSearch = document.getElementById("customerSearch");
    if (customerSearch) {
      customerSearch.value = newCustomer.name;
      customerSearch.dispatchEvent(new Event("input"));
      customerSearch.focus();
    }

    form.reset();
  });

  /* =========================
     CLEAR FORM
  ========================= */
  clearBtn?.addEventListener("click", () => {
    form.reset();
    document
      .querySelectorAll(".has-error")
      .forEach((f) => f.classList.remove("has-error"));
    document
      .querySelectorAll(".pos-error")
      .forEach((e) => (e.hidden = true));
  });
});
