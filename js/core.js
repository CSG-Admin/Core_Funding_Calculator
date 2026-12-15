// --- RATE LOGIC ---
// Picks the rate column for the selected remoteness and provider type ("Unregistered Provider" tick box).
// Unregistered columns only exist in the rate table from 01/01/2027, so earlier dates - and services with
// no separate unregistered rate - use the registered rate.
function applyRemoteness(rateObj, remotenessOverride) {
    if (!rateObj) return rateObj;

    let finalRate = rateObj.rate;
    const currentRemoteness = remotenessOverride || ((typeof appState !== 'undefined' && appState.remoteness) ? appState.remoteness : 'National');
    if (currentRemoteness === 'Remote' && rateObj.rateRemote) {
        finalRate = rateObj.rateRemote;
    } else if (currentRemoteness === 'Very Remote' && rateObj.rateVeryRemote) {
        finalRate = rateObj.rateVeryRemote;
    }

    if (typeof appState !== 'undefined' && appState.isUnregisteredProvider) {
        const unregisteredKey = currentRemoteness === 'Remote' ? 'rateRemoteUnregistered'
            : currentRemoteness === 'Very Remote' ? 'rateVeryRemoteUnregistered'
            : 'rateUnregistered';
        if (rateObj[unregisteredKey]) finalRate = rateObj[unregisteredKey];
    }

    return { ...rateObj, rate: finalRate };
}

function getRateInfo(serviceType, dateTimePoint, remotenessOverride) {
    const serviceDate = new Date(dateTimePoint);
    const currentHour = serviceDate.getHours();

    const calcRates = getRatesForDate(serviceDate);
    const serviceRateInfo = calcRates[serviceType];
    if (!serviceRateInfo) return { rateObj: { rate: 0, unit: 'hour' }, rateTypeString: "Invalid" };
    if (serviceRateInfo["Any"]) return { rateObj: applyRemoteness(serviceRateInfo["Any"], remotenessOverride), rateTypeString: 'Flat Rate' };
    // A service can have no rate for a time band (e.g. Social and Community Access has no weekday night)
    const band = (key) => serviceRateInfo[key]
        ? { rateObj: applyRemoteness(serviceRateInfo[key], remotenessOverride), rateTypeString: key }
        : { rateObj: { rate: 0, unit: 'hour' }, rateTypeString: 'Not Available' };
    const dayIndex = serviceDate.getDay();
    if (dayIndex === 6) return band('Sat');
    if (dayIndex === 0) return band('Sun');
    if (currentHour >= 0 && currentHour < 6) return band('Mon-Fri-Night');
    if (currentHour >= 6 && currentHour < 20) return band('Mon-Fri-Day');
    if (currentHour >= 20 && currentHour < 24) return band('Mon-Fri-Evening');
    return { rateObj: { rate: 0, unit: 'hour' }, rateTypeString: "Not Found" };
}

function calcGetRateForService(serviceType, dateTimePoint, remotenessOverride) {
    const serviceDate = new Date(dateTimePoint);

    const calcRates = getRatesForDate(serviceDate);
    const serviceRateInfoSet = calcRates[serviceType];
    if (calcIsPublicHoliday(serviceDate) && serviceRateInfoSet && serviceRateInfoSet["Public Holiday"]) {
        return { ...applyRemoteness(serviceRateInfoSet["Public Holiday"], remotenessOverride), rateType: 'Public Holiday' };
    }
    const baseRateInfo = getRateInfo(serviceType, dateTimePoint, remotenessOverride);
    return { ...baseRateInfo.rateObj, rateType: baseRateInfo.rateTypeString };
}

function calcGetStandardRateForService(serviceType, dateTimePoint) {
     const serviceDate = new Date(dateTimePoint);
     
     const calcRates = getRatesForDate(serviceDate);
     const serviceRateInfoSet = calcRates[serviceType];
     if (calcIsPublicHoliday(serviceDate) && serviceRateInfoSet && serviceRateInfoSet["Public Holiday"]) {
         return applyRemoteness(serviceRateInfoSet["Public Holiday"]);
     }
     const baseRateInfo = getRateInfo(serviceType, dateTimePoint);
     return baseRateInfo.rateObj;
}

