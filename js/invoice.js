/**
 * invoice.js - Dynamic invoice display with Invoice Configuration
 * Connected to backend: /api/invoice-configurations/default
 * NO STATIC DATA - Everything comes from backend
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
        
        toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${message}</span>`;
        toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 5000);
    }
    
    // ===== CHECK AUTHENTICATION =====
    async function checkAuth() {
        const token = localStorage.getItem('auth_token');
        const userStr = localStorage.getItem('auth_user');
        
        if (!token || !userStr) {
            window.location.href = 'login.html';
            return null;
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
                    return null;
                }
                throw new Error(`Auth failed: ${response.status}`);
            }
            
            const data = await response.json();
            const userData = data.user || data.data || data;
            updateUserUI(userData);
            return userData;
            
        } catch (error) {
            console.error('Auth check error:', error);
            try {
                const userData = JSON.parse(userStr);
                updateUserUI(userData);
                return userData;
            } catch (e) {
                return null;
            }
        }
    }
    
    // ===== UPDATE USER UI =====
    function updateUserUI(user) {
        document.querySelectorAll('.user-name, #username, .username-display').forEach(el => {
            if (el) el.textContent = user.full_name || user.name || 'User';
        });
        
        const pName = document.getElementById('pName');
        const pEmail = document.getElementById('pEmail');
        const pRole = document.getElementById('pRole');
        
        if (pName) pName.textContent = user.full_name || user.name || 'User';
        if (pEmail) pEmail.textContent = user.email || 'user@example.com';
        if (pRole) pRole.textContent = user.role?.name || 'Cashier';
        
        localStorage.setItem('auth_user', JSON.stringify(user));
    }
    
    // ===== LOGOUT =====
    async function logout() {
        const token = localStorage.getItem('auth_token');
        try {
            if (token) {
                await fetch(`${API_BASE_URL}/logout`, {
                    method: 'POST',
                    headers: { 
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/json'
                    }
                });
            }
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.clear();
            window.location.href = 'login.html';
        }
    }
    
    // ===== LOAD INVOICE CONFIGURATION FROM BACKEND =====
    let invoiceConfig = null;
    
    async function loadInvoiceConfig() {
        try {
            const token = localStorage.getItem('auth_token');
            if (!token) return null;
            
            const response = await fetch(`${API_BASE_URL}/invoice-configurations/default`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!response.ok) {
                if (response.status === 404) {
                    console.error('❌ No invoice configuration found!');
                    showToast('No invoice configuration found. Please create one in settings.', 'error');
                    return null;
                }
                throw new Error('Failed to load invoice configuration');
            }
            
            const result = await response.json();
            invoiceConfig = result.data;
            console.log('✅ Invoice config loaded:', invoiceConfig);
            return invoiceConfig;
            
        } catch (error) {
            console.error('Error loading invoice config:', error);
            showToast('Failed to load invoice configuration', 'error');
            return null;
        }
    }
    
    // ===== LOAD SALE DATA =====
    async function loadSaleData() {
        if (!saleId) {
            console.error('❌ No sale ID provided in URL');
            showToast('No sale ID provided', 'error');
            return null;
        }
        
        try {
            const token = localStorage.getItem('auth_token');
            if (!token) {
                window.location.href = 'login.html';
                return null;
            }
            
            const response = await fetch(`${API_BASE_URL}/sales/${saleId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!response.ok) {
                if (response.status === 401) {
                    localStorage.clear();
                    window.location.href = 'login.html';
                    return null;
                }
                if (response.status === 404) {
                    showToast('Sale not found', 'error');
                    return null;
                }
                throw new Error('Failed to load sale data');
            }
            
            const data = await response.json();
            const sale = data.data || data;
            
            if (!sale) {
                showToast('Sale data is empty', 'error');
                return null;
            }
            
            return transformSaleToInvoice(sale);
            
        } catch (error) {
            console.error('Error loading invoice:', error);
            showToast('Failed to load invoice data', 'error');
            return null;
        }
    }
    
    // ===== TRANSFORM SALE TO INVOICE =====
    function transformSaleToInvoice(sale) {
        const items = (sale.items || []).map((item, index) => ({
            name: item.product?.name || item.product_name || `Product ${index + 1}`,
            sku: item.product?.sku || 'N/A',
            qty: item.quantity || 0,
            price: parseFloat(item.unit_price) || 0,
            total: parseFloat(item.total_price) || (item.quantity * item.unit_price) || 0
        }));
        
        return {
            number: sale.invoice_number || `INV-${sale.id}`,
            date: sale.created_at || new Date().toISOString(),
            customer: {
                name: sale.customer?.full_name || sale.customer_name || 'Walk-in Customer',
                phone: sale.customer?.phone || 'N/A',
                email: sale.customer?.email || 'N/A',
                address: sale.customer?.address || 'N/A'
            },
            items: items,
            subtotal: parseFloat(sale.subtotal) || 0,
            discount: parseFloat(sale.discount_amount) || 0,
            vat: parseFloat(sale.tax_amount) || 0,
            total: parseFloat(sale.total_amount) || 0,
            payment_method: sale.payment_method || 'cash',
            cashier: sale.user?.full_name || 'Cashier',
            notes: sale.notes || 'No notes'
        };
    }
    
    // ===== FORMAT MONEY =====
    function formatMoney(amount) {
        return 'TZS ' + Number(amount).toLocaleString('en-TZ', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        });
    }
    
    // ===== FORMAT DATE =====
    function formatDate(dateString) {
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
    }
    
    // ===== STORE INVOICE DATA FOR PRINT =====
    let currentInvoice = null;
    
    // ===== UPDATE INVOICE DISPLAY =====
    function updateInvoiceDisplay(invoice) {
        currentInvoice = invoice;
        
        if (!invoice) {
            document.querySelector('.invoice-card').innerHTML = `
                <div style="text-align:center; padding: 60px 20px;">
                    <i class="fa-solid fa-file-invoice" style="font-size: 48px; color: #dc2626; margin-bottom: 20px;"></i>
                    <h2>Invoice Not Found</h2>
                    <p style="color: #6b7280;">The invoice you are looking for could not be found.</p>
                    <button onclick="window.location.href='view-sold-products.html'" style="margin-top: 20px; padding: 10px 24px; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer;">
                        <i class="fa-solid fa-arrow-left"></i> Back to Sales
                    </button>
                </div>
            `;
            return;
        }
        
        if (!invoiceConfig) {
            document.querySelector('.invoice-card').innerHTML = `
                <div style="text-align:center; padding: 60px 20px;">
                    <i class="fa-solid fa-gear" style="font-size: 48px; color: #f59e0b; margin-bottom: 20px;"></i>
                    <h2>Invoice Configuration Required</h2>
                    <p style="color: #6b7280;">Please configure invoice settings first.</p>
                    <button onclick="window.location.href='invoice-config.html'" style="margin-top: 20px; padding: 10px 24px; background: #f59e0b; color: white; border: none; border-radius: 6px; cursor: pointer;">
                        <i class="fa-solid fa-gear"></i> Configure Invoice
                    </button>
                </div>
            `;
            return;
        }
        
        // ===== COMPANY INFO (from config) =====
        const companyName = invoiceConfig.company_name || 'Company Name Not Set';
        const companyAddress = invoiceConfig.company_address || 'Address Not Set';
        const companyCity = invoiceConfig.company_city || 'City Not Set';
        const companyCountry = invoiceConfig.company_country || 'Country Not Set';
        const companyPhone = invoiceConfig.company_phone || 'Phone Not Set';
        const companyEmail = invoiceConfig.company_email || 'Email Not Set';
        const companyTin = invoiceConfig.company_tin || 'TIN Not Set';
        const companyWebsite = invoiceConfig.company_website || '';
        const invoiceFooter = invoiceConfig.invoice_footer_text || '';
        
        // ===== Update Company Name =====
        const heroTitle = document.querySelector('.invoice-hero-title h1');
        if (heroTitle) heroTitle.textContent = companyName;
        
        // ===== Update Company Info =====
        const bizName = document.querySelector('.biz-name');
        if (bizName) bizName.textContent = companyName;
        
        const bizLines = document.querySelector('.biz-lines');
        if (bizLines) {
            bizLines.innerHTML = `
                ${companyAddress}<br>
                ${companyCity}, ${companyCountry}<br>
                <b>Contact:</b> ${companyPhone}<br>
                <b>Email:</b> ${companyEmail}<br>
                <b>Website:</b> ${companyWebsite || 'N/A'}<br>
                <b>TIN:</b> ${companyTin}
            `;
        }
        
        // ===== Invoice Header =====
        const invNumber = document.getElementById('invoiceNumber');
        if (invNumber) invNumber.textContent = invoice.number;
        
        const invDate = document.getElementById('invoiceDate');
        if (invDate) invDate.textContent = formatDate(invoice.date);
        
        // ===== Customer details =====
        const billToPreview = document.getElementById('billToPreview');
        if (billToPreview) {
            billToPreview.innerHTML = `
                <div><strong>${invoice.customer.name}</strong></div>
                <div>${invoice.customer.phone}</div>
                <div>${invoice.customer.email}</div>
                <div>${invoice.customer.address}</div>
            `;
        }
        
        // ===== Invoice items =====
        const itemsBody = document.querySelector('.invoice-table tbody');
        if (itemsBody) {
            if (invoice.items.length === 0) {
                itemsBody.innerHTML = `
                    <tr>
                        <td colspan="5" style="text-align:center; padding: 20px; color: #6b7280;">
                            No items found for this invoice
                        </td>
                    </tr>
                `;
            } else {
                itemsBody.innerHTML = invoice.items.map((item, index) => `
                    <tr>
                        <td>${index + 1}</td>
                        <td>
                            <div>${item.name}</div>
                            <small style="color: #6b7280;">SKU: ${item.sku}</small>
                        </td>
                        <td class="num">${item.qty}</td>
                        <td class="num">${formatMoney(item.price)}</td>
                        <td class="num">${formatMoney(item.total)}</td>
                    </tr>
                `).join('');
            }
        }
        
        // ===== Summary =====
        const subtotalEl = document.getElementById('subTotal');
        if (subtotalEl) subtotalEl.textContent = formatMoney(invoice.subtotal);
        
        const discountEl = document.getElementById('discount');
        if (discountEl) discountEl.textContent = formatMoney(invoice.discount);
        
        const vatEl = document.getElementById('vat');
        if (vatEl) vatEl.textContent = formatMoney(invoice.vat);
        
        const grandTotalEl = document.getElementById('grandTotal');
        if (grandTotalEl) grandTotalEl.textContent = formatMoney(invoice.total) + ' TZS';
        
        // ===== Notes =====
        const notesEl = document.getElementById('invoiceNotes');
        if (notesEl) notesEl.textContent = invoice.notes;
        
        // ===== Set payment method =====
        initPaymentToggle(invoice);
    }
    
    // ===== PAYMENT TOGGLE =====
    function initPaymentToggle(invoice) {
        const radios = document.querySelectorAll('input[name="pay"]');
        const payCash = document.getElementById('payCash');
        const payBank = document.getElementById('payBank');
        const payMobile = document.getElementById('payMobile');
        const payCredit = document.getElementById('payCredit');
        
        // Get payment details from config ONLY - NO STATIC FALLBACKS
        const cashDetails = invoiceConfig?.cash_payment_details || 'Cash payment instructions not configured';
        const bankDetails = invoiceConfig?.bank_payment_details || 'Bank transfer instructions not configured';
        const mobileDetails = invoiceConfig?.mobile_payment_details || 'Mobile payment instructions not configured';
        
        const paymentContents = {
            cash: cashDetails,
            bank: bankDetails,
            mobile: mobileDetails,
            credit: `Credit Sale<br>Due Date: ${formatDate(new Date(Date.now() + 30*24*60*60*1000))}<br>Status: Pending Payment`
        };
        
        radios.forEach(radio => {
            radio.addEventListener("change", () => {
                if (payCash) payCash.style.display = 'none';
                if (payBank) payBank.style.display = 'none';
                if (payMobile) payMobile.style.display = 'none';
                if (payCredit) payCredit.style.display = 'none';
                
                const value = radio.value;
                if (value === 'cash' && payCash) {
                    payCash.style.display = 'block';
                    payCash.innerHTML = paymentContents.cash.replace(/\n/g, '<br>');
                } else if (value === 'bank' && payBank) {
                    payBank.style.display = 'block';
                    payBank.innerHTML = paymentContents.bank.replace(/\n/g, '<br>');
                } else if (value === 'mobile' && payMobile) {
                    payMobile.style.display = 'block';
                    payMobile.innerHTML = paymentContents.mobile.replace(/\n/g, '<br>');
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
    
    // ===== PRINT INVOICE - NOW 100% DYNAMIC =====
    function printInvoice() {
        const invoice = currentInvoice;
        const config = invoiceConfig;
        
        if (!invoice || !config) {
            showToast('Cannot print: Missing invoice data', 'error');
            return;
        }
        
        // Get payment method from selected radio
        const selectedRadio = document.querySelector('input[name="pay"]:checked');
        const paymentMethod = selectedRadio ? selectedRadio.value : invoice.payment_method.toLowerCase();
        
        // Get payment details based on selected method
        let paymentDetails = '';
        if (paymentMethod === 'cash') {
            paymentDetails = config.cash_payment_details || 'Cash payment instructions not configured';
        } else if (paymentMethod === 'bank') {
            paymentDetails = config.bank_payment_details || 'Bank transfer instructions not configured';
        } else if (paymentMethod === 'mobile') {
            paymentDetails = config.mobile_payment_details || 'Mobile payment instructions not configured';
        } else {
            paymentDetails = `Credit Sale<br>Due Date: ${formatDate(new Date(Date.now() + 30*24*60*60*1000))}<br>Status: Pending Payment`;
        }
        
        // Create print window
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Invoice ${invoice.number}</title>
                <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
                <style>
                    * { box-sizing: border-box; margin: 0; padding: 0; }
                    body { 
                        font-family: 'Arial', sans-serif; 
                        background: white; 
                        padding: 30px;
                        color: #333;
                    }
                    .invoice-print {
                        max-width: 800px;
                        margin: 0 auto;
                        background: white;
                        border: 1px solid #e5e7eb;
                        border-radius: 12px;
                        overflow: hidden;
                    }
                    .print-header {
                        background: #2563eb;
                        color: white;
                        padding: 30px;
                    }
                    .print-header h1 { font-size: 28px; margin-bottom: 5px; }
                    .print-header .sub { opacity: 0.9; font-size: 14px; }
                    .print-body { padding: 30px; }
                    .info-grid { 
                        display: grid; 
                        grid-template-columns: 1fr 1fr; 
                        gap: 30px;
                        margin-bottom: 30px;
                    }
                    .company-info p { margin: 5px 0; color: #4b5563; }
                    .invoice-meta {
                        background: #f3f4f6;
                        padding: 15px;
                        border-radius: 8px;
                    }
                    .invoice-meta p { margin: 5px 0; }
                    .payment-details {
                        background: #f0fdf4;
                        padding: 15px;
                        border-radius: 8px;
                        margin: 15px 0;
                        border-left: 4px solid #22c55e;
                    }
                    table { 
                        width: 100%; 
                        border-collapse: collapse;
                        margin: 20px 0;
                    }
                    th { 
                        background: #f3f4f6;
                        padding: 12px;
                        text-align: left;
                        font-size: 14px;
                    }
                    td { 
                        padding: 12px;
                        border-bottom: 1px solid #e5e7eb;
                    }
                    .num { text-align: right; }
                    .totals {
                        text-align: right;
                        margin-top: 20px;
                        padding-top: 20px;
                        border-top: 2px solid #e5e7eb;
                    }
                    .totals p { margin: 5px 0; }
                    .grand-total {
                        font-size: 20px;
                        font-weight: bold;
                        color: #2563eb;
                        margin-top: 10px;
                    }
                    .footer {
                        text-align: center;
                        margin-top: 30px;
                        padding-top: 20px;
                        border-top: 1px solid #e5e7eb;
                        color: #6b7280;
                    }
                    @media print {
                        body { padding: 0; }
                        .invoice-print { border: none; }
                    }
                </style>
            </head>
            <body>
                <div class="invoice-print">
                    <div class="print-header">
                        <h1>${config.company_name || 'Company Name'}</h1>
                        <div class="sub">TAX INVOICE</div>
                    </div>
                    
                    <div class="print-body">
                        <div class="info-grid">
                            <div class="company-info">
                                <p><strong>${config.company_address || ''}</strong></p>
                                <p>${config.company_city || ''}, ${config.company_country || ''}</p>
                                <p>Tel: ${config.company_phone || ''}</p>
                                <p>Email: ${config.company_email || ''}</p>
                                <p>TIN: ${config.company_tin || ''}</p>
                            </div>
                            <div class="invoice-meta">
                                <p><strong>Invoice No:</strong> ${invoice.number}</p>
                                <p><strong>Date:</strong> ${formatDate(invoice.date)}</p>
                                <p><strong>Cashier:</strong> ${invoice.cashier}</p>
                            </div>
                        </div>
                        
                        <div style="margin-bottom: 30px;">
                            <h3 style="margin-bottom: 10px;">Bill To:</h3>
                            <p><strong>${invoice.customer.name}</strong><br>
                            ${invoice.customer.phone}<br>
                            ${invoice.customer.email}<br>
                            ${invoice.customer.address}</p>
                        </div>
                        
                        <table>
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Product</th>
                                    <th>SKU</th>
                                    <th class="num">Qty</th>
                                    <th class="num">Price</th>
                                    <th class="num">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${invoice.items.map((item, index) => `
                                    <tr>
                                        <td>${index + 1}</td>
                                        <td>${item.name}</td>
                                        <td>${item.sku}</td>
                                        <td class="num">${item.qty}</td>
                                        <td class="num">${formatMoney(item.price)}</td>
                                        <td class="num">${formatMoney(item.total)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                        
                        <div class="payment-details">
                            <strong>Payment Method: ${paymentMethod.charAt(0).toUpperCase() + paymentMethod.slice(1)}</strong><br>
                            ${paymentDetails.replace(/\n/g, '<br>')}
                        </div>
                        
                        <div class="totals">
                            <p><strong>Subtotal:</strong> ${formatMoney(invoice.subtotal)}</p>
                            <p><strong>Discount:</strong> ${formatMoney(invoice.discount)}</p>
                            <p><strong>VAT (18%):</strong> ${formatMoney(invoice.vat)}</p>
                            <p class="grand-total"><strong>Grand Total:</strong> ${formatMoney(invoice.total)} TZS</p>
                        </div>
                        
                        <div style="margin-top: 20px;">
                            <p><strong>Notes:</strong> ${invoice.notes}</p>
                        </div>
                        
                        <div class="footer">
                            ${config.invoice_footer_text ? `<p>${config.invoice_footer_text}</p>` : ''}
                            ${config.company_website ? `<p>${config.company_website}</p>` : ''}
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
    }
    
    // ===== CREATE ACTION BUTTONS =====
    function createActionButtons() {
        if (document.getElementById('printInvoice')) return;
        
        const invoiceHero = document.querySelector('.invoice-hero');
        if (!invoiceHero) return;
        
        invoiceHero.style.position = 'relative';
        
        const btnContainer = document.createElement('div');
        btnContainer.style.cssText = `
            position: absolute;
            top: 20px;
            right: 20px;
            display: flex;
            gap: 10px;
            z-index: 100;
        `;
        
        btnContainer.innerHTML = `
            <button class="btn" id="printInvoice" style="padding: 8px 16px; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                <i class="fa-solid fa-print"></i> Print
            </button>
            <button class="btn ghost" id="downloadInvoice" style="padding: 8px 16px; background: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                <i class="fa-solid fa-download"></i> PDF
            </button>
        `;
        
        invoiceHero.appendChild(btnContainer);
        
        const invoiceCard = document.querySelector('.invoice-card');
        if (invoiceCard) {
            const footerBtnContainer = document.createElement('div');
            footerBtnContainer.style.cssText = `
                display: flex;
                justify-content: space-between;
                margin-top: 30px;
                padding: 20px;
                border-top: 1px solid #e5e7eb;
                flex-wrap: wrap;
                gap: 10px;
            `;
            
            footerBtnContainer.innerHTML = `
                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                    <button class="btn ghost" id="backToSales" style="padding: 8px 16px; background: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 6px; cursor: pointer;">
                        <i class="fa-solid fa-arrow-left"></i> Back to Sales
                    </button>
                </div>
                <div>
                    <span style="color: #6b7280; font-size: 14px;">Invoice ready for printing</span>
                </div>
            `;
            
            invoiceCard.appendChild(footerBtnContainer);
        }
        
        // ===== Event listeners =====
        document.getElementById('printInvoice')?.addEventListener('click', printInvoice);
        document.getElementById('downloadInvoice')?.addEventListener('click', printInvoice);
        
        document.getElementById('backToSales')?.addEventListener('click', () => {
            window.location.href = 'view-sold-products.html';
        });
    }
    
    // ===== AUTO YEAR IN FOOTER =====
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    
    // ===== MAIN EXECUTION =====
    async function init() {
        const user = await checkAuth();
        if (!user) return;
        
        // Load invoice configuration from backend
        await loadInvoiceConfig();
        
        // Load sale data
        const invoice = await loadSaleData();
        
        // If no invoice data, show error
        if (!invoice) {
            updateInvoiceDisplay(null);
            return;
        }
        
        // If no config, show error
        if (!invoiceConfig) {
            updateInvoiceDisplay(invoice);
            return;
        }
        
        // Update display with both sale and config data
        updateInvoiceDisplay(invoice);
        
        // Create action buttons
        createActionButtons();
        
        // ===== Logout =====
        const logoutBtn = document.getElementById('logoutBtn');
        const logoutConfirm = document.getElementById('logoutConfirm');
        
        if (logoutBtn) logoutBtn.addEventListener('click', logout);
        if (logoutConfirm) logoutConfirm.addEventListener('click', logout);
        
        // ===== User dropdown =====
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
        
        console.log('✅ Invoice page initialized with dynamic config (no static data)');
    }
    
    init();
});