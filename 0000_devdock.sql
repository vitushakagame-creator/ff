CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, nick TEXT NOT NULL, salt TEXT NOT NULL, password TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT '', avatar TEXT, joined INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY, author TEXT NOT NULL REFERENCES users(id), type TEXT NOT NULL,
  category TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL, code TEXT NOT NULL,
  language TEXT NOT NULL, files TEXT NOT NULL, created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS posts_created ON posts(created DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS posts_author ON posts(author, created DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS likes (
  post_id TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id), PRIMARY KEY(post_id, user_id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY, post_id TEXT NOT NULL, author TEXT NOT NULL REFERENCES users(id), body TEXT NOT NULL, created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS comments_post ON comments(post_id, created);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS downloads (post_id TEXT PRIMARY KEY, total INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
