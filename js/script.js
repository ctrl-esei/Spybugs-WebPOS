console.log("Spybugs POS script loaded");

(function () {
  "use strict";

  const API_BASE = "backend/";


  const ENDPOINTS = {
    login: API_BASE + "auth/login.php",
    orders: API_BASE + "api/orders.php",
    inventory: API_BASE + "api/inventory.php",
    analytics: API_BASE + "api/analytics.php",
  };

  async function fetchJson(url, options = {}) {
    try {
      const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        credentials: "include",    
        ...options,
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } catch (err) {
      console.error("fetchJson error:", err);
      return null;
    }
  }
  
  async function postJson(url, bodyObj) {
    return fetchJson(url, {
      method: "POST",
      credentials: "include",           
      body: JSON.stringify(bodyObj || {}),
    });
  }  

  
  function formatCurrency(value) {
    const num = Number(value || 0);
    if (isNaN(num)) return "₱0";
    return "₱" + num.toLocaleString("en-PH", { minimumFractionDigits: 0 });
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container) {
      alert(message);
      return;
    }

    const toast = document.createElement("div");
    toast.style.padding = "0.6rem 0.9rem";
    toast.style.borderRadius = "0.75rem";
    toast.style.color = "#fff";
    toast.style.fontSize = "0.8rem";
    toast.style.boxShadow = "0 8px 20px rgba(15,23,42,0.25)";
    toast.style.display = "flex";
    toast.style.alignItems = "center";
    toast.style.gap = "0.4rem";

    let bg = "#4b5563";
    if (type === "success") bg = "#16a34a";
    else if (type === "error") bg = "#dc2626";
    else if (type === "warning") bg = "#f97316";

    toast.style.background = bg;

    toast.innerHTML = `
      <span style="flex:1;">${message}</span>
      <button style="border:none; background:transparent; color:#f9fafb; cursor:pointer; font-size:0.8rem;">
        ×
      </button>
    `;

    const closeBtn = toast.querySelector("button");
    closeBtn.addEventListener("click", () => {
      container.removeChild(toast);
    });

    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentElement === container) {
        container.removeChild(toast);
      }
    }, 4000);
  }

  let deleteConfirmResolve = null;

  function initDeleteConfirmModal() {
    const modal   = document.getElementById("deleteConfirmModal");
    const btnYes  = document.getElementById("deleteConfirmYes");
    const btnNo   = document.getElementById("deleteConfirmCancel");
    const btnX    = document.getElementById("deleteConfirmCloseBtn");
    const textEl  = document.getElementById("deleteConfirmText");

    if (!modal || !btnYes || !btnNo) return;

    const closeModal = (result = false) => {
      modal.style.display = "none";
      if (deleteConfirmResolve) {
        deleteConfirmResolve(result);
        deleteConfirmResolve = null;
      }
    };

    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeModal(false);
      }
    });

    btnNo.addEventListener("click", () => closeModal(false));
    if (btnX) btnX.addEventListener("click", () => closeModal(false));
    btnYes.addEventListener("click", () => closeModal(true));
  }

  function openDeleteConfirm(orderId) {
    const modal  = document.getElementById("deleteConfirmModal");
    const textEl = document.getElementById("deleteConfirmText");
    if (!modal) return Promise.resolve(false);

    if (textEl) {
      textEl.textContent =
        `Are you sure you want to delete Order #${orderId}? This cannot be undone.`;
    }

    modal.style.display = "flex";

    return new Promise((resolve) => {
      deleteConfirmResolve = resolve;
    });
  }

  
  const MENU_ITEMS = [
    // A4
    { category: "Print Papers", name: "A4 - Students", price: 3 },
    { category: "Print Papers", name: "A4 - B&W", price: 5 },
    { category: "Print Papers", name: "A4 - Full Color", price: 10 },
    { category: "Print Papers", name: "A4 - Full Color Students", price: 8 },

    // Short
    { category: "Print Papers", name: "Short - Students", price: 3 },
    { category: "Print Papers", name: "Short - B&W", price: 5 },
    { category: "Print Papers", name: "Short - Full Color", price: 10 },
    { category: "Print Papers", name: "Short - Full Color Students", price: 8 },

    // Long
    { category: "Print Papers", name: "Long - Students", price: 3 },
    { category: "Print Papers", name: "Long - B&W", price: 5 },
    { category: "Print Papers", name: "Long - Full Color", price: 10 },
    { category: "Print Papers", name: "Long - Full Color Students", price: 8 },

    { category: "Print Papers", name: "Board Paper", price: 25 },
    { category: "Print Papers", name: "Board (Double-Sided)", price: 35 },
    { category: "Print Papers", name: "Glossy", price: 40 },
    { category: "Print Papers", name: "Glossy (Double-Sided)", price: 50 },
    { category: "Print Papers", name: "Sticker Paper", price: 35 },
    { category: "Print Papers", name: "Transparent Sticker", price: 35 },

    // Picture Packages
    { category: "Picture Packages", name: "Package 1: 3pcs 2x2, 4pcs 1x1", price: 55 },
    { category: "Picture Packages", name: "Package 2: 4pcs 2x2", price: 55 },
    { category: "Picture Packages", name: "Package 3: 4pcs Passport + 3pcs 1x1", price: 75 },
    { category: "Picture Packages", name: "Package 4: 2pcs 2x2, 2pcs Passport, 3pcs 1x1", price: 75 },
    { category: "Picture Packages", name: "Package 5: 2pcs 2x2 + 4pcs 1x1", price: 50 },
    { category: "Picture Packages", name: "Package 6: 10pcs 1x1", price: 50 },
    { category: "Picture Packages", name: "Package 7: 8pcs 1x1", price: 40 },
    { category: "Picture Packages", name: "Package 8: 6pcs Passport", price: 75 },
    { category: "Picture Packages", name: "Wallet Size", price: 20 },
    { category: "Picture Packages", name: "3R", price: 20 },
    { category: "Picture Packages", name: "4R", price: 30 },
    { category: "Picture Packages", name: "5R", price: 35 },

    // Online Assistance
    { category: "Online Assistance", name: "Police Clearance", price: 150 },
    { category: "Online Assistance", name: "Police Clearance (with payment)", price: 330 },
    { category: "Online Assistance", name: "SSS", price: 150 },
    { category: "Online Assistance", name: "NBI", price: 300 },
    { category: "Online Assistance", name: "Pag-ibig", price: 350 },
    { category: "Online Assistance", name: "E-Reg / PEOS", price: 250 },
    { category: "Online Assistance", name: "Passport", price: 1500 },
    { category: "Online Assistance", name: "PSA", price: 150 },
    { category: "Online Assistance", name: "Balik-Manggagawa", price: 250 },
    { category: "Online Assistance", name: "OEC", price: 250 },

    // Other Services
    { category: "Other Services", name: "Install MS Office", price: 350 },
    { category: "Other Services", name: "Format", price: 800 },
    { category: "Other Services", name: "PC Repair", price: 0 },
    { category: "Other Services", name: "Laminate ID", price: 25 },
    { category: "Other Services", name: "Laminate Half", price: 50 },
    { category: "Other Services", name: "Laminate Full", price: 80 },
    { category: "Other Services", name: "PVC Card", price: 100 },
    { category: "Other Services", name: "Layout", price: 0 },
    { category: "Other Services", name: "Resume", price: 50 },
    { category: "Other Services", name: "Typing (Rush)", price: 100 },
    { category: "Other Services", name: "Typing (Regular)", price: 50 },
  ];

  
  const ORDER_STATUS_FLOW = [
    { key: "pending",     label: "Pending",     icon: "📄" },
    { key: "in_progress", label: "In Progress", icon: "🔧" },
    { key: "completed",   label: "Completed",   icon: "🏁" },
    { key: "cancelled",   label: "Cancelled",   icon: "⛔" },
  ];
  
  const STATUS_MESSAGES = {
    pending: "📄 Your order has been received and is now in the queue for processing.",
    in_progress: "🔧 Your order is being worked on. Please wait while we prepare everything.",
    completed: "🏁 Your order is finished and ready. Thank you for choosing Spybugs!",
    cancelled: "⛔ This order has been cancelled. If this is unexpected, please contact us.",
  };
  
  const STATUS_BADGE_COLORS = {
    pending: "#fbbf24",
    in_progress: "#3b82f6",
    completed: "#10b981",
    cancelled: "#ef4444",
  };
  
  function getStatusMeta(statusRaw) {
    const raw = (statusRaw || "pending").toLowerCase();
    let mapped;
  
    switch (raw) {
      case "pending":
        mapped = "pending";
        break;
  
      case "in-queue":
      case "printing":
      case "ready":
      case "in_progress":
      case "in progress":
        mapped = "in_progress";
        break;
  
      case "released":
      case "completed":
      case "done":
        mapped = "completed";
        break;
  
      case "cancelled":
        mapped = "cancelled";
        break;
  
      default:
        mapped = "pending";
        break;
    }
  
    const idx = ORDER_STATUS_FLOW.findIndex((s) => s.key === mapped);
    const currentIndex = idx >= 0 ? idx : 0;
    const flowEntry = ORDER_STATUS_FLOW[currentIndex];
  
    
    const maxIndex = ORDER_STATUS_FLOW.length - 1;
    const fillPercent = maxIndex > 0 ? (currentIndex / maxIndex) * 100 : 0;
  
    const stepsHTML = ORDER_STATUS_FLOW.map((step, i) => `
      <div class="order-progress-step ${i === currentIndex ? "order-progress-step--active" : ""}">
        <div class="order-progress-dot"></div>
        <div class="order-progress-label">${step.label}</div>
      </div>
    `).join("");
  
    const timelineHTML = `
      <div class="order-progress">
        <div class="order-progress-track">
          <div class="order-progress-fill" style="width:${fillPercent}%;"></div>
        </div>
        <div class="order-progress-steps">
          ${stepsHTML}
        </div>
      </div>
    `;
  
    const timelineEl = document.getElementById("orderTimeline");
    if (timelineEl) {
      timelineEl.innerHTML = timelineHTML;
    }
  
    return {
      rawStatus: raw,
      currentStatus: mapped,
      currentIndex,
      flowEntry,
      message: STATUS_MESSAGES[mapped] || STATUS_MESSAGES.pending,
    };
  }  

 
  function isPrintPaperItemName(name = "") {
    return (
      name.includes("A4") ||
      name.includes("Short") ||
      name.includes("Long") ||
      name.includes("A3") ||
      name.includes("Board") ||
      name.includes("Glossy") ||
      name.includes("Sticker")
    );
  }

  function mapItemToPaper(itemName = "") {
    const name = itemName.toLowerCase();
  
    // Separate stocks
    if (name.includes("a4")) return "A4 Paper";
    if (name.includes("short")) return "Short Bond Paper";
    if (name.includes("long")) return "Long Bond Paper";
  
    // Others
    if (name.includes("a3")) return "A3 Paper";
    if (name.includes("board")) return "Board Paper";
    if (name.includes("glossy") || name.includes("photo")) return "Glossy Photo Paper";
    if (name.includes("transparent")) return "Transparent Sticker";
    if (name.includes("sticker")) return "Sticker Paper";
  
    return null;
  }  

  function isPrintPaperOrderItem(item) {
    const name = item.item_name || item.name || "";
    return (
      item.category === "Print Papers" ||
      item.category === "Picture Packages" ||
      !!item.paperType ||
      isPrintPaperItemName(name)
    );
  }
  
    
  const STOCK_UNIT_LABEL = "packs";

  let activeStockItem = null;
  let stockModalBaseQty = 0;

  function updateStockModalDisplay() {
    const amountInput = document.getElementById("stockAdjustAmountInput");
    const newValueEl = document.getElementById("stockAdjustNewValue");

    if (!amountInput || !newValueEl) return;

    const adj = parseInt(amountInput.value || "0", 10) || 0;
    const newVal = stockModalBaseQty + adj;
    newValueEl.textContent = String(newVal);
  }

  function openStockAdjustModal(item) {
    const modal = document.getElementById("stockAdjustModal");
    if (!modal) return;

    activeStockItem = item;
    stockModalBaseQty = getStockQuantity(item);

    const nameEl = document.getElementById("stockAdjustItemName");
    const currentEl = document.getElementById("stockAdjustCurrentValue");
    const amountInput = document.getElementById("stockAdjustAmountInput");
    const newValueEl = document.getElementById("stockAdjustNewValue");
    const unit1 = document.getElementById("stockAdjustUnitLabel");
    const unit2 = document.getElementById("stockAdjustUnitLabel2");

    if (nameEl) nameEl.textContent = item.name || "Item";
    if (currentEl) currentEl.textContent = String(stockModalBaseQty);
    if (amountInput) amountInput.value = "0";
    if (newValueEl) newValueEl.textContent = String(stockModalBaseQty);
    if (unit1) unit1.textContent = STOCK_UNIT_LABEL;
    if (unit2) unit2.textContent = STOCK_UNIT_LABEL;

    modal.style.display = "flex";
  }

  function closeStockAdjustModal() {
    const modal = document.getElementById("stockAdjustModal");
    if (modal) {
      modal.style.display = "none";
    }
    activeStockItem = null;
    stockModalBaseQty = 0;
  }

  function initStockAdjustModal() {
    const modal = document.getElementById("stockAdjustModal");
    if (!modal) return;

    const amountInput = document.getElementById("stockAdjustAmountInput");
    const minusBtn = document.getElementById("stockAdjustMinusBtn");
    const plusBtn = document.getElementById("stockAdjustPlusBtn");
    const closeBtn = document.getElementById("stockAdjustCloseBtn");
    const cancelBtn = document.getElementById("stockAdjustCancelBtn");
    const applyBtn = document.getElementById("stockAdjustApplyBtn");

    if (amountInput) {
      amountInput.addEventListener("input", updateStockModalDisplay);
    }
    if (minusBtn) {
      minusBtn.addEventListener("click", () => {
        const cur = parseInt(amountInput.value || "0", 10) || 0;
        amountInput.value = String(cur - 1);
        updateStockModalDisplay();
      });
    }
    if (plusBtn) {
      plusBtn.addEventListener("click", () => {
        const cur = parseInt(amountInput.value || "0", 10) || 0;
        amountInput.value = String(cur + 1);
        updateStockModalDisplay();
      });
    }

    const doClose = () => closeStockAdjustModal();

    if (closeBtn) closeBtn.addEventListener("click", doClose);
    if (cancelBtn) cancelBtn.addEventListener("click", doClose);

    // Click outside panel closes too
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeStockAdjustModal();
      }
    });

    if (applyBtn) {
      applyBtn.addEventListener("click", async () => {
        if (!activeStockItem) {
          closeStockAdjustModal();
          return;
        }

        const amount = parseInt(amountInput.value || "0", 10) || 0;
        if (!amount) {
          showToast("Enter an adjustment amount (can be negative).", "error");
          return;
        }

        const id = activeStockItem.id;
        const res = await updateInventoryQuantityBackend(id, amount);
        if (!res || res.status !== "success") {
          showToast(
            res && res.message
              ? res.message
              : "Failed to update inventory.",
            "error"
          );
          return;
        }

        const stamp = new Date().toLocaleString();
        const line = `${stamp}: ${
          amount > 0 ? "+" : ""
        }${amount} ${STOCK_UNIT_LABEL} (stock adjustment)`;
        if (!inventoryChangeLogs[id]) inventoryChangeLogs[id] = [];
        inventoryChangeLogs[id].push(line);

        showToast("Inventory updated.", "success");
        closeStockAdjustModal();
        await reloadInventory();
      });
    }
  }

  function initOrdersTab() {
    const filterSelect = document.getElementById("orderFilter");
    const payFilterSelect = document.getElementById("paymentFilter");
    if (!filterSelect) return;
  
    filterSelect.addEventListener("change", () => {
      renderOrdersList();
    });
  
    if (payFilterSelect) {
      payFilterSelect.addEventListener("change", () => {
        renderOrdersList();
      });
    }
  }


  let currentOrders = [];
  let currentInventory = [];
  let currentOrderItems = [];
  let currentAnalyticsFilter = { range: "all" };

  let revenueByCategoryChart = null;
  let orderStatusChart = null;

  const inventoryChangeLogs = {}; 

  // Show only stock-tracking items (reorder_level > 0) by default
  let showOnlyStockableItems = true;
  const storedStockable = sessionStorage.getItem("spybugsShowOnlyStockableItems");
  if (storedStockable === "0") {
    showOnlyStockableItems = false;
  }

  function getStockQuantity(item) {
    return Number(item.stock_quantity ?? item.quantity ?? 0);
  }

  function getUnitPrice(item) {
    return Number(item.unit_price ?? item.price ?? 0);
  }

  function getReorderLevel(item) {
    return Number(
      item.reorder_level ??
      item.reorderLevel ??
      item.low_stock_threshold ??
      item.lowStockThreshold ??
      0
    );
  }

  function isStockTrackedItem(item) {
    return getReorderLevel(item) > 0;
  }

 
  async function getOrdersFromBackend() {
    const data = await fetchJson(ENDPOINTS.orders);
    return data;
  }

  async function createOrderInBackend(payload) {
    const data = await postJson(ENDPOINTS.orders, {
      action: "create",
      ...payload,
    });
    return data;
  }

  async function updateOrderInBackend(id, payload) {
    const data = await postJson(ENDPOINTS.orders, {
      action: "update",
      id,
      ...payload,
    });
    return data;
  }

  async function trackOrderFromBackend(reference) {
    const data = await postJson(ENDPOINTS.orders, {
      action: "track",
      reference,
    });
    return data;
  }


  async function getInventoryFromBackend() {
    const data = await fetchJson(ENDPOINTS.inventory, {
      method: "GET",
      credentials: "include"
    });
    return data;
  }  

  async function saveInventoryItemBackend(item) {
    const action = item.id ? "update" : "create";

    const payload = {
      action,
      id: item.id || null,
      name: item.name,
      category: item.category,
      quantity: item.quantity,
      unit_price: item.unit_price,
      reorder_level: item.reorder_level,
    };

    return postJson(ENDPOINTS.inventory, payload);
  }

  async function updateInventoryQuantityBackend(id, delta) {
    const payload = {
      action: "adjust_quantity",
      id,
      delta,
    };
    return postJson(ENDPOINTS.inventory, payload);
  }

  async function deleteInventoryItemBackend(id) {
    const payload = {
      action: "delete",
      id,
    };
    return postJson(ENDPOINTS.inventory, payload);
  }

 
    async function getAnalyticsFromBackend(params = {}) {
    const url = new URL(ENDPOINTS.analytics, window.location.href);

    const range = params.range || currentAnalyticsFilter.range || "all";
    url.searchParams.set("range", range);

    if (range === "custom") {
        if (params.from) url.searchParams.set("from", params.from);
        if (params.to)   url.searchParams.set("to", params.to);
    }

    if (range === "specific-month") {
        if (params.month) url.searchParams.set("month", String(params.month));
        if (params.year)  url.searchParams.set("year",  String(params.year));
    }

    return fetchJson(url.toString());
    }



  function updateOrderSummaryUI() {
    const emptyState = document.getElementById("orderSummaryEmpty");
    const wrapper = document.getElementById("orderItemsWrapper");
    const listEl = document.getElementById("orderItemsList");
    const totalEl = document.getElementById("orderTotalAmount");
    const subtotalEl = document.getElementById("orderSubtotalAmount");
    const discountInput = document.getElementById("orderDiscountInput");

    if (!listEl || !totalEl || !emptyState || !wrapper) return;

    if (currentOrderItems.length === 0) {
      emptyState.style.display = "block";
      wrapper.style.display = "none";

      if (subtotalEl) subtotalEl.textContent = formatCurrency(0);
      if (totalEl) totalEl.textContent = formatCurrency(0);
      if (discountInput) discountInput.value = "0";

      return;
    }

    emptyState.style.display = "none";
    wrapper.style.display = "block";
    listEl.innerHTML = "";

    let subtotal = 0;
    currentOrderItems.forEach((item, index) => {
      const lineTotal =
        typeof item.totalPrice === "number"
          ? item.totalPrice
          : item.price * item.quantity;
      subtotal += lineTotal;

      const isPrintPaper = isPrintPaperOrderItem(item);
      const pagesLabel =
        isPrintPaper && item.totalPages ? ` (${item.totalPages} pages)` : "";

      const row = document.createElement("div");
      row.className = "card";
      row.style.marginBottom = "0.5rem";

      row.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
          <div>
            <div style="font-weight:600; font-size:0.9rem;">${item.name}${pagesLabel}</div>
            <div style="font-size:0.8rem; color:#6b7280;">
              ${formatCurrency(item.price)} ${
        isPrintPaper && item.pages
          ? `× ${item.pages} pages × ${item.quantity} set(s)`
          : `× ${item.quantity}`
      }
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:600; margin-bottom:0.25rem;">
              ${formatCurrency(lineTotal)}
            </div>
            <button class="btn btn-sm" data-remove-index="${index}"
                    style="background:#fee2e2; color:#b91c1c;">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
      `;

      listEl.appendChild(row);
    });

    if (subtotalEl) {
      subtotalEl.textContent = formatCurrency(subtotal);
    }

    let discount = 0;
    if (discountInput) {
      discount = parseFloat(discountInput.value || "0") || 0;
      if (discount < 0) discount = 0;
      if (discount > subtotal) discount = subtotal;
    }

    const grandTotal = subtotal - discount;
    if (totalEl) {
      totalEl.textContent = formatCurrency(grandTotal);
    }

    listEl.querySelectorAll("[data-remove-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-remove-index"), 10);
        if (!isNaN(idx)) {
          currentOrderItems.splice(idx, 1);
          updateOrderSummaryUI();
        }
      });
    });
  }

  function buildPaperRequirements(orderItems) {
    const requirements = {}; // { "A4 Paper" or "3R Photo Paper": {needed, invItem} }
  
    orderItems.forEach((item) => {
      const category = item.category || "";
      const totalPages =
        item.totalPages ??
        (item.pages ? item.pages * item.quantity : item.quantity);
  
      if (!totalPages || totalPages <= 0) return;
  
      let paperType = null;
  
      // Picture Packages: use the selected paperType from the form
      if (category === "Picture Packages" && item.paperType) {
        paperType = item.paperType;
      } else if (isPrintPaperOrderItem(item)) {
        // Print Papers: map from item name like before
        paperType = mapItemToPaper(item.name);
      }
  
      if (!paperType) return;
  
      if (!requirements[paperType]) {
        requirements[paperType] = { needed: 0, invItem: null };
      }
      requirements[paperType].needed += totalPages;
    });
  
    Object.keys(requirements).forEach((paperType) => {
      const invItem = currentInventory.find(
        (i) => (i.name || "").toLowerCase() === paperType.toLowerCase()
      );
      requirements[paperType].invItem = invItem || null;
    });
  
    return requirements;
  }  

    function checkInventoryForOrder(orderItems) {
    // Just calculate requirements, never block the order.
    const reqs = buildPaperRequirements(orderItems);

    return {
        ok: true,
        requirements: reqs,
        message: null,
    };
    }

    async function applyInventoryDeduction(requirements) {
    // Calculator-only: do NOT update inventory in the backend.

    if (!requirements || Object.keys(requirements).length === 0) {
        // Optional toast, you can remove if you don't want it
        showToast("Order created. No paper requirements calculated.", "success");
        return;
    }

    // Optional: show how many sheets are needed per paper type
    const summary = [];
    for (const [paperType, info] of Object.entries(requirements)) {
        const needed = info.needed || 0;
        if (!needed) continue;
        summary.push(`${paperType}: ${needed} sheets`);
    }

    console.log("Paper requirements (no inventory deduction):", requirements);

    if (summary.length) {
        showToast(
        "Order created. Paper needed → " + summary.join(" • "),
        "success"
        );
    } else {
        showToast("Order created.", "success");
    }

 
    }
    
  function initCreateOrderTab() {
    const categorySelect = document.getElementById("categorySelect");
    const itemSelect = document.getElementById("itemSelect");
    const pagesWrapper = document.getElementById("pagesInputWrapper");
    const pagesInput = document.getElementById("pagesInput");
    const paperTypeWrapper = document.getElementById("paperTypeWrapper");
    const paperTypeSelect = document.getElementById("paperTypeSelect");
    const quantityInput = document.getElementById("quantityInput");
    const addItemBtn = document.getElementById("addItemBtn");
    const createOrderBtn = document.getElementById("createOrderBtn");
    const customerNameInput = document.getElementById("customerNameInput");
    const discountInput = document.getElementById("orderDiscountInput");
  
    if (
      !categorySelect ||
      !itemSelect ||
      !quantityInput ||
      !addItemBtn ||
      !createOrderBtn
    ) {
      return; // not on admin.html or missing elements
    }
  
    // Update total when discount changes
    if (discountInput) {
      discountInput.addEventListener("input", () => {
        updateOrderSummaryUI();
      });
    }
  
    function validateAddItemButton() {
      const category = categorySelect.value;
      const hasItem = itemSelect.value !== "";
      const qtyValid = Number(quantityInput.value) > 0;
  
      let pagesValid = true;
      let paperValid = true;
  
      if (category === "Print Papers" || category === "Picture Packages") {
        pagesValid = Number(pagesInput.value) > 0;
      }
      if (category === "Picture Packages") {
        paperValid = paperTypeSelect.value !== "";
      }
  
      addItemBtn.disabled = !(
        category &&
        hasItem &&
        qtyValid &&
        pagesValid &&
        paperValid
      );
    }
  
    function populateItemsForCategory() {
      const category = categorySelect.value;
      itemSelect.innerHTML = `<option value="">Select item</option>`;
  
      if (!category) {
        addItemBtn.disabled = true;
        return;
      }
  
      const filtered = MENU_ITEMS.filter((m) => m.category === category);
      filtered.forEach((item, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx); // index within this filtered list
        opt.textContent = `${item.name} (${formatCurrency(item.price)})`;
        itemSelect.appendChild(opt);
      });
  
      addItemBtn.disabled = true;
    }
  
    // Category change: show/hide fields + repopulate items
    categorySelect.addEventListener("change", () => {
      const category = categorySelect.value;
  
      // Pages visible for Print Papers and Picture Packages
      if (category === "Print Papers" || category === "Picture Packages") {
        if (pagesWrapper) pagesWrapper.style.display = "block";
      } else {
        if (pagesWrapper) pagesWrapper.style.display = "none";
        if (pagesInput) pagesInput.value = "";
      }
  
      // Paper type only for Picture Packages
      if (category === "Picture Packages") {
        if (paperTypeWrapper) paperTypeWrapper.style.display = "block";
      } else {
        if (paperTypeWrapper) paperTypeWrapper.style.display = "none";
        if (paperTypeSelect) paperTypeSelect.value = "";
      }
  
      populateItemsForCategory();
      validateAddItemButton();
    });
  
    // Other input listeners for validation
    if (itemSelect) {
      itemSelect.addEventListener("change", validateAddItemButton);
    }
    if (quantityInput) {
      quantityInput.addEventListener("input", validateAddItemButton);
    }
    if (pagesInput) {
      pagesInput.addEventListener("input", validateAddItemButton);
    }
    if (paperTypeSelect) {
      paperTypeSelect.addEventListener("change", validateAddItemButton);
    }
  
    // Add Item
    addItemBtn.addEventListener("click", () => {
      const category = categorySelect.value;
      const selectedIndex = itemSelect.value;
      const qty = parseInt(quantityInput.value, 10) || 1;
  
      if (!category || selectedIndex === "" || qty <= 0) return;
  
      const filtered = MENU_ITEMS.filter((m) => m.category === category);
      const menuItem = filtered[selectedIndex];
      if (!menuItem) return;
  
      let pages = null;
      let totalPages = null;
      let totalPrice = null;
      let paperType = null;
  
      if (category === "Print Papers" || category === "Picture Packages") {
        pages = parseInt(pagesInput.value, 10) || 0;
        if (!pages || pages <= 0) {
          showToast("Please enter number of pages.", "error");
          return;
        }
        totalPages = pages * qty;
      }
  
      if (category === "Picture Packages") {
        paperType = paperTypeSelect.value || null;
        if (!paperType) {
          showToast("Please select paper type.", "error");
          return;
        }
      }
  
      if (totalPages !== null) {
        totalPrice = totalPages * menuItem.price;
      } else {
        totalPrice = menuItem.price * qty;
      }
  
      // Merge with existing same item (same category, name, pages, paperType)
      const existing = currentOrderItems.find(
        (i) =>
          i.name === menuItem.name &&
          i.category === menuItem.category &&
          (pages ? i.pages === pages : true) &&
          (paperType ? i.paperType === paperType : true)
      );
  
      if (existing) {
        existing.quantity += qty;
        if (totalPages !== null) {
          existing.totalPages = (existing.totalPages || 0) + totalPages;
        }
        existing.totalPrice += totalPrice;
      } else {
        currentOrderItems.push({
          category: menuItem.category,
          name: menuItem.name,
          price: menuItem.price,
          pages: pages || null,
          totalPages: totalPages || null,
          quantity: qty,
          totalPrice,
          paperType: paperType || null,
        });
      }
  
      updateOrderSummaryUI();
      showToast("Item added to order.", "success");
  
      quantityInput.value = "1";
      // pagesInput.value = "";
      validateAddItemButton();
    });
  
    // Create Order
    createOrderBtn.addEventListener("click", async () => {
      const customerName = customerNameInput?.value.trim();
      if (!customerName) {
        showToast("Please enter customer name.", "error");
        return;
      }
  
      if (currentOrderItems.length === 0) {
        showToast("Add at least one item.", "error");
        return;
      }
  
      const invCheck = checkInventoryForOrder(currentOrderItems);
      if (!invCheck.ok) {
        showToast(invCheck.message, "error");
        return;
      }
  
      const subtotal = currentOrderItems.reduce((sum, item) => {
        const lineTotal =
          typeof item.totalPrice === "number"
            ? item.totalPrice
            : item.price * item.quantity;
        return sum + lineTotal;
      }, 0);
  
      let discount = 0;
      if (discountInput) {
        discount = parseFloat(discountInput.value || "0") || 0;
        if (discount < 0) discount = 0;
        if (discount > subtotal) discount = subtotal;
      }
  
      const total = subtotal - discount;
  
      const payload = {
        customer_name: customerName,
        discount,
        subtotal,
        total,
        items: currentOrderItems.map((i) => ({
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          pages: i.pages,
          total_pages: i.totalPages,
          total_price:
            typeof i.totalPrice === "number"
              ? i.totalPrice
              : i.price * i.quantity,
          category: i.category,
          paper_type: i.paperType || null,
        })),
      };
  
      const data = await createOrderInBackend(payload);
      if (!data || data.status !== "success" || !data.order) {
        showToast(
          (data && data.message) || "Failed to create order.",
          "error"
        );
        return;
      }
  
      const order = data.order;
  
      // Deduct inventory
      await applyInventoryDeduction(invCheck.requirements);
  
      // Reset UI
      currentOrderItems = [];
      if (customerNameInput) customerNameInput.value = "";
      if (quantityInput) quantityInput.value = "1";
      if (pagesInput) pagesInput.value = "";
      if (paperTypeSelect) paperTypeSelect.value = "";
      if (categorySelect) categorySelect.value = "";
      if (itemSelect) itemSelect.innerHTML = `<option value="">Select item</option>`;
      if (addItemBtn) addItemBtn.disabled = true;
      if (discountInput) discountInput.value = "0";
      if (pagesWrapper) pagesWrapper.style.display = "none";
      if (paperTypeWrapper) paperTypeWrapper.style.display = "none";
  
      updateOrderSummaryUI();
  
      showToast(`Order ${order.id} created successfully!`, "success");
  
      await reloadOrders();
  
      const ordersTabButton = document.querySelector(
        '.tab-button[data-tab="tab-orders"]'
      );
      if (ordersTabButton) {
        ordersTabButton.click();
      }
    });
  }  

  
  function renderOrdersList() {
    const listEl = document.getElementById("ordersList");
    const filterSelect = document.getElementById("orderFilter");
    const payFilterSelect = document.getElementById("paymentFilter");
    if (!listEl || !filterSelect) return;
  
    listEl.innerHTML = "";
  
    const statusFilter  = (filterSelect.value || "all").toLowerCase();
    const paymentFilter = (payFilterSelect ? payFilterSelect.value : "all").toLowerCase();
  
    const filtered = currentOrders.filter((o) => {
      const meta = getStatusMeta(o.status);
      const payStatus = (o.payment_status || "unpaid").toLowerCase();
  
      if (statusFilter !== "all" && meta.currentStatus !== statusFilter) {
        return false;
      }

      if (paymentFilter !== "all" && payStatus !== paymentFilter) {
        return false;
      }
  
      return true;
    });
  
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "card";
      empty.innerHTML = `<p style="font-size:0.85rem;">No orders found.</p>`;
      listEl.appendChild(empty);
      return;
    }  
  
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "card";
      empty.innerHTML = `<p style="font-size:0.85rem;">No orders found.</p>`;
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach((order) => {
      const card = document.createElement("div");
      card.className = "card";
      card.style.marginBottom = "0.75rem";

      const statusMeta = getStatusMeta(order.status);
      const statusColor =
        STATUS_BADGE_COLORS[statusMeta.currentStatus] || "#6b7280";

      const payStatus = (order.payment_status || "unpaid").toLowerCase();
      let paymentColor = "#f97316";
      if (payStatus === "paid") paymentColor = "#16a34a";
      else if (payStatus === "partial") paymentColor = "#0ea5e9";

      const date = new Date(order.created_at || order.date);
      const prettyDate = isNaN(date.getTime())
        ? order.created_at || order.date
        : date.toLocaleString();

      const itemsHtml = (order.items || [])
        .map((it) => {
          const totalPrice =
            it.line_total ??
            it.total_price ??
            it.totalPrice ??
            Number(it.unit_price || it.price || 0) * (it.quantity || 0);
          const pages = it.total_pages ?? it.totalPages ?? it.pages ?? null;
          const labelExtra = pages ? ` (${pages} pages)` : "";
          return `<li style="font-size:0.8rem;">
            ${(it.item_name || it.name)}${labelExtra} × ${it.quantity}
            - ${formatCurrency(totalPrice)}
          </li>`;
        })
        .join("");

      const ref = order.reference || order.id;

      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem;">
          <div>
            <div style="font-weight:700; font-size:0.95rem; color: #FF0000;">${ref}</div>
            <div style="font-size:0.85rem; color: #ffff;">${order.customer_name}</div>
            <div style="font-size:0.75rem; color: #ffff;">${prettyDate}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:700; font-size:1rem;">
              ${formatCurrency(order.total_amount || order.total)}
            </div>
            <div style="margin-top:0.35rem;">
              <span style="
                display:inline-block;
                font-size:0.7rem;
                padding:0.15rem 0.5rem;
                border-radius:999px;
                background:${statusColor}20;
                color:${statusColor};
                margin-bottom:0.15rem;">
                ${statusMeta.flowEntry.label}
              </span>
              <br>
              <span style="
                display:inline-block;
                font-size:0.7rem;
                padding:0.15rem 0.5rem;
                border-radius:999px;
                background:${paymentColor}20;
                color:${paymentColor};">
                ${order.payment_status || "unpaid"}
              </span>
            </div>
          </div>
        </div>

        <div style="margin-top:0.75rem; background:rgba(236,72,153,0.03); border-radius:0.75rem; padding:0.5rem 0.75rem;">
          <div style="font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Order Items:</div>
          <ul style="margin:0; padding-left:1.1rem;">
            ${itemsHtml}
          </ul>
        </div>

        <div style="margin-top:0.75rem; display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center; justify-content:space-between;">
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; font-size:0.8rem;">
            <label>Status:
              <select class="select order-status-select" data-order-id="${order.id}">
                <option value="pending" ${statusMeta.currentStatus === "pending" ? "selected" : ""}>Pending</option>
                <option value="in_progress" ${statusMeta.currentStatus === "in_progress" ? "selected" : ""}>In Progress</option>
                <option value="completed" ${statusMeta.currentStatus === "completed" ? "selected" : ""}>Completed</option>
                <option value="cancelled" ${statusMeta.currentStatus === "cancelled" ? "selected" : ""}>Cancelled</option>
              </select>
            </label>
          </div>

          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; font-size:0.8rem;">
            <label>Payment:
              <select class="select order-payment-select" data-order-id="${order.id}">
                <option value="unpaid" ${payStatus === "unpaid" ? "selected" : ""}>Unpaid</option>
                <option value="partial" ${payStatus === "partial" ? "selected" : ""}>Partial</option>
                <option value="paid" ${payStatus === "paid" ? "selected" : ""}>Paid</option>
              </select>
            </label>

            <button class="btn btn-danger btn-delete-sm" data-delete-order="${order.id}">
              <i class="fa-solid fa-trash"></i>
            </button>

          </div>
        </div>
      `;

      listEl.appendChild(card);
    });

    listEl.querySelectorAll(".order-status-select").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const id = sel.getAttribute("data-order-id");
        const newStatus = sel.value;

        const data = await updateOrderInBackend(id, { status: newStatus });
        if (!data || data.status !== "success") {
          showToast("Failed to update order status.", "error");
          return;
        }
        showToast(`Order ${id} status updated.`, "success");
        await reloadOrders();
      });
    });

    listEl.querySelectorAll(".order-payment-select").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const id = sel.getAttribute("data-order-id");
        const newPayment = sel.value;

        const data = await updateOrderInBackend(id, {
          payment_status: newPayment,
        });
        if (!data || data.status !== "success") {
          showToast("Failed to update payment status.", "error");
          return;
        }
        showToast(`Order ${id} payment updated.`, "success");
        await reloadOrders();
      });
    });

    listEl.querySelectorAll("[data-delete-order]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-delete-order");
    
        const confirmed = await openDeleteConfirm(id);
        if (!confirmed) return;
    
        const data = await postJson(ENDPOINTS.orders, {
          action: "delete",
          id,
        });
    
        if (!data || data.status !== "success") {
          showToast(data?.message || "Failed to delete order.", "error");
          return;
        }
    
        showToast(`Order #${id} deleted.`, "success");
        await reloadOrders();
        updateAnalytics();
      });
    });     
  }

  async function updateAnalytics(params) {
    const statTotalRevenue = document.getElementById("statTotalRevenue");
    const statTotalOrders = document.getElementById("statTotalOrders");
    const statPendingPayments = document.getElementById("statPendingPayments");
    const statCustomers = document.getElementById("statCustomers");
    const activeLabelEl = document.getElementById("analyticsActiveLabel");

    if (
      !statTotalRevenue ||
      !statTotalOrders ||
      !statPendingPayments ||
      !statCustomers
    ) {
      return;
    }


    if (params) {
        currentAnalyticsFilter = {
        ...currentAnalyticsFilter,
        ...params,
        };
    }

    const data = await getAnalyticsFromBackend(currentAnalyticsFilter);
    if (!data || data.status !== "success" || !data.analytics) {
        console.error("Failed to load backend analytics:", data);
        return;
    }

    const {
        totalRevenue,
        totalOrders,
        pendingPayments,
        customers,
        statusCounts,
        categoryTotals,
    } = data.analytics;

    statTotalRevenue.textContent = formatCurrency(totalRevenue || 0);
    statTotalOrders.textContent = String(totalOrders || 0);
    statPendingPayments.textContent = formatCurrency(pendingPayments || 0);
    statCustomers.textContent = String(customers || 0);

    if (activeLabelEl && data.meta && data.meta.label) {
        activeLabelEl.textContent = "Showing: " + data.meta.label;
    } else {
        activeLabelEl.textContent = "Showing: " + (currentAnalyticsFilter.range || "all");
    }

    if (typeof Chart !== "undefined") {
    const ctx1 = document.getElementById("revenueByCategoryChart");
    const ctx2 = document.getElementById("orderStatusChart");


    if (ctx1 && categoryTotals) {
        const catLabels = Object.keys(categoryTotals);
        const catValues = Object.values(categoryTotals);

    if (revenueByCategoryChart) {
      revenueByCategoryChart.destroy();
    }
    revenueByCategoryChart = new Chart(ctx1, {
      type: "bar",
      data: {
        labels: catLabels,
        datasets: [
          {
            label: "Revenue",
            data: catValues,
            
            backgroundColor: "#3b82f6",
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            titleColor: "#ffffff",
            bodyColor: "#ffffff",
          },
        },
        scales: {
          x: {
            ticks: {
              color: "#ffffff",       
            },
            grid: {
              color: "rgba(255,255,255,0.08)", 
            },
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: "#ffffff",       
            },
            grid: {
              color: "rgba(255,255,255,0.08)", 
            },
          },
        },
      },
    });
  }

  if (ctx2 && statusCounts) {
    if (orderStatusChart) {
      orderStatusChart.destroy();
    }

    const labels = ["pending", "in_progress", "completed", "cancelled"];
    const values = labels.map((key) => statusCounts[key] || 0);

    orderStatusChart = new Chart(ctx2, {
      type: "doughnut",
      data: {
        labels: ["Pending", "In Progress", "Completed", "Cancelled"],
        datasets: [
          {
            data: values,
            backgroundColor: [
              "#f97316",
              "#3b82f6",
              "#22c55e",
              "#ef4444",
            ],
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            labels: {
              color: "#ffffff",  
            },
          },
          tooltip: {
            titleColor: "#ffffff",
            bodyColor: "#ffffff",
          },
        },
      },
    });
  }
}

  }


  function updateInventoryLogElement(itemId) {
    const el = document.getElementById(`invLog-${itemId}`);
    if (!el) return;
    const logs = inventoryChangeLogs[itemId] || [];
    if (!logs.length) {
      el.innerHTML =
        '<span style="font-size:0.75rem; color:#9ca3af;">No recent changes in this session.</span>';
      return;
    }
    const last = logs.slice(-5).reverse();
    el.innerHTML =
      '<strong style="font-size:0.8rem;">Recent Changes:</strong><br>' +
      last
        .map(
          (line) =>
            `<div style="font-size:0.75rem; color:#4b5563;">${line}</div>`
        )
        .join("");
  }

  const inventoryForm = {
    card: null,
    titleEl: null,
    nameInput: null,
    categoryInput: null,
    qtyInput: null,
    unitPriceInput: null,
    reorderInput: null,
    idInput: null,
    saveBtn: null,
    cancelBtn: null,

    init() {
      this.card = document.getElementById("inventoryFormCard");
      if (!this.card) return;
      this.titleEl = document.getElementById("inventoryFormTitle");
      this.nameInput = document.getElementById("invNameInput");
      this.categoryInput = document.getElementById("invCategoryInput");
      this.qtyInput = document.getElementById("invQtyInput");
      this.unitPriceInput = document.getElementById("invUnitPriceInput");
      this.reorderInput = document.getElementById("invReorderInput");
      this.idInput = document.getElementById("invIdInput");
      this.saveBtn = document.getElementById("invSaveBtn");
      this.cancelBtn = document.getElementById("invCancelBtn");

      if (this.cancelBtn) {
        this.cancelBtn.addEventListener("click", () => this.hide());
      }
      if (this.saveBtn) {
        this.saveBtn.addEventListener("click", () => this.save());
      }
    },

    show() {
      if (this.card) this.card.style.display = "block";
    },
    hide() {
      if (this.card) this.card.style.display = "none";
    },
    openForCreate() {
      if (!this.card) return;
      this.titleEl.textContent = "Add Product";
      this.nameInput.value = "";
      this.categoryInput.value = "";
      this.qtyInput.value = "0";
      this.unitPriceInput.value = "0";
      this.reorderInput.value = "0";
      this.idInput.value = "";
      this.show();
    },
    openForEdit(item) {
      if (!this.card || !item) return;
      this.titleEl.textContent = "Edit Product";
      this.nameInput.value = item.name || "";
      this.categoryInput.value = item.category || "";
      this.qtyInput.value = item.stock_quantity ?? item.quantity ?? 0;
      this.unitPriceInput.value = item.unit_price ?? item.price ?? 0;
      this.reorderInput.value =
        item.reorder_level ??
        item.low_stock_threshold ??
        item.lowStockThreshold ??
        0;
      this.idInput.value = item.id;
      this.show();
    },
    async save() {
      const name = this.nameInput.value.trim();
      const category = this.categoryInput.value.trim();
      const qty = parseInt(this.qtyInput.value || "0", 10) || 0;
      const unitPrice =
        parseFloat(this.unitPriceInput.value || "0") || 0;
      const reorder =
        parseInt(this.reorderInput.value || "0", 10) || 0;
      const id = this.idInput.value;

      if (!name || !category) {
        showToast("Name and category are required.", "error");
        return;
      }

      const payload = {
        id: id || null,
        name,
        category,
        quantity: qty,
        unit_price: unitPrice,
        reorder_level: reorder,
      };

      const res = await saveInventoryItemBackend(payload);
      if (!res || res.status !== "success") {
        showToast(
          res && res.message
            ? res.message
            : "Failed to save inventory item.",
          "error"
        );
        return;
      }
      showToast("Inventory item saved.", "success");
      this.hide();
      await reloadInventory();
    },
  };

  function renderInventory() {
    const container = document.getElementById("inventoryContainer");
    const emptyState = document.getElementById("inventoryEmptyState");
    const lowStockCard = document.getElementById("lowStockCard");
    const lowStockCountBadge = document.getElementById("lowStockCountBadge");
    const lowStockSubtitle = document.getElementById("lowStockSubtitle");
    const lowStockList = document.getElementById("lowStockList");
    const resultsCountEl = document.getElementById("inventoryResultsCount");
    const searchInput = document.getElementById("inventorySearch");
    const categoryFilter = document.getElementById("inventoryCategoryFilter");
    const sortSelect = document.getElementById("inventorySort");
    const toggleInput = document.getElementById("stockableFilterToggle");

    if (!container) return;

    const allItems = currentInventory || [];
    const totalCount = allItems.length;

    const searchTerm = (searchInput?.value || "").trim().toLowerCase();
    const categoryValue = categoryFilter?.value || "all";
    const sortValue = sortSelect?.value || "name-asc";

    if (toggleInput) {
      toggleInput.checked = showOnlyStockableItems;
    }

    // ---- FILTERING ----
    let filtered = allItems.filter((item) => {
      // Stockable filter (reorder_level > 0)
      if (showOnlyStockableItems && !isStockTrackedItem(item)) {
        return false;
      }

      // Category
      if (categoryValue !== "all") {
        if ((item.category || "") !== categoryValue) return false;
      }

      // Search (name + category)
      if (searchTerm) {
        const haystack = `${item.name || ""} ${(item.category || "")}`.toLowerCase();
        if (!haystack.includes(searchTerm)) return false;
      }

      return true;
    });

    // ---- SORTING ----
    filtered.sort((a, b) => {
      const nameA = (a.name || "").toLowerCase();
      const nameB = (b.name || "").toLowerCase();
      const stockA = getStockQuantity(a);
      const stockB = getStockQuantity(b);
      const priceA = getUnitPrice(a);
      const priceB = getUnitPrice(b);

      switch (sortValue) {
        case "name-desc":
          if (nameA < nameB) return 1;
          if (nameA > nameB) return -1;
          return 0;
        case "stock-asc":
          return stockA - stockB;
        case "stock-desc":
          return stockB - stockA;
        case "price-asc":
          return priceA - priceB;
        case "price-desc":
          return priceB - priceA;
        case "name-asc":
        default:
          if (nameA < nameB) return -1;
          if (nameA > nameB) return 1;
          return 0;
      }
    });

    // ---- RESULTS COUNT TEXT ----
    if (resultsCountEl) {
      resultsCountEl.textContent = `Showing ${filtered.length} of ${totalCount} items`;
    }

    // ---- LOW STOCK SUMMARY (based on ALL stock-tracked items) ----
    if (lowStockList && lowStockSubtitle && lowStockCard && lowStockCountBadge) {
      lowStockList.innerHTML = "";

      const stockTrackedItems = allItems.filter((i) => isStockTrackedItem(i));
      const lowItems = stockTrackedItems.filter((i) => {
        const threshold = getReorderLevel(i);
        const qty = getStockQuantity(i);
        return threshold > 0 && qty <= threshold;
      });

      if (lowItems.length === 0) {
        lowStockCard.style.display = "none";
      } else {
        lowStockCard.style.display = "block";
        lowStockCountBadge.textContent = `${lowItems.length} items`;
        lowStockSubtitle.textContent = `${lowItems.length} item(s) are at or below their reorder level.`;

        lowItems.forEach((i) => {
          const chip = document.createElement("span");
          chip.className = "chip";
          chip.textContent = `${i.name} (${getStockQuantity(i)})`;
          lowStockList.appendChild(chip);
        });
      }
    }

    // ---- RENDER GRID ----
    container.innerHTML = "";
    if (filtered.length === 0) {
      if (emptyState) {
        emptyState.style.display = "block";
        container.appendChild(emptyState);
      }
      return;
    } else if (emptyState) {
      emptyState.style.display = "none";
    }

    filtered.forEach((item) => {
      const qty = getStockQuantity(item);
      const price = getUnitPrice(item);
      const reorderLevel = getReorderLevel(item);
      const isTracked = reorderLevel > 0;
      const isLow = isTracked && qty <= reorderLevel && reorderLevel > 0;

      let progressPercent = 0;
      let progressClass = "inventory-progress--high";
      if (isTracked && reorderLevel > 0) {
        progressPercent = Math.max(
          0,
          Math.min(100, (qty / reorderLevel) * 100)
        );
        if (qty <= 0) {
          progressPercent = 0;
          progressClass = "inventory-progress--low";
        } else if (qty <= reorderLevel) {
          progressClass = "inventory-progress--low";
        } else if (qty <= reorderLevel * 2) {
          progressClass = "inventory-progress--medium";
        } else {
          progressClass = "inventory-progress--high";
        }
      }

      const card = document.createElement("div");
      card.className = "inventory-card";

      card.innerHTML = `
        <div class="inventory-card-header">
          <div>
            <div class="inventory-card-title">${item.name}</div>
            <div class="inventory-card-category">${item.category || "Uncategorized"}</div>
          </div>
          <div>
            ${
              isTracked
                ? `<span class="inventory-card-badge">Stock-tracked</span>`
                : `<span class="inventory-card-badge" style="opacity:0.7;">Service / No stock</span>`
            }
          </div>
        </div>

        <div class="inventory-card-main">
          <div>
            <div class="inventory-card-stock-label">On hand</div>
            <div class="inventory-card-stock-value">${qty}</div>
            ${
              isTracked
                ? `<div style="font-size:0.75rem; color:#9ca3af;">Reorder at ≤ ${reorderLevel}</div>`
                : `<div style="font-size:0.75rem; color:#9ca3af;">Reorder level: 0</div>`
            }
          </div>
          <div class="inventory-card-price">
            <div class="inventory-card-price-label">Unit Price</div>
            <div class="inventory-card-price-value">${formatCurrency(price)}</div>
          </div>
        </div>

        ${
          isTracked
            ? `
        <div class="inventory-card-progress inventory-progress ${progressClass}">
          <div class="inventory-progress-track">
            <div class="inventory-progress-fill" style="width:${progressPercent}%;"></div>
          </div>
        </div>
        `
            : ""
        }
        
        <div class="inventory-card-actions">
          <button class="btn btn-light"
                  data-stock-id="${item.id}">
            <i class="fa-solid fa-boxes-stacked"></i> Stock
          </button>
          <button class="btn btn-light" data-edit-id="${item.id}">
            <i class="fa-solid fa-pen"></i> Edit
          </button>
          <button class="btn btn-delete"
                  data-delete-id="${item.id}">
            <i class="fa-solid fa-trash"></i> Delete
          </button>
        </div>

        <div id="invLog-${item.id}" style="margin-top:0.6rem;"></div>
      `;

      container.appendChild(card);
      updateInventoryLogElement(item.id);
    });

    // ---- CLICK HANDLERS (event delegation) ----
    container.onclick = async (e) => {
      const stockBtn = e.target.closest("button[data-stock-id]");
      const editBtn = e.target.closest("button[data-edit-id]");
      const deleteBtn = e.target.closest("button[data-delete-id]");

      // Open Stock modal
      if (stockBtn) {
        const id = stockBtn.getAttribute("data-stock-id");
        const item = currentInventory.find((it) => String(it.id) === String(id));
        if (item) {
          openStockAdjustModal(item);
        }
        return;
      }

      // Edit
      if (editBtn) {
        const id = editBtn.getAttribute("data-edit-id");
        const item = currentInventory.find((it) => String(it.id) === String(id));
        if (item && inventoryForm.openForEdit) {
          inventoryForm.openForEdit(item);
        }
        return;
      }

      // Delete
      if (deleteBtn) {
        const id = deleteBtn.getAttribute("data-delete-id");
        if (!confirm("Are you sure you want to delete this product?")) {
          return;
        }
        const data = await deleteInventoryItemBackend(id);
        if (!data || data.status !== "success") {
          showToast(
            data && data.message
              ? data.message
              : "Failed to delete product.",
            "error"
          );
          return;
        }
        showToast("Product deleted.", "success");
        await reloadInventory();
      }
    };
  }

  
  function initInventoryTab() {
    // Form init
    inventoryForm.init();

    const addBtn = document.getElementById("btnAddProduct");
    const searchInput = document.getElementById("inventorySearch");
    const categoryFilter = document.getElementById("inventoryCategoryFilter");
    const sortSelect = document.getElementById("inventorySort");
    const toggleInput = document.getElementById("stockableFilterToggle");

    if (addBtn) {
      addBtn.addEventListener("click", () => {
        inventoryForm.openForCreate();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        renderInventory();
      });
    }

    if (categoryFilter) {
      categoryFilter.addEventListener("change", () => {
        renderInventory();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        renderInventory();
      });
    }

    if (toggleInput) {
      toggleInput.checked = showOnlyStockableItems;
      toggleInput.addEventListener("change", () => {
        showOnlyStockableItems = toggleInput.checked;
        sessionStorage.setItem(
          "spybugsShowOnlyStockableItems",
          showOnlyStockableItems ? "1" : "0"
        );
        renderInventory();
      });
    }

    // NEW: init modal
    initStockAdjustModal();
  }

 
  function updateReports() {
    const todayOrdersEl = document.getElementById("repTodayOrders");
    const todayRevEl = document.getElementById("repTodayRevenue");
    const weekOrdersEl = document.getElementById("repWeekOrders");
    const weekRevEl = document.getElementById("repWeekRevenue");
    const monthOrdersEl = document.getElementById("repMonthOrders");
    const monthRevEl = document.getElementById("repMonthRevenue");

    const repTotalPaidEl = document.getElementById("repTotalPaid");
    const repPendingAmountEl = document.getElementById("repPendingAmount");
    const repTotalExpectedEl = document.getElementById("repTotalExpected");
    const repPaidPendingTextEl = document.getElementById(
      "repPaidPendingText"
    );

    const topServicesListEl = document.getElementById("topServicesList");

    if (
      !todayOrdersEl ||
      !todayRevEl ||
      !weekOrdersEl ||
      !weekRevEl ||
      !monthOrdersEl ||
      !monthRevEl ||
      !repTotalPaidEl ||
      !repPendingAmountEl ||
      !repTotalExpectedEl ||
      !repPaidPendingTextEl
    ) {
      return;
    }

    const orders = currentOrders || [];
    const now = new Date();

    let todayOrders = 0,
      todayRevenue = 0;
    let weekOrders = 0,
      weekRevenue = 0;
    let monthOrders = 0,
      monthRevenue = 0;

    let totalPaid = 0;
    let totalPending = 0;
    let paidCount = 0;
    let pendingCount = 0;

    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // ---------- MAIN STATS ----------
    orders.forEach((o) => {
      const d = new Date(o.created_at || o.date || now);
      const amount = Number(o.total_amount || o.total || 0) || 0;
      const paymentStatus = (o.payment_status || "").toLowerCase();

      if (paymentStatus === "paid") {
        totalPaid += amount;
        paidCount++;
      } else {
        totalPending += amount;
        pendingCount++;
      }

      if (d >= startOfToday) {
        todayOrders++;
        todayRevenue += amount;
      }
      if (d >= startOfWeek) {
        weekOrders++;
        weekRevenue += amount;
      }
      if (d >= startOfMonth) {
        monthOrders++;
        monthRevenue += amount;
      }
    });

    todayOrdersEl.textContent = String(todayOrders);
    todayRevEl.textContent = formatCurrency(todayRevenue);
    weekOrdersEl.textContent = String(weekOrders);
    weekRevEl.textContent = formatCurrency(weekRevenue);
    monthOrdersEl.textContent = String(monthOrders);
    monthRevEl.textContent = formatCurrency(monthRevenue);

    repTotalPaidEl.textContent = formatCurrency(totalPaid);
    repPendingAmountEl.textContent = formatCurrency(totalPending);
    repTotalExpectedEl.textContent = formatCurrency(
      totalPaid + totalPending
    );
    repPaidPendingTextEl.textContent = `${paidCount} paid orders, ${pendingCount} pending.`;

    // ---------- TOP SERVICES ----------
    if (!topServicesListEl) return;

    const itemStats = {}; // { "Service Name": { name, qty, revenue } }

    orders.forEach((o) => {
      const items = o.items || [];
      items.forEach((it) => {
        const name = (it.item_name || it.name || "Unknown").trim();
        if (!name) return;

        const qty = Number(it.quantity || 0) || 0;
        const lineTotal =
          it.line_total ??
          it.total_price ??
          it.totalPrice ??
          Number(it.unit_price || it.price || 0) * (it.quantity || 0);

        if (!itemStats[name]) {
          itemStats[name] = { name, qty: 0, revenue: 0 };
        }
        itemStats[name].qty += qty;
        itemStats[name].revenue += Number(lineTotal || 0);
      });
    });

    const topItems = Object.values(itemStats)
      .sort((a, b) => {
        if (b.qty !== a.qty) return b.qty - a.qty;
        return b.revenue - a.revenue;
      })
      .slice(0, 5);

    if (!topItems.length) {
      topServicesListEl.innerHTML =
        '<p style="font-size:0.8rem; color:#6b7280;">No orders yet.</p>';
      return;
    }

    topServicesListEl.innerHTML = topItems
      .map(
        (item) => `
          <div
            style="
              display:flex;
              justify-content:space-between;
              align-items:center;
              padding:0.5rem 0;
              border-bottom:1px dashed rgba(148,163,184,0.4);
              font-size:0.85rem;
            "
          >
            <div>
              <div style="font-weight:600;">${item.name}</div>
              <div style="font-size:0.75rem; color:#6b7280;">
                ${item.qty}x ordered
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.75rem; color:#6b7280;">Revenue</div>
              <div style="font-weight:600; color:#ec4899;">
                ${formatCurrency(item.revenue)}
              </div>
            </div>
          </div>
        `
      )
      .join("");
  }

  function csvEscape(value) {
    const s = String(value ?? "");
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function filterOrdersByRange(range) {
    const orders = currentOrders || [];
    const now = new Date();

    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    let start;
    if (range === "daily") start = startOfToday;
    else if (range === "weekly") start = startOfWeek;
    else if (range === "monthly") start = startOfMonth;
    else if (range === "yearly") start = startOfYear;
    else start = startOfToday;

    return orders.filter((o) => {
      const d = new Date(o.created_at || o.date || now);
      return d >= start;
    });
  }

  function buildOrdersCsv(orders, rangeLabel) {
    const lines = [];

    lines.push(
      csvEscape("Report Type") + "," + csvEscape(rangeLabel || "Custom")
    );
    lines.push(
      csvEscape("Generated At") +
        "," +
        csvEscape(new Date().toLocaleString())
    );
    lines.push(""); // empty line

    const header = [
      "Order ID",
      "Customer",
      "Date",
      "Status",
      "Payment Status",
      "Item",
      "Quantity",
      "Unit Price",
      "Line Total",
    ]
      .map(csvEscape)
      .join(",");
    lines.push(header);

    orders.forEach((o) => {
      const ref = o.reference || o.id;
      const d = new Date(o.created_at || o.date || "");
      const dateStr = isNaN(d.getTime())
        ? (o.created_at || o.date || "")
        : d.toLocaleString();

      const status = o.status || "";
      const paymentStatus = o.payment_status || "";

      const items = o.items && o.items.length ? o.items : [
        {
          item_name: "",
          quantity: "",
          unit_price: "",
          line_total: o.total_amount || o.total || "",
        },
      ];

      items.forEach((it) => {
        const itemName = it.item_name || it.name || "";
        const qty = it.quantity ?? "";
        const unitPrice =
          it.unit_price ?? it.price ?? "";
        const lineTotal =
          it.line_total ??
          it.total_price ??
          it.totalPrice ??
          (Number(unitPrice || 0) * Number(qty || 0));

        const row = [
          ref,
          o.customer_name || "",
          dateStr,
          status,
          paymentStatus,
          itemName,
          qty,
          unitPrice,
          lineTotal,
        ]
          .map(csvEscape)
          .join(",");
        lines.push(row);
      });
    });

    return lines.join("\r\n");
  }

  function downloadCsv(filename, csvContent) {
    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function initReportsTab() {
    const dailyBtn = document.getElementById("btnDailyReport");
    const weeklyBtn = document.getElementById("btnWeeklyReport");
    const monthlyBtn = document.getElementById("btnMonthlyReport");
    if (!dailyBtn && !weeklyBtn && !monthlyBtn) return;

    const makeHandler = (range, label) => async () => {
      if (!currentOrders || !currentOrders.length) {
        showToast("No orders to export yet.", "warning");
        return;
      }
      const filtered = filterOrdersByRange(range);
      if (!filtered.length) {
        showToast(`No ${label.toLowerCase()} orders found.`, "warning");
        return;
      }
      const csv = buildOrdersCsv(filtered, label);
      const filename = `spybugs-${range}-report.csv`;
      downloadCsv(filename, csv);
      showToast(`${label} report downloaded.`, "success");
    };

    if (dailyBtn) {
      dailyBtn.addEventListener("click", makeHandler("daily", "Daily"));
    }
    if (weeklyBtn) {
      weeklyBtn.addEventListener("click", makeHandler("weekly", "Weekly"));
    }
    if (monthlyBtn) {
      monthlyBtn.addEventListener("click", makeHandler("monthly", "Monthly"));
    }
  }

  // ===============================
  // ORDER TRACKING (order.html)
  // ===============================
  function initOrderTracking() {
    const trackInput = document.getElementById("trackRef");
    const resultCard = document.getElementById("orderTrackingResult");
    const timelineEl = document.getElementById("orderTimeline");
    const statusMsgEl = document.getElementById("orderStatusMessage");
    const receiptArea = document.getElementById("receiptPrintArea");
    const printBtn = document.getElementById("printReceiptBtn");

    if (!trackInput) return; // not on order.html

    function renderTimeline(order) {
      const statusMeta = getStatusMeta(order.status);
      const currentIdx = statusMeta.currentIndex;
      const steps = ORDER_STATUS_FLOW;
      const stepCount = steps.length;

      const progressPercent =
        statusMeta.currentStatus === "cancelled"
          ? 0
          : (currentIdx / (stepCount - 1)) * 100;

      let stepsHtml = "";
      steps.forEach((step, idx) => {
        let cls = "tl-step-upcoming";
        if (idx < currentIdx) cls = "tl-step-completed";
        else if (idx === currentIdx) cls = "tl-step-current";

        stepsHtml += `
          <div class="tl-step ${cls}">
            <div class="tl-icon">${step.icon}</div>
            <div class="tl-label">${step.label}</div>
          </div>
        `;
      });

      timelineEl.innerHTML = `
        <div class="order-timeline-progress">
          <div class="order-timeline-progress-bar" style="width:${progressPercent}%;"></div>
        </div>
        <div class="order-timeline-steps">
          ${stepsHtml}
        </div>
      `;

      statusMsgEl.textContent = statusMeta.message;
    }

    function renderReceipt(order) {
      const ref = order.reference || order.id;
      const date = new Date(order.created_at || order.date);
      const prettyDate = isNaN(date.getTime())
        ? order.created_at || order.date
        : date.toLocaleString();

      const statusMeta = getStatusMeta(order.status);
      const badgeColor =
        STATUS_BADGE_COLORS[statusMeta.currentStatus] || "#6b7280";

      const items = order.items || [];
      let subtotal = 0;

      const itemsRows = items
        .map((it) => {
          const totalPrice =
            it.line_total ??
            it.total_price ??
            it.totalPrice ??
            Number(it.unit_price || it.price || 0) *
              (it.quantity || 0);
          subtotal += totalPrice;
          const pages =
            it.total_pages ?? it.totalPages ?? it.pages ?? null;
          const nameExtra = pages ? ` (${pages} pages)` : "";
          return `
            <tr>
              <td>${it.item_name || it.name}${nameExtra}</td>
              <td class="align-right">${it.quantity}</td>
              <td class="align-right">${formatCurrency(
                it.unit_price || it.price || totalPrice
              )}</td>
              <td class="align-right">${formatCurrency(totalPrice)}</td>
            </tr>
          `;
        })
        .join("");

      const discount = Number(order.discount || 0);
      const totalAmount =
        Number(order.total_amount || order.total || subtotal) ||
        subtotal;

      const paymentStatus = (order.payment_status || "unpaid").toUpperCase();

      receiptArea.innerHTML = `
        <div class="receipt-header">
          <div class="receipt-title">ORDER RECEIPT</div>
        </div>

        <div class="receipt-body">
          <div class="receipt-business">
            <strong>SPYBUGS PRINTING SHOP</strong><br/>
            A. Delas Alas Street, Taal Batangas<br/>
            Contact: 0995-512-2521<br/>
            Email: jeremitorrano@yahoo.com
          </div>

          <hr class="receipt-divider" />

          <div class="receipt-meta">
            <div>
              <div><strong>Order ID:</strong> ${ref}</div>
              <div><strong>Customer:</strong> ${order.customer_name}</div>
              <div><strong>Date:</strong> ${prettyDate}</div>
            </div>
            <div style="text-align:right;">
              <div><strong>Status:</strong></div>
              <span class="status-badge"
                    style="background:${badgeColor}20; color:${badgeColor};">
                ${statusMeta.flowEntry.label}
              </span>
            </div>
          </div>

          <hr class="receipt-divider" />

          <table class="receipt-table">
            <thead>
              <tr>
                <th>Item</th>
                <th class="align-right">Qty</th>
                <th class="align-right">Price</th>
                <th class="align-right">Total</th>
              </tr>
            </thead>
            <tbody>
              ${
                itemsRows ||
                `<tr><td colspan="4" class="align-center">No items.</td></tr>`
              }
            </tbody>
          </table>

          <hr class="receipt-divider thick" />

          <div class="receipt-summary">
            <div class="summary-row">
              <span>Subtotal:</span>
              <span>${formatCurrency(subtotal)}</span>
            </div>
            <div class="summary-row">
              <span>Discount:</span>
              <span>- ${formatCurrency(discount)}</span>
            </div>
            <div class="summary-row total">
              <span>TOTAL AMOUNT:</span>
              <span>${formatCurrency(totalAmount)}</span>
            </div>
            <div class="summary-row">
              <span>Payment Status:</span>
              <span>${paymentStatus}</span>
            </div>
          </div>

          <div class="receipt-footer">
            Thank you for your business!
          </div>
        </div>
      `;
    }

    async function doTrack() {
      const ref = trackInput.value.trim().toUpperCase();
      if (!ref) {
        alert("Please enter your reference number.");
        return;
      }

      const data = await trackOrderFromBackend(ref);
      if (!data || data.status !== "success" || !data.order) {
        alert(
          (data && data.message) ||
            "Order not found. Please check your reference number."
        );
        if (resultCard) resultCard.style.display = "none";
        return;
      }

      const order = data.order;
      resultCard.style.display = "block";
      renderTimeline(order);
      renderReceipt(order);
    }

    window.trackOrder = doTrack;

    trackInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        doTrack();
      }
    });

    if (printBtn) {
      printBtn.addEventListener("click", () => {
        const receipt = document.getElementById("receiptPrintArea");
        if (!receipt) return;
    
        const printWindow = window.open("", "_blank");
    
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8" />
            <title>Spybugs Receipt</title>
    
            <link rel="stylesheet" href="css/styles.css">
    
            <style>
              body {
                margin: 0;
                font-family: "Poppins", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                background: #ffffff;
                color: #020617;
              }
    
              .print-wrapper {
                max-width: 640px;
                margin: 20px auto;
                padding: 24px 28px;
                border-radius: 16px;
                border: 1px solid #e5e7eb;
              }
    
              .print-logo {
                text-align: center;
                margin-bottom: 16px;
              }
    
              .print-logo img {
                max-width: 120px;
                height: auto;
              }
    
              .receipt-card,
              .card,
              .order-card {
                box-shadow: none !important;
                border-color: #e5e7eb !important;
                background: #ffffff !important;
              }
    
              @page {
                margin: 15mm;
              }
            </style>
          </head>
          <body>
            <div class="print-wrapper">
              <div class="print-logo">
                <img src="Assets/img/Logo_Spy1.png" alt="Spybugs Printing Shop" />
              </div>
              ${receipt.innerHTML}
            </div>
          </body>
          </html>
        `);
    
        printWindow.document.close();
    
        printWindow.onload = () => {
          printWindow.focus();
          printWindow.print();
          printWindow.close();
        };
      });
    }    
  }


  async function reloadOrders() {
    const data = await getOrdersFromBackend();
    if (!data || data.status !== "success") {
      console.error("Failed to load orders:", data);
      return;
    }
    currentOrders = data.orders || [];
    renderOrdersList();
    updateAnalytics();
    updateReports();
  }

  async function reloadInventory() {
    const data = await getInventoryFromBackend();
    if (!data || data.status !== "success") {
      console.error("Failed to load inventory:", data);
      return;
    }
    currentInventory = data.inventory || [];
    renderInventory();
  }

  function initTabs() {
    const nav = document.getElementById("posTabNav");
    if (!nav) return;
    const buttons = nav.querySelectorAll(".tab-button");
    const panels = document.querySelectorAll(".tab-panel");

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const tabId = btn.getAttribute("data-tab");
        buttons.forEach((b) => b.classList.remove("tab-button--active"));
        panels.forEach((p) => p.classList.remove("tab-panel--active"));

        btn.classList.add("tab-button--active");
        const activePanel = document.getElementById(tabId);
        if (activePanel) activePanel.classList.add("tab-panel--active");
      });
    });
  }

  async function initAuthAndDashboard() {
    const loginScreen = document.getElementById("login-screen");
    const dashboard = document.getElementById("dashboard");
    const loginForm = document.getElementById("loginForm");
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const loginError = document.getElementById("loginError");
    const logoutBtn = document.getElementById("logoutBtn");
    const forgotPasswordLink = document.getElementById("forgotPasswordLink");
  
    if (!loginForm || !loginScreen || !dashboard) return; // not on admin.html
  
    function showDashboard() {
      loginScreen.style.display = "none";
      dashboard.style.display = "block";
    }
  
    function showLogin() {
      loginScreen.style.display = "flex";
      dashboard.style.display = "none";
    }
  
    // 🔹 NEW: verify backend session before trusting sessionStorage
    const savedSession = sessionStorage.getItem("spybugsAdminLoggedIn");
    if (savedSession === "1") {
      const check = await fetchJson(ENDPOINTS.inventory, { method: "GET" });
      if (check && check.status === "success") {
        showDashboard();
        initTabs();
        inventoryForm.init();
        initAnalyticsFilters();
        initInventoryTab();
        initCreateOrderTab();
        initDeleteConfirmModal();
        initReportsTab();
        initOrdersTab();      
        reloadOrders();
        reloadInventory();
        updateAnalytics();
      } else {
        // Backend says "Unauthorized" -> clear fake flag
        sessionStorage.removeItem("spybugsAdminLoggedIn");
        showLogin();
      }
    } else {
      showLogin();
    }
  
    // ---- existing login submit handler stays the same, just keep it below ----
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (loginError) {
        loginError.style.display = "none";
      }
  
      const username = usernameInput.value.trim();
      const password = passwordInput.value.trim();
  
      if (!username || !password) {
        if (loginError) {
          loginError.textContent = "Please enter username and password.";
          loginError.style.display = "block";
        }
        return;
      }
  
      const data = await postJson(ENDPOINTS.login, {
        username,
        password,
      });
  
      if (!data || data.status !== "success") {
        const msg = data && data.message ? data.message : "Login failed.";
        if (loginError) {
          loginError.textContent = msg;
          loginError.style.display = "block";
        }
        showToast(msg, "error");
        return;
      }
  
      sessionStorage.setItem("spybugsAdminLoggedIn", "1");
      showDashboard();
      initTabs();
      inventoryForm.init();
      initAnalyticsFilters();
      initInventoryTab();
      initCreateOrderTab();
      initReportsTab();
      initOrdersTab();
      reloadOrders(); 
      reloadInventory();
      updateAnalytics();
      showToast("Logged in successfully.", "success");
    });
  
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        sessionStorage.removeItem("spybugsAdminLoggedIn");
        showLogin();
      });
    }

    if (forgotPasswordLink) {
      forgotPasswordLink.addEventListener("click", async (e) => {
        e.preventDefault();

        const email = prompt("Enter your admin email to reset your password:");
        if (!email) return;

        try {
          const res = await fetch(API_BASE + "password_reset/request_reset.php", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email }),
          });

          const data = await res.json().catch(() => null);

          if (!res.ok || !data) {
            showToast("Failed to request password reset.", "error");
            return;
          }

          if (data.status === "success") {
            showToast(
              data.message || "If this email is registered, a reset link was sent.",
              "success"
            );
          } else {
            showToast(
              data.message || "Failed to request password reset.",
              "error"
            );
          }
        } catch (err) {
          console.error(err);
          showToast("Failed to request password reset.", "error");
        }
      });
    }
  }

  function initAnalyticsFilters() {
    const rangeSelect = document.getElementById("analyticsRange");
  
    const customWrap = document.getElementById("analyticsCustomDates");
    const fromInput  = document.getElementById("analyticsFrom");
    const toInput    = document.getElementById("analyticsTo");
  
    const monthWrap   = document.getElementById("analyticsMonthPicker");
    const monthSelect = document.getElementById("analyticsMonthSelect");
    const yearSelect  = document.getElementById("analyticsYearSelect");
  
    const applyBtn = document.getElementById("analyticsApplyBtn");
  
    if (!rangeSelect || !applyBtn) return;
  
    /* -----------------------------------------
       1) FILL MONTH + YEAR DROPDOWNS
    ------------------------------------------ */
    const now = new Date();
    const currentMonth = now.getMonth() + 1;   // 1–12
    const currentYear  = now.getFullYear();
  
    // Months
    if (monthSelect) {
      const monthNames = [
        "January","February","March","April","May","June",
        "July","August","September","October","November","December"
      ];
  
      monthSelect.innerHTML = '<option value="">Month</option>';
      monthNames.forEach((name, i) => {
        const m = i + 1;
        const opt = document.createElement("option");
        opt.value = String(m);
        opt.textContent = name;
        if (m === currentMonth) opt.selected = true;
        monthSelect.appendChild(opt);
      });
    }
  
    // Years (current year down to currentYear - 5)
    if (yearSelect) {
      yearSelect.innerHTML = '<option value="">Year</option>';
      for (let y = currentYear; y >= currentYear - 5; y--) {
        const opt = document.createElement("option");
        opt.value = String(y);
        opt.textContent = String(y);
        if (y === currentYear) opt.selected = true;
        yearSelect.appendChild(opt);
      }
    }
  
  
    rangeSelect.addEventListener("change", () => {
      const v = rangeSelect.value;
  
      // hide both groups first
      if (customWrap) customWrap.style.display = "none";
      if (monthWrap)  monthWrap.style.display  = "none";
  
      if (v === "custom") {
        if (customWrap) customWrap.style.display = "grid";
      }
  
      if (v === "specific-month") {
        if (monthWrap) monthWrap.style.display = "grid";
      }
    });
  
   
    applyBtn.addEventListener("click", () => {
        const range  = rangeSelect.value || "all";
        const params = { range };

        // Custom range
        if (range === "custom") {
            const from = fromInput?.value;
            const to   = toInput?.value;
            if (!from || !to) {
                showToast("Please choose both From and To dates.", "error");
                return;
            }
            params.from = from;
            params.to   = to;
        }

        // Specific month
        if (range === "specific-month") {
            const m = parseInt(monthSelect?.value, 10);
            const y = parseInt(yearSelect?.value, 10);
            if (!m || !y) {
                showToast("Please select both a month and year.", "error");
                return;
            }
            params.month = m;
            params.year  = y;
        }

        
        updateAnalytics(params);
    });
  }  

  
  document.addEventListener("DOMContentLoaded", () => {
    initAuthAndDashboard();
    initOrderTracking();
    initOrdersTab();
  });

  document.addEventListener("DOMContentLoaded", () => {
    const logo = document.querySelector(".brand-home-link");

    if (logo) {
      logo.addEventListener("click", (e) => {
        e.preventDefault();
        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      });
    }
  });

})();