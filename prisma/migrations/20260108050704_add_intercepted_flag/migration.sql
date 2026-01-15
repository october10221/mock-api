-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_RequestLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "endpointId" TEXT,
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "query" TEXT NOT NULL DEFAULT '{}',
    "headers" TEXT NOT NULL DEFAULT '{}',
    "body" TEXT,
    "responseStatus" INTEGER NOT NULL,
    "responseBody" TEXT,
    "intercepted" BOOLEAN NOT NULL DEFAULT false,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RequestLog_endpointId_fkey" FOREIGN KEY ("endpointId") REFERENCES "Endpoint" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_RequestLog" ("body", "endpointId", "headers", "id", "method", "path", "query", "responseBody", "responseStatus", "timestamp") SELECT "body", "endpointId", "headers", "id", "method", "path", "query", "responseBody", "responseStatus", "timestamp" FROM "RequestLog";
DROP TABLE "RequestLog";
ALTER TABLE "new_RequestLog" RENAME TO "RequestLog";
CREATE INDEX "RequestLog_endpointId_idx" ON "RequestLog"("endpointId");
CREATE INDEX "RequestLog_timestamp_idx" ON "RequestLog"("timestamp");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
