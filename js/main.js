document.addEventListener('DOMContentLoaded', () => {
    // 1. Build HTML
    const placeholder = document.getElementById('calculatorContentPlaceholder');
    if (placeholder) {
        buildCalculatorHTML(placeholder);
    } else {
        console.error("Fatal: Placeholder not found");
        return;
    }

    // 2. Initialize Floating Calc
    initializeFloatingCalculator();

    // 3. Initialize Main Logic
    initializeCalculator();
    
    // 4. Initialize Dark Mode
    initializeDarkMode();
});

// --- DARK MODE LOGIC ---
function initializeDarkMode() {
    const toggleCheckbox = document.getElementById('darkModeCheckbox');
    const body = document.body;

    // Check Local Storage on Load
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        body.classList.add('dark');
        if(toggleCheckbox) toggleCheckbox.checked = true;
    } else {
        if(toggleCheckbox) toggleCheckbox.checked = false;
    }

    // Listen for Theme Toggle interaction
    if(toggleCheckbox) {
        toggleCheckbox.addEventListener('change', (e) => {
            const isDark = e.target.checked;
            
            if(isDark) {
                body.classList.add('dark');
            } else {
                body.classList.remove('dark');
            }
            
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
        });
    }
}

// --- DYNAMIC OTHER EXPENSES ROWS ---
function addOtherExpenseRow(type = 'Consumable', amount = '') {
    const container = document.getElementById('otherExpensesContainer');
    const row = document.createElement('div');
    row.className = 'flex gap-2 items-center other-expense-row bg-white p-2 rounded-lg border border-gray-200 shadow-sm';
    row.innerHTML = `
        <select class="expense-type w-1/2 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 transition-all outline-none">
            <option value="Consumable" ${type === 'Consumable' ? 'selected' : ''}>Consumable</option>
            <option value="Transport" ${type === 'Transport' ? 'selected' : ''}>Transport</option>
            <option value="Home and Living" ${type === 'Home and Living' ? 'selected' : ''}>Home and Living</option>
            <option value="Others" ${type === 'Others' ? 'selected' : ''}>Others</option>
        </select>
        <div class="relative w-1/2 flex items-center">
            <span class="absolute left-3 text-gray-400 font-medium z-10">$</span>
            <input type="text" class="expense-amount currency-input w-full pl-7 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 transition-all outline-none" placeholder="0.00" value="${amount}">
        </div>
        <button class="remove-expense-btn text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"><i class="fas fa-trash"></i></button>
    `;
    
    const amountInput = row.querySelector('.expense-amount');
    amountInput.addEventListener('input', (e) => {
        handleCurrencyInput(e);
        const event = new Event('expenseChanged', { bubbles: true });
        amountInput.dispatchEvent(event);
    });
    
    row.querySelector('.expense-type').addEventListener('change', () => {
         const event = new Event('expenseChanged', { bubbles: true });
         row.dispatchEvent(event);
    });

    row.querySelector('.remove-expense-btn').addEventListener('click', () => {
        row.remove();
        const event = new Event('expenseChanged', { bubbles: true });
        container.dispatchEvent(event);
    });

    container.appendChild(row);
}


// --- CENTRAL RENDER FUNCTION ---
function renderAll() {
    generateAllServiceInstances();
    renderSummaryBox();
    renderPeriods();
    renderServiceLog();
    renderWeeklyScheduleTable();
    renderWeeklySummary();
    renderCalendar();
    renderDailyServices();
}

function initializeCalculator() {
    // Set initial dates
    const today = new Date();
    document.getElementById('periodStartDate').value = calcFormatDate(today);
    const yearLater = new Date(today);
    yearLater.setFullYear(today.getFullYear() + 1);
    yearLater.setDate(yearLater.getDate() - 1);
    document.getElementById('periodEndDate').value = calcFormatDate(yearLater);
    
    appState.selectedDateStr = calcFormatDate(today);
    appState.calendarDate = today;

    // Initial Generate
    generatePeriods(); 
    renderAll(); 

    setupEventListeners();
    setupDragAndDrop(); // Initialize Weekly Drag
    setupDailyDragAndDrop(); // Initialize Daily Drag
    
    // 根據預設州份觸發自動讀取 (Trigger the automated holiday loading based on state)
    const stateSelect = document.getElementById('stateSelect');
    if (stateSelect && appState.selectedState) {
        stateSelect.value = appState.selectedState;
    }

    // Set initial remoteness
    const remotenessSelect = document.getElementById('remotenessSelect');
    if (remotenessSelect && appState.remoteness) {
        remotenessSelect.value = appState.remoteness;
    }

    // Set initial provider type
    const unregisteredCheckbox = document.getElementById('unregisteredProviderCheckbox');
    if (unregisteredCheckbox) {
        unregisteredCheckbox.checked = !!appState.isUnregisteredProvider;
    }

    autoLoadHolidays(appState.selectedState || 'VIC');
}

// --- NEW FUNCTION: Auto-load ICS file from the server based on state ---
// keepDates: holiday dates to keep as well (the dates saved in a loaded plan)
async function autoLoadHolidays(stateCode, keepDates = []) {
    if (!stateCode) return;
    try {
        // 讀取對應州份的檔案，例如 holidays_vic.ics (Load corresponding state file)
        const response = await fetch(`./holidays_${stateCode.toLowerCase()}.ics`);
        
        if (response.ok) {
            const icsData = await response.text();
            const parsedDates = parseICS(icsData);
            
            if (parsedDates.length > 0) {
                // 替換現有的假期日期 (Replace instead of append so changing state clears old dates)
                appState.importedHolidays = [...new Set([...parsedDates, ...keepDates])];
                console.log(`Successfully auto-loaded ${parsedDates.length} holidays for ${stateCode}.`);
                renderAll();
            }
        } else {
            console.log(`No holidays_${stateCode.toLowerCase()}.ics file found. Using empty holidays.`);
            appState.importedHolidays = [...keepDates];
            renderAll();
        }
    } catch (error) {
        console.warn(`Auto-load skipped for ${stateCode} (normal for local file:/// usage).`);
    }
}

