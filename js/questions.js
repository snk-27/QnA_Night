// ---------- My questions tab ----------
async function loadMyQuestions() {
  const { data, error } = await db
    .from("questions")
    .select("id, text")
    .eq("created_by", currentUser.id)   // admin can read everything, so we filter to "mine" here
    .order("id", { ascending: false });
  if (error) return showPopup(error.message);

  renderQuestionTable(document.getElementById("q-list"), data, {
    showId: false,
    canDelete: false,
    reload: loadMyQuestions,
  });
}

async function addQuestion() {
  const input = document.getElementById("q-text");
  const text = input.value.trim();
  if (!text) return showPopup("Type a question first.");

  const { error } = await db.from("questions").insert({
    pair_id: currentUser.pair_id,
    created_by: currentUser.id,
    text: text,
  });
  if (error) return showPopup(error.message);

  input.value = "";
  loadMyQuestions();
}
document.getElementById("q-add").onclick = addQuestion;

// ---------- Shared table (used by "My questions" and admin "Manage all") ----------
// opts: { showId, canDelete, reload }
function renderQuestionTable(box, rows, opts) {
  if (!rows.length) {
    box.innerHTML = '<p class="muted">No questions added yet. </p>';
    return;
  }

  // Count questions per group, e.g. night1 = { total: 14, answered: 4 }
  const counts = {};
  if (opts.groupBy) {
    rows.forEach((r) => {
      const key = r[opts.groupBy];
      if (!counts[key]) counts[key] = { total: 0, answered: 0 };
      counts[key].total++;
      if (r.status === "answered") counts[key].answered++;
    });
  }

    // How many columns the table has (the group header row spans all of them)
  const colCount = 2 + (opts.showId ? 1 : 0) + (opts.showStatus ? 1 : 0);

  let lastGroup = null;   // remembers the previous row's pair, to know when a new group starts

  const body = rows.map((r) => {
    let html = "";

    // When the pair changes, insert a header row like "night1 (14 questions, 4 answered)"
    if (opts.groupBy && r[opts.groupBy] !== lastGroup) {
      lastGroup = r[opts.groupBy];
      const c = counts[lastGroup];
      html += `<tr class="group"><td colspan="${colCount}">${esc(lastGroup)} ` +
              `<span class="muted">(${c.total} questions, ${c.answered} answered)</span></td></tr>`;
    }

    const isAnswered = r.status === "answered";
    html +=
      `<tr data-id="${r.id}">` +
      (opts.showId ? `<td data-label="ID">${r.id}</td>` : "") +
      `<td class="qtext">${esc(r.text)}</td>` +
      (opts.showStatus
        ? `<td data-label="Status">${isAnswered ? '<span class="pill ok">&#10003; Answered</span>' : '<span class="pill">Not answered</span>'}</td>`
        : "") +
      `<td class="acts"><button class="link" data-act="edit">Edit</button>` +
      (opts.showStatus
        ? `<button class="link" data-act="status">${isAnswered ? "Mark as unanswered" : "Mark as answered"}</button>` // CHANGED: new wording
        : "") +
      (opts.canDelete ? `<button class="link danger" data-act="del">Delete</button>` : "") +
      `</td></tr>`;
    return html;
  }).join("");

  box.innerHTML =
    `<table ><thead><tr>` +
    (opts.showId ? "<th>ID</th>" : "") +
     "<th>Question</th>" +
    (opts.showStatus ? `<th style="width:125px">Status</th>` : "") +   
    "<th>Actions</th>"+ 
    "</tr></thead><tbody>" + body + "</tbody></table>";

  // One click listener for all buttons in the table.
  box.onclick = async (e) => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const tr = btn.closest("tr");
    const id = Number(tr.dataset.id);
    const row = rows.find((r) => r.id === id);
    const act = btn.dataset.act;

    if (act === "edit") {
      tr.querySelector(".qtext").innerHTML = '<textarea rows="3" maxlength="500"></textarea>';
      tr.querySelector("textarea").value = row.text;
      tr.querySelector(".acts").innerHTML =
        '<button class="link" data-act="save">Save</button><button class="link" data-act="cancel">Cancel</button>';
    }

    if (act === "cancel") opts.reload();

    if (act === "save") {
      const text = tr.querySelector("textarea").value.trim();
      if (!text) return showPopup("A question can't be empty.");
      const { error } = await db.from("questions").update({ text: text }).eq("id", id);
      if (error) return showPopup(error.message);
      opts.reload();
    }

    if (act === "status") {                        
      const newStatus = row.status === "answered" ? "pending" : "answered";
      const { error } = await db.rpc("set_question_status", { p_id: id, p_status: newStatus });
      if (error) return showPopup(error.message);
      opts.reload();
    }

    if (act === "del") {
      if (!confirm("Delete question #" + id + "?")) return;
      const { error } = await db.from("questions").delete().eq("id", id);
      if (error) return showPopup(error.message);
      opts.reload();
    }

  };
}