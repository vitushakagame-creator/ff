CREATE TABLE IF NOT EXISTS verified_emails (
  user_id TEXT PRIMARY KEY REFERENCES users(id), email TEXT NOT NULL UNIQUE
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS email_challenges (
  user_id TEXT PRIMARY KEY REFERENCES users(id), email TEXT NOT NULL, digest TEXT NOT NULL,
  expires INTEGER NOT NULL, issued INTEGER NOT NULL, remaining INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS external_accounts (
  provider TEXT NOT NULL, subject TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id),
  PRIMARY KEY (provider,subject), UNIQUE (user_id,provider)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS oauth_flows (
  state TEXT PRIMARY KEY, provider TEXT NOT NULL, verifier TEXT NOT NULL,
  session TEXT, expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS oauth_flows_expires ON oauth_flows(expires);