// --- SOCIAL AND COMMUNITY ACCESS: NO WEEKDAY NIGHT ---
// NDIS has no Social and Community Access weekday night (Mon-Fri 00:00-06:00) item - that time can only be
// Self-Care. New entries are blocked (hasSocialAccessWeekdayNight), except one-off services whose night part
// falls on a public holiday: the NDIS public holiday item covers the whole day. Older saved plans may still
// contain a weekday night, so that part is costed as Self-Care (a public holiday keeps the Social and
// Community Access holiday rate).
const SOCIAL_ACCESS_TYPE = 'Social and Community Access';
const SOCIAL_ACCESS_NIGHT_MESSAGE = 'Social and Community Access has no NDIS rate on weekdays between 00:00 and 06:00. Please use Self-Care Activities for that time.';

function resolveServiceTypeForTime(serviceType, dateTimePoint) {
    if (serviceType === SOCIAL_ACCESS_TYPE && calcGetRateForService(serviceType, dateTimePoint).rateType === 'Not Available') {
        return 'Self-Care Activities';
    }
    return serviceType;
}

// True if a service ({ day, serviceType, startTime, endTime }) includes Social and Community Access on a weekday 00:00-06:00.
// startDateStr ('YYYY-MM-DD', the day the service starts) is given for one-off services: a night part that falls on
// a public holiday is allowed. Recurring services have no date - they repeat on ordinary weekdays.
function hasSocialAccessWeekdayNight(service, startDateStr) {
    if (service.serviceType !== SOCIAL_ACCESS_TYPE || !service.startTime || !service.endTime) return false;
    return breakdownService(service).some(seg => {
        if (['Sat', 'Sun'].includes(seg.day) || seg.startTime >= '06:00') return false;
        if (!startDateStr) return true;
        const segmentDate = new Date(startDateStr + 'T00:00:00');
        if (seg.day !== service.day) segmentDate.setDate(segmentDate.getDate() + 1); // the part after midnight
        return !calcIsPublicHoliday(segmentDate);
    });
}

// --- INSTANCE CREATION ---
function calculateAndCreateInstance(brokenService, date, type, baseId) {
    const formattedDate = calcFormatDate(date);
    const startDateTime = new Date(`${formattedDate}T${brokenService.startTime}:00`);
    let endDateTime = new Date(`${formattedDate}T${brokenService.endTime}:00`);
    if (endDateTime <= startDateTime) endDateTime.setDate(endDateTime.getDate() + 1);
    const diffMs = endDateTime.getTime() - startDateTime.getTime();
    if (diffMs <= 0) return null;
    const durationHours = diffMs / 3600000;
    const serviceType = resolveServiceTypeForTime(brokenService.serviceType, startDateTime);
    let rateInfo;
    if (brokenService.overrideRate !== null && brokenService.overrideRate !== undefined) {
        rateInfo = { rate: brokenService.overrideRate, unit: 'hr', rateType: 'Custom' };
    } else {
        rateInfo = calcGetRateForService(serviceType, startDateTime);
    }
    let cost;
    if (rateInfo.unit === 'night') {
        cost = rateInfo.rate / brokenService.costDivider;
    } else if (rateInfo.unit === 'km') {
        cost = (brokenService.km || 0) * rateInfo.rate;
    } else {
        cost = (durationHours * rateInfo.rate) / brokenService.costDivider;
    }
    
    const serviceKey = Object.keys(serviceTypeMap).find(key => key.includes(serviceType)) || serviceType;
    const description = (type === 'weekly' && serviceTypeMap[serviceKey])
        ? serviceTypeMap[serviceKey]
        : serviceKey;
    let detailsText = `${brokenService.startTime}-${brokenService.endTime} (${durationHours.toFixed(2)} hrs)`;
    if (rateInfo.unit === 'km') {
        detailsText = `${brokenService.startTime}-${brokenService.endTime} (${brokenService.km || 0} km)`;
    }
    return {
        instanceId: `inst_${type === 'weekly' ? 'w' : 'm'}_${baseId}_${appState.allServiceInstances.length}`,
        serviceId: baseId,
        type: type,
        date: new Date(date),
        description: description,
        baseServiceType: serviceType || 'Manual',
        details: detailsText,
        rate: `${formatNumber(rateInfo.rate, true)}/${rateInfo.unit || 'hr'}`,
        cost: cost,
        rateType: rateInfo.rateType,
        ratio: brokenService.costDivider
    };
}

