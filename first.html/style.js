// Show section function
function showSection(id) {
  document.querySelectorAll("section").forEach(sec => sec.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

// Signup form
document.getElementById("signupForm")?.addEventListener("submit", function(e) {
  e.preventDefault();
  let name = document.getElementById("signupName").value;
  let role = document.getElementById("signupRole").value;
  alert("Account created for " + name + " (" + role + ")");
  showSection('login');
});

// Login form
document.getElementById("loginForm")?.addEventListener("submit", function(e) {
  e.preventDefault();
  let email = document.getElementById("loginEmail").value;
  let role = document.getElementById("loginRole").value;
  alert("Welcome " + email + " (" + role + ")");
  showSection('dashboard');
});

// Apply to job
function applyJob(jobId) {
  alert("You applied to Job ID: " + jobId);
}
