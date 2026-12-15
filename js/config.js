// Rate Transition Milestones
const rateChangeDate2025 = new Date("2025-07-01T00:00:00");
const rateChangeDate2026 = new Date("2026-07-01T00:00:00");
const rateChangeDate20261201 = new Date("2026-12-01T00:00:00"); // House Cleaning & Yard Maintenance increase
const rateChangeDate20270101 = new Date("2027-01-01T00:00:00"); // Separate rates for unregistered providers start

// Helper function to dynamically resolve the appropriate rate table based on the service date
function getRatesForDate(serviceDate) {
    const d = new Date(serviceDate);
    if (d < rateChangeDate2025) {
        return ratesPre20250701;
    } else if (d < rateChangeDate2026) {
        return ratesPost20250701;
    } else if (d < rateChangeDate20261201) {
        return ratesPost20260701;
    } else if (d < rateChangeDate20270101) {
        return ratesPost20261201;
    } else {
        return ratesPost20270101;
    }
}

// Pre-2025 Rates (2024-25 Financial Year)
const ratesPre20250701 = {
    "Self-Care Activities": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 75.82, rateRemote: 106.15, rateVeryRemote: 113.73 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 67.56, rateRemote: 94.58, rateVeryRemote: 101.34 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 74.44, rateRemote: 104.22, rateVeryRemote: 111.66 },
        "Sat": { startHour: 0, endHour: 24, rate: 95.07, rateRemote: 133.10, rateVeryRemote: 142.61 },
        "Sun": { startHour: 0, endHour: 24, rate: 122.59, rateRemote: 171.63, rateVeryRemote: 183.89 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 150.10, rateRemote: 210.14, rateVeryRemote: 225.15 }
    },
    "Self-Care Activities - High Intensity": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 82.01, rateRemote: 114.81, rateVeryRemote: 123.02 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 73.09, rateRemote: 102.33, rateVeryRemote: 109.64 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 80.52, rateRemote: 112.73, rateVeryRemote: 120.78 },
        "Sat": { startHour: 0, endHour: 24, rate: 102.82, rateRemote: 143.95, rateVeryRemote: 154.23 },
        "Sun": { startHour: 0, endHour: 24, rate: 132.58, rateRemote: 185.61, rateVeryRemote: 198.87 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 162.34, rateRemote: 227.28, rateVeryRemote: 243.51 }
    },
    // No weekday night (00:00-06:00): NDIS has no Social and Community Access night item - Self-Care only
    "Social and Community Access": {
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 67.56, rateRemote: 94.58, rateVeryRemote: 101.34 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 74.44, rateRemote: 104.22, rateVeryRemote: 111.66 },
        "Sat": { startHour: 0, endHour: 24, rate: 95.07, rateRemote: 133.10, rateVeryRemote: 142.61 },
        "Sun": { startHour: 0, endHour: 24, rate: 122.59, rateRemote: 171.63, rateVeryRemote: 183.89 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 150.10, rateRemote: 210.14, rateVeryRemote: 225.15 }
    },
    "Night-Time Sleepover": { "Any": { rate: 286.56, rateRemote: 401.18, rateVeryRemote: 429.84, unit: "night" } },
    "House Cleaning": { "Any": { rate: 56.23, rateRemote: 78.72, rateVeryRemote: 84.35, unit: "hour" } },
    "Increased Social and Community Access": { "Any": { rate: 77.00, rateRemote: 107.80, rateVeryRemote: 115.50, unit: "hour" } },
    "Yard Maintenance": { "Any": { rate: 55.21, rateRemote: 77.29, rateVeryRemote: 82.82, unit: "hour" } },
    "Activity Based Transport": { "Any": { rate: 1.00, rateRemote: 1.00, rateVeryRemote: 1.00, unit: "km" } },
    "Provider Travel - Non Labour Cost": { "Any": { rate: 1.00, rateRemote: 1.00, rateVeryRemote: 1.00, unit: "km" } },
    "Self-Care Activities/Social and Community Access": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 75.82, rateRemote: 106.15, rateVeryRemote: 113.73 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 67.56, rateRemote: 94.58, rateVeryRemote: 101.34 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 74.44, rateRemote: 104.22, rateVeryRemote: 111.66 },
        "Sat": { startHour: 0, endHour: 24, rate: 95.07, rateRemote: 133.10, rateVeryRemote: 142.61 },
        "Sun": { startHour: 0, endHour: 24, rate: 122.59, rateRemote: 171.63, rateVeryRemote: 183.89 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 150.10, rateRemote: 210.14, rateVeryRemote: 225.15 }
    }
};