function setupEventListeners() {
    const periodStartDateEl = document.getElementById('periodStartDate');
    const periodEndDateEl = document.getElementById('periodEndDate');
    const totalFundingEl = document.getElementById('totalAvailableFunding');
    const releasePeriodEl = document.getElementById('releasePeriod');
    const includePublicHolidaysEl = document.getElementById('includePublicHolidays');
    const importIcsBtn = document.getElementById('importIcsBtn');
    const icsFileInput = document.getElementById('icsFileInput');
    const addOtherExpenseBtn = document.getElementById('addOtherExpenseBtn');
    const otherExpensesContainer = document.getElementById('otherExpensesContainer');
    
    // Currency formatting to inputs dynamically loaded through modals etc.
    document.addEventListener('input', (e) => {
        if (e.target.classList.contains('currency-input') && !e.target.classList.contains('expense-amount') && e.target.id !== 'totalAvailableFunding') {
            handleCurrencyInput(e);
        }
    });

    // --- Debounced Updates ---
    const debouncedGenerate = debounce(() => {
        generatePeriods();
        renderAll();
    }, 500);

    periodStartDateEl.addEventListener('change', () => {
        const newStartDate = new Date(periodStartDateEl.value);
        if (!isNaN(newStartDate)) {
            appState.calendarDate = newStartDate;
            appState.selectedDateStr = calcFormatDate(newStartDate);
        }
        debouncedGenerate();
    });
    periodEndDateEl.addEventListener('change', debouncedGenerate);
    
    totalFundingEl.addEventListener('input', (e) => {
        handleCurrencyInput(e);
        debouncedGenerate();
    });

    addOtherExpenseBtn.addEventListener('click', () => {
        addOtherExpenseRow();
        debouncedGenerate();
    });

    otherExpensesContainer.addEventListener('expenseChanged', debouncedGenerate);
    
    releasePeriodEl.addEventListener('change', debouncedGenerate);
    if (includePublicHolidaysEl) {
        includePublicHolidaysEl.addEventListener('change', debouncedGenerate);
    }

    // --- Category Budget Tracking Logic ---
    const categoryBudgetInputs = document.querySelectorAll('.category-budget-input');
    categoryBudgetInputs.forEach(input => {
        input.addEventListener('input', (e) => {
            handleCurrencyInput(e);
            const categoryName = e.target.dataset.category;
            const amount = parseCurrencyString(e.target.value);
            
            // Ensure object exists
            if (!appState.categoryBudgets) appState.categoryBudgets = {};
            
            appState.categoryBudgets[categoryName] = amount;
            debouncedGenerate(); // Instantly update Summary Tables
        });
    });

    // --- Remoteness Dropdown Logic ---
    const remotenessSelectEl = document.getElementById('remotenessSelect');
    if (remotenessSelectEl) {
        remotenessSelectEl.addEventListener('change', (e) => {
            appState.remoteness = e.target.value;
            debouncedGenerate();
        });
    }

    // --- Unregistered Provider Tick Box (unregistered rates from 01/01/2027) ---
    const unregisteredCheckboxEl = document.getElementById('unregisteredProviderCheckbox');
    if (unregisteredCheckboxEl) {
        unregisteredCheckboxEl.addEventListener('change', (e) => {
            appState.isUnregisteredProvider = e.target.checked;
            renderAll(); // Rates only - funding periods (and any edited period amounts) stay as they are
        });
    }

    // --- State Dropdown Logic (州份選擇邏輯) ---
    const stateSelectEl = document.getElementById('stateSelect');
    if (stateSelectEl) {
        stateSelectEl.addEventListener('change', (e) => {
            appState.selectedState = e.target.value;
            autoLoadHolidays(appState.selectedState);
        });
    }

    // --- ICS Import Logic (Local Fallback) ---
    if (importIcsBtn && icsFileInput) {
        importIcsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            icsFileInput.click();
        });

        icsFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                const icsData = event.target.result;
                const parsedDates = parseICS(icsData); // Uses function from utils.js
                
                if (parsedDates.length > 0) {
                    // 手動導入時附加日期 (Append custom dates when manually imported)
                    appState.importedHolidays = [...new Set([...(appState.importedHolidays || []), ...parsedDates])];
                    calcShowMessage(`Successfully imported ${parsedDates.length} holiday dates.`);
                    debouncedGenerate();
                } else {
                    calcShowMessage("No valid dates found in the imported .ics file.");
                }
                icsFileInput.value = ''; // Reset input
            };
            reader.readAsText(file);
        });
    }

    // --- Buttons ---
    document.getElementById('calcMessageBoxButton').addEventListener('click', () => {
        document.getElementById('calcMessageBoxOverlay').style.display = 'none';
    });

    // Quick Set Buttons
    const setEndDate = (years) => {
        const startDateStr = periodStartDateEl.value;
        if (startDateStr) {
            const startDate = new Date(startDateStr);
            const endDate = new Date(startDate);
            endDate.setFullYear(startDate.getFullYear() + years);
            endDate.setDate(endDate.getDate() - 1);
            periodEndDateEl.value = calcFormatDate(endDate);
            generatePeriods();
            renderAll();
        } else {
            calcShowMessage("Please set a start date first.");
        }
    };
    document.getElementById('set1YearBtn').addEventListener('click', () => setEndDate(1));
    document.getElementById('set2YearsBtn').addEventListener('click', () => setEndDate(2));
    document.getElementById('set5YearsBtn').addEventListener('click', () => setEndDate(5));

    // Clear Schedule
    document.getElementById('clearAllWeeklySlotsBtn').addEventListener('click', () => {
        appState.weeklyScheduleSlots = [];
        renderAll();
    });

    // Save/Load/Export
    document.getElementById('saveCalcBtn').addEventListener('click', saveCalculatorState);
    document.getElementById('loadCalcInput').addEventListener('change', loadCalculatorState);
    document.getElementById('exportPdfBtn').addEventListener('click', exportToPdf);
    
    // CSV Export
    document.getElementById('exportCsvBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += ["Date", "Service", "Details", "Ratio", "Rate", "Cost"].join(",") + "\r\n";
        const rows = [];
         appState.allServiceInstances.sort((a,b) => a.date - b.date).forEach(inst => {
            const row = [
                calcFormatDisplayDate(calcFormatDate(inst.date)),
                `"${inst.description} ${inst.rateType}"`,
                `"${inst.details}"`,
                `"${inst.ratio}"`,
                `"${inst.rate}"`,
                `"${formatNumber(inst.cost, false)}"`
            ];
            rows.push(row.join(","));
        });
        csvContent += rows.join("\r\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "service_log.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    // Toggle Service Log
    const toggleLogBtn = document.getElementById('toggleServiceLogBtn');
    const logContent = document.getElementById('serviceLogCollapsibleContent');
    
    if (toggleLogBtn && logContent) {
        toggleLogBtn.addEventListener('click', (e) => {
            if(e.target.closest('#exportCsvBtn')) return;

            const isExpanded = logContent.classList.contains('expanded');
            const icon = toggleLogBtn.querySelector('.toggle-button-icon');
            
            if (isExpanded) {
                // Collapse
                logContent.style.maxHeight = logContent.scrollHeight + 'px';
                requestAnimationFrame(() => {
                    logContent.classList.remove('expanded');
                    logContent.style.maxHeight = '0px';
                    if(icon) icon.classList.remove('rotated');
                });
            } else {
                // Expand
                logContent.classList.add('expanded');
                logContent.style.maxHeight = logContent.scrollHeight + 'px';
                if(icon) icon.classList.add('rotated');
                
                logContent.addEventListener('transitionend', function onEnd() {
                    logContent.removeEventListener('transitionend', onEnd);
                    if (logContent.classList.contains('expanded')) {
                        logContent.style.maxHeight = 'none';
                    }
                });
            }
        });
    }

    // --- Interaction: Calendar & Lists ---
    document.getElementById('calendarViewContainer').addEventListener('click', (e) => {
        const dayCell = e.target.closest('.calendar-day');
        if (dayCell && !dayCell.classList.contains('disabled')) {
            appState.selectedDateStr = dayCell.dataset.date;
            renderCalendar();
            renderDailyServices();
        }
        if (e.target.closest('#prevMonthBtn')) {
            appState.calendarDate.setMonth(appState.calendarDate.getMonth() - 1);
            renderCalendar();
        }
        if (e.target.closest('#nextMonthBtn')) {
            appState.calendarDate.setMonth(appState.calendarDate.getMonth() + 1);
            renderCalendar();
        }
    });

    // --- Interaction: Funding Period Overrides ---
    const periodsContainer = document.getElementById('periodsContainer');
    if (periodsContainer) {
        periodsContainer.addEventListener('change', (e) => {
            if (e.target.classList.contains('period-funding-input')) {
                const periodId = e.target.dataset.periodId;
                const newVal = parseFloat(e.target.value);
                if (!isNaN(newVal)) {
                    updatePeriodFunding(periodId, newVal);
                    renderPeriods(); 
                }
            }
        });
    }

    // --- Daily View Interactions ---
    document.getElementById('dailyServiceViewContainer').addEventListener('click', (e) => {
        const blockDelBtn = e.target.closest('.daily-delete-btn-on-block');
        if (blockDelBtn) {
            e.stopPropagation();
            deleteServiceInstance(blockDelBtn.dataset.instanceId);
            return;
        }

        const summaryDelBtn = e.target.closest('.delete-instance-btn');
        if (summaryDelBtn) {
            e.stopPropagation();
            deleteServiceInstance(summaryDelBtn.dataset.instanceId);
            return;
        }

        const block = e.target.closest('.service-block');
        if (block) {
            const instanceId = block.dataset.instanceId;
            const instance = appState.allServiceInstances.find(inst => inst.instanceId === instanceId);
            if (instance && instance.staStayId) {
                openScheduleModal(null, null, instance.staStayId, null, 'edit-sta');
            } else if (instance) {
                openScheduleModal(null, null, null, null, 'edit-instance', instance);
            }
            return;
        }

        const staRow = e.target.closest('[data-sta-stay-id]');
        if (staRow) {
            openScheduleModal(null, null, staRow.dataset.staStayId, null, 'edit-sta');
        }
    });

    document.getElementById('serviceLogContainer').addEventListener('click', (e) => {
        const header = e.target.closest('.sortable-header');
        if (header) {
            e.stopPropagation();
            const column = header.dataset.sortCol;
            if (appState.serviceLogSort.column === column) {
                appState.serviceLogSort.order = appState.serviceLogSort.order === 'asc' ? 'desc' : 'asc';
            } else {
                appState.serviceLogSort.column = column;
                appState.serviceLogSort.order = 'asc';
            }
            renderServiceLog();
        }
        const delBtn = e.target.closest('.delete-instance-btn');
        if (delBtn) {
            e.stopPropagation();
            deleteServiceInstance(delBtn.dataset.instanceId);
        }
    });

    // --- Modal Logic ---
    setupModalListeners();
    setupMultiDayListeners();
}

function setupModalListeners() {
    // Open Recurring Modal
    const recurringModal = document.getElementById('recurringServiceModalOverlay');
    document.getElementById('openRecurringServiceModalBtn').addEventListener('click', () => recurringModal.style.display = 'flex');
    document.getElementById('closeRecurringServiceModalBtn').addEventListener('click', () => recurringModal.style.display = 'none');
    recurringModal.addEventListener('click', (e) => {
        if(e.target === recurringModal) recurringModal.style.display = 'none';
    });

    // Schedule Modal (Add/Edit)
    const scheduleModal = document.getElementById('scheduleModalOverlay');
    document.getElementById('cancelModalBtn').addEventListener('click', closeScheduleModal);
    document.getElementById('closeScheduleModalBtn').addEventListener('click', closeScheduleModal);
    scheduleModal.addEventListener('click', (e) => {
        if(e.target === scheduleModal) closeScheduleModal();
    });

    document.getElementById('saveServiceBtn').addEventListener('click', saveServiceFromModal);
    document.getElementById('deleteServiceBtn').addEventListener('click', deleteServiceFromModal);

    const modalServiceType = document.getElementById('modalServiceType');
    
    // Logic for Travel KM Input
    const kmInput = document.getElementById('modalTravelKm');
    const costDisplay = document.getElementById('modalTravelCostDisplay');
    kmInput.addEventListener('input', (e) => {
        const km = parseFloat(e.target.value) || 0;
        const cost = km * 1.00; // Rate is fixed $1/km
        costDisplay.textContent = '$' + cost.toFixed(2);
    });

    modalServiceType.addEventListener('change', () => {
        const selectedType = modalServiceType.value;
        const isManual = ['Consumable', 'Transport'].includes(selectedType);
        const isTravel = selectedType === 'Activity Based Transport' || selectedType === 'Provider Travel - Non Labour Cost' || selectedType === 'Travel';

        // 1. Reset standard visibility
        document.getElementById('modalWeeklyFields').style.display = (isManual || isTravel) ? 'none' : 'block';
        document.getElementById('modalManualFields').style.display = isManual ? 'block' : 'none';
        document.getElementById('modalTravelFields').style.display = isTravel ? 'block' : 'none';
        
        const startEl = document.getElementById('modalStartTime');
        const endEl = document.getElementById('modalEndTime');
        if (selectedType === 'Night-Time Sleepover') {
            startEl.value = '22:00';
            endEl.value = '06:00';
            startEl.disabled = true;
            endEl.disabled = true;
        } else {
            startEl.disabled = false;
            endEl.disabled = false;
        }
        updateModalRatePlaceholder();
    });

    document.getElementById('modalStartTime').addEventListener('change', updateModalRatePlaceholder);
    document.getElementById('modalSlotDay').addEventListener('change', updateModalRatePlaceholder);

    // Short Term Accommodation toggle & live preview
    document.getElementById('modalStaCheckbox').addEventListener('change', applyStaToggle);
    ['modalStaStart', 'modalStaEnd', 'modalStaRemoteness'].forEach(id => {
        const el = document.getElementById(id);
        el.addEventListener('input', renderStaPreview);
        el.addEventListener('change', renderStaPreview);
    });
}

// --- Short Term Accommodation (Day View Add Service) ---
function isStaModalActive() {
    return document.getElementById('modalStaToggleContainer').style.display !== 'none'
        && document.getElementById('modalStaCheckbox').checked;
}

function applyStaToggle() {
    const isSta = document.getElementById('modalStaCheckbox').checked;
    document.getElementById('modalServiceTypeGroup').style.display = isSta ? 'none' : 'block';
    document.getElementById('modalStaFields').style.display = isSta ? 'block' : 'none';
    if (isSta) {
        document.getElementById('modalWeeklyFields').style.display = 'none';
        document.getElementById('modalManualFields').style.display = 'none';
        document.getElementById('modalTravelFields').style.display = 'none';
        renderStaPreview();
    } else {
        // Restore the normal fields for the selected service type
        document.getElementById('modalServiceType').dispatchEvent(new Event('change'));
    }
}

function toDateTimeLocalString(d) {
    return `${calcFormatDate(d)}T${staTimeString(d)}`;
}

function getStaStayFromModal() {
    return {
        id: document.getElementById('modalServiceId').value || 'preview',
        start: document.getElementById('modalStaStart').value,
        end: document.getElementById('modalStaEnd').value,
        remoteness: document.getElementById('modalStaRemoteness').value
    };
}

function renderStaPreview() {
    const previewEl = document.getElementById('modalStaPreview');
    const instances = buildStaStayInstances(getStaStayFromModal());
    if (instances.length === 0) {
        previewEl.innerHTML = '<p class="text-gray-400 italic">Enter a Start and End Date &amp; Time (end must be after start).</p>';
        return;
    }

    const typeOrder = [STA_TYPES.standard, STA_TYPES.sleepover, STA_TYPES.participant, STA_TYPES.worker];
    const labels = {
        [STA_TYPES.standard]: 'Standard',
        [STA_TYPES.sleepover]: 'Sleepover',
        [STA_TYPES.participant]: 'Participant Accommodation',
        [STA_TYPES.worker]: 'Support Worker Accommodation'
    };
    const groups = {};
    let total = 0;
    let hasZeroRate = false;
    instances.forEach(inst => {
        const key = `${inst.description}_${inst.rateType}_${inst.rate}`;
        if (!groups[key]) {
            groups[key] = { type: inst.description, label: `${labels[inst.description]} ${getRateTypeSuffix(inst.rateType)}`.trim(), rate: inst.rate, qty: 0, cost: 0 };
        }
        const hoursMatch = inst.details.match(/\(([\d\.]+) hrs\)/);
        groups[key].qty += (inst.description === STA_TYPES.standard && hoursMatch) ? parseFloat(hoursMatch[1]) : 1;
        groups[key].cost += inst.cost;
        total += inst.cost;
        if (inst.cost === 0) hasZeroRate = true;
    });

    const qtyText = (g) => {
        if (g.type === STA_TYPES.standard) return `${g.qty.toFixed(2)} hrs`;
        if (g.type === STA_TYPES.sleepover) return `${g.qty} night${g.qty === 1 ? '' : 's'}`;
        return `${g.qty} day${g.qty === 1 ? '' : 's'}`;
    };
    const rows = Object.values(groups)
        .sort((a, b) => typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type))
        .map(g => `
            <div class="flex justify-between gap-3 py-1">
                <span class="text-gray-700">${g.label} <span class="text-xs text-gray-400">${qtyText(g)} × ${g.rate}</span></span>
                <span class="font-medium text-gray-800 whitespace-nowrap">${formatNumber(g.cost, true)}</span>
            </div>`).join('');

    const midnights = instances.filter(inst => inst.description === STA_TYPES.participant).length;
    const planStart = document.getElementById('periodStartDate').value;
    const planEnd = document.getElementById('periodEndDate').value;
    const outsidePlan = instances.some(inst => {
        const d = calcFormatDate(inst.date);
        return (planStart && d < planStart) || (planEnd && d > planEnd);
    });

    previewEl.innerHTML = `
        <div class="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Estimated Cost · ${midnights} midnight${midnights === 1 ? '' : 's'} crossed</div>
        <div class="divide-y divide-gray-200">${rows}</div>
        <div class="flex justify-between pt-2 mt-1 border-t border-gray-200 font-bold">
            <span class="text-gray-800">Total</span>
            <span class="text-teal-600">${formatNumber(total, true)}</span>
        </div>
        ${hasZeroRate ? '<p class="text-xs text-amber-600 mt-2">Dates before 01/07/2026 have no Short Term Accommodation rate ($0).</p>' : ''}
        ${outsidePlan ? '<p class="text-xs text-amber-600 mt-2">Days outside the plan period are not counted in the plan totals.</p>' : ''}
    `;
}

