export const HIERARCHY_ROLES = [
  { name: "Crown", id: "1563591114550673458" },
  { name: "Dev", id: "1580900489757859921" },
  { name: "Owner", id: "1576028387565244436" },
  { name: "Crea", id: "1563591648934371448" },
  { name: "Co-Crea", id: "1563591907823849634" },
  { name: "VIP", id: "1563591976794726411" },
];

export const HIERARCHY_ROLE_IDS = HIERARCHY_ROLES.map(({ id }) => id);
export const RANK_PERMISSION_ROLE_IDS = [
  "1580900489757859921",
  "1563591114550673458",
];

export const RANK_EXTRA_ROLE_ID = "1580635943444947014";
export const HIERARCHY_MESSAGE_ID = "1563586048754323496";
export const RANK_LOG_CHANNEL_ID = "1580633481841745990";
export const RANK_ERROR_CHANNEL_ID = "1580844539239866399";

export const HIERARCHY_CHANNEL_NAME = "🔖 // hiérarchie";
export const RANK_AUDIT_CHANNEL_NAME = "📊 // rank-derank";

export const ARRIVAL_CHANNEL_ID =
  process.env.ARRIVAL_CHANNEL_ID?.trim() ?? "";

export const DEPARTURE_CHANNEL_ID =
  process.env.DEPARTURE_CHANNEL_ID?.trim() ?? "";

export const TICKET_PANEL_CHANNEL_ID =
  process.env.TICKET_PANEL_CHANNEL_ID?.trim() ?? "1563701164909006960";

export const TICKET_ACCESS_ROLE_IDS = [
  "1563591648934371448",
  "1576028387565244436",
  "1563592234400481481",
];