// Post-2025 Rates (2025-26 Financial Year Rates)
const ratesPost20250701 = {
    "Self-Care Activities": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 78.81, rateRemote: 110.33, rateVeryRemote: 118.22 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 70.23, rateRemote: 98.32, rateVeryRemote: 105.35 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 77.38, rateRemote: 108.33, rateVeryRemote: 116.07 },
        "Sat": { startHour: 0, endHour: 24, rate: 98.83, rateRemote: 138.36, rateVeryRemote: 148.25 },
        "Sun": { startHour: 0, endHour: 24, rate: 127.43, rateRemote: 178.40, rateVeryRemote: 191.15 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 156.03, rateRemote: 218.44, rateVeryRemote: 234.05 }
    },
    "Self-Care Activities - High Intensity": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 85.27, rateRemote: 119.38, rateVeryRemote: 127.91 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 75.98, rateRemote: 106.37, rateVeryRemote: 113.97 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 83.72, rateRemote: 117.21, rateVeryRemote: 125.58 },
        "Sat": { startHour: 0, endHour: 24, rate: 106.93, rateRemote: 149.70, rateVeryRemote: 160.40 },
        "Sun": { startHour: 0, endHour: 24, rate: 137.87, rateRemote: 193.02, rateVeryRemote: 206.81 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 168.81, rateRemote: 236.33, rateVeryRemote: 253.22 }
    },
    // No weekday night (00:00-06:00): NDIS has no Social and Community Access night item - Self-Care only
    "Social and Community Access": {
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 70.23, rateRemote: 98.32, rateVeryRemote: 105.35 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 77.38, rateRemote: 108.33, rateVeryRemote: 116.07 },
        "Sat": { startHour: 0, endHour: 24, rate: 98.83, rateRemote: 138.36, rateVeryRemote: 148.25 },
        "Sun": { startHour: 0, endHour: 24, rate: 127.43, rateRemote: 178.40, rateVeryRemote: 191.15 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 156.03, rateRemote: 218.44, rateVeryRemote: 234.05 }
    },
    "Night-Time Sleepover": { "Any": { rate: 297.60, rateRemote: 416.64, rateVeryRemote: 446.40, unit: "night" } },
    "House Cleaning": { "Any": { rate: 58.03, rateRemote: 81.24, rateVeryRemote: 87.05, unit: "hour" } },
    "Increased Social and Community Access": { "Any": { rate: 80.06, rateRemote: 112.08, rateVeryRemote: 120.09, unit: "hour" } },
    "Yard Maintenance": { "Any": { rate: 56.98, rateRemote: 79.77, rateVeryRemote: 85.47, unit: "hour" } },
    "Activity Based Transport": { "Any": { rate: 1.00, rateRemote: 1.00, rateVeryRemote: 1.00, unit: "km" } },
    "Provider Travel - Non Labour Cost": { "Any": { rate: 1.00, rateRemote: 1.00, rateVeryRemote: 1.00, unit: "km" } },
    "Self-Care Activities/Social and Community Access": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 78.81, rateRemote: 110.33, rateVeryRemote: 118.22 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 70.23, rateRemote: 98.32, rateVeryRemote: 105.35 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 77.38, rateRemote: 108.33, rateVeryRemote: 116.07 },
        "Sat": { startHour: 0, endHour: 24, rate: 98.83, rateRemote: 138.36, rateVeryRemote: 148.25 },
        "Sun": { startHour: 0, endHour: 24, rate: 127.43, rateRemote: 178.40, rateVeryRemote: 191.15 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 156.03, rateRemote: 218.44, rateVeryRemote: 234.05 }
    }
};

