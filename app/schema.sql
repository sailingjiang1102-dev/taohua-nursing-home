CREATE TABLE IF NOT EXISTS courtyard_world (space TEXT PRIMARY KEY NOT NULL,rev INTEGER NOT NULL, body TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS courtyard_sessions (token TEXT PRIMARY KEY NOT NULL,space TEXT NOT NULL,uid TEXT NOT NULL,active INTEGER NOT NULL, visiting TEXT);
CREATE TABLE IF NOT EXISTS courtyard_access (space TEXT NOT NULL, uid TEXT NOT NULL, salt TEXT NOT NULL, digest TEXT NOT NULL, PRIMARY KEY(space,uid));
