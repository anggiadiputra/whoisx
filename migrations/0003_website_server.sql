-- A website can sit on its own VPS or hosting, e.g. blog.example.com on shared hosting
-- while app.example.com runs on a VPS. NULL means it follows its domain's server.
ALTER TABLE "websites" ADD COLUMN "server_id" TEXT REFERENCES "servers" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "websites_server_id_idx" ON "websites"("server_id");
