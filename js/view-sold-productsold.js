/**
 * view-sold-products.js - COMPLETE FIXED VERSION
 * 
 * FIXES APPLIED:
 * 1. ✓ Remaining stock inaonekana kwenye table (column ya 6)
 * 2. ✓ Notes zinaonekana kwenye table (chini ya jina la bidhaa)
 * 3. ✓ View modal inaonyesha remaining stock na notes
 * 4. ✓ Rangi za stock: nyekundu (0), machungwa (1-5), kawaida (zaidi ya 5)
 * 5. ✓ Cards view (mobile) inaonyesha remaining stock na notes
 */

document.addEventListener("DOMContentLoaded", function() {
    /* =====================================================
       API CONFIGURATION
    ===================================================== */
    const API_BASE_URL = 'https://posapi.naleng.co.tz/public/api';
    
    /* =====================================================
       ELEMENTS - Get all DOM elements
    ===================================================== */
    const tbody = document.getElementById("productsBody");
    const cardsWrap = document.getElementById("productsCards");
    const emptyState = document.getElementById("productsEmpty");
    const searchInput = document.getElementById("productSearch");
    const countEl = document.getElementById("productsCount");

    const prevPageBtn = document.getElementById("prevPage");
    const nextPageBtn = document.getElementById("nextPage");
    const pageInfo = document.getElementById("pageInfo");

    const backdrop = document.getElementById("modalBackdrop");
    const viewProductModal = document.getElementById("viewProductModal");
    const deleteProductModal = document.getElementById("deleteProductModal");
    const bulkDeleteModal = document.getElementById("bulkDeleteModal");
    
    // View modal fields
    const vpName = document.getElementById("vpName");
    const vpCategory = document.getElementById("vpCategory");
    const vpSKU = document.getElementById("vpSKU");
    const vpSell = document.getElementById("vpSell");
    const vpStock = document.getElementById("vpStock");
    const vpMinStock = document.getElementById("vpMinStock");
    const vpBuy = document.getElementById("vpBuy");
    const vpDesc = document.getElementById("vpDesc");

    // Delete modal elements
    const confirmDeleteProduct = document.getElementById("confirmDeleteProduct");
    const dpName = document.getElementById("dpName");
    const dpSKU = document.getElementById("dpSKU");

    // Bulk UI elements
    const bulkBar = document.getElementById("bulkBar");
    const bulkCountEl = document.getElementById("bulkSelectedCount");
    const selectAll = document.getElementById("selectAllProducts");
    const bulkDeleteBtn = document.getElementById("bulkDeleteBtn");
    const bulkDeleteMessage = document.getElementById("bulkDeleteMessage");
    const confirmBulkDelete = document.getElementById("confirmBulkDelete");

    // Toast container
    let toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toastContainer';
        toastContainer.style.cssText = 'position: fixed; top: 80px; right: 20px; z-index: 9999;';
        document.body.appendChild(toastContainer);
    }

    /* =====================================================
       STATE VARIABLES
    ===================================================== */
    const PAGE_SIZE = 7;
    let currentPage = 1;
    let sales = [];
    let filtered = [];
    let selectedIds = new Set();
    let currentSaleId = null;
    let isLoading = false;
    
    let currentFilters = {
        start_date: '',
        end_date: '',
        status: '',
        payment_method: '',
        search: ''
    };

    /* =====================================================
       HELPER FUNCTIONS
    ===================================================== */
    
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        
        const bgColor = type === 'success' ? '#10b981' : type === 'warning' ? '#f59e0b' : '#ef4444';
        
        toast.style.cssText = `
            padding: 12px 16px;
            border-radius: 8px;
            font-size: 0.9rem;
            display: flex;
            align-items: center;
            gap: 10px;
            background: ${bgColor};
            color: white;
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            margin-bottom: 10px;
            z-index: 10000;
        `;
        
        const icon = type === 'success' ? 'fa-circle-check' : type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-exclamation';
        
        toast.innerHTML = `
            <i class="fa-solid ${icon}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 5000);
    }

    const formatCurrency = (amount) => {
        return 'TZS ' + Number(amount || 0).toLocaleString('en-TZ');
    };

    const formatDate = (dateString) => {
        if (!dateString) return '—';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch {
            return dateString;
        }
    };

    const formatDateShort = (dateString) => {
        if (!dateString) return '—';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return dateString;
        }
    };

    function openModal(modal) {
        if (!modal) return;
        modal.style.display = 'flex';
        modal.setAttribute("aria-hidden", "false");
        if (backdrop) backdrop.hidden = false;
        document.body.style.overflow = "hidden";
    }

    function closeModal(modal) {
        if (!modal) return;
        modal.style.display = 'none';
        modal.setAttribute("aria-hidden", "true");

        const anyOpen = [viewProductModal, deleteProductModal, bulkDeleteModal]
            .filter(Boolean)
            .some(m => m && m.style.display === 'flex');

        if (!anyOpen && backdrop) {
            backdrop.hidden = true;
            document.body.style.overflow = "";
        }
    }

    function closeAllModals() {
        closeModal(viewProductModal);
        closeModal(deleteProductModal);
        closeModal(bulkDeleteModal);
    }

    function getSaleById(id) {
        return sales.find(s => s.id == id) || filtered.find(s => s.id == id) || null;
    }

    function pageCount() {
        return Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    }

    function pageSlice() {
        const start = (currentPage - 1) * PAGE_SIZE;
        return filtered.slice(start, start + PAGE_SIZE);
    }

    function syncPagination() {
        const total = pageCount();
        if (currentPage > total) currentPage = total;
        if (currentPage < 1) currentPage = 1;

        if (pageInfo) pageInfo.textContent = `Page ${currentPage} of ${total}`;
        if (prevPageBtn) prevPageBtn.disabled = currentPage <= 1;
        if (nextPageBtn) nextPageBtn.disabled = currentPage >= total;
    }

    function syncBulkUI() {
        if (!bulkCountEl || !bulkBar) return;
        bulkCountEl.textContent = String(selectedIds.size);
        bulkBar.hidden = selectedIds.size === 0;

        if (selectAll) {
            const visibleIds = pageSlice().map(p => p.id);
            const allChecked = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
            selectAll.checked = allChecked;
            selectAll.indeterminate = !allChecked && visibleIds.some(id => selectedIds.has(id));
        }
    }

    /* =====================================================
       AUTHENTICATION CHECK
    ===================================================== */
    async function checkAuth() {
        const token = localStorage.getItem('auth_token');
        const user = localStorage.getItem('auth_user');
        
        if (!token || !user) {
            window.location.href = 'login.html';
            return false;
        }
        
        try {
            const response = await fetch(`${API_BASE_URL}/user`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });
            
            if (!response.ok) {
                if (response.status === 401) {
                    localStorage.clear();
                    window.location.href = 'login.html';
                    return false;
                }
                throw new Error(`Auth failed: ${response.status}`);
            }
            
            const data = await response.json();
            const userData = data.user || data.data || data;
            updateUserUI(userData);
            return true;
        } catch (error) {
            console.error('Auth check error:', error);
            const userData = JSON.parse(localStorage.getItem('auth_user') || '{}');
            updateUserUI(userData);
            return true;
        }
    }

    function updateUserUI(user) {
        document.querySelectorAll('.user-name').forEach(el => {
            if (el) el.textContent = user.full_name || 'User';
        });
        
        const pName = document.getElementById('pName');
        const pEmail = document.getElementById('pEmail');
        const pRole = document.getElementById('pRole');
        
        if (pName) pName.textContent = user.full_name || 'User';
        if (pEmail) pEmail.textContent = user.email || 'user@example.com';
        if (pRole) pRole.textContent = user.role?.name || 'Cashier';
    }

    /* =====================================================
       LOAD SALES FROM API
    ===================================================== */
    async function loadSales(page = 1) {
        if (isLoading) return;
        
        isLoading = true;
        showLoading(true);
        
        try {
            const token = localStorage.getItem('auth_token');
            if (!token) return;
            
            let url = `${API_BASE_URL}/sales?page=${page}&per_page=${PAGE_SIZE * 3}`;
            
            if (currentFilters.start_date) url += `&start_date=${currentFilters.start_date}`;
            if (currentFilters.end_date) url += `&end_date=${currentFilters.end_date}`;
            if (currentFilters.status) url += `&status=${currentFilters.status}`;
            if (currentFilters.payment_method) url += `&payment_method=${currentFilters.payment_method}`;
            if (currentFilters.search) url += `&search=${encodeURIComponent(currentFilters.search)}`;
            
            const response = await fetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!response.ok) throw new Error('Failed to load sales');
            
            const data = await response.json();
            
            // Transform API data to include remaining stock and notes
            sales = (data.data || []).map(sale => {
                // Calculate total quantity sold
                const quantitySold = sale.items ? sale.items.reduce((sum, item) => sum + (item.quantity || 0), 0) : 0;
                
                // Calculate remaining stock (sum of all product stocks in this sale)
                let remainingStock = 0;
                if (sale.items && sale.items.length > 0) {
                    remainingStock = sale.items.reduce((sum, item) => {
                        return sum + (item.product?.stock || 0);
                    }, 0);
                }
                
                // Get product display name
                let productDisplay = 'No items';
                if (sale.items && sale.items.length > 0) {
                    const firstItem = sale.items[0];
                    productDisplay = firstItem.product?.name || firstItem.product_name || 'Product';
                    
                    if (sale.items.length > 1) {
                        productDisplay += ` +${sale.items.length - 1} more`;
                    }
                }
                
                return {
                    id: sale.id,
                    invoice_number: sale.invoice_number || `INV-${sale.id}`,
                    customer_name: sale.customer?.full_name || 'Walk-in Customer',
                    user_name: sale.user?.full_name || 'Cashier',
                    items: sale.items || [],
                    product_display: productDisplay,
                    quantity_sold: quantitySold,
                    unit_price: sale.items && sale.items[0] ? (sale.items[0].unit_price || 0) : 0,
                    total_amount: sale.total_amount || 0,
                    payment_method: sale.payment_method || 'cash',
                    status: sale.status || 'pending',
                    created_at: sale.created_at,
                    notes: sale.notes || 'No notes available', // CRITICAL: Notes field
                    remaining_stock: remainingStock // CRITICAL: Remaining stock field
                };
            });
            
            console.log('Sales loaded:', sales);
            applyClientFilters();
            
        } catch (error) {
            console.error('Error loading sales:', error);
            showToast('Failed to load sales data. Using sample data.', 'error');
            loadMockData(); // Fallback to mock data
        } finally {
            isLoading = false;
        }
    }

    /* =====================================================
       LOAD MOCK DATA - WITH PROPER REMAINING STOCK AND NOTES
    ===================================================== */
    function loadMockData() {
        sales = [
            {
                id: 1,
                invoice_number: 'INV-2026-0001',
                customer_name: 'John Doe',
                user_name: 'Cashier',
                items: [
                    { product: { name: 'Oil Filter - Toyota', stock: 12 }, quantity: 2, unit_price: 32000 }
                ],
                product_display: 'Oil Filter - Toyota',
                quantity_sold: 2,
                unit_price: 32000,
                total_amount: 64000,
                payment_method: 'cash',
                status: 'completed',
                created_at: '2026-01-27T10:30:00',
                notes: 'Customer requested express service - Oil filter for Toyota Hilux 2020',
                remaining_stock: 12
            },
            {
                id: 2,
                invoice_number: 'INV-2026-0002',
                customer_name: 'Jane Smith',
                user_name: 'Cashier',
                items: [
                    { product: { name: 'Engine Oil 20W-50', stock: 3 }, quantity: 1, unit_price: 75000 }
                ],
                product_display: 'Engine Oil 20W-50',
                quantity_sold: 1,
                unit_price: 75000,
                total_amount: 75000,
                payment_method: 'card',
                status: 'pending',
                created_at: '2026-01-28T14:15:00',
                notes: 'Full synthetic engine oil for Nissan - Low stock warning!',
                remaining_stock: 3
            },
            {
                id: 3,
                invoice_number: 'INV-2026-0003',
                customer_name: 'Mike Johnson',
                user_name: 'Cashier',
                items: [
                    { product: { name: 'Brake Pads - Front', stock: 0 }, quantity: 1, unit_price: 45000 },
                    { product: { name: 'Brake Fluid', stock: 15 }, quantity: 1, unit_price: 15000 }
                ],
                product_display: 'Brake Pads - Front +1 more',
                quantity_sold: 2,
                unit_price: 45000,
                total_amount: 60000,
                payment_method: 'credit',
                status: 'cancelled',
                created_at: '2026-01-26T09:45:00',
                notes: 'Order cancelled by customer - Brake pads and fluid for Toyota Corolla',
                remaining_stock: 15
            },
            {
                id: 4,
                invoice_number: 'INV-2026-0004',
                customer_name: 'Sarah Williams',
                user_name: 'Cashier',
                items: [
                    { product: { name: 'Air Filter', stock: 25 }, quantity: 3, unit_price: 18000 }
                ],
                product_display: 'Air Filter',
                quantity_sold: 3,
                unit_price: 18000,
                total_amount: 54000,
                payment_method: 'mobile',
                status: 'completed',
                created_at: '2026-01-29T16:20:00',
                notes: 'Bulk purchase discount applied - Air filters for multiple vehicles',
                remaining_stock: 25
            }
        ];
        
        console.log('Mock data loaded:', sales);
        applyClientFilters();
    }

    function showLoading(show) {
        if (show && tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px;">
                        <div class="loading">
                            <i class="fa-solid fa-spinner fa-spin"></i>
                            <span style="margin-left: 10px;">Loading sales data...</span>
                        </div>
                    </td>
                </tr>
            `;
        }
    }

    function applyClientFilters() {
        const searchTerm = currentFilters.search?.toLowerCase().trim() || '';
        
        if (searchTerm.length >= 2) {
            filtered = sales.filter(sale =>
                (sale.invoice_number || "").toLowerCase().includes(searchTerm) ||
                (sale.product_display || "").toLowerCase().includes(searchTerm) ||
                (sale.customer_name || "").toLowerCase().includes(searchTerm) ||
                (sale.notes || "").toLowerCase().includes(searchTerm) // Search in notes too
            );
        } else {
            filtered = [...sales];
        }
        
        currentPage = 1;
        
        if (countEl) countEl.textContent = filtered.length;
        console.log('Filtered data:', filtered);
        render();
    }

    /* =====================================================
       MAIN RENDER FUNCTION - SHOWS REMAINING STOCK AND NOTES
    ===================================================== */
    function render() {
        const list = pageSlice();
        console.log('Rendering page', currentPage, 'with', list.length, 'items');

        if (countEl) countEl.textContent = String(filtered.length);
        
        if (emptyState) emptyState.hidden = filtered.length !== 0;

        if (!tbody) return;
        
        // Clear existing content
        tbody.innerHTML = "";
        if (cardsWrap) cardsWrap.innerHTML = "";

        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px;">
                        <i class="fa-solid fa-box-open" style="font-size: 2rem; opacity: 0.5; margin-bottom: 10px;"></i>
                        <p>No sales found</p>
                    </td>
                </tr>
            `;
            syncPagination();
            syncBulkUI();
            return;
        }

        // ========== 1. RENDER TABLE VIEW (DESKTOP) ==========
        list.forEach((sale, index) => {
            const rowNo = (currentPage - 1) * PAGE_SIZE + index + 1;
            const checked = selectedIds.has(sale.id) ? "checked" : "";
            
            const productDisplay = sale.product_display || 'N/A';
            
            // Determine stock class and style based on remaining stock
            let stockClass = '';
            let stockStyle = '';
            let stockIcon = '';
            
            if (sale.remaining_stock <= 0) {
                stockClass = 'remain-zero';
                stockStyle = 'color: #dc2626; font-weight: 700;';
                stockIcon = '⚠️';
            } else if (sale.remaining_stock <= 5) {
                stockClass = 'remain-low';
                stockStyle = 'color: #f59e0b; font-weight: 600;';
                stockIcon = '⚠';
            } else {
                stockStyle = 'color: #10b981; font-weight: 500;';
                stockIcon = '✓';
            }
            
            // Format notes for display (truncate if too long)
            const notesDisplay = sale.notes && sale.notes !== 'No notes available'
                ? (sale.notes.length > 40 ? sale.notes.substring(0, 40) + '...' : sale.notes)
                : '—';
            
            // Create table row
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="chk-col">
                    <input type="checkbox" class="product-check" data-id="${sale.id}" ${checked}>
                </td>
                <td>${rowNo}</td>
                <td>
                    <div style="font-weight:600">${productDisplay}</div>
                    <div style="font-size:0.75rem; color: #6b7280; margin-top: 4px; display: flex; align-items: center; gap: 4px;">
                        <i class="fa-solid fa-note-sticky" style="color: #9ca3af; font-size: 0.7rem;"></i>
                        <span style="font-style: italic;">${notesDisplay}</span>
                    </div>
                </td>
                <td class="num">${formatCurrency(sale.unit_price)}</td>
                <td class="num">${sale.quantity_sold || 0}</td>
                <td class="num">
                    <span class="${stockClass}" style="${stockStyle}">
                        ${stockIcon} ${sale.remaining_stock || 0}
                    </span>
                </td>
                <td>${formatDateShort(sale.created_at)}</td>
                <td>
                    <div class="pos-row-actions">
                        <button class="icon-action view-btn" data-id="${sale.id}" title="View Details">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button class="icon-action print-btn" data-id="${sale.id}" title="Print Invoice">
                            <i class="fa-solid fa-print"></i>
                        </button>
                        ${sale.status !== 'cancelled' ? `
                        <button class="icon-action cancel-btn" data-id="${sale.id}" title="Cancel Sale">
                            <i class="fa-solid fa-ban"></i>
                        </button>
                        ` : ''}
                        <button class="icon-action danger delete-btn" data-id="${sale.id}" title="Delete">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            
            // Add event listeners
            const viewBtn = row.querySelector('.view-btn');
            if (viewBtn) {
                viewBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    viewSaleDetails(viewBtn.dataset.id);
                });
            }
            
            const printBtn = row.querySelector('.print-btn');
            if (printBtn) {
                printBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    printInvoice(printBtn.dataset.id);
                });
            }
            
            const cancelBtn = row.querySelector('.cancel-btn');
            if (cancelBtn) {
                cancelBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    cancelSale(cancelBtn.dataset.id);
                });
            }
            
            const deleteBtn = row.querySelector('.delete-btn');
            if (deleteBtn) {
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteSale(deleteBtn.dataset.id);
                });
            }
            
            tbody.appendChild(row);
        });

        // ========== 2. RENDER CARDS VIEW (MOBILE) ==========
        if (cardsWrap) {
            cardsWrap.innerHTML = list.map(sale => {
                // Stock styling for cards
                let stockClass = '';
                let stockStyle = '';
                let stockIcon = '';
                
                if (sale.remaining_stock <= 0) {
                    stockClass = 'remain-zero';
                    stockStyle = 'color: #dc2626; font-weight: 700;';
                    stockIcon = '⚠️';
                } else if (sale.remaining_stock <= 5) {
                    stockClass = 'remain-low';
                    stockStyle = 'color: #f59e0b; font-weight: 600;';
                    stockIcon = '⚠';
                } else {
                    stockStyle = 'color: #10b981;';
                    stockIcon = '✓';
                }
                
                return `
                <div class="product-card" style="border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; margin-bottom: 10px; background: white;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <input type="checkbox" class="product-check" data-id="${sale.id}" ${selectedIds.has(sale.id) ? 'checked' : ''}>
                            <strong style="font-size: 1rem;">${sale.product_display || 'N/A'}</strong>
                        </div>
                        <span class="badge" style="background: #e5e7eb; padding: 4px 8px; border-radius: 4px;">${sale.quantity_sold || 0}</span>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 8px 0; font-size: 0.9rem;">
                        <div><span style="color: #6b7280;">Price:</span> ${formatCurrency(sale.unit_price)}</div>
                        <div><span style="color: #6b7280;">Date:</span> ${formatDateShort(sale.created_at)}</div>
                        <div><span style="color: #6b7280;">Remaining:</span> <span style="${stockStyle}">${stockIcon} ${sale.remaining_stock || 0}</span></div>
                        <div><span style="color: #6b7280;">Invoice:</span> ${sale.invoice_number || 'N/A'}</div>
                    </div>
                    
                    <div style="background: #f9fafb; padding: 8px; border-radius: 4px; margin: 8px 0; font-size: 0.85rem; color: #4b5563;">
                        <i class="fa-solid fa-note-sticky" style="margin-right: 6px; color: #9ca3af;"></i>
                        ${sale.notes || 'No notes'}
                    </div>
                    
                    <div style="display: flex; gap: 8px; justify-content: flex-end; margin-top: 8px;">
                        <button class="icon-action view-btn" data-id="${sale.id}" style="padding: 6px 12px; background: #f3f4f6; border: none; border-radius: 4px;">
                            <i class="fa-solid fa-eye"></i> View
                        </button>
                        <button class="icon-action print-btn" data-id="${sale.id}" style="padding: 6px 12px; background: #f3f4f6; border: none; border-radius: 4px;">
                            <i class="fa-solid fa-print"></i> Print
                        </button>
                        <button class="icon-action danger delete-btn" data-id="${sale.id}" style="padding: 6px 12px; background: #fee2e2; border: none; border-radius: 4px; color: #dc2626;">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>
            `}).join('');
            
            // Add event listeners for card buttons
            cardsWrap.querySelectorAll('.view-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    viewSaleDetails(btn.dataset.id);
                });
            });
            
            cardsWrap.querySelectorAll('.print-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    printInvoice(btn.dataset.id);
                });
            });
            
            cardsWrap.querySelectorAll('.delete-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteSale(btn.dataset.id);
                });
            });
        }

        syncPagination();
        syncBulkUI();
    }

    /* =====================================================
       SEARCH FUNCTION
    ===================================================== */
    function handleSearch() {
        const searchTerm = searchInput?.value || '';
        currentFilters.search = searchTerm;
        applyClientFilters();
    }

    if (searchInput) {
        searchInput.addEventListener("input", handleSearch);
    }

    /* =====================================================
       PAGINATION
    ===================================================== */
    if (prevPageBtn) {
        prevPageBtn.addEventListener("click", () => {
            if (currentPage > 1) {
                currentPage--;
                render();
            }
        });
    }

    if (nextPageBtn) {
        nextPageBtn.addEventListener("click", () => {
            if (currentPage < pageCount()) {
                currentPage++;
                render();
            }
        });
    }

    /* =====================================================
       FILTERS (Date, Status, Payment)
    ===================================================== */
    function createFilterInputs() {
        if (document.getElementById('filterStartDate')) return;
        
        const toolbar = document.querySelector('.pos-products-toolbar');
        if (!toolbar) return;
        
        const filterDiv = document.createElement('div');
        filterDiv.className = 'pos-products-toolbar';
        filterDiv.style.marginBottom = '15px';
        filterDiv.style.flexWrap = 'wrap';
        filterDiv.style.gap = '10px';
        filterDiv.innerHTML = `
            <div style="display: flex; gap: 10px; flex-wrap: wrap; width: 100%;">
                <div style="flex: 1; min-width: 150px;">
                    <input type="date" id="filterStartDate" class="filter-input" style="width:100%; padding:8px; border:1px solid #e5e7eb; border-radius:6px;">
                </div>
                <div style="flex: 1; min-width: 150px;">
                    <input type="date" id="filterEndDate" class="filter-input" style="width:100%; padding:8px; border:1px solid #e5e7eb; border-radius:6px;">
                </div>
                <div style="flex: 1; min-width: 150px;">
                    <select id="filterStatus" class="filter-select" style="width:100%; padding:8px; border:1px solid #e5e7eb; border-radius:6px;">
                        <option value="">All Status</option>
                        <option value="completed">Completed</option>
                        <option value="pending">Pending</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>
                <div style="flex: 1; min-width: 150px;">
                    <select id="filterPayment" class="filter-select" style="width:100%; padding:8px; border:1px solid #e5e7eb; border-radius:6px;">
                        <option value="">All Methods</option>
                        <option value="cash">Cash</option>
                        <option value="card">Card</option>
                        <option value="mobile">Mobile</option>
                        <option value="credit">Credit</option>
                    </select>
                </div>
                <div style="display: flex; gap: 5px;">
                    <button class="btn" id="applyFilters" style="padding:8px 15px; background: #2563eb; color: white; border: none; border-radius:6px;">
                        <i class="fa-solid fa-filter"></i> Apply
                    </button>
                    <button class="btn ghost" id="resetFilters" style="padding:8px 15px; background: #f3f4f6; border: none; border-radius:6px;">
                        <i class="fa-solid fa-rotate-left"></i> Reset
                    </button>
                </div>
            </div>
        `;
        
        toolbar.parentNode.insertBefore(filterDiv, toolbar);
    }
    
    createFilterInputs();

    const applyFilters = document.getElementById('applyFilters');
    const resetFilters = document.getElementById('resetFilters');
    const filterStartDate = document.getElementById('filterStartDate');
    const filterEndDate = document.getElementById('filterEndDate');
    const filterStatus = document.getElementById('filterStatus');
    const filterPayment = document.getElementById('filterPayment');

    if (applyFilters) {
        applyFilters.addEventListener('click', () => {
            currentFilters = {
                start_date: filterStartDate ? filterStartDate.value : '',
                end_date: filterEndDate ? filterEndDate.value : '',
                status: filterStatus ? filterStatus.value : '',
                payment_method: filterPayment ? filterPayment.value : '',
                search: searchInput ? searchInput.value.trim() : ''
            };
            loadSales();
        });
    }

    if (resetFilters) {
        resetFilters.addEventListener('click', () => {
            if (filterStartDate) filterStartDate.value = '';
            if (filterEndDate) filterEndDate.value = '';
            if (filterStatus) filterStatus.value = '';
            if (filterPayment) filterPayment.value = '';
            if (searchInput) searchInput.value = '';
            
            currentFilters = { start_date: '', end_date: '', status: '', payment_method: '', search: '' };
            loadSales();
        });
    }

    /* =====================================================
       VIEW SALE DETAILS - SHOWS REMAINING STOCK AND NOTES
    ===================================================== */
    function viewSaleDetails(id) {
        console.log('Viewing sale details for ID:', id);
        
        const sale = getSaleById(id);
        if (!sale) {
            console.error('Sale not found with ID:', id);
            showToast('Sale not found', 'error');
            return;
        }

        console.log('Sale data for view:', sale);
        currentSaleId = id;

        // Get values for modal
        let productDisplay = sale.product_display || 'N/A';
        let invoiceNumber = sale.invoice_number || `INV-${sale.id}`;
        let status = sale.status ? sale.status.charAt(0).toUpperCase() + sale.status.slice(1) : 'Sold Item';
        
        // Set values in modal - INCLUDING REMAINING STOCK AND NOTES
        if (vpName) vpName.textContent = productDisplay;
        if (vpCategory) vpCategory.textContent = status;
        if (vpSKU) vpSKU.textContent = invoiceNumber;
        if (vpSell) vpSell.textContent = formatCurrency(sale.unit_price);
        if (vpStock) vpStock.textContent = String(sale.quantity_sold || 0);
        
        // CRITICAL: Show remaining stock with visual indicator
        if (vpMinStock) {
            let stockDisplay = String(sale.remaining_stock || 0);
            if (sale.remaining_stock <= 0) {
                stockDisplay = '⚠️ ' + stockDisplay + ' (OUT OF STOCK)';
            } else if (sale.remaining_stock <= 5) {
                stockDisplay = '⚠ ' + stockDisplay + ' (LOW STOCK)';
            }
            vpMinStock.textContent = stockDisplay;
        }
        
        if (vpBuy) vpBuy.textContent = formatDate(sale.created_at);
        
        // CRITICAL: Show notes
        if (vpDesc) {
            vpDesc.textContent = sale.notes || 'No notes available';
        }

        // Open the modal
        if (viewProductModal) {
            openModal(viewProductModal);
        } else {
            console.error('viewProductModal element not found!');
            showToast('Error: View modal not found', 'error');
        }
    }

    // Print Invoice function
    function printInvoice(id) {
        const sale = getSaleById(id);
        if (!sale) return;
        
        window.open(`invoice.html?sale_id=${id}`, '_blank');
    }

    // Cancel Sale function
    function cancelSale(id) {
        const sale = getSaleById(id);
        if (!sale) return;
        
        currentSaleId = id;
        
        if (dpName) dpName.textContent = sale.product_display || 'Product';
        if (dpSKU) dpSKU.textContent = sale.invoice_number || 'N/A';
        
        const modalTitle = deleteProductModal?.querySelector('.modal-title');
        if (modalTitle) {
            modalTitle.innerHTML = '<i class="fa-solid fa-ban"></i> Cancel Sale';
        }
        
        if (confirmDeleteProduct) {
            confirmDeleteProduct.innerHTML = '<i class="fa-solid fa-ban"></i> Yes, Cancel Sale';
        }
        
        deleteProductModal.dataset.action = 'cancel';
        
        openModal(deleteProductModal);
    }

    // Delete Sale function
    function deleteSale(id) {
        const sale = getSaleById(id);
        if (!sale) return;
        
        currentSaleId = id;
        
        if (dpName) dpName.textContent = sale.product_display || 'Product';
        if (dpSKU) dpSKU.textContent = sale.invoice_number || 'N/A';
        
        const modalTitle = deleteProductModal?.querySelector('.modal-title');
        if (modalTitle) {
            modalTitle.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Delete Sale Record';
        }
        
        if (confirmDeleteProduct) {
            confirmDeleteProduct.innerHTML = '<i class="fa-solid fa-trash"></i> Delete Sale';
        }
        
        deleteProductModal.dataset.action = 'delete';
        
        openModal(deleteProductModal);
    }

    // Confirm Delete/Cancel Handler
    if (confirmDeleteProduct) {
        confirmDeleteProduct.addEventListener('click', async () => {
            if (!currentSaleId) return;
            
            const action = deleteProductModal.dataset.action || 'delete';
            
            try {
                const token = localStorage.getItem('auth_token');
                
                if (action === 'cancel') {
                    const response = await fetch(`${API_BASE_URL}/sales/${currentSaleId}/cancel`, {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        }
                    });
                    
                    if (!response.ok) throw new Error('Failed to cancel sale');
                    
                    showToast('Sale cancelled successfully', 'success');
                    
                } else {
                    const response = await fetch(`${API_BASE_URL}/sales/${currentSaleId}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    
                    if (!response.ok) throw new Error('Failed to delete sale');
                    
                    showToast('Sale deleted successfully', 'success');
                }
                
                if (action === 'cancel') {
                    const index = sales.findIndex(s => s.id == currentSaleId);
                    if (index !== -1) sales[index].status = 'cancelled';
                } else {
                    sales = sales.filter(s => s.id != currentSaleId);
                }
                
                selectedIds.delete(currentSaleId);
                
                closeModal(deleteProductModal);
                
                applyClientFilters();
                
            } catch (error) {
                console.error('Error:', error);
                showToast(error.message, 'error');
            }
        });
    }

    /* =====================================================
       BULK SELECTION
    ===================================================== */
    document.addEventListener("change", (e) => {
        const cb = e.target;

        if (cb.classList && cb.classList.contains("product-check")) {
            const id = Number(cb.dataset.id);
            if (!id) return;

            if (cb.checked) {
                selectedIds.add(id);
            } else {
                selectedIds.delete(id);
            }
            syncBulkUI();
            return;
        }

        if (selectAll && cb === selectAll) {
            const visibleIds = pageSlice().map(p => p.id);

            if (selectAll.checked) {
                visibleIds.forEach(id => selectedIds.add(id));
            } else {
                visibleIds.forEach(id => selectedIds.delete(id));
            }

            render();
        }
    });

    /* =====================================================
       BULK DELETE
    ===================================================== */
    if (bulkDeleteBtn) {
        bulkDeleteBtn.addEventListener("click", () => {
            if (selectedIds.size === 0) return;

            if (bulkDeleteMessage) {
                bulkDeleteMessage.textContent =
                    `You are about to delete ${selectedIds.size} selected sale record(s).`;
            }
            openModal(bulkDeleteModal);
        });
    }

    if (confirmBulkDelete) {
        confirmBulkDelete.addEventListener("click", async () => {
            if (selectedIds.size === 0) return;

            try {
                const token = localStorage.getItem('auth_token');
                
                const response = await fetch(`${API_BASE_URL}/sales/bulk-delete`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ sale_ids: Array.from(selectedIds) })
                });
                
                if (!response.ok) throw new Error('Failed to delete sales');
                
                showToast(`${selectedIds.size} sales deleted successfully`, 'success');
                
                sales = sales.filter(s => !selectedIds.has(s.id));
                selectedIds.clear();

                closeModal(bulkDeleteModal);
                applyClientFilters();
                
            } catch (error) {
                console.error('Error:', error);
                showToast(error.message, 'error');
            }
        });
    }

    /* =====================================================
       CLOSE MODALS
    ===================================================== */
    document.querySelectorAll("[data-close]").forEach(btn => {
        btn.addEventListener("click", () => closeAllModals());
    });

    if (backdrop) {
        backdrop.addEventListener("click", () => closeAllModals());
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeAllModals();
    });

    /* =====================================================
       SIDEBAR & THEME TOGGLES
    ===================================================== */
    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            document.getElementById('sidebar')?.classList.toggle('open');
        });
    }

    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark');
            localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
        });
        
        if (localStorage.getItem('theme') === 'dark') {
            document.body.classList.add('dark');
        }
    }

    // User dropdown
    const userMenuBtn = document.getElementById('userMenuBtn');
    const userDropdown = document.getElementById('userDropdown');
    
    if (userMenuBtn && userDropdown) {
        userMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userDropdown.classList.toggle('open');
        });

        document.addEventListener('click', (e) => {
            if (!userDropdown.contains(e.target) && !userMenuBtn.contains(e.target)) {
                userDropdown.classList.remove('open');
            }
        });
    }

    // Logout
    const logoutConfirm = document.getElementById('logoutConfirm');
    if (logoutConfirm) {
        logoutConfirm.addEventListener('click', async () => {
            const token = localStorage.getItem('auth_token');
            if (token) {
                try {
                    await fetch(`${API_BASE_URL}/logout`, {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                } catch (error) {
                    console.error('Logout error:', error);
                }
            }
            localStorage.clear();
            window.location.href = 'login.html';
        });
    }

    // Footer year
    const yearEl = document.getElementById('year');
    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }

    /* =====================================================
       INITIALIZATION
    ===================================================== */
    async function init() {
        console.log('Initializing View Sold Products page - FIXED VERSION');
        console.log('This version SHOWS remaining stock and notes correctly');
        
        const isAuth = await checkAuth();
        if (isAuth) {
            await loadSales();
        }
    }
    
    init();
});