function saveStaStayFromModal() {
    const stay = getStaStayFromModal();
    if (!stay.start || !stay.end || new Date(stay.end) <= new Date(stay.start)) {
        calcShowMessage("Please enter a Start and End Date & Time. The end must be after the start.");
        return;
    }
    if (document.getElementById('modalContext').value === 'edit-sta') {
        const index = appState.staStays.findIndex(s => s.id === stay.id);
        if (index > -1) appState.staStays[index] = stay;
    } else {
        stay.id = `sta_${appState.nextStaStayId++}`;
        appState.staStays.push(stay);
    }
    renderAll();
    closeScheduleModal();
}

function updateModalRatePlaceholder() {
    const rateEl = document.getElementById('modalRate'); // the hint shows when the custom rate is cleared

    const serviceType = document.getElementById('modalServiceType').value;
    const startTime = document.getElementById('modalStartTime').value;
    // A one-off service shows the rate on its own date; a recurring service the rate on its first date in the plan
    const context = document.getElementById('modalContext').value;
    const serviceDateStr = getModalServiceDate(context);
    const day = getModalServiceDay(context);
    const startDateStr = serviceDateStr || document.getElementById('periodStartDate').value;

    if (!startTime || !day || !serviceType || !startDateStr || ['Consumable', 'Transport', 'Travel', 'Activity Based Transport', 'Provider Travel - Non Labour Cost'].includes(serviceType)) {
        rateEl.placeholder = 'Auto';
        return;
    }

    let lookupDate = new Date(startDateStr + "T00:00:00");
    const dayMap = { "Sun": 0, "Mon": 1, "Tue": 2, "Wed": 3, "Thu": 4, "Fri": 5, "Sat": 6 };
    const targetDayIndex = dayMap[day];
    const currentDayIndex = lookupDate.getDay();

    let dayDifference = targetDayIndex - currentDayIndex;
    if (dayDifference < 0) dayDifference += 7;

    lookupDate.setDate(lookupDate.getDate() + dayDifference); // no change for a one-off - its date is that day
    lookupDate.setHours(parseInt(startTime.split(':')[0]));
    lookupDate.setMinutes(parseInt(startTime.split(':')[1]));

    const rateInfo = calcGetStandardRateForService(serviceType, lookupDate);
    rateEl.placeholder = rateInfo.rate ? formatNumber(rateInfo.rate, false) : 'N/A';
}

