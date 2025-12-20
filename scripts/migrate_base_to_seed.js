const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, '../server/database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    console.log('Running migration: Rename base_value to seed_value');

    // SQLite does not support RENAME COLUMN directly in older versions, but in newer ones it does.
    // Assuming a reasonably modern SQLite, we can try:
    db.run("ALTER TABLE items RENAME COLUMN base_value TO seed_value", (err) => {
        if (err) {
            console.error("Migration failed:", err.message);
            // If it fails, it might be because the column doesn't exist (already migrated) or SQLite version issues.
            // We'll just log it. If it's "no such column", it might be fine.
        } else {
            console.log("Migration successful: base_value renamed to seed_value");
        }
        db.close();
    });
});