// --- SHORT TERM ACCOMMODATION STAYS ---
// A stay (start/end date-time) expands into:
//  - STA Standard hourly support for 06:00-22:00 only (weekday 06-20 / 20-22, Sat, Sun, PH)
//  - one STA Sleepover for every 22:00-06:00 night the stay touches (no night rate)
//  - one Participant + one Support Worker Accommodation for every 00:00 reached after the start
const STA_TYPES = {
    standard: 'Short Term Accommodation - Standard',
    sleepover: 'Short Term Accommodation - Sleepover',
    participant: 'Short Term Accommodation - Participant Accommodation',
    worker: 'Short Term Accommodation - Support Worker Accommodation'
};

function staTimeString(d) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function staAtHour(day, hour) {
    const d = new Date(day);
    d.setHours(hour, 0, 0, 0); // hour >= 24 rolls into the next day
    return d;
}

function buildStaStayInstances(stay) {
    const start = new Date(stay.start);
    const end = new Date(stay.end);
    if (isNaN(start) || isNaN(end) || end <= start) return [];
    const remoteness = stay.remoteness || appState.remoteness;
    const instances = [];

    const add = (date, serviceType, details, unitLabel, rateInfo, cost) => {
        instances.push({
            instanceId: `inst_sta_${stay.id}_${instances.length}`,
            serviceId: stay.id,
            staStayId: stay.id,
            type: 'manual',
            date: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
            description: serviceType,
            baseServiceType: serviceType,
            details: details,
            rate: `${formatNumber(rateInfo.rate, true)}/${unitLabel}`,
            cost: cost,
            rateType: rateInfo.rateType,
            ratio: 1
        });
    };
    const clip = (from, to) => ({ s: new Date(Math.max(from, start)), e: new Date(Math.min(to, end)) });

    // Start one day early so a night already running at the start time (e.g. 02:00) gets its Sleepover
    let day = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1);
    while (day <= end) {
        // Hourly support, 06:00-22:00
        const isFlatDay = day.getDay() === 0 || day.getDay() === 6 || calcIsPublicHoliday(day);
        const windows = isFlatDay ? [[6, 22]] : [[6, 20], [20, 22]];
        windows.forEach(([fromHour, toHour]) => {
            const { s, e } = clip(staAtHour(day, fromHour), staAtHour(day, toHour));
            if (e <= s) return;
            const hours = (e - s) / 3600000;
            const rateInfo = calcGetRateForService(STA_TYPES.standard, s, remoteness);
            add(day, STA_TYPES.standard, `${staTimeString(s)}-${staTimeString(e)} (${hours.toFixed(2)} hrs)`, 'hr', rateInfo, hours * rateInfo.rate);
        });

        // Sleepover, 22:00 tonight - 06:00 tomorrow: charged once if the stay touches it at all
        const night = clip(staAtHour(day, 22), staAtHour(day, 30));
        if (night.e > night.s) {
            const hours = (night.e - night.s) / 3600000;
            const rateInfo = calcGetRateForService(STA_TYPES.sleepover, night.s, remoteness);
            add(night.s, STA_TYPES.sleepover, `${staTimeString(night.s)}-${staTimeString(night.e)} (${hours.toFixed(2)} hrs)`, 'night', rateInfo, rateInfo.rate);
        }

        // Accommodation: every 00:00 reached after the start (ending exactly at 00:00 counts)
        const midnight = staAtHour(day, 24);
        if (midnight > start && midnight <= end) {
            [STA_TYPES.participant, STA_TYPES.worker].forEach(type => {
                const rateInfo = calcGetRateForService(type, midnight, remoteness);
                add(midnight, type, 'Midnight (1 day)', 'day', rateInfo, rateInfo.rate);
            });
        }

        day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    }
    return instances;
}

