
document.addEventListener("DOMContentLoaded", function () {

    // FORM ELEMENTS
    const invoiceForm = document.getElementById("invoiceForm");
    const itemsTableBody = document.getElementById("itemsTableBody");
    const addItemBtn = document.getElementById("addItemBtn");
    const issueDateInput = document.getElementById("issueDate");
    const dueDateInput = document.getElementById("dueDate");
    const vatRateInput = document.getElementById("vatRate");
    const formMessage = document.getElementById("formMessage");

    // TOTAL ELEMENTS
    const subtotalElement = document.getElementById("subtotal");
    const vatAmountElement = document.getElementById("vatAmount");
    const grandTotalElement = document.getElementById("grandTotal");

    // CURRENCY FORMAT
    function formatCurrency(amount) {
        return new Intl.NumberFormat("en-GB", {
            style: "currency",
            currency: "GBP"
        }).format(amount);
    }

    // ROUND TO TWO DECIMAL PLACES
    function roundMoney(amount) {
        return Math.round((amount + Number.EPSILON) * 100) / 100;
    }

    // GENERATE INVOICE NUMBER
    function generateInvoiceNumber() {
        const savedInvoices = JSON.parse(
            localStorage.getItem("invoiceflow_invoices") || "[]"
        );

        const year = new Date().getFullYear();
        const nextNumber = String(savedInvoices.length + 1).padStart(3, "0");

        return `INV-${year}-${nextNumber}`;
    }

    // SET DEFAULT DATES
    function setDefaultDates() {
        const today = new Date();
        const dueDate = new Date();

        dueDate.setDate(dueDate.getDate() + 14);

        const formatDate = date => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        };

        issueDateInput.value = formatDate(today);
        dueDateInput.value = formatDate(dueDate);

        dueDateInput.min = issueDateInput.value;
    }

    // DISPLAY GENERATED INVOICE NUMBER
    const invoiceNumberInput = document.getElementById("invoiceNumber");

    if (invoiceNumberInput) {
        invoiceNumberInput.value = generateInvoiceNumber();
    }

    setDefaultDates();

    // ADD AN INVOICE ITEM ROW
    function addInvoiceItem() {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <input
                    type="text"
                    class="item-description"
                    placeholder="Item description"
                    required
                >
            </td>

            <td>
                <input
                    type="number"
                    class="item-quantity"
                    value="1"
                    min="1"
                    step="1"
                    required
                >
            </td>

            <td>
                <input
                    type="number"
                    class="item-price"
                    value="0.00"
                    min="0"
                    step="0.01"
                    required
                >
            </td>

            <td class="item-total">
                £0.00
            </td>

            <td>
                <button
                    type="button"
                    class="remove-item-btn"
                    aria-label="Remove item"
                >
                    Remove
                </button>
            </td>
        `;

        itemsTableBody.appendChild(row);
        calculateTotals();
    }

    // CALCULATE SUBTOTAL, VAT AND GRAND TOTAL
    function calculateTotals() {
        let subtotal = 0;

        const rows = itemsTableBody.querySelectorAll("tr");

        rows.forEach(row => {
            const quantity = Number(
                row.querySelector(".item-quantity").value
            ) || 0;

            const price = Number(
                row.querySelector(".item-price").value
            ) || 0;

            const lineTotal = roundMoney(quantity * price);

            row.querySelector(".item-total").textContent =
                formatCurrency(lineTotal);

            subtotal = roundMoney(subtotal + lineTotal);
        });

        const vatRate = Number(vatRateInput.value) || 0;
        const vatAmount = roundMoney(subtotal * vatRate / 100);
        const grandTotal = roundMoney(subtotal + vatAmount);

        subtotalElement.textContent = formatCurrency(subtotal);
        vatAmountElement.textContent = formatCurrency(vatAmount);
        grandTotalElement.textContent = formatCurrency(grandTotal);

        return {
            subtotal,
            vatRate,
            vatAmount,
            grandTotal
        };
    }

    // GET INVOICE ITEMS
    function getInvoiceItems() {
        const rows = itemsTableBody.querySelectorAll("tr");
        const items = [];

        rows.forEach(row => {
            const description = row.querySelector(
                ".item-description"
            ).value.trim();

            const quantity = Number(
                row.querySelector(".item-quantity").value
            );

            const unitPrice = Number(
                row.querySelector(".item-price").value
            );

            items.push({
                description,
                quantity,
                unitPrice: roundMoney(unitPrice),
                lineTotal: roundMoney(quantity * unitPrice)
            });
        });

        return items;
    }

    // ADD FIRST ITEM WHEN PAGE LOADS
    addInvoiceItem();

    // ADD ITEM BUTTON
    addItemBtn.addEventListener("click", function () {
        addInvoiceItem();
    });

    // UPDATE TOTALS WHEN VALUES CHANGE
    itemsTableBody.addEventListener("input", function (event) {
        if (
            event.target.classList.contains("item-quantity") ||
            event.target.classList.contains("item-price")
        ) {
            calculateTotals();
        }
    });

    // REMOVE ITEM
    itemsTableBody.addEventListener("click", function (event) {
        if (event.target.classList.contains("remove-item-btn")) {

            const rows = itemsTableBody.querySelectorAll("tr");

            if (rows.length > 1) {
                event.target.closest("tr").remove();
                calculateTotals();
            } else {
                alert("An invoice must contain at least one item.");
            }
        }
    });

    // RECALCULATE WHEN VAT CHANGES
    vatRateInput.addEventListener("change", calculateTotals);

    // UPDATE MINIMUM DUE DATE
    issueDateInput.addEventListener("change", function () {
        dueDateInput.min = issueDateInput.value;

        if (dueDateInput.value < issueDateInput.value) {
            dueDateInput.value = issueDateInput.value;
        }
    });

    // DISPLAY FORM MESSAGES
    function showMessage(message, type) {
        formMessage.textContent = message;
        formMessage.className = `form-message ${type}`;
    }

    // SAVE INVOICE
    invoiceForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const clientName = document.getElementById("clientName").value.trim();
        const clientEmail = document.getElementById("clientEmail").value.trim();
        const clientAddress = document.getElementById("clientAddress").value.trim();
        const notes = document.getElementById("invoiceNotes").value.trim();

        const issueDate = issueDateInput.value;
        const dueDate = dueDateInput.value;

        // VALIDATE CLIENT DETAILS
        if (!clientName || !clientEmail || !clientAddress) {
            showMessage("Please complete all client details.", "error");
            return;
        }

        // VALIDATE DATES
        if (!issueDate || !dueDate || dueDate < issueDate) {
            showMessage(
                "The due date cannot be earlier than the issue date.",
                "error"
            );
            return;
        }

        // GET INVOICE ITEMS
        const items = getInvoiceItems();

        const invalidItem = items.some(item =>
            !item.description ||
            !Number.isInteger(item.quantity) ||
            item.quantity < 1 ||
            !Number.isFinite(item.unitPrice) ||
            item.unitPrice < 0
        );

        if (invalidItem) {
            showMessage(
                "Please check your invoice items and enter valid values.",
                "error"
            );
            return;
        }

        // CALCULATE FINANCIAL TOTALS
        const totals = calculateTotals();

        if (totals.subtotal <= 0) {
            showMessage(
                "Please enter an invoice amount greater than zero.",
                "error"
            );
            return;
        }

        // CREATE INVOICE OBJECT
        const invoice = {
            id: crypto.randomUUID(),
            invoiceNumber: generateInvoiceNumber(),

            clientName,
            clientEmail,
            clientAddress,

            issueDate,
            dueDate,

            vatRate: totals.vatRate,
            items,

            subtotal: totals.subtotal,
            vatAmount: totals.vatAmount,
            total: totals.grandTotal,

            notes,

            amountPaid: 0,
            status: "Unpaid",

            createdAt: new Date().toISOString()
        };

        // GET EXISTING INVOICES
        let savedInvoices = [];

        try {
            savedInvoices = JSON.parse(
                localStorage.getItem("invoiceflow_invoices") || "[]"
            );

            if (!Array.isArray(savedInvoices)) {
                savedInvoices = [];
            }

            // SAVE NEW INVOICE
            savedInvoices.push(invoice);

            localStorage.setItem(
                "invoiceflow_invoices",
                JSON.stringify(savedInvoices)
            );

        } catch (error) {
            console.error("Unable to save invoice:", error);

            showMessage(
                "Unable to save the invoice. Please try again.",
                "error"
            );

            return;
        }

        showMessage(
            "Invoice saved successfully! Redirecting to dashboard...",
            "success"
        );

        // RETURN TO DASHBOARD
        setTimeout(function () {
            window.location.href = "index.html";
        }, 1200);
    });

});
