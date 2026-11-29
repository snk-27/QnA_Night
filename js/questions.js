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

  box.innerHTML =
    "<table><thead><tr>" +
    (opts.showId ? "<th>ID</th>" : "") +
     "<th>Question</th>" +
    (opts.showStatus ? "<th>Status</th>" : "") +   
    "<th></th></tr></thead><tbody>" +
    rows.map((r) =>
      `<tr data-id="${r.id}">` +
      (opts.showId ? `<td data-label="ID">${r.id}</td>` : "") +
      `<td class="qtext">${esc(r.text)}</td>` +
      (opts.showStatus                            
        ? `<td data-label="Status">${r.status === "answered" ? '<span class="tick">&#10003;</span> Answered' : "Not answered"}</td>`
        : "") +
      `<td class="acts"><button class="link" data-act="edit">Edit</button>` +
      (opts.showStatus                           
        ? `<button class="link" data-act="status">${r.status === "answered" ? "Mark unanswered" : "Mark answered"}</button>`
        : "") +
      (opts.canDelete ? `<button class="link danger" data-act="del">Delete</button>` : "") +
      `</td></tr>`
    ).join("") +
    "</tbody></table>";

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

    if (act === "del") {
      if (!confirm("Delete question #" + id + "?")) return;
      const { error } = await db.from("questions").delete().eq("id", id);
      if (error) return showPopup(error.message);
      opts.reload();
    }

    if (act === "status") {                        
      const newStatus = row.status === "answered" ? "pending" : "answered";
      const { error } = await db.rpc("set_question_status", { p_id: id, p_status: newStatus });
      if (error) return showPopup(error.message);
      opts.reload();
    }
  };
}