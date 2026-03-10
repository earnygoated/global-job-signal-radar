const isSignup = location.pathname.includes("signup");
const form = document.getElementById(isSignup ? "signupForm" : "loginForm");
const statusEl = document.getElementById("status");
const resetButton = document.getElementById("resetButton");

async function submitAuth(event) {
  event.preventDefault();
  const payload = {
    email: document.getElementById("email").value.trim(),
    password: document.getElementById("password").value
  };

  const response = await fetch(isSignup ? "/signup" : "/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!response.ok) {
    statusEl.textContent = data.error || "Request failed.";
    return;
  }

  location.href = "/dashboard";
}

form?.addEventListener("submit", (event) => {
  submitAuth(event).catch((error) => {
    statusEl.textContent = error.message || "Request failed.";
  });
});

resetButton?.addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const response = await fetch("/reset-password/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email })
  });
  const data = await response.json();
  statusEl.textContent = JSON.stringify(data, null, 2);
});
