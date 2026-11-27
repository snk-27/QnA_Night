// 1. SUPABASE_URL = Project URL below (Supabase > Project Settings > Data API, or the Connect button).
// 2. The publishable key is safe to keep here. NEVER paste the secret / service_role key.
const SUPABASE_URL = "https://qosnldunyxzgknbpfnfp.supabase.co";   // looks like https://abcdxyz.supabase.co
const SUPABASE_KEY = "sb_publishable_cTvtKMhuytsClHXnfYz2-g_2fdlKJEZ";
const EMAIL_DOMAIN = "qna.app";                 // must match the fake emails you created

// "db" is how every other file talks to Supabase.
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);