// auth-navigation.js
document.addEventListener("DOMContentLoaded", () => {
  const registerBtn = document.getElementById("registerBtn");
  const loader = document.getElementById("pageLoader");

  if (!registerBtn) {
    console.warn("Register button not found");
    return;
  }

  if (!loader) {
    console.warn("Page loader not found");
    return;
  }

  registerBtn.addEventListener("click", () => {
    // Debug (remove later)
    console.log("Register clicked");

    // Show loader
    loader.classList.add("active");

    // Fade page
    document.body.classList.add("page-exit");

    // Redirect
    setTimeout(() => {
      window.location.href = "register.html";
    }, 3000);
  });
});