// --- DYNAMIC OTHER EXPENSES CALCULATION ---
function getTotalOtherExpenses() {
    const amountInputs = document.querySelectorAll('.expense-amount');
    let total = 0;
    if (amountInputs) {
        amountInputs.forEach(input => {
            const val = parseCurrencyString(input.value);
            total += val;
        });
    }
    const display = document.getElementById('totalOtherExpensesDisplay');
    if (display) display.textContent = formatNumber(total, false);
    return total;
}

// --- PERIOD GENERATION ---
function updateDurationDisplay() {
    const startDateStr = document.getElementById('periodStartDate').value;
    const endDateStr = document.getElementById('periodEndDate').value;
    const displayEl = document.getElementById('durationDisplay');
    
    if(startDateStr && endDateStr) {
        const startDate = new Date(startDateStr);
        const endDate = new Date(endDateStr);
        if(endDate >= startDate) {
            const diffTime = Math.abs(endDate - startDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
            const weeks = Math.floor(diffDays / 7);
            const days = diffDays % 7;
            displayEl.textContent = `Duration: ${weeks} weeks, ${days} day(s) (Total ${diffDays} days)`;
        } else {
            displayEl.textContent = '';
        }
    } else {
        displayEl.textContent = '';
    }
}

function generatePeriods() {
    updateDurationDisplay();
    const totalFundingInput = parseCurrencyString(document.getElementById('totalAvailableFunding').value);
    const otherExpenses = getTotalOtherExpenses();
    const totalFunding = Math.max(0, totalFundingInput - otherExpenses);
    
    const startDateStr = document.getElementById('periodStartDate').value;
    const endDateStr = document.getElementById('periodEndDate').value;
    const releasePeriodVal = document.getElementById('releasePeriod').value;
    if (!startDateStr || !endDateStr) {
        appState.calcPeriods = [];
        return; 
    }
    const overallStartDate = new Date(startDateStr);
    const overallEndDate = new Date(endDateStr);
    if (overallEndDate < overallStartDate) {
        calcShowMessage("End Date cannot be before Start Date.");
        appState.calcPeriods = [];
        return;
    }
    const releaseMonths = parseInt(releasePeriodVal, 10);
    appState.calcPeriods = [];
    let periodIdCounter = 0;
    if (releaseMonths === 0) {
        appState.calcPeriods.push({
            id: `period_${periodIdCounter++}`,
            startDate: startDateStr,
            endDate: endDateStr,
            funding: totalFunding,
            isManual: false 
        });
    } else {
        let tempPeriods = [];
        let currentPeriodStart = new Date(overallStartDate);
        while (currentPeriodStart <= overallEndDate) {
            let currentPeriodEnd = new Date(currentPeriodStart);
            currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + releaseMonths);
            currentPeriodEnd.setDate(currentPeriodEnd.getDate() - 1);
            if (currentPeriodEnd > overallEndDate) {
                currentPeriodEnd = new Date(overallEndDate);
            }
            tempPeriods.push({
                id: `period_${periodIdCounter++}`,
                startDate: calcFormatDate(currentPeriodStart),
                endDate: calcFormatDate(currentPeriodEnd),
                isManual: false 
            });
            currentPeriodStart.setMonth(currentPeriodStart.getMonth() + releaseMonths);
        }
        const fundingPerPeriod = tempPeriods.length > 0 ? totalFunding / tempPeriods.length : 0;
        tempPeriods.forEach(p => p.funding = fundingPerPeriod);
        appState.calcPeriods = tempPeriods;
    }
}

// --- Funding Redistribution Logic ---
function updatePeriodFunding(periodId, newAmount) {
    const totalFundingInput = parseCurrencyString(document.getElementById('totalAvailableFunding').value);
    const otherExpenses = getTotalOtherExpenses();
    const totalFunding = Math.max(0, totalFundingInput - otherExpenses);
    const period = appState.calcPeriods.find(p => p.id === periodId);
    
    if (!period) return;
    
    period.funding = newAmount;
    period.isManual = true;
    const manualPeriods = appState.calcPeriods.filter(p => p.isManual);
    const autoPeriods = appState.calcPeriods.filter(p => !p.isManual);
    const totalAllocatedToManual = manualPeriods.reduce((sum, p) => sum + p.funding, 0);
    
    if (autoPeriods.length > 0) {
        const remainingForAuto = totalFunding - totalAllocatedToManual;
        const perAutoPeriod = remainingForAuto / autoPeriods.length;
        autoPeriods.forEach(p => p.funding = perAutoPeriod);
    }
}

