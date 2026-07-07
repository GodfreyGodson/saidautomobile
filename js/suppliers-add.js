document.addEventListener("DOMContentLoaded", () => {

  const form = document.getElementById("posRegisterSupplierForm");

  const sName = document.getElementById("sName");
  const sPhone = document.getElementById("sPhone");
  const sEmail = document.getElementById("sEmail");
  const sCategory = document.getElementById("sCategory");
  const sPaymentType = document.getElementById("sPaymentType");
  const sCreditLimit = document.getElementById("sCreditLimit");
  const sPaymentTerms = document.getElementById("sPaymentTerms");

  const err = id => document.getElementById(id);

  /* =========================
     PAYMENT TYPE TOGGLE
  ========================= */
  sPaymentType.addEventListener("change", () => {
    const isCredit = sPaymentType.value === "Credit";

    sCreditLimit.disabled = !isCredit;
    sPaymentTerms.disabled = !isCredit;

    if (!isCredit) {
      sCreditLimit.value = "";
      sPaymentTerms.value = "";
    }
  });

  /* =========================
     HELPERS
  ========================= */
  function showError(input, errorEl, message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    input.classList.add("pos-duplicate");
  }

  function clearError(input, errorEl) {
    errorEl.hidden = true;
    input.classList.remove("pos-duplicate");
  }

  function validPhoneTZ(phone) {
    return /^(0|255)\d{9}$/.test(phone.replace(/\s/g, ""));
  }

  /* =========================
     SUBMIT VALIDATION
  ========================= */
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    let valid = true;

    // Name
    if (!sName.value.trim()) {
      showError(sName, err("errSName"), "Supplier name is required");
      valid = false;
    } else {
      clearError(sName, err("errSName"));
    }

    // Phone
    if (!validPhoneTZ(sPhone.value)) {
      showError(sPhone, err("errSPhone"), "Enter a valid Tanzania phone number");
      valid = false;
    } else {
      clearError(sPhone, err("errSPhone"));
    }

    // Email (optional)
    if (sEmail.value && !sEmail.checkValidity()) {
      showError(sEmail, err("errSEmail"), "Invalid email format");
      valid = false;
    } else {
      clearError(sEmail, err("errSEmail"));
    }

    // Category
    if (!sCategory.value) {
      showError(sCategory, err("errSCategory"), "Select supplier category");
      valid = false;
    } else {
      clearError(sCategory, err("errSCategory"));
    }

    // Payment type
    if (!sPaymentType.value) {
      showError(sPaymentType, err("errSPaymentType"), "Select payment type");
      valid = false;
    } else {
      clearError(sPaymentType, err("errSPaymentType"));
    }

    // Credit rules
    if (sPaymentType.value === "Credit") {
      if (!sCreditLimit.value || Number(sCreditLimit.value) <= 0) {
        showError(sCreditLimit, err("errSPaymentType"), "Credit limit required");
        valid = false;
      }

      if (!sPaymentTerms.value) {
        showError(sPaymentTerms, err("errSPaymentType"), "Select payment terms");
        valid = false;
      }
    }

    if (!valid) return;

    /* =========================
       SAVE SUPPLIER (MOCK)
    ========================= */
    const supplier = {
      id: `SUP-${Date.now().toString().slice(-4)}`,
      name: sName.value.trim(),
      phone: sPhone.value.trim(),
      email: sEmail.value.trim(),
      category: sCategory.value,
      paymentType: sPaymentType.value,
      creditLimit: sCreditLimit.value,
      paymentTerms: sPaymentTerms.value
    };

    console.log("Supplier saved:", supplier);

    showSuccessAndRedirect(supplier.id);
  });

  /* =========================
     SUCCESS → CREATE PO
  ========================= */
  function showSuccessAndRedirect(supplierId) {
    const toast = document.createElement("div");
    toast.className = "pos-message success";
    toast.innerHTML = `
      <i class="fa-solid fa-circle-check"></i>
      Supplier saved successfully
      <button class="btn ghost" id="createPOBtn">
        Create Purchase Order
      </button>
    `;
    document.body.appendChild(toast);

    document.getElementById("createPOBtn").onclick = () => {
      window.location.href = `purchase.html?supplier=${supplierId}`;
    };

    setTimeout(() => toast.remove(), 5000);
  }

});

/* =========================
   CLEAR FORM (FIX)
========================= */
const clearBtn = document.getElementById("posClearSupplier");

clearBtn.addEventListener("click", () => {

  // Reset form fields
  form.reset();

  // Disable credit fields again
  sCreditLimit.disabled = true;
  sPaymentTerms.disabled = true;

  // Remove validation highlights
  document
    .querySelectorAll(".pos-duplicate")
    .forEach(el => el.classList.remove("pos-duplicate"));

  // Hide all error messages
  document
    .querySelectorAll(".pos-error")
    .forEach(err => err.hidden = true);

  // Optional: UX feedback
  const toast = document.createElement("div");
  toast.className = "pos-message info";
  toast.innerHTML = `
    <i class="fa-solid fa-circle-info"></i>
    Form cleared
  `;
  document.body.appendChild(toast);

  setTimeout(() => toast.remove(), 2000);
});
