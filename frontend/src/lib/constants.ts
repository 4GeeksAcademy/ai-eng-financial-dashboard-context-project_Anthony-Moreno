// ---------------------------------------------------------------------------
// Centralized UI Strings
// All user-facing text in the frontend is defined here in English (the
// project's default language). Import these constants instead of hardcoding
// strings in components.
// ---------------------------------------------------------------------------

// --- Error Messages ---
export const ERROR_FETCH_FAILED =
  "Failed to load financial data. Check the backend API.";

// --- Dashboard Header ---
export const DASHBOARD_TITLE = "Financial Overview";
export const DASHBOARD_SUBTITLE = "Executive metrics dashboard";
export const DASHBOARD_DEFAULT_PERIOD = "2024 — Full Year";

// --- KPI Cards ---
export const KPI_INCOME_LABEL = "Total Income";
export const KPI_INCOME_HELPER = "Cumulative revenue from all income movements";
export const KPI_OUTCOME_LABEL = "Total Outcome";
export const KPI_OUTCOME_HELPER = "Total expenditure across all categories";
export const KPI_PROFIT_LABEL = "Profit";
export const KPI_PROFIT_HELPER = "Net profit — income minus total outcome";
export const KPI_MARGIN_LABEL = "Profit Margin";
export const KPI_MARGIN_HELPER = "Profit as a percentage of total income";

// --- Fetch / Network ---
export const ERROR_FETCH_STATUS =
  "Failed to fetch financial data: HTTP status";
export const ERROR_NETWORK = "Network error while loading financial data";
export const ERROR_PARSE = "Failed to parse financial data response";

// --- Charts ---
export const CHART_INCOME_OUTCOME_TITLE = "Income vs. Outcome";
export const CHART_INCOME_OUTCOME_DESC =
  "Monthly revenue and expenditure evolution";
export const CHART_INCOME_NAME = "income";
export const CHART_OUTCOME_NAME = "outcome";
export const CHART_PROFIT_TITLE = "Profit Margin %";
export const CHART_PROFIT_DESC =
  "Monthly profit as a percentage of total income";
export const CHART_NO_DATA = "No data available to display";
export const CHART_PROFIT_TOOLTIP_LABEL = "Profit margin:";

// --- Other ---
export const EMPTY_VALUE_PLACEHOLDER = "—";