function openScheduleModal(day, hour, serviceId = null, selection = null, context = 'weekly', instance = null) {
    const modalContent = document.getElementById('scheduleModalContent');
    const titleEl = document.getElementById('scheduleModalTitle');
    const typeEl = document.getElementById('modalServiceType');
    const startEl = document.getElementById('modalStartTime');
    const endEl = document.getElementById('modalEndTime');
    const freqEl = document.getElementById('modalFrequency');
    const freqContainer = document.getElementById('modalFrequencyContainer');
    
    modalContent.dataset.mode = 'single';
    delete modalContent.dataset.selection;
    startEl.disabled = false;
    endEl.disabled = false;
    document.getElementById('modalContext').value = context;
    document.getElementById('modalServiceId').value = serviceId || '';
    document.getElementById('modalRate').value = ''; // Auto, unless the service being edited has its own custom rate
    document.getElementById('modalRatio').value = '1'; // 1:1, unless the service being edited has its own ratio

    // Short Term Accommodation tick box is only offered in Day View
    const staToggle = document.getElementById('modalStaToggleContainer');
    const staCheckbox = document.getElementById('modalStaCheckbox');
    staToggle.style.display = (context === 'daily-one-off' || context === 'edit-sta') ? 'block' : 'none';
    staCheckbox.checked = context === 'edit-sta';
    staCheckbox.disabled = context === 'edit-sta';
    document.getElementById('modalServiceTypeGroup').style.display = 'block';
    document.getElementById('modalStaFields').style.display = 'none';

    // Show or hide frequency based on context (it's not applicable to one-off instances)
    if (freqContainer) {
        freqContainer.style.display = (context === 'weekly') ? 'block' : 'none';
    }

    // Logic to populate fields based on context
    if (context === 'edit-sta') {
        const stay = appState.staStays.find(s => s.id === serviceId);
        titleEl.textContent = 'Edit Short Term Accommodation';
        document.getElementById('modalStaStart').value = stay ? stay.start : '';
        document.getElementById('modalStaEnd').value = stay ? stay.end : '';
        document.getElementById('modalStaRemoteness').value = (stay && stay.remoteness) || appState.remoteness;
        document.getElementById('deleteServiceBtn').style.display = 'inline-flex';
    } else if (context === 'edit-instance' && instance) {
        // A one-off with times is edited as a whole - an overnight one-off shows on two days
        // and so is one occurrence of a recurring service (an overnight shift also shows on two days)
        const oneOff = getTimedOneOff(instance);
        const occurrence = getRecurringOccurrence(instance);
        const serviceDateStr = oneOff ? oneOff.date : occurrence ? occurrence.startDate : calcFormatDate(instance.date);
        titleEl.textContent = `Edit Service for ${calcFormatDisplayDate(serviceDateStr)}`;
        document.getElementById('modalServiceId').value = instance.instanceId;
        document.getElementById('deleteServiceBtn').style.display = 'block';
        
        if (instance.type === 'manual' && !instance.details.includes('hrs')) {
            // Check if it's Travel by description or other marker
            if (instance.description.startsWith('Travel') || instance.description.startsWith('Activity Based Transport') || instance.description.startsWith('Provider Travel')) {
                typeEl.value = instance.description.startsWith('Provider Travel') ? 'Provider Travel - Non Labour Cost' : 'Activity Based Transport';
                // Extract KM from "Travel: 20 km"
                const kmMatch = instance.description.match(/([\d\.]+) km/);
                const km = kmMatch ? parseFloat(kmMatch[1]) : 0;
                document.getElementById('modalTravelKm').value = km;
                document.getElementById('modalTravelCostDisplay').textContent = '$' + (km * 1.00).toFixed(2);
            } else {
                typeEl.value = instance.description.startsWith('Consumable') ? 'Consumable' : 'Transport';
                document.getElementById('modalManualDescription').value = instance.description.split(': ')[1] || '';
                document.getElementById('modalManualCost').value = formatNumber(instance.cost, false);
            }
        } else if (oneOff) {
            typeEl.value = oneOff.description;
            startEl.value = oneOff.startTime;
            endEl.value = oneOff.endTime;
            document.getElementById('modalRatio').value = oneOff.costDivider || 1;
            document.getElementById('modalRate').value = oneOff.overrideRate ? formatNumber(oneOff.overrideRate, false) : '';
        } else if (occurrence) {
            const slot = occurrence.slot;
            typeEl.value = slot.serviceType;
            startEl.value = slot.startTime;
            endEl.value = slot.endTime;
            document.getElementById('modalRatio').value = slot.costDivider || 1;
            // The recurring service's own custom rate - empty means Auto (the rate for this date)
            document.getElementById('modalRate').value = slot.overrideRate ? formatNumber(slot.overrideRate, false) : '';
            document.getElementById('modalTravelKm').value = slot.km || '';
            document.getElementById('modalTravelCostDisplay').textContent = '$' + ((slot.km || 0) * 1.00).toFixed(2);
        } else {
            const longName = Object.keys(serviceTypeMap).find(key => serviceTypeMap[key] === instance.description) || instance.description;
            typeEl.value = longName;

            const times = instance.details.match(/(\d{2}:\d{2})-(\d{2}:\d{2})/);
            startEl.value = times ? times[1] : '';
            endEl.value = times ? times[2] : '';
            document.getElementById('modalRatio').value = instance.ratio;
            // The recurring service's own custom rate - empty means Auto (the rate for this date)
            const slot = appState.weeklyScheduleSlots.find(s => s.id === instance.serviceId);
            document.getElementById('modalRate').value = slot && slot.overrideRate ? formatNumber(slot.overrideRate, false) : '';
        }
    } else if (context === 'daily-one-off') {
        titleEl.textContent = `Add Service for ${calcFormatDisplayDate(appState.selectedDateStr)}`;
        document.getElementById('modalSlotDay').value = day || '';
        document.getElementById('modalRate').value = ''; // a new service starts on Auto (the rate for this date)
        if(hour !== null) {
            startEl.value = String(hour).padStart(2, '0') + ':00';
            endEl.value = String((hour + 1) % 24).padStart(2, '0') + ':00';
        }
        document.getElementById('deleteServiceBtn').style.display = 'none';

        // Reset Travel Fields
        document.getElementById('modalTravelKm').value = '';
        document.getElementById('modalTravelCostDisplay').textContent = '$0.00';

        // Default Short Term Accommodation stay: selected day/hour, ending 24 hours later
        const staStart = new Date(`${appState.selectedDateStr}T${String(hour !== null ? hour : 9).padStart(2, '0')}:00`);
        const staEnd = new Date(staStart);
        staEnd.setDate(staEnd.getDate() + 1);
        document.getElementById('modalStaStart').value = toDateTimeLocalString(staStart);
        document.getElementById('modalStaEnd').value = toDateTimeLocalString(staEnd);
        document.getElementById('modalStaRemoteness').value = appState.remoteness;

    } else if (serviceId) {
        // Edit Recurring
        const slot = appState.weeklyScheduleSlots.find(s => s.id === serviceId);
        if (slot) {
            titleEl.textContent = 'Edit Recurring Service';
            document.getElementById('modalSlotDay').value = slot.day;
            typeEl.value = slot.serviceType;
            startEl.value = slot.startTime;
            endEl.value = slot.endTime;
            document.getElementById('modalRatio').value = slot.costDivider;
            document.getElementById('modalRate').value = slot.overrideRate ? formatNumber(slot.overrideRate, false) : '';
            if (freqEl) freqEl.value = slot.frequency || 'weekly';
            document.getElementById('deleteServiceBtn').style.display = 'inline-flex';
            
            // Populate Travel KM if available
            if (slot.serviceType === 'Travel' || slot.serviceType === 'Activity Based Transport' || slot.serviceType === 'Provider Travel - Non Labour Cost') {
                document.getElementById('modalTravelKm').value = slot.km || '';
                document.getElementById('modalTravelCostDisplay').textContent = '$' + ((slot.km || 0) * 1.00).toFixed(2);
            }
        }
    } else {
        // New Recurring Service
        titleEl.textContent = 'Add Service';
        document.getElementById('modalSlotDay').value = day || '';
        document.getElementById('modalRate').value = ''; // a new service starts on Auto
        if(hour !== null) {
            startEl.value = String(hour).padStart(2, '0') + ':00';
            endEl.value = String((hour + 1) % 24).padStart(2, '0') + ':00';
        }
        if (freqEl) freqEl.value = 'weekly';
        document.getElementById('deleteServiceBtn').style.display = 'none';
        
        // Reset Travel Fields
        document.getElementById('modalTravelKm').value = '';
        document.getElementById('modalTravelCostDisplay').textContent = '$0.00';
    }

    typeEl.dispatchEvent(new Event('change'));
    if (staCheckbox.checked) applyStaToggle();
    document.getElementById('scheduleModalOverlay').style.display = 'flex';
}