// --- GENERATE ALL INSTANCES ---
function getSegments(start, end, boundaries) {
    const timePoints = [...new Set([start, end, ...boundaries.filter(b => b > start && b < end)])].sort();
    const segments = [];
    for (let i = 0; i < timePoints.length - 1; i++) {
        segments.push({ start: timePoints[i], end: timePoints[i+1] });
    }
    return segments;
}

// Splits a service into parts that each have one rate: weekdays change rate at 06:00 and 20:00, and an overnight
// service is split at midnight - the part after midnight is on the next day, at that day's rate (Saturday, Sunday,
// a weekday night or a public holiday). Saturday and Sunday have one rate all day.
function breakdownService(service) {
    const typesNeedingBreakdown = [
        'Self-Care Activities',
        'Self-Care Activities - High Intensity',
        'Social and Community Access',
        'Self-Care Activities/Social and Community Access'
    ];
    const isWeekend = (day) => ['Sat', 'Sun'].includes(day);
    const rateBoundaries = (day) => isWeekend(day) ? [] : ['06:00', '20:00'];
    const { startTime, endTime } = service;
    const isOvernight = endTime <= startTime;
    if (!typesNeedingBreakdown.includes(service.serviceType) || (isWeekend(service.day) && !isOvernight)) {
        const simpleService = {...service};
        simpleService.details = `${service.day} ${service.startTime}-${service.endTime}`;
        return [simpleService];
    }
    const brokenDownServices = [];
    const addPart = (day, start, end) => brokenDownServices.push({ ...service, day, startTime: start, endTime: end, details: `${day} ${start}-${end}` });
    if (isOvernight) {
        getSegments(startTime, '24:00', rateBoundaries(service.day)).forEach(seg => {
            addPart(service.day, seg.start, seg.end === '24:00' ? '00:00' : seg.end);
        });
        const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const nextDay = weekDays[(weekDays.indexOf(service.day) + 1) % 7];
        getSegments('00:00', endTime, rateBoundaries(nextDay)).forEach(seg => addPart(nextDay, seg.start, seg.end));
    } else {
        getSegments(startTime, endTime, rateBoundaries(service.day)).forEach(seg => addPart(service.day, seg.start, seg.end));
    }
    return brokenDownServices;
}