// Post-2026 Rates (2026-27 Financial Year Rates - Updated with High Intensity Limits)
const ratesPost20260701 = {
    "Self-Care Activities": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 82.57, rateRemote: 115.60, rateVeryRemote: 123.86 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 73.58, rateRemote: 103.01, rateVeryRemote: 110.37 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 81.07, rateRemote: 113.50, rateVeryRemote: 121.61 },
        "Sat": { startHour: 0, endHour: 24, rate: 103.54, rateRemote: 144.96, rateVeryRemote: 155.31 },
        "Sun": { startHour: 0, endHour: 24, rate: 133.50, rateRemote: 186.90, rateVeryRemote: 200.25 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 163.46, rateRemote: 228.84, rateVeryRemote: 245.19 }
    },
    "Self-Care Activities - High Intensity": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 89.32, rateRemote: 125.05, rateVeryRemote: 133.98 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 79.60, rateRemote: 111.44, rateVeryRemote: 119.40 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 87.70, rateRemote: 122.78, rateVeryRemote: 131.55 },
        "Sat": { startHour: 0, endHour: 24, rate: 112.01, rateRemote: 156.81, rateVeryRemote: 168.02 },
        "Sun": { startHour: 0, endHour: 24, rate: 144.42, rateRemote: 202.19, rateVeryRemote: 216.63 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 176.84, rateRemote: 247.58, rateVeryRemote: 265.26 }
    },
    // No weekday night (00:00-06:00): NDIS has no Social and Community Access night item - Self-Care only
    "Social and Community Access": {
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 73.58, rateRemote: 103.01, rateVeryRemote: 110.37 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 81.07, rateRemote: 113.50, rateVeryRemote: 121.61 },
        "Sat": { startHour: 0, endHour: 24, rate: 103.54, rateRemote: 144.96, rateVeryRemote: 155.31 },
        "Sun": { startHour: 0, endHour: 24, rate: 133.50, rateRemote: 186.90, rateVeryRemote: 200.25 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 163.46, rateRemote: 228.84, rateVeryRemote: 245.19 }
    },
    "Night-Time Sleepover": { "Any": { rate: 311.79, rateRemote: 436.51, rateVeryRemote: 467.69, unit: "night" } },
    "House Cleaning": { "Any": { rate: 60.10, rateRemote: 84.14, rateVeryRemote: 90.15, unit: "hour" } },
    "Increased Social and Community Access": { "Any": { rate: 83.87, rateRemote: 117.42, rateVeryRemote: 125.81, unit: "hour" } },
    "Yard Maintenance": { "Any": { rate: 59.01, rateRemote: 82.61, rateVeryRemote: 88.52, unit: "hour" } },
    "Activity Based Transport": { "Any": { rate: 1.00, rateRemote: 1.00, rateVeryRemote: 1.00, unit: "km" } },
    "Provider Travel - Non Labour Cost": { "Any": { rate: 1.00, rateRemote: 1.00, rateVeryRemote: 1.00, unit: "km" } },
    "Self-Care Activities/Social and Community Access": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 82.57, rateRemote: 115.60, rateVeryRemote: 123.86 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 73.58, rateRemote: 103.01, rateVeryRemote: 110.37 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 81.07, rateRemote: 113.50, rateVeryRemote: 121.61 },
        "Sat": { startHour: 0, endHour: 24, rate: 103.54, rateRemote: 144.96, rateVeryRemote: 155.31 },
        "Sun": { startHour: 0, endHour: 24, rate: 133.50, rateRemote: 186.90, rateVeryRemote: 200.25 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 163.46, rateRemote: 228.84, rateVeryRemote: 245.19 }
    },
    // Short Term Accommodation: no night rate - 22:00-06:00 is always a Sleepover (see buildStaStayInstances)
    "Short Term Accommodation - Standard": {
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 73.58, rateRemote: 103.01, rateVeryRemote: 110.37 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 81.07, rateRemote: 113.50, rateVeryRemote: 121.61 },
        "Sat": { startHour: 0, endHour: 24, rate: 103.54, rateRemote: 144.96, rateVeryRemote: 155.31 },
        "Sun": { startHour: 0, endHour: 24, rate: 133.50, rateRemote: 186.90, rateVeryRemote: 200.25 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 163.46, rateRemote: 228.84, rateVeryRemote: 245.19 }
    },
    "Short Term Accommodation - Sleepover": { "Any": { rate: 311.79, rateRemote: 436.51, rateVeryRemote: 467.69, unit: "night" } },
    "Short Term Accommodation - Participant Accommodation": { "Any": { rate: 162.85, rateRemote: 227.99, rateVeryRemote: 244.28, unit: "day" } },
    "Short Term Accommodation - Support Worker Accommodation": { "Any": { rate: 162.85, rateRemote: 227.99, rateVeryRemote: 244.28, unit: "day" } }
};

