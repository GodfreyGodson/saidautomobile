/* ==================================================
   STOCK LEVELS – Naleng AutoPOS (FULL)
   With View | Edit | Delete | Low-Stock Warning
================================================== */

/* ===== MOCK DATA (8 ITEMS) ===== */
let stockData = [
  {
    name: "Oil Filter – Toyota Hilux",
    category: "Parts",
    sku: "SKU-001",
    stock: 12,
    minStock: 5
  },
  {
    name: "Engine Oil 20W-50 (4L)",
    category: "Lubricants",
    sku: "LUBE-204",
    stock: 4,
    minStock: 10
  },
  {
    name: "Car Phone Holder",
    category: "Accessories",
    sku: "ACC-778",
    stock: 0,
    minStock: 8
  },
  {
    name: "Brake Pads – Toyota Corolla",
    category: "Parts",
    sku: "BRK-112",
    stock: 18,
    minStock: 6
  },
  {
    name: "Air Filter – Nissan Navara",
    category: "Parts",
    sku: "AIR-334",
    stock: 7,
    minStock: 5
  },
  {
    name: "Coolant 5L – Total",
    category: "Lubricants",
    sku: "CLT-555",
    stock: 3,
    minStock: 6
  },
  {
    name: "Wiper Blades – Universal",
    category: "Accessories",
    sku: "WIP-890",
    stock: 25,
    minStock: 10
  },
  {
    name: "Gear Oil 80W-90 (1L)",
    category: "Lubricants",
    sku: "GR-901",
    stock: 9,
    minStock: 5
  }
];

let currentIndex = null;

/* ===== ELEMENTS ===== */
const stockRows = document.getElementById("stockRows");
const search = document.getElementById("stockSearch");
const backdrop = document.getElementById("modalBackdrop");

/* Modals */
const viewModal = document.getElementById("viewStockModal");
const editModal = document.getElementById("editStockModal");
const deleteModal = document.getElementById("deleteStockModal");
const lowStockModal = document.getElementById("lowStockModal");
const lowStockList = document.getElementById("lowStockList");

/* ===== MODAL HELPERS ===== */
function openModal(modal) {
  backdrop.hidden = false;
  modal.setAttribute("aria-hidden", "false");
}

function closeModals() {
  backdrop.hidden = true;
  [
    viewModal,
    editModal,
    deleteModal,
    lowStockModal
  ].forEach(m => m && m.setAttribute("aria-hidden", "true"));
}

/* Close buttons */
document.querySelectorAll("[data-close]").forEach(btn =>
  btn.addEventListener("click", closeModals)
);

/* Backdrop click */
backdrop.addEventListener("click", closeModals);

/* ===== STATUS LOGIC ===== */
function statusOf(item) {
  if (item.stock === 0) return ["Out of Stock", "stock-out"];
  if (item.stock <= item.minStock) return ["Low Stock", "stock-low"];
  return ["In Stock", "stock-ok"];
}

/* ===== RENDER TABLE ===== */
function renderTable(data) {
  stockRows.innerHTML = "";

  data.forEach((item, i) => {
    const [label, cls] = statusOf(item);

    stockRows.innerHTML += `
      <tr>
        <td data-label="#">${i + 1}</td>
        <td data-label="Product"><b>${item.name}</b></td>
        <td data-label="Category">${item.category}</td>
        <td data-label="SKU">${item.sku || "-"}</td>
        <td data-label="In Stock">${item.stock}</td>
        <td data-label="Reorder Level">${item.minStock}</td>
        <td data-label="Status">
          <span class="stock-pill ${cls}">${label}</span>
        </td>
        <td data-label="Actions" class="align-right">
          <div class="pos-actions">
            <button
              class="pos-action-btn view"
              aria-label="View stock"
              onclick="viewItem(${i})">
              <i class="fa-regular fa-eye"></i>
            </button>

            <button
              class="pos-action-btn edit"
              aria-label="Edit stock"
              onclick="editItem(${i})">
              <i class="fa-regular fa-pen-to-square"></i>
            </button>

            <button
              class="pos-action-btn delete"
              aria-label="Delete stock"
              onclick="deleteItem(${i})">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  });
}

/* ===== VIEW ===== */
window.viewItem = i => {
  const d = stockData[i];
  const [label] = statusOf(d);

  vName.textContent = d.name;
  vCategory.textContent = d.category;
  vSku.textContent = d.sku || "-";
  vStock.textContent = d.stock;
  vMin.textContent = d.minStock;
  vStatus.textContent = label;

  openModal(viewModal);
};

/* ===== EDIT ===== */
window.editItem = i => {
  currentIndex = i;
  const d = stockData[i];

  eName.value = d.name;
  eCategory.value = d.category;
  eSku.value = d.sku;
  eStock.value = d.stock;
  eMinStock.value = d.minStock;

  openModal(editModal);
};

saveEdit.onclick = () => {
  stockData[currentIndex] = {
    name: eName.value.trim(),
    category: eCategory.value.trim(),
    sku: eSku.value.trim(),
    stock: +eStock.value,
    minStock: +eMinStock.value
  };

  closeModals();
  renderTable(stockData);
  checkLowStock();
};

/* ===== DELETE ===== */
window.deleteItem = i => {
  currentIndex = i;
  dName.textContent = stockData[i].name;
  openModal(deleteModal);
};

confirmDelete.onclick = () => {
  stockData.splice(currentIndex, 1);
  closeModals();
  renderTable(stockData);
};

/* ===== SEARCH ===== */
search.addEventListener("input", e => {
  const q = e.target.value.toLowerCase();

  renderTable(
    stockData.filter(item =>
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.sku || "").toLowerCase().includes(q)
    )
  );
});

/* ===== LOW STOCK WARNING ===== */
function checkLowStock() {
  const lowItems = stockData.filter(
    item => item.stock > 0 && item.stock <= item.minStock
  );

  if (!lowItems.length) return;

  lowStockList.innerHTML = "";

  lowItems.forEach(item => {
    lowStockList.innerHTML += `
      <li>
        <b>${item.name}</b>
        <span>${item.stock} left</span>
      </li>
    `;
  });

  openModal(lowStockModal);
}

/* ===== INIT ===== */
renderTable(stockData);
checkLowStock();