function generateAllServiceInstances() {
    appState.allServiceInstances = [];
    const startDateStr = document.getElementById('periodStartDate').value;
    const endDateStr = document.getElementById('periodEndDate').value;
    
    const includePublicHolidays = document.getElementById('includePublicHolidays') ? document.getElementById('includePublicHolidays').checked : true;
    if (!startDateStr || !endDateStr) return;
    const overallStartDate = new Date(startDateStr + 'T00:00:00');
    const overallEndDate = new Date(endDateStr + 'T23:59:59');
    appState.weeklyScheduleSlots.forEach(slot => {
        const brokenDownServices = breakdownService(slot);
        const hasPartAfterMidnight = brokenDownServices.some(part => part.day !== slot.day);
        const frequency = slot.frequency || 'weekly';
        // Step through the dates the service starts on (slot.day). Each part is on that date, or on the next day
        // for the part after midnight - so with any frequency it stays with the shift it belongs to.
        let currentDateIterator = new Date(overallStartDate);
        for (let i = 0; i < 7 && calcGetDayOfWeekString(currentDateIterator) !== slot.day; i++) {
            currentDateIterator.setDate(currentDateIterator.getDate() + 1);
        }
        if (calcGetDayOfWeekString(currentDateIterator) !== slot.day) return;
        // Weekly: a shift that starts the day before the plan start still has its part after midnight inside the plan
        if (frequency === 'weekly' && hasPartAfterMidnight) currentDateIterator.setDate(currentDateIterator.getDate() - 7);
        while (currentDateIterator <= overallEndDate) {
            brokenDownServices.forEach(brokenService => {
                const partDate = new Date(currentDateIterator);
                if (brokenService.day !== slot.day) partDate.setDate(partDate.getDate() + 1);
                if (partDate < overallStartDate || partDate > overallEndDate) return;
                // A deleted single occurrence is saved as the date of the part that was deleted
                if (slot.exceptions && slot.exceptions.includes(calcFormatDate(partDate))) return;
                if (!includePublicHolidays && calcIsPublicHoliday(partDate)) return;
                const instance = calculateAndCreateInstance(brokenService, partDate, 'weekly', slot.id);
                if (instance) {
                    appState.allServiceInstances.push(instance);
                }
            });
            switch (frequency) {
                case 'weekly':
                    currentDateIterator.setDate(currentDateIterator.getDate() + 7);
                    break;
                case 'fortnightly':
                    currentDateIterator.setDate(currentDateIterator.getDate() + 14);
                    break;
                case 'monthly':
                    const originalDate = currentDateIterator.getDate();
                    const dayOfWeek = currentDateIterator.getDay();
                    const weekOfMonth = Math.floor((originalDate - 1) / 7);

                    let currentMonth = currentDateIterator.getMonth();
                    currentDateIterator.setMonth(currentMonth + 1, 1);
                    let firstDayOfMonth = currentDateIterator.getDay();
                    let dateOfFirstOccurrence = (dayOfWeek - firstDayOfMonth + 7) % 7 + 1;

                    let targetDate = dateOfFirstOccurrence + (weekOfMonth * 7);
                    let testDate = new Date(currentDateIterator.getFullYear(), currentDateIterator.getMonth(), targetDate);

                    if (testDate.getMonth() !== currentDateIterator.getMonth()) {
                        targetDate -= 7;
                    }

                    currentDateIterator.setDate(targetDate);
                    break;
            }
        }
    });
    appState.manualServices.forEach(manualService => {
        const serviceDate = new Date(manualService.date + 'T00:00:00');
        const dayBeforePlan = new Date(overallStartDate);
        dayBeforePlan.setDate(dayBeforePlan.getDate() - 1);
        const isTimed = !!(manualService.startTime && manualService.endTime);
        // A timed one-off that starts the day before the plan can still have its part after midnight inside the plan
        if ((serviceDate >= overallStartDate || (isTimed && serviceDate >= dayBeforePlan)) && serviceDate <= overallEndDate) {
            if (isTimed) {
                const serviceDay = calcGetDayOfWeekString(serviceDate);
                const brokenDownManuals = breakdownService({
                    ...manualService,
                    day: serviceDay,
                    serviceType: manualService.description
                });
                brokenDownManuals.forEach(brokenService => {
                     // Overnight one-off: the part after midnight is on the next day (that day's rate, e.g. Sat or a public holiday)
                     const segmentDate = new Date(serviceDate);
                     if (brokenService.day !== serviceDay) segmentDate.setDate(segmentDate.getDate() + 1);
                     if (segmentDate < overallStartDate || segmentDate > overallEndDate) return; // outside the plan - not counted, same as recurring services
                     const instance = calculateAndCreateInstance(brokenService, segmentDate, 'manual', manualService.id);
                     if (instance) {
                         appState.allServiceInstances.push(instance);
                     }
                });
            } else {
                 let rateDisplay = 'N/A';
                 let type = manualService.description.split(':')[0];
                 const currentRates = getRatesForDate(serviceDate);
                 if (currentRates[type] && currentRates[type].Any) {
                    const adjustedRateObj = applyRemoteness(currentRates[type].Any);
                    rateDisplay = '$' + adjustedRateObj.rate.toFixed(2) + '/' + adjustedRateObj.unit;
                 }
                 appState.allServiceInstances.push({
                    instanceId: `inst_m_${manualService.id}`,
                    serviceId: manualService.id,
                    type: 'manual',
                    date: serviceDate,
                    description: manualService.description,
                    baseServiceType: type,
                    details: 'One-off cost',
                    rate: rateDisplay,
                    cost: manualService.cost,
                    rateType: 'Manual',
                    ratio: 'N/A'
                });
            }
        }
    });
    (appState.staStays || []).forEach(stay => {
        buildStaStayInstances(stay).forEach(instance => {
            if (instance.date >= overallStartDate && instance.date <= overallEndDate) {
                appState.allServiceInstances.push(instance);
            }
        });
    });
}