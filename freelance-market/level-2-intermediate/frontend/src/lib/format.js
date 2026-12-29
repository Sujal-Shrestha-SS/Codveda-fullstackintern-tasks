export const STATUS_LABELS = {
  open: "Open",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
};

export const formatMoney = (n) => "$" + Number(n).toLocaleString();

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
    : "No deadline";


export const toDateInput = (value) => (value ? String(value).slice(0, 10) : "");