// Makes text safe to place inside HTML (stops someone typing <script> as a question).
function esc(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

// Popup message (used for errors like wrong password).
function showPopup(msg) {
  document.getElementById("popup-msg").textContent = msg;
  document.getElementById("popup").showModal();
}
document.getElementById("popup-ok").onclick = () => document.getElementById("popup").close();

const wait = (ms) => new Promise((r) => setTimeout(r, ms));