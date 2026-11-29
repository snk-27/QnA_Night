// ---------- Admin: Manage all questions ----------
async function loadManage() {
  const { data, error } = await db
    .from("questions")
    .select("id, text, status, pair_id")      
    .order("pair_id", { ascending: true })    // night1 together, then night2
    .order("id", { ascending: true });        // no "who wrote it" column, on purpose
  if (error) return showPopup(error.message);

  renderQuestionTable(document.getElementById("m-list"), data, {
    showId: true,
    showStatus: true,
    groupBy: "pair_id",                       // tells the table to group rows
    canDelete: true,
    reload: loadManage,
  });
}

// ---------- Admin: Users (read-only for now) ----------
async function loadUsers() {
  const { data, error } = await db
    .from("profiles")
    .select("username, role, pair_id")
    .order("username");
  if (error) return showPopup(error.message);

  document.getElementById("u-list").innerHTML =
    "<table><thead><tr><th>Username</th><th>Role</th><th>Pair</th></tr></thead><tbody>" +
    data.map((u) =>
      `<tr><td data-label="Username">${esc(u.username)}</td><td data-label="Role">${esc(u.role)}</td><td data-label="Pair">${esc(u.pair_id)}</td></tr>`
    ).join("") +
    "</tbody></table>";
}