// From 1 December 2026: House Cleaning & Yard Maintenance price increase (every other rate as 1 July 2026)
const ratesPost20261201 = {
    ...ratesPost20260701,
    "House Cleaning": { "Any": { rate: 64.59, rateRemote: 90.43, rateVeryRemote: 96.89, unit: "hour" } },
    "Yard Maintenance": { "Any": { rate: 63.42, rateRemote: 88.79, rateVeryRemote: 95.13, unit: "hour" } }
};

// From 1 January 2027 (NDIS Pricing Schedule 2026-27 v1.2 - DRAFT prices in effect 1 January 2027):
// registered rates are unchanged, and unregistered providers get their own rates (rateUnregistered,
// rateRemoteUnregistered, rateVeryRemoteUnregistered), used when "Unregistered Provider" is ticked.
// Only the services below have separate unregistered rates - every other service (House Cleaning, Yard Maintenance,
// Increased Social and Community Access, transport) keeps the 1 December 2026 rate for all providers.
const ratesPost20270101 = {
    ...ratesPost20261201,
    "Self-Care Activities": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 82.57, rateRemote: 115.60, rateVeryRemote: 123.86, rateUnregistered: 77.62, rateRemoteUnregistered: 108.67, rateVeryRemoteUnregistered: 116.43 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 73.58, rateRemote: 103.01, rateVeryRemote: 110.37, rateUnregistered: 69.17, rateRemoteUnregistered: 96.84, rateVeryRemoteUnregistered: 103.76 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 81.07, rateRemote: 113.50, rateVeryRemote: 121.61, rateUnregistered: 76.21, rateRemoteUnregistered: 106.69, rateVeryRemoteUnregistered: 114.32 },
        "Sat": { startHour: 0, endHour: 24, rate: 103.54, rateRemote: 144.96, rateVeryRemote: 155.31, rateUnregistered: 97.33, rateRemoteUnregistered: 136.26, rateVeryRemoteUnregistered: 146.00 },
        "Sun": { startHour: 0, endHour: 24, rate: 133.50, rateRemote: 186.90, rateVeryRemote: 200.25, rateUnregistered: 125.49, rateRemoteUnregistered: 175.69, rateVeryRemoteUnregistered: 188.24 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 163.46, rateRemote: 228.84, rateVeryRemote: 245.19, rateUnregistered: 153.65, rateRemoteUnregistered: 215.11, rateVeryRemoteUnregistered: 230.48 }
    },
    "Self-Care Activities - High Intensity": {
        "Mon-Fri-Night": { startHour: 0, endHour: 6, rate: 89.32, rateRemote: 125.05, rateVeryRemote: 133.98, rateUnregistered: 83.96, rateRemoteUnregistered: 117.54, rateVeryRemoteUnregistered: 125.94 },
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 79.60, rateRemote: 111.44, rateVeryRemote: 119.40, rateUnregistered: 74.82, rateRemoteUnregistered: 104.75, rateVeryRemoteUnregistered: 112.23 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 87.70, rateRemote: 122.78, rateVeryRemote: 131.55, rateUnregistered: 82.44, rateRemoteUnregistered: 115.42, rateVeryRemoteUnregistered: 123.66 },
        "Sat": { startHour: 0, endHour: 24, rate: 112.01, rateRemote: 156.81, rateVeryRemote: 168.02, rateUnregistered: 105.29, rateRemoteUnregistered: 147.41, rateVeryRemoteUnregistered: 157.94 },
        "Sun": { startHour: 0, endHour: 24, rate: 144.42, rateRemote: 202.19, rateVeryRemote: 216.63, rateUnregistered: 135.75, rateRemoteUnregistered: 190.05, rateVeryRemoteUnregistered: 203.63 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 176.84, rateRemote: 247.58, rateVeryRemote: 265.26, rateUnregistered: 166.23, rateRemoteUnregistered: 232.72, rateVeryRemoteUnregistered: 249.35 }
    },
    // No weekday night (00:00-06:00): NDIS has no Social and Community Access night item - Self-Care only
    "Social and Community Access": {
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 73.58, rateRemote: 103.01, rateVeryRemote: 110.37, rateUnregistered: 58.86, rateRemoteUnregistered: 82.40, rateVeryRemoteUnregistered: 88.29 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 81.07, rateRemote: 113.50, rateVeryRemote: 121.61, rateUnregistered: 64.86, rateRemoteUnregistered: 90.80, rateVeryRemoteUnregistered: 97.29 },
        "Sat": { startHour: 0, endHour: 24, rate: 103.54, rateRemote: 144.96, rateVeryRemote: 155.31, rateUnregistered: 82.83, rateRemoteUnregistered: 115.96, rateVeryRemoteUnregistered: 124.25 },
        "Sun": { startHour: 0, endHour: 24, rate: 133.50, rateRemote: 186.90, rateVeryRemote: 200.25, rateUnregistered: 106.80, rateRemoteUnregistered: 149.52, rateVeryRemoteUnregistered: 160.20 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 163.46, rateRemote: 228.84, rateVeryRemote: 245.19, rateUnregistered: 130.77, rateRemoteUnregistered: 183.08, rateVeryRemoteUnregistered: 196.16 }
    },
    "Night-Time Sleepover": { "Any": { rate: 311.79, rateRemote: 436.51, rateVeryRemote: 467.69, rateUnregistered: 293.08, rateRemoteUnregistered: 410.31, rateVeryRemoteUnregistered: 439.62, unit: "night" } },
    // Short Term Accommodation: no night rate - 22:00-06:00 is always a Sleepover (see buildStaStayInstances)
    "Short Term Accommodation - Standard": {
        "Mon-Fri-Day": { startHour: 6, endHour: 20, rate: 73.58, rateRemote: 103.01, rateVeryRemote: 110.37, rateUnregistered: 69.17, rateRemoteUnregistered: 96.84, rateVeryRemoteUnregistered: 103.76 },
        "Mon-Fri-Evening": { startHour: 20, endHour: 24, rate: 81.07, rateRemote: 113.50, rateVeryRemote: 121.61, rateUnregistered: 76.21, rateRemoteUnregistered: 106.69, rateVeryRemoteUnregistered: 114.32 },
        "Sat": { startHour: 0, endHour: 24, rate: 103.54, rateRemote: 144.96, rateVeryRemote: 155.31, rateUnregistered: 97.33, rateRemoteUnregistered: 136.26, rateVeryRemoteUnregistered: 146.00 },
        "Sun": { startHour: 0, endHour: 24, rate: 133.50, rateRemote: 186.90, rateVeryRemote: 200.25, rateUnregistered: 125.49, rateRemoteUnregistered: 175.69, rateVeryRemoteUnregistered: 188.24 },
        "Public Holiday": { startHour: 0, endHour: 24, rate: 163.46, rateRemote: 228.84, rateVeryRemote: 245.19, rateUnregistered: 153.65, rateRemoteUnregistered: 215.11, rateVeryRemoteUnregistered: 230.48 }
    },
    "Short Term Accommodation - Sleepover": { "Any": { rate: 311.79, rateRemote: 436.51, rateVeryRemote: 467.69, rateUnregistered: 293.08, rateRemoteUnregistered: 410.31, rateVeryRemoteUnregistered: 439.62, unit: "night" } },
    "Short Term Accommodation - Participant Accommodation": { "Any": { rate: 162.85, rateRemote: 227.99, rateVeryRemote: 244.28, rateUnregistered: 153.08, rateRemoteUnregistered: 214.31, rateVeryRemoteUnregistered: 229.62, unit: "day" } },
    "Short Term Accommodation - Support Worker Accommodation": { "Any": { rate: 162.85, rateRemote: 227.99, rateVeryRemote: 244.28, rateUnregistered: 153.08, rateRemoteUnregistered: 214.31, rateVeryRemoteUnregistered: 229.62, unit: "day" } }
};
// Legacy combined type (old saved plans are switched to Self-Care when loaded) - same rates as Self-Care
ratesPost20270101["Self-Care Activities/Social and Community Access"] = ratesPost20270101["Self-Care Activities"];