function closeScheduleModal() {
    document.getElementById('scheduleModalOverlay').style.display = 'none';
    document.querySelectorAll('.selection-highlight').forEach(c => c.classList.remove('selection-highlight'));
}

// The stored one-off (Day View) service with times that an instance comes from, or null
function getTimedOneOff(instance) {
    if (!instance || instance.type !== 'manual') return null;
    return appState.manualServices.find(ms => ms.id === instance.serviceId && ms.startTime && ms.endTime) || null;
}

// True if part of a one-off service is on the next day (an overnight service is split at midnight)
function isOneOffOverTwoDays(oneOff) {
    const day = calcGetDayOfWeekString(new Date(oneOff.date + 'T00:00:00'));
    return breakdownService({ ...oneOff, day, serviceType: oneOff.description }).some(part => part.day !== day);
}

// One occurrence of a recurring service that an instance belongs to: { slot, startDate, dates } - an overnight
// shift is shown on two days (startDate and the next day); both belong to the same occurrence. null if not recurring.
function getRecurringOccurrence(instance) {
    if (!instance || instance.type !== 'weekly') return null;
    const slot = appState.weeklyScheduleSlots.find(s => s.id === instance.serviceId);
    if (!slot) return null;
    const start = new Date(instance.date);
    if (calcGetDayOfWeekString(start) !== slot.day) start.setDate(start.getDate() - 1); // the part after midnight
    const dates = [calcFormatDate(start)];
    if (breakdownService(slot).some(part => part.day !== slot.day)) {
        const next = new Date(start);
        next.setDate(next.getDate() + 1);
        dates.push(calcFormatDate(next));
    }
    return { slot, startDate: dates[0], dates };
}

// Date ('YYYY-MM-DD') the service in the Add/Edit Service modal starts on - '' for a recurring service
function getModalServiceDate(context) {
    if (context === 'daily-one-off') return appState.selectedDateStr;
    if (context === 'edit-instance') {
        const instance = appState.allServiceInstances.find(i => i.instanceId === document.getElementById('modalServiceId').value);
        if (!instance) return '';
        const oneOff = getTimedOneOff(instance);
        const occurrence = getRecurringOccurrence(instance);
        return oneOff ? oneOff.date : occurrence ? occurrence.startDate : calcFormatDate(instance.date);
    }
    return '';
}

// Day of the week (e.g. 'Mon') the service in the Add/Edit Service modal starts on
function getModalServiceDay(context) {
    const dateStr = getModalServiceDate(context);
    return dateStr ? calcGetDayOfWeekString(new Date(dateStr + 'T00:00:00')) : document.getElementById('modalSlotDay').value;
}

