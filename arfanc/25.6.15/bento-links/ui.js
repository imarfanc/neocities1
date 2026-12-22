export function showToast(message, type = "info") {
  // Remove existing toast if present to avoid stacking
  const existingToast = document.querySelector(".toast");
  if (existingToast) existingToast.remove();

  const toast = document.createElement("div");
  toast.className = "toast toast-end";
  toast.innerHTML = `<div class="alert alert-${type}"><span>${message}</span></div>`;

  document.body.appendChild(toast);

  // Auto-dismiss after 3 seconds
  setTimeout(() => toast.remove(), 3000);
} 