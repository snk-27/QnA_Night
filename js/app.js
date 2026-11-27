// Decides what to show: login page or the app, and which tabs this person gets.
let currentUser = null;   // { id, username, role, pair_id }

const SECTIONS = ["questions", "random", "manage", "users"];

function showLogin() {
  document.getElementById("app-view").hidden = true;
  document.getElementById("login-view").hidden = false;
}

async function enterApp(user) {
  const { data, error } = await db
    .from("profiles")
    .select("username, role, pair_id")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !data) {
    await db.auth.signOut();
    showLogin();
    showPopup("This account isn't set up yet. Ask the admin to add it.");
    return;
  }

  currentUser = { id: user.id, ...data };
  document.getElementById("who").textContent = currentUser.username;
  document.getElementById("login-view").hidden = true;
  document.getElementById("app-view").hidden = false;
  buildTabs();
  switchTab("questions");
}

function buildTabs() {
  const tabs = [["questions", "My questions"], ["random", "Randomizer"]];
  if (currentUser.role === "admin") {
    tabs.push(["manage", "Manage all"], ["users", "Users"]);
  }
  const nav = document.getElementById("tabs");
  nav.innerHTML = tabs.map(([id, label]) => `<button data-tab="${id}">${label}</button>`).join("");
  nav.onclick = (e) => {
    const b = e.target.closest("button[data-tab]");
    if (b) switchTab(b.dataset.tab);
  };
}

function switchTab(name) {
  stopRandomizer();
  SECTIONS.forEach((s) => (document.getElementById("tab-" + s).hidden = s !== name));
  document.querySelectorAll("#tabs button").forEach((b) =>
    b.classList.toggle("active", b.dataset.tab === name)
  );

  if (name === "questions") loadMyQuestions();
  if (name === "random") startRandomizer();
  if (name === "manage") loadManage();
  if (name === "users") loadUsers();
}

// Runs when the page opens: already logged in? skip the login page.
(async function boot() {
  const { data } = await db.auth.getSession();
  if (data.session) await enterApp(data.session.user);
  else showLogin();
})();