function saveServiceFromModal() {
    if (isStaModalActive()) {
        saveStaStayFromModal();
        return;
    }
    const context = document.getElementById('modalContext').value;
    const serviceType = document.getElementById('modalServiceType').value;
    const isManual = ['Consumable', 'Transport'].includes(serviceType);
    const isTravel = serviceType === 'Activity Based Transport' || serviceType === 'Provider Travel - Non Labour Cost' || serviceType === 'Travel';

    // An hourly service needs both a start and an end time
    if (!isManual && !isTravel && (!document.getElementById('modalStartTime').value || !document.getElementById('modalEndTime').value)) {
        calcShowMessage('Please enter a start time and an end time.');
        return;
    }

    // NDIS has no Social and Community Access weekday night (Mon-Fri 00:00-06:00) - that time must be Self-Care.
    // A one-off service has a date, so a night part on a public holiday is allowed.
    if (!isManual && !isTravel && hasSocialAccessWeekdayNight({
        day: getModalServiceDay(context),
        serviceType: serviceType,
        startTime: document.getElementById('modalStartTime').value,
        endTime: document.getElementById('modalEndTime').value
    }, getModalServiceDate(context))) {
        calcShowMessage(SOCIAL_ACCESS_NIGHT_MESSAGE);
        return;
    }

    const getManualData = () => {
        if (isTravel) {
            const km = parseFloat(document.getElementById('modalTravelKm').value) || 0;
            return {
                description: `${serviceType}: ${km} km`,
                cost: km * 1.00 
            };
        } else {
            return {
                description: serviceType + ': ' + document.getElementById('modalManualDescription').value,
                cost: parseCurrencyString(document.getElementById('modalManualCost').value)
            };
        }
    };

    if (context === 'edit-instance') {
        const id = document.getElementById('modalServiceId').value;
        const instance = appState.allServiceInstances.find(i => i.instanceId === id);
        if(instance) {
            // A one-off with times is replaced as a whole (both days of an overnight service), on the day it starts
            const serviceDateStr = getModalServiceDate(context);
            deleteServiceInstance(id, false, false);

            if(isManual || isTravel) {
                const manualData = getManualData();
                appState.manualServices.push({
                    id: instance.type === 'manual' ? instance.serviceId : `manual_${appState.nextManualServiceId++}`,
                    date: serviceDateStr,
                    description: manualData.description,
                    cost: manualData.cost
                });
            } else {
                 appState.manualServices.push({
                    id: instance.type === 'manual' ? instance.serviceId : `manual_${appState.nextManualServiceId++}`,
                    date: serviceDateStr,
                    description: serviceType,
                    startTime: document.getElementById('modalStartTime').value,
                    endTime: document.getElementById('modalEndTime').value,
                    costDivider: parseFloat(document.getElementById('modalRatio').value) || 1,
                    overrideRate: parseCurrencyString(document.getElementById('modalRate').value) || null
                });
            }
        }
    } else if (context === 'daily-one-off') {
        if (isManual || isTravel) {
             const manualData = getManualData();
             appState.manualServices.push({
                id: `manual_${appState.nextManualServiceId++}`,
                date: appState.selectedDateStr,
                description: manualData.description,
                cost: manualData.cost
            });
        } else {
            appState.manualServices.push({
                id: `manual_${appState.nextManualServiceId++}`,
                date: appState.selectedDateStr,
                description: serviceType,
                startTime: document.getElementById('modalStartTime').value,
                endTime: document.getElementById('modalEndTime').value,
                costDivider: parseFloat(document.getElementById('modalRatio').value) || 1,
                overrideRate: parseCurrencyString(document.getElementById('modalRate').value) || null
            });
        }
    } else {
        // WEEKLY SLOT LOGIC
        let slotData = {
            day: document.getElementById('modalSlotDay').value,
            startTime: document.getElementById('modalStartTime').value,
            endTime: document.getElementById('modalEndTime').value,
            serviceType: serviceType,
            costDivider: parseFloat(document.getElementById('modalRatio').value) || 1,
            overrideRate: parseCurrencyString(document.getElementById('modalRate').value) || null,
            frequency: document.getElementById('modalFrequency') ? document.getElementById('modalFrequency').value : 'weekly'
        };
        
        if (isTravel) {
            slotData.km = parseFloat(document.getElementById('modalTravelKm').value) || 0;
            slotData.costDivider = 1;
        }
        
        const id = document.getElementById('modalServiceId').value;
        if(id) {
            const index = appState.weeklyScheduleSlots.findIndex(s => s.id === id);
            if(index > -1) appState.weeklyScheduleSlots[index] = { ...appState.weeklyScheduleSlots[index], ...slotData };
        } else {
            appState.weeklyScheduleSlots.push({ id: `weekly_${appState.nextWeeklySlotId++}`, ...slotData, exceptions: [] });
        }
    }

    renderAll();
    closeScheduleModal();
}

function deleteServiceFromModal() {
    const id = document.getElementById('modalServiceId').value;
    if (id && document.getElementById('modalContext').value === 'edit-sta') {
        appState.staStays = appState.staStays.filter(s => s.id !== id);
        renderAll();
        closeScheduleModal();
        return;
    }
    if (id && document.getElementById('modalContext').value === 'edit-instance') {
        // Editing one service in Day View: delete that service (or that one occurrence of a recurring service)
        if (deleteServiceInstance(id)) closeScheduleModal();
        return;
    }
    if (id) {
        appState.weeklyScheduleSlots = appState.weeklyScheduleSlots.filter(s => s.id !== id);
        renderAll();
        closeScheduleModal();
    }
}

// Returns true if something was deleted (false if the user cancelled)
function deleteServiceInstance(instanceId, shouldRender = true, askToConfirm = true) {
    const instance = appState.allServiceInstances.find(inst => inst.instanceId === instanceId);
    if (!instance) return false;

    // Any Short Term Accommodation line belongs to one stay - remove the whole stay
    if (instance.staStayId) {
        if (!confirm('This will delete the whole Short Term Accommodation stay. Continue?')) return false;
        appState.staStays = appState.staStays.filter(s => s.id !== instance.staStayId);
        if (shouldRender) renderAll();
        return true;
    }

    // An overnight service shows on two days - deleting either part deletes the whole service (one-off),
    // or that whole occurrence (recurring service)
    const oneOff = getTimedOneOff(instance);
    const occurrence = getRecurringOccurrence(instance);
    const overTwoDays = (oneOff && isOneOffOverTwoDays(oneOff)) || (occurrence && occurrence.dates.length > 1);
    if (askToConfirm && overTwoDays
        && !confirm('This will delete the whole overnight service, including the part on the other day. Continue?')) return false;

    if (instance.type === 'manual') {
        appState.manualServices = appState.manualServices.filter(ms => ms.id !== instance.serviceId);
    } else if (occurrence) {
        const weeklySlot = occurrence.slot;
        if (!weeklySlot.exceptions) weeklySlot.exceptions = [];
        occurrence.dates.forEach(dateStr => {
            if (!weeklySlot.exceptions.includes(dateStr)) weeklySlot.exceptions.push(dateStr);
        });
    }

    if (shouldRender) renderAll();
    return true;
}

