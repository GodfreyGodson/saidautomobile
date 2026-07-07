// auth-navigation.js
document.addEventListener("DOMContentLoaded", () => {
  const registerBtn = document.getElementById("registerBtn");

  if (registerBtn) {
    registerBtn.addEventListener("click", () => {
      // Redirect to register page
      window.location.href = "register.html";
    });
  }
});
