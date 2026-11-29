// Both phones ask the database "what is the current question?" every 3 seconds,
// so whatever one of you does, the other sees it.
let rzTimer = null;
let rzBusy = false;       // true while a button press is being processed
let rzKey = null;         // remembers what is drawn, so we only redraw when something changed
let rzAnsweredCount = -1;

function startRandomizer() {
  rzKey = null;
  rzAnsweredCount = -1;
  refreshGame();
  rzTimer = setInterval(refreshGame, 3000);
}

function stopRandomizer() {
  clearInterval(rzTimer);
  rzTimer = null;
}

async function refreshGame() {
  if (rzBusy || document.hidden) return;
  const { data, error } = await db.rpc("get_game_state");
  if (error) return;
  renderGame(data);
}

function renderGame(s) {
  const left = s.total - s.answered;
  const cur = s.current;
  const key = (cur ? cur.id : "none") + "|" + s.total + "|" + s.answered;

  if (key !== rzKey) {
    rzKey = key;
    const card = document.getElementById("rz-card");
    const actions = document.getElementById("rz-actions");
    document.getElementById("rz-count").textContent = s.answered + " answered, " + left + " left";

    if (cur) {
      card.innerHTML = `<p class="q reveal">${esc(cur.text)}</p>`;
      actions.innerHTML =
        '<button id="rz-answer" class="btn ok">Answer?</button>' +
        '<button id="rz-pass" class="btn ghost">Pass?</button>';
      document.getElementById("rz-answer").onclick = () => rzAction("answer_question");
      document.getElementById("rz-pass").onclick = () => rzAction("pass_question");
    } else if (s.total < 3) {
      card.innerHTML = `<p class="hint">You need at least 3 questions before you can start. There are ${s.total} so far.</p>`;
      actions.innerHTML = '<button class="btn" disabled>Randomize</button>';
    } else if (left === 0) {
      card.innerHTML = '<p class="q">All questions answered!</p>';
      actions.innerHTML = "";
    } else {
      card.innerHTML = '<p class="hint">No questions to display yet!</p>';
      actions.innerHTML = '<button id="rz-draw" class="btn">Randomize</button>';
      document.getElementById("rz-draw").onclick = drawQuestion;
    }
  }

  if (s.answered !== rzAnsweredCount) {
    rzAnsweredCount = s.answered;
    loadAnswered();
  }
}

async function drawQuestion() {
  rzBusy = true;
  document.getElementById("rz-actions").innerHTML = "";
  document.getElementById("rz-card").innerHTML = '<p class="hint shuffle">Picking a question...</p>';

  // Wait at least 1 second so the "picking" moment is visible, even if the server is fast.
  const [res] = await Promise.all([db.rpc("draw_question"), wait(1000)]);
  rzBusy = false;
  rzKey = null;   // force a redraw
  if (res.error) showPopup(res.error.message);
  refreshGame();
}

async function rzAction(fnName) {
  rzBusy = true;
  const { error } = await db.rpc(fnName);
  rzBusy = false;
  rzKey = null;
  if (error) showPopup(error.message);
  refreshGame();
}

async function loadAnswered() {
  const box = document.getElementById("rz-answered");
  const { data, error } = await db.rpc("get_answered");
  if (error) return;
  if (!data.length) {
    box.innerHTML = '<p class="muted">Nothing answered yet.</p>';
    return;
  }

  // plain list
  // box.innerHTML = '<ul class="done">' +
  //   data.map((r) => `<li><span class="tick" aria-label="answered">&#10003;</span><span>${esc(r.answered_text)}</span></li>`).join("") +
  //   "</ul>";
  
  box.innerHTML =
  '<table class="tbl-answered"><thead><tr><th></th><th>Question</th><th>Answered at</th></tr></thead><tbody>' +
  data.map((r) => {
    // ADDED: turn the timestamp into something readable, e.g. "29 Nov, 9:42 pm"
    const when = new Date(r.answered_time).toLocaleString([], {
      day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
    });
    return `<tr>` +
      `<td class="tickcell"><span class="tick" aria-label="answered">&#10003;</span></td>` +
      `<td>${esc(r.answered_text)}</td>` +
      `<td class="when" data-label="Answered at">${when}</td>` +
      `</tr>`;
  }).join("") +
  "</tbody></table>";
}