// Service Types Display Map
const serviceTypeMap = {
    "Self-Care Activities": "Self-Care",
    "Self-Care Activities - High Intensity": "Self-Care (HI)",
    "Social and Community Access": "Social Access",
    "Self-Care Activities/Social and Community Access": "Self-Care/Social",
    "Night-Time Sleepover": "Night Sleepover",
    "House Cleaning": "House Cleaning",
    "Increased Social and Community Access": "Increased Social",
    "Yard Maintenance": "Yard Maintenance",
    "Activity Based Transport": "Activity Based Transport",
    "Travel": "Activity Based Transport",
    "Provider Travel - Non Labour Cost": "Provider Travel"
};

// Colors for Visual Schedule Chips
const serviceTypeColors = {
    "Self-Care Activities": "bg-blue-500",
    "Self-Care Activities - High Intensity": "bg-indigo-600",
    "Social and Community Access": "bg-cyan-500",
    "Self-Care Activities/Social and Community Access": "bg-blue-500",
    "Night-Time Sleepover": "bg-indigo-500",
    "House Cleaning": "bg-green-500",
    "Increased Social and Community Access": "bg-purple-500",
    "Yard Maintenance": "bg-yellow-500",
    "Transport": "bg-gray-500",
    "Consumable": "bg-gray-500",
    "Activity Based Transport": "bg-orange-500",
    "Travel": "bg-orange-500",
    "Provider Travel - Non Labour Cost": "bg-orange-400",
    "Short Term Accommodation - Standard": "bg-teal-500",
    "Short Term Accommodation - Sleepover": "bg-teal-700",
    "Short Term Accommodation - Participant Accommodation": "bg-pink-500",
    "Short Term Accommodation - Support Worker Accommodation": "bg-rose-400"
};

// The Main Application State
const appState = {
    calcPeriods: [],
    weeklyScheduleSlots: [],
    allServiceInstances: [],
    manualServices: [],
    staStays: [],
    importedHolidays: [],
    selectedState: 'VIC',
    remoteness: 'National',
    isUnregisteredProvider: false, // "Unregistered Provider" tick box - unregistered rates from 01/01/2027
    categoryBudgets: {},
    nextWeeklySlotId: 0,
    nextManualServiceId: 0,
    nextStaStayId: 0,
    isDragging: false,
    dragStartCell: null,
    isDraggingDaily: false,
    dragStartCellDaily: null,
    serviceLogSort: { column: 'date', order: 'asc' },
    calendarDate: new Date(),
    selectedDateStr: null
};