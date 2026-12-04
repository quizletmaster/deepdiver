/* ODDFISH settings.
   Online leaderboard when hosted outside Claude (for example on GitHub Pages):
   create a free Supabase project, run the SQL from README.md, then paste the
   project URL and the public "anon" key below. Leave them empty to keep scores
   on this device only. (Inside a Claude artifact the built-in shared database
   is used automatically and these are ignored.) */
window.ODDFISH_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: ""
};