// --- Multi-Day Logic ---
function setupMultiDayListeners() {
    document.getElementById('selectWeekdaysBtn').addEventListener('click', () => {
        document.querySelectorAll('#multiDaySelector .day-checkbox').forEach(cb => {
            cb.checked = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(cb.value);
        });
    });

    document.getElementById('selectWeekendBtn').addEventListener('click', () => {
        document.querySelectorAll('#multiDaySelector .day-checkbox').forEach(cb => {
            cb.checked = ['Sat', 'Sun'].includes(cb.value);
        });
    });

    document.getElementById('selectAllDaysBtn').addEventListener('click', () => {
        document.querySelectorAll('#multiDaySelector .day-checkbox').forEach(cb => {
            cb.checked = true;
        });
    });

    document.getElementById('resetMultiDayFormBtn').addEventListener('click', () => {
        document.getElementById('multiDayStartTime').value = '';
        document.getElementById('multiDayEndTime').value = '';
        document.getElementById('multiDayServiceType').value = 'Self-Care Activities';
        document.getElementById('multiDayFrequency').value = 'weekly';
        document.getElementById('multiDayRate').value = '';
        document.getElementById('multiDayRatio').value = '1';
        document.getElementById('multiDayKm').value = '';
        document.querySelectorAll('#multiDaySelector .day-checkbox').forEach(cb => cb.checked = false);
        document.getElementById('multiDayStartTime').disabled = false;
        document.getElementById('multiDayEndTime').disabled = false;
        // Reset visibility
        document.getElementById('multiDayRatioGroup').classList.remove('hidden');
        document.getElementById('multiDayKmGroup').classList.add('hidden');
    });

    document.getElementById('multiDayServiceType').addEventListener('change', (e) => {
        const type = e.target.value;
        const startEl = document.getElementById('multiDayStartTime');
        const endEl = document.getElementById('multiDayEndTime');
        const ratioGroup = document.getElementById('multiDayRatioGroup');
        const kmGroup = document.getElementById('multiDayKmGroup');

        if (type === 'Night-Time Sleepover') {
            startEl.value = '22:00';
            endEl.value = '06:00';
            startEl.disabled = true;
            endEl.disabled = true;
        } else {
            startEl.disabled = false;
            endEl.disabled = false;
        }

        if (type === 'Travel' || type === 'Activity Based Transport' || type === 'Provider Travel - Non Labour Cost') {
            ratioGroup.classList.add('hidden');
            kmGroup.classList.remove('hidden');
        } else {
            ratioGroup.classList.remove('hidden');
            kmGroup.classList.add('hidden');
        }
    });

    document.getElementById('addMultiDayScheduleBtn').addEventListener('click', () => {
        const start = document.getElementById('multiDayStartTime').value;
        const end = document.getElementById('multiDayEndTime').value;
        const type = document.getElementById('multiDayServiceType').value;
        const freq = document.getElementById('multiDayFrequency').value;
        const checkBoxes = document.querySelectorAll('#multiDaySelector input:checked');
        const isTravel = type === 'Travel' || type === 'Activity Based Transport' || type === 'Provider Travel - Non Labour Cost';
        
        if(!start || !end || checkBoxes.length === 0) {
            calcShowMessage("Please complete all fields");
            return;
        }

        // NDIS has no Social and Community Access weekday night (Mon-Fri 00:00-06:00) - that time must be Self-Care
        const nightDays = Array.from(checkBoxes).map(cb => cb.value)
            .filter(day => hasSocialAccessWeekdayNight({ day, serviceType: type, startTime: start, endTime: end }));
        if (nightDays.length > 0) {
            calcShowMessage(`${SOCIAL_ACCESS_NIGHT_MESSAGE} (${nightDays.join(', ')})`);
            return;
        }

        checkBoxes.forEach(cb => {
            appState.weeklyScheduleSlots.push({
                id: `weekly_${appState.nextWeeklySlotId++}`,
                day: cb.value,
                startTime: start,
                endTime: end,
                serviceType: type,
                frequency: freq,
                costDivider: isTravel ? 1 : (parseFloat(document.getElementById('multiDayRatio').value) || 1),
                overrideRate: parseCurrencyString(document.getElementById('multiDayRate').value) || null,
                km: isTravel ? (parseFloat(document.getElementById('multiDayKm').value) || 0) : 0,
                exceptions: []
            });
        });
        renderAll();
        
        // Clear selection highlights after adding
        document.querySelectorAll('.selection-highlight').forEach(c => c.classList.remove('selection-highlight'));
    });
}

// --- Drag and Drop Logic (Weekly) ---
function setupDragAndDrop() {
    const table = document.getElementById('weeklyScheduleTable');
    if(!table) return;

    const daysOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    
    table.addEventListener('mousedown', (e) => {
        // Target the cell directly
        const cell = e.target.closest('td[data-day]');
        if (!cell || e.target.closest('.service-block')) return;
        
        appState.isDragging = true;
        appState.dragStartCell = cell;
        
        // Clear existing highlights
        document.querySelectorAll('.selection-highlight').forEach(c => c.classList.remove('selection-highlight'));
        
        // Add highlight to start cell immediately
        cell.classList.add('selection-highlight');
        
        document.body.classList.add('dragging-selection');
        e.preventDefault();
    });

    table.addEventListener('mouseover', (e) => {
        if (!appState.isDragging || !appState.dragStartCell) return;
        const cell = e.target.closest('td[data-day]');
        if (!cell) return;
        
        const startDayIndex = daysOrder.indexOf(appState.dragStartCell.dataset.day);
        const currentDayIndex = daysOrder.indexOf(cell.dataset.day);
        
        const startHour = parseInt(appState.dragStartCell.dataset.hour);
        const currentHour = parseInt(cell.dataset.hour);

        const minDayIndex = Math.min(startDayIndex, currentDayIndex);
        const maxDayIndex = Math.max(startDayIndex, currentDayIndex);
        
        const minHour = Math.min(startHour, currentHour);
        const maxHour = Math.max(startHour, currentHour);

        // Reset highlights
        table.querySelectorAll('.selection-highlight').forEach(c => c.classList.remove('selection-highlight'));
        
        // Apply new highlights
        for (let d = minDayIndex; d <= maxDayIndex; d++) {
            const dayStr = daysOrder[d];
            for (let h = minHour; h <= maxHour; h++) {
                const target = table.querySelector(`td[data-day="${dayStr}"][data-hour="${h}"]`);
                if (target) target.classList.add('selection-highlight');
            }
        }
    });

    document.addEventListener('mouseup', () => {
        if (appState.isDragging) {
            appState.isDragging = false;
            document.body.classList.remove('dragging-selection');
            
            const highlights = table.querySelectorAll('.selection-highlight');
            
            if(highlights.length > 0 && appState.dragStartCell) {
                 const hours = Array.from(highlights).map(td => parseInt(td.dataset.hour));
                 const minHour = Math.min(...hours);
                 const maxHour = Math.max(...hours);
                 
                 const startStr = String(minHour).padStart(2, '0') + ':00';
                 const endStr = String((maxHour + 1) % 24).padStart(2, '0') + ':00';
                 
                 const selectedDays = new Set(Array.from(highlights).map(td => td.dataset.day));

                 const startEl = document.getElementById('multiDayStartTime');
                 const endEl = document.getElementById('multiDayEndTime');
                 
                 if(startEl && endEl) {
                     startEl.value = startStr;
                     endEl.value = endStr;
                 }
                 
                 document.querySelectorAll('#multiDaySelector .day-checkbox').forEach(cb => {
                     cb.checked = selectedDays.has(cb.value);
                 });
            }
            appState.dragStartCell = null;
        }
    });

    table.addEventListener('click', (e) => {
        const block = e.target.closest('.service-block');
        if(block) {
            openScheduleModal(null, null, block.dataset.serviceId);
        }
    });
}

// --- Drag and Drop Logic (Daily) ---
function setupDailyDragAndDrop() {
    const container = document.getElementById('dailyServiceViewContainer');
    
    container.addEventListener('mousedown', (e) => {
        const cell = e.target.closest('#dailyScheduleTable td[data-hour]');
        if (!cell || e.target.closest('.service-block')) return;
        
        appState.isDraggingDaily = true;
        appState.dragStartCellDaily = cell;
        
        container.querySelectorAll('.selection-highlight').forEach(c => c.classList.remove('selection-highlight'));
        cell.classList.add('selection-highlight');
        
        document.body.classList.add('dragging-selection');
        e.preventDefault();
    });

    container.addEventListener('mouseover', (e) => {
        if (!appState.isDraggingDaily || !appState.dragStartCellDaily) return;
        
        const cell = e.target.closest('#dailyScheduleTable td[data-hour]');
        if (!cell) return;

        const startHour = parseInt(appState.dragStartCellDaily.dataset.hour);
        const currentHour = parseInt(cell.dataset.hour);
        
        const low = Math.min(startHour, currentHour);
        const high = Math.max(startHour, currentHour);
        
        container.querySelectorAll('#dailyScheduleTable td[data-hour]').forEach(td => {
            const h = parseInt(td.dataset.hour);
            if (h >= low && h <= high) {
                td.classList.add('selection-highlight');
            } else {
                td.classList.remove('selection-highlight');
            }
        });
    });

    document.addEventListener('mouseup', () => {
        if (appState.isDraggingDaily) {
            appState.isDraggingDaily = false;
            document.body.classList.remove('dragging-selection');
            
            const highlighted = container.querySelectorAll('.selection-highlight');
            if(highlighted.length > 0) {
                const highlightedArray = Array.from(highlighted).sort((a,b) => parseInt(a.dataset.hour) - parseInt(b.dataset.hour));
                const startHour = parseInt(highlightedArray[0].dataset.hour);
                const endHour = parseInt(highlightedArray[highlightedArray.length - 1].dataset.hour);
                
                const date = new Date(appState.selectedDateStr);
                const dayStr = calcGetDayOfWeekString(date);

                openScheduleModal(dayStr, startHour, null, null, 'daily-one-off');
                document.getElementById('modalEndTime').value = String((endHour + 1) % 24).padStart(2, '0') + ':00';
            }
            
            appState.dragStartCellDaily = null;
        }
    });
}

