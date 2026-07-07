/* =========================
   ADD PRODUCT FORM LOGIC
========================= */
(() => {
  const form = document.getElementById("posProductForm");
  const csvBtn = document.getElementById("csvBtn");
  const csvInput = document.getElementById("posCsvUpload");

  if (!form) return;

  form.addEventListener("submit", e => {
    e.preventDefault();
    showMessage("success", "Product added successfully.");
    form.reset();
  });

  csvBtn?.addEventListener("click", () => {
    csvInput.click();
  });

  csvInput?.addEventListener("change", () => {
    if (csvInput.files.length) {
      showMessage(
        "success",
        `CSV file "${csvInput.files[0].name}" selected for upload`
      );
    }
  });
})();
