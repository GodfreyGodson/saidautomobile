/**
 * invoice.js - Dynamic invoice display with URL parameters
 */

document.addEventListener("DOMContentLoaded", async function() {
    // ===== API CONFIG =====
    const API_BASE_URL = 'https://posapi.naleng.co.tz/public/api';
    
    // ===== Get sale ID from URL =====
    const urlParams = new URLSearchParams(window.location.search);
    const saleId = urlParams.get('sale_id');
    
    // ===== Toast container =====
    let toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toastContainer';
        toastContainer.style.cssText = 'position: fixed; top: 80px; right: 20px; z-index: 9999;';
        document.body.appendChild(toastContainer);
    }
    
    // ===== Show toast =====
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
        `;
        
        const icon = type === 'success' ? 'fa-circle-check' : type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-exclamation';
        
        toast.innerHTML = `
            <i class="fa-solid ${icon}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 5000);
    }
    
    // ===== Load invoice data =====
    async function loadInvoiceData() {
        if (!saleId) {
            console.warn('No sale ID provided, using sample data');
            return getSampleData();
        }
        
        try {
            const token = localStorage.getItem('auth_token');
            if (!token) {
                window.location.href = 'login.html';
                return;
            }
            
            const response = await fetch(`${API_BASE_URL}/sales/${saleId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!response.ok) {
                if (response.status === 401) {
                    localStorage.clear();
                    window.location.href = 'login.html';
                    return;
                }
                throw new Error('Failed to load sale data');
            }
            
            const data = await response.json();
            const sale = data.data || data;
            
            return transformSaleToInvoice(sale);
            
        } catch (error) {
            console.error('Error loading invoice:', error);
            showToast('Failed to load invoice data', 'error');
            return getSampleData();
        }
    }
    
    // ===== Transform sale data to invoice format =====
    function transformSaleToInvoice(sale) {
        const items = (sale.items || []).map((item, index) => ({
            name: item.product?.name || item.product_name || `Product ${index + 1}`,
            sku: item.product?.sku || 'N/A',
            qty: item.quantity || 0,
            price: item.unit_price || 0,
            total: item.total_price || (item.quantity * item.unit_price) || 0
        }));
        
        // If no items in array but we have product_name, create single item
        if (items.length === 0 && sale.product_name) {
            items.push({
                name: sale.product_name,
                sku: 'N/A',
                qty: sale.quantity_sold || 1,
                price: sale.unit_price || 0,
                total: sale.total_amount || 0
            });
        }
        
        return {
            number: sale.invoice_number || `INV-${sale.id}`,
            date: sale.created_at || new Date().toISOString(),
            customer: {
                name: sale.customer?.full_name || sale.customer_name || 'Walk-in Customer',
                phone: sale.customer?.phone || 'N/A',
                email: sale.customer?.email || 'N/A',
                address: 'Dar es Salaam, Tanzania'
            },
            items: items,
            subtotal: sale.subtotal || 0,
            discount: sale.discount_amount || 0,
            vat: sale.tax_amount || 0,
            total: sale.total_amount || 0,
            payment_method: sale.payment_method || 'Cash',
            cashier: sale.user?.full_name || 'Cashier',
            notes: sale.notes || 'No notes'
        };
    }
    
    // ===== Sample data (fallback) =====
    function getSampleData() {
        return {
            number: 'INV-2026-0001',
            date: '2026-03-06',
            customer: {
                name: 'John Doe',
                phone: '+255 712 345 678',
                email: 'john.doe@email.com',
                address: 'Dar es Salaam, Tanzania'
            },
            items: [
                { name: 'Brake Pad Set (Front)', sku: 'BRK-001', qty: 2, price: 45000, total: 90000 },
                { name: 'Brake Fluid 1L', sku: 'BRF-006', qty: 1, price: 15000, total: 15000 }
            ],
            subtotal: 105000,
            discount: 5000,
            vat: 18000,
            total: 118000,
            payment_method: 'Cash',
            cashier: 'Admin User',
            notes: 'Front brake pads replacement'
        };
    }

    // ===== Load and display invoice =====
    const invoice = await loadInvoiceData();

    // ===== Update invoice display =====
    function updateInvoiceDisplay() {
        // Invoice header
        const invNumber = document.getElementById('invoiceNumber');
        if (invNumber) invNumber.textContent = invoice.number;
        
        const invDate = document.getElementById('invoiceDate');
        if (invDate) {
            const date = new Date(invoice.date);
            invDate.textContent = date.toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        }

        // Customer details
        const billToPreview = document.getElementById('billToPreview');
        if (billToPreview) {
            billToPreview.innerHTML = `
                <div>${invoice.customer.name}</div>
                <div>${invoice.customer.phone}</div>
                <div>${invoice.customer.email}</div>
                <div>${invoice.customer.address}</div>
            `;
        }

        // Invoice items
        const itemsBody = document.querySelector('.invoice-table tbody');
        if (itemsBody) {
            itemsBody.innerHTML = invoice.items.map((item, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td>${item.name}</td>
                    <td class="num">${item.qty}</td>
                    <td class="num">${formatMoney(item.price)}</td>
                    <td class="num">${formatMoney(item.total)}</td>
                </tr>
            `).join('');
        }

        // Summary
        const subtotalEl = document.getElementById('subTotal');
        if (subtotalEl) subtotalEl.textContent = formatMoney(invoice.subtotal);
        
        const discountEl = document.getElementById('discount');
        if (discountEl) discountEl.textContent = formatMoney(invoice.discount);
        
        const vatEl = document.getElementById('vat');
        if (vatEl) vatEl.textContent = formatMoney(invoice.vat);
        
        const grandTotalEl = document.getElementById('grandTotal');
        if (grandTotalEl) grandTotalEl.textContent = formatMoney(invoice.total) + ' TZS';

        // Set payment method radio
        const payRadios = document.querySelectorAll('input[name="pay"]');
        payRadios.forEach(radio => {
            const radioValue = radio.value.toLowerCase();
            const invoiceMethod = invoice.payment_method.toLowerCase();
            
            if (radioValue === invoiceMethod || 
                (invoiceMethod.includes('cash') && radioValue === 'cash') ||
                (invoiceMethod.includes('card') && radioValue === 'bank') ||
                (invoiceMethod.includes('mobile') && radioValue === 'mobile') ||
                (invoiceMethod.includes('credit') && radioValue === 'credit')) {
                radio.checked = true;
                radio.dispatchEvent(new Event('change'));
            }
        });
    }

    // ===== Print function =====
    function printInvoice() {
        window.print();
    }

    // ===== Format money =====
    function formatMoney(amount) {
        return 'TZS ' + Number(amount).toLocaleString('en-TZ');
    }

    // ===== Payment toggle =====
    function initPaymentToggle() {
        const radios = document.querySelectorAll('input[name="pay"]');
        const payCash = document.getElementById('payCash');
        const payBank = document.getElementById('payBank');
        const payMobile = document.getElementById('payMobile');
        const payCredit = document.getElementById('payCredit');

        const paymentContents = {
            cash: `
                <b>Cash Payment</b><br>
                Received by: Cashier<br>
                Reference: — (optional)
            `,
            bank: `
                <b>Bank Details</b><br>
                Bank: CRDB Bank PLC<br>
                Account Name: Said Automobile<br>
                Account No: 01J123456789
            `,
            mobile: `
                <b>Mobile Money</b><br>
                M-Pesa / TigoPesa / AirtelMoney<br>
                Number: +255 675 890 117<br>
                Name: Said Automobile
            `,
            credit: `
                <b>Credit Terms</b><br>
                Due Date: —<br>
                Approved By: —<br>
                Notes: Payment due within agreed terms.
            `
        };

        radios.forEach(radio => {
            radio.addEventListener("change", () => {
                // Hide all payment details
                if (payCash) payCash.style.display = 'none';
                if (payBank) payBank.style.display = 'none';
                if (payMobile) payMobile.style.display = 'none';
                if (payCredit) payCredit.style.display = 'none';
                
                // Show selected
                const value = radio.value;
                if (value === 'cash' && payCash) {
                    payCash.style.display = 'block';
                    payCash.innerHTML = paymentContents.cash;
                } else if (value === 'bank' && payBank) {
                    payBank.style.display = 'block';
                    payBank.innerHTML = paymentContents.bank;
                } else if (value === 'mobile' && payMobile) {
                    payMobile.style.display = 'block';
                    payMobile.innerHTML = paymentContents.mobile;
                } else if (value === 'credit' && payCredit) {
                    payCredit.style.display = 'block';
                    payCredit.innerHTML = paymentContents.credit;
                }
            });
        });

        // Set initial payment method
        if (invoice.payment_method) {
            const method = invoice.payment_method.toLowerCase();
            radios.forEach(radio => {
                if (method.includes(radio.value) || 
                    (method === 'card' && radio.value === 'bank') ||
                    (method.includes('mobile') && radio.value === 'mobile')) {
                    radio.checked = true;
                    radio.dispatchEvent(new Event('change'));
                }
            });
        }
    }

    // ===== Auto year in footer =====
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // ===== Initialize =====
    updateInvoiceDisplay();
    initPaymentToggle();

    // ===== Print button =====
    const printBtn = document.getElementById('printInvoice');
    if (printBtn) {
        printBtn.addEventListener('click', printInvoice);
    } else {
        // Create print button if it doesn't exist
        const invoiceHero = document.querySelector('.invoice-hero');
        if (invoiceHero) {
            const printBtnDiv = document.createElement('div');
            printBtnDiv.style.cssText = 'position: absolute; top: 20px; right: 20px; display: flex; gap: 10px;';
            printBtnDiv.innerHTML = `
                <button class="btn" id="printInvoice" style="padding: 8px 15px;">
                    <i class="fa-solid fa-print"></i> Print
                </button>
                <button class="btn ghost" id="downloadInvoice" style="padding: 8px 15px;">
                    <i class="fa-solid fa-download"></i> Download PDF
                </button>
            `;
            
            if (invoiceHero.style.position !== 'relative') {
                invoiceHero.style.position = 'relative';
            }
            
            invoiceHero.appendChild(printBtnDiv);
            
            document.getElementById('printInvoice')?.addEventListener('click', printInvoice);
            document.getElementById('downloadInvoice')?.addEventListener('click', () => {
                printInvoice(); // For now, just print
            });
        }
    }

    // ===== Download PDF button =====
    const downloadBtn = document.getElementById('downloadInvoice');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            printInvoice(); // For now, just print
        });
    }
});