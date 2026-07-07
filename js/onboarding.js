document.addEventListener("DOMContentLoaded", () => {
  const toggleBtn = document.getElementById("aboutToggle");
  const aboutContent = document.getElementById("aboutContent");

  if (!toggleBtn || !aboutContent) return;

  toggleBtn.addEventListener("click", () => {
    const isHidden = aboutContent.hasAttribute("hidden");

    if (isHidden) {
      aboutContent.removeAttribute("hidden");
      toggleBtn.setAttribute("aria-expanded", "true");
      toggleBtn.innerHTML = `
        <i class="fa-solid fa-chevron-up"></i>
        <span>Hide About AutoPOS</span>
      `;
    } else {
      aboutContent.setAttribute("hidden", "");
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.innerHTML = `
        <i class="fa-solid fa-circle-info"></i>
        <span>About AutoPOS</span>
      `;
    }
  });
});

