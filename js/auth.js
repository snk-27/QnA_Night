// Login form: username -> fake email -> Supabase will check it.
document.getElementById("login-form").onsubmit = async (e) => {
  e.preventDefault();
  const btn = document.getElementById("login-btn");
  const username = document.getElementById("login-user").value.trim().toLowerCase();
  const password = document.getElementById("login-pass").value;

  btn.disabled = true;
  const { data, error } = await db.auth.signInWithPassword({
    email: username + "@" + EMAIL_DOMAIN,
    password: password,
  });
  btn.disabled = false;

  if (error) {
    showPopup("Wrong username or password.");
    return;
  }
  await enterApp(data.user);
};

document.getElementById("logout-btn").onclick = async () => {
  stopRandomizer();
  await db.auth.signOut();
  currentUser = null;
  document.getElementById("login-form").reset();
  showLogin();
};
