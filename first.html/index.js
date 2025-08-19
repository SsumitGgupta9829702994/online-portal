// ------- Simple SPA Navigation -------
const sections = document.querySelectorAll(".section");
function showSection(id) {
  sections.forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}
document.querySelectorAll("[data-nav]").forEach(el => {
  el.addEventListener("click", () => showSection(el.getAttribute("data-nav")));
});

// ------- Storage Helpers (localStorage mock DB) -------
const db = {
  // users: [{id, name, email, pass, role}]
  // jobs: [{id, title, skills[], salary, location, desc, recruiterId, date}]
  // applications: [{jobId, candidateId, date}]
  read(key){ return JSON.parse(localStorage.getItem(key) || "[]"); },
  write(key, val){ localStorage.setItem(key, JSON.stringify(val)); },
  uid(){ return Math.random().toString(36).slice(2,10); }
};

let currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
const logoutBtn = document.getElementById("logoutBtn");

// ------- UI Helpers -------
function toast(targetId, msg, isError=false){
  const el = document.getElementById(targetId);
  if(!el) return;
  el.textContent = msg;
  el.classList.remove("hidden","error");
  if(isError) el.classList.add("error");
  setTimeout(()=> el.classList.add("hidden"), 2000);
}

function updateAuthUI() {
  if (currentUser) {
    logoutBtn.classList.remove("hidden");
    document.querySelector('[data-nav="login"]').classList.add("hidden");
    document.querySelector('[data-nav="signup"]').classList.add("hidden");
  } else {
    logoutBtn.classList.add("hidden");
    document.querySelector('[data-nav="login"]').classList.remove("hidden");
    document.querySelector('[data-nav="signup"]').classList.remove("hidden");
  }
}
logoutBtn?.addEventListener("click", () => {
  currentUser = null;
  localStorage.removeItem("currentUser");
  updateAuthUI();
  showSection("home");
});

// ------- Sign Up -------
document.getElementById("signupForm")?.addEventListener("submit", (e)=>{
  e.preventDefault();
  const name = document.getElementById("suName").value.trim();
  const email = document.getElementById("suEmail").value.trim().toLowerCase();
  const pass = document.getElementById("suPass").value;
  const role = document.getElementById("suRole").value;

  const users = db.read("users");
  if(users.some(u=>u.email===email)) {
    toast("suMsg", "Email already registered", true);
    return;
  }
  const user = { id: db.uid(), name, email, pass, role };
  users.push(user);
  db.write("users", users);
  toast("suMsg", "Account created. Please login.");
  setTimeout(()=> showSection("login"), 800);
});

// ------- Login -------
document.getElementById("loginForm")?.addEventListener("submit", (e)=>{
  e.preventDefault();
  const email = document.getElementById("liEmail").value.trim().toLowerCase();
  const pass = document.getElementById("liPass").value;
  const role = document.getElementById("liRole").value;

  const users = db.read("users");
  const found = users.find(u => u.email===email && u.pass===pass && u.role===role);
  if(!found){
    toast("liMsg", "Invalid credentials or role", true);
    return;
  }
  currentUser = { id: found.id, name: found.name, role: found.role, email: found.email };
  localStorage.setItem("currentUser", JSON.stringify(currentUser));
  updateAuthUI();
  buildDashboard();
  showSection("dashboard");
});

// ------- Dashboard Rendering -------
const dashTitle = document.getElementById("dashTitle");
const roleBadge = document.getElementById("roleBadge");
const recruiterTools = document.getElementById("recruiterTools");
const candidateTools = document.getElementById("candidateTools");
const myJobsEl = document.getElementById("myJobs");
const jobListEl = document.getElementById("jobList");
const myAppsEl = document.getElementById("myApps");

function buildDashboard(){
  if(!currentUser){ return; }
  dashTitle.textContent = `Hello, ${currentUser.name}`;
  roleBadge.textContent = currentUser.role;

  if(currentUser.role === "recruiter"){
    recruiterTools.classList.remove("hidden");
    candidateTools.classList.add("hidden");
    renderMyJobs();
  } else {
    candidateTools.classList.remove("hidden");
    recruiterTools.classList.add("hidden");
    renderJobs();
    renderMyApplications();
  }
}

// ------- Recruiter: Post Job & List -------
document.getElementById("jobForm")?.addEventListener("submit", (e)=>{
  e.preventDefault();
  const title = document.getElementById("jobTitle").value.trim();
  const skills = document.getElementById("jobSkills").value.split(",").map(s=>s.trim()).filter(Boolean);
  const salary = parseFloat(document.getElementById("jobSalary").value || "0");
  const location = document.getElementById("jobLocation").value.trim();
  const desc = document.getElementById("jobDesc").value.trim();

  const jobs = db.read("jobs");
  jobs.push({
    id: db.uid(),
    title, skills, salary, location, desc,
    recruiterId: currentUser.id,
    date: new Date().toISOString()
  });
  db.write("jobs", jobs);
  document.getElementById("jobForm").reset();
  toast("jobMsg", "Job posted!");
  renderMyJobs();
});

function renderMyJobs(){
  const jobs = db.read("jobs").filter(j=> j.recruiterId === currentUser.id);
  myJobsEl.innerHTML = jobs.length ? "" : `<p class="muted">No jobs yet.</p>`;
  jobs.forEach(j=>{
    const el = document.createElement("div");
    el.className = "item";
    el.innerHTML = `
      <h4>${j.title}</h4>
      <div class="row">
        ${(j.skills||[]).map(s=>`<span class="chip">${s}</span>`).join(" ")}
      </div>
      <p class="muted">₹${j.salary || 0} LPA • ${j.location||"Remote"}</p>
      <div class="row">
        <button class="btn ghost" data-del="${j.id}">Delete</button>
        <button class="btn" data-view="${j.id}">View Applicants</button>
      </div>
    `;
    myJobsEl.appendChild(el);
  });

  // Delete job
  myJobsEl.querySelectorAll("[data-del]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const id = btn.getAttribute("data-del");
      const jobs = db.read("jobs").filter(j=> j.id !== id);
      db.write("jobs", jobs);
      // remove related applications
      const apps = db.read("applications").filter(a=> a.jobId !== id);
      db.write("applications", apps);
      renderMyJobs();
    });
  });

  // View applicants (simple alert list)
  myJobsEl.querySelectorAll("[data-view]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const id = btn.getAttribute("data-view");
      const apps = db.read("applications").filter(a=> a.jobId === id);
      if(!apps.length){ alert("No applicants yet."); return; }
      const users = db.read("users");
      const lines = apps.map(a=>{
        const u = users.find(x=>x.id===a.candidateId);
        return `${u?.name || "Unknown"} • ${u?.email || ""}`;
      });
      alert("Applicants:\n- " + lines.join("\n- "));
    });
  });
}

// ------- Candidate: Browse + Apply -------
const filterInput = document.getElementById("filterText");
document.getElementById("filterBtn")?.addEventListener("click", ()=> renderJobs(filterInput.value.trim()));
document.getElementById("clearFilterBtn")?.addEventListener("click", ()=>{
  filterInput.value = ""; renderJobs();
});

function renderJobs(query=""){
  const jobs = db.read("jobs");
  let list = jobs;
  if(query){
    const q = query.toLowerCase();
    list = jobs.filter(j =>
      j.title.toLowerCase().includes(q) ||
      (j.location||"").toLowerCase().includes(q) ||
      (j.skills||[]).some(s=> s.toLowerCase().includes(q))
    );
  }

  jobListEl.innerHTML = list.length ? "" : `<p class="muted">No matching jobs.</p>`;
  list.forEach(j=>{
    const el = document.createElement("div");
    el.className = "item";
    el.innerHTML = `
      <h4>${j.title}</h4>
      <div class="row">${(j.skills||[]).map(s=>`<span class="chip">${s}</span>`).join(" ")}</div>
      <p class="muted">₹${j.salary||0} LPA • ${j.location||"Remote"}</p>
      <p>${j.desc||""}</p>
      <button class="btn primary" data-apply="${j.id}">Apply</button>
    `;
    jobListEl.appendChild(el);
  });

  // Apply handler
  jobListEl.querySelectorAll("[data-apply]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const jobId = btn.getAttribute("data-apply");
      const apps = db.read("applications");
      const exists = apps.find(a=> a.jobId===jobId && a.candidateId===currentUser.id);
      if(exists){ alert("Already applied."); return; }
      apps.push({ jobId, candidateId: currentUser.id, date: new Date().toISOString() });
      db.write("applications", apps);
      renderMyApplications();
      alert("Applied!");
    });
  });
}

function renderMyApplications(){
  const apps = db.read("applications").filter(a=> a.candidateId === currentUser.id);
  const jobs = db.read("jobs");
  myAppsEl.innerHTML = apps.length ? "" : `<p class="muted">No applications yet.</p>`;
  apps.forEach(a=>{
    const j = jobs.find(x=> x.id===a.jobId);
    if(!j) return;
    const el = document.createElement("div");
    el.className = "item";
    el.innerHTML = `<h4>${j.title}</h4><p class="muted">${j.location||"Remote"} • Applied on ${new Date(a.date).toLocaleDateString()}</p>`;
    myAppsEl.appendChild(el);
  });
}

// ------- Boot -------
(function init(){
  // Seed a couple of jobs for demo if none exist
  if(db.read("jobs").length === 0){
    db.write("jobs", [
      { id: db.uid(), title:"Software Developer", skills:["C++","MySQL"], salary:4.5, location:"Bengaluru", desc:"Backend systems using C++ and SQL.", recruiterId:"seed1", date:new Date().toISOString() },
      { id: db.uid(), title:"Frontend Developer", skills:["HTML","CSS","JavaScript"], salary:4.0, location:"Pune", desc:"Build responsive UI.", recruiterId:"seed2", date:new Date().toISOString() }
    ]);
  }
  updateAuthUI();
  if(currentUser){ buildDashboard(); showSection("dashboard"); }
})();