// --- SAVE / LOAD ---
function saveCalculatorState() {
    const otherExpenses = [];
    document.querySelectorAll('.other-expense-row').forEach(row => {
        const type = row.querySelector('.expense-type').value;
        const amount = row.querySelector('.expense-amount').value;
        if (amount) {
            otherExpenses.push({ type, amount });
        }
    });

    const formData = {
        participantName: document.getElementById('participantName').value,
        ndisNumber: document.getElementById('ndisNumber').value,
        totalAvailableFunding: document.getElementById('totalAvailableFunding').value,
        otherExpensesList: otherExpenses,
        releasePeriod: document.getElementById('releasePeriod').value,
        periodStartDate: document.getElementById('periodStartDate').value,
        periodEndDate: document.getElementById('periodEndDate').value,
        includePublicHolidays: document.getElementById('includePublicHolidays') ? document.getElementById('includePublicHolidays').checked : true,
        selectedState: document.getElementById('stateSelect') ? document.getElementById('stateSelect').value : 'VIC',
        remoteness: document.getElementById('remotenessSelect') ? document.getElementById('remotenessSelect').value : 'National',
        isUnregisteredProvider: !!appState.isUnregisteredProvider,
        categoryBudgets: appState.categoryBudgets || {}
    };

    const saveData = {
        formData: formData,
        weeklyScheduleSlots: appState.weeklyScheduleSlots,
        manualServices: appState.manualServices,
        staStays: appState.staStays,
        calcPeriods: appState.calcPeriods,
        importedHolidays: appState.importedHolidays, // Save imported dates
        saveVersion: 2, // 2: a weekend overnight shift is split at midnight (see loadCalculatorState)
        nextWeeklySlotId: appState.nextWeeklySlotId,
        nextManualServiceId: appState.nextManualServiceId,
        nextStaStayId: appState.nextStaStayId
    };

    const blob = new Blob([JSON.stringify(saveData, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const name = formData.participantName ? formData.participantName.replace(/[^a-z0-9]/gi, '_') : 'calculator';
    link.download = `${name}_save.json`;
    link.click();
    URL.revokeObjectURL(url);
}

function loadCalculatorState(event) {
    const file = event.target.files[0];
    if(!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);

            if (data.formData) {
                if(data.formData.participantName !== undefined) document.getElementById('participantName').value = data.formData.participantName;
                if(data.formData.ndisNumber !== undefined) document.getElementById('ndisNumber').value = data.formData.ndisNumber;
                if(data.formData.totalAvailableFunding !== undefined) document.getElementById('totalAvailableFunding').value = data.formData.totalAvailableFunding;
                if(data.formData.releasePeriod !== undefined) document.getElementById('releasePeriod').value = data.formData.releasePeriod;
                if(data.formData.periodStartDate !== undefined) document.getElementById('periodStartDate').value = data.formData.periodStartDate;
                if(data.formData.periodEndDate !== undefined) document.getElementById('periodEndDate').value = data.formData.periodEndDate;
            if(data.formData.includePublicHolidays !== undefined) document.getElementById('includePublicHolidays').checked = data.formData.includePublicHolidays;
            if(data.formData.selectedState !== undefined) {
                const stateSel = document.getElementById('stateSelect');
                if(stateSel) stateSel.value = data.formData.selectedState;
                appState.selectedState = data.formData.selectedState;
            }
            if(data.formData.remoteness !== undefined) {
                const remSel = document.getElementById('remotenessSelect');
                if(remSel) remSel.value = data.formData.remoteness;
                appState.remoteness = data.formData.remoteness;
            }
            
            if(data.formData.categoryBudgets !== undefined) {
                appState.categoryBudgets = data.formData.categoryBudgets;
                // Pre-fill budget input fields
                document.querySelectorAll('.category-budget-input').forEach(input => {
                    const cat = input.dataset.category;
                    if(appState.categoryBudgets[cat]) {
                        input.value = formatNumber(appState.categoryBudgets[cat], false);
                    }
                });
            } else {
                appState.categoryBudgets = {}; // ensure fresh slate on old loads
            }

            const container = document.getElementById('otherExpensesContainer');
                if (container) {
                    container.innerHTML = '';
                    if (data.formData.otherExpensesList && Array.isArray(data.formData.otherExpensesList)) {
                        data.formData.otherExpensesList.forEach(exp => {
                            addOtherExpenseRow(exp.type, exp.amount);
                        });
                    } else if (data.formData.otherFundingExpenses) {
                        // Backwards compatibility with old saves
                        addOtherExpenseRow('Others', data.formData.otherFundingExpenses);
                    }
                }
            }

            // Provider type - plans saved before the tick box existed are registered
            appState.isUnregisteredProvider = !!(data.formData && data.formData.isUnregisteredProvider === true);
            const unregisteredCheckbox = document.getElementById('unregisteredProviderCheckbox');
            if (unregisteredCheckbox) unregisteredCheckbox.checked = appState.isUnregisteredProvider;

            appState.weeklyScheduleSlots = data.weeklyScheduleSlots || [];
            appState.manualServices = data.manualServices || [];
            appState.staStays = data.staStays || [];
            appState.importedHolidays = data.importedHolidays || []; // Load custom imported dates
            
            // Backwards compatibility for old saved plans that use the combined strings
            appState.weeklyScheduleSlots.forEach(slot => {
                if(slot.serviceType === 'Self-Care Activities/Social and Community Access') {
                    slot.serviceType = 'Self-Care Activities';
                }
            });
            appState.manualServices.forEach(ms => {
                if(ms.description === 'Self-Care Activities/Social and Community Access') {
                    ms.description = 'Self-Care Activities';
                }
            });

            // Plans saved before version 2 kept a Sat/Sun overnight shift as one service on the day it starts,
            // so a deleted (or edited) shift was recorded on that day only. It is now split at midnight:
            // record the day after too, so the part after midnight stays deleted.
            if (!data.saveVersion || data.saveVersion < 2) {
                appState.weeklyScheduleSlots.forEach(slot => {
                    if (!['Sat', 'Sun'].includes(slot.day) || !slot.exceptions || !slot.exceptions.length) return;
                    if (!breakdownService(slot).some(part => part.day !== slot.day)) return;
                    slot.exceptions.slice().forEach(dateStr => {
                        const date = new Date(dateStr + 'T00:00:00');
                        if (calcGetDayOfWeekString(date) !== slot.day) return;
                        date.setDate(date.getDate() + 1);
                        const nextDateStr = calcFormatDate(date);
                        if (!slot.exceptions.includes(nextDateStr)) slot.exceptions.push(nextDateStr);
                    });
                });
            }

            if (data.nextWeeklySlotId !== undefined) appState.nextWeeklySlotId = data.nextWeeklySlotId;
            if (data.nextManualServiceId !== undefined) appState.nextManualServiceId = data.nextManualServiceId;
            appState.nextStaStayId = data.nextStaStayId !== undefined ? data.nextStaStayId : appState.staStays.length;

            if (data.calcPeriods && data.calcPeriods.length > 0) {
                appState.calcPeriods = data.calcPeriods;
            } else {
                generatePeriods();
            }

            const startDateStr = document.getElementById('periodStartDate').value;
            if (startDateStr) {
                const startDate = new Date(startDateStr);
                if (!isNaN(startDate)) {
                    appState.calendarDate = startDate;
                    appState.selectedDateStr = calcFormatDate(startDate);
                }
            }

            updateDurationDisplay(); 
            renderAll();
            
            event.target.value = '';
            calcShowMessage("Plan loaded successfully.");

            // Public holidays: the plan's state file, plus the dates saved in the plan (e.g. a custom imported .ics)
            autoLoadHolidays(appState.selectedState || 'VIC', data.importedHolidays || []);

        } catch (error) {
            console.error("Error loading file:", error);
            calcShowMessage("Error loading file. Please ensure it is a valid JSON file.");
        }
    };
    reader.readAsText(file);
}