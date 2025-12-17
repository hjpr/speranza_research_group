const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Database setup
// Database setup
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initializeDatabase();
    }
});

// Initialize Database
const initializeDatabase = () => {
    db.run(`CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        displayed_name TEXT,
        weight REAL,
        stack_size INTEGER,
        sell_price INTEGER,
        base_value INTEGER,
        salvageable INTEGER,
        salvages_into TEXT,
        craftable INTEGER,
        crafted_from TEXT,
        rarity TEXT,
        upgradeable INTEGER,
        upgrade_cost TEXT,
        upgrades_to TEXT,
        upgrades_to_display TEXT,
        upgrades_from TEXT,
        upgrades_from_display TEXT
    )`, (err) => {
        if (err) {
            console.error('Error creating table', err.message);
        } else {
            console.log('Items table initialized.');

            // Migration: Check if salvageable exists, if not add it
            db.all("PRAGMA table_info(items)", (err, rows) => {
                if (!err) {
                    const hasSalvageable = rows.some(col => col.name === 'salvageable');
                    if (!hasSalvageable) {
                        console.log("Migrating: Adding salvageable column...");
                        db.run("ALTER TABLE items ADD COLUMN salvageable INTEGER");
                    }

                    const hasUpgradeable = rows.some(col => col.name === 'upgradeable');
                    if (!hasUpgradeable) {
                        console.log("Migrating: Adding upgradeable columns...");
                        db.run("ALTER TABLE items ADD COLUMN upgradeable INTEGER");
                        db.run("ALTER TABLE items ADD COLUMN upgrade_cost TEXT");
                        db.run("ALTER TABLE items ADD COLUMN upgrades_to TEXT");
                        db.run("ALTER TABLE items ADD COLUMN upgrades_to_display TEXT");
                    } else {
                        // Check for upgrades_to_display specifically (refinement migration)
                        const hasUpgradesToDisplay = rows.some(col => col.name === 'upgrades_to_display');
                        if (!hasUpgradesToDisplay) {
                            console.log("Migrating: Adding upgrades_to_display column...");
                            db.run("ALTER TABLE items ADD COLUMN upgrades_to_display TEXT");
                        }

                        // Check for upgrades_from specifically
                        const hasUpgradesFrom = rows.some(col => col.name === 'upgrades_from');
                        if (!hasUpgradesFrom) {
                            console.log("Migrating: Adding upgrades_from (and display) columns...");
                            db.run("ALTER TABLE items ADD COLUMN upgrades_from TEXT");
                            db.run("ALTER TABLE items ADD COLUMN upgrades_from_display TEXT");
                        }
                    }
                }
            });

            seedData();
        }
    });
};

const seedData = () => {
    db.get("SELECT count(*) as count FROM items", [], (err, row) => {
        if (err) return console.error(err.message);
        if (row.count === 0) {
            const items = [
                {
                    name: 'metal_parts', displayed_name: 'Metal Parts', weight: 0.5, stack_size: 100,
                    sell_price: 10, base_value: 5, salvageable: 0, craftable: 0, crafted_from: "[]", rarity: "Common", salvages_into: "[]",
                    upgradeable: 0, upgrade_cost: "[]", upgrades_to: "", upgrades_to_display: "", upgrades_from: "", upgrades_from_display: "" // Added default empty strings for upgrades_from
                },
                {
                    name: 'rubber_parts', displayed_name: 'Rubber Parts', weight: 0.2, stack_size: 50,
                    sell_price: 5, base_value: 2, salvageable: 0, craftable: 0, crafted_from: "[]", rarity: "Common", salvages_into: "[]",
                    upgradeable: 0, upgrade_cost: "[]", upgrades_to: "", upgrades_to_display: "", upgrades_from: "", upgrades_from_display: ""
                },
                {
                    name: 'mechanical_component', displayed_name: 'Mechanical Component', weight: 1.2, stack_size: 10,
                    sell_price: 50, base_value: 25, salvageable: 1, craftable: 1,
                    crafted_from: JSON.stringify(["metal_parts", "rubber_parts"]),
                    rarity: "Rare",
                    salvages_into: JSON.stringify([{ name: "metal_parts", count: 1 }]),
                    upgradeable: 0, upgrade_cost: "[]", upgrades_to: "", upgrades_to_display: "", upgrades_from: "", upgrades_from_display: ""
                }
            ];

            const insert = db.prepare(`INSERT INTO items (
                name, displayed_name, weight, stack_size, sell_price, 
                base_value, salvageable, salvages_into, craftable, crafted_from, rarity,
                upgradeable, upgrade_cost, upgrades_to, upgrades_to_display, upgrades_from, upgrades_from_display
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);

            items.forEach(item => {
                insert.run([
                    item.name, item.displayed_name, item.weight, item.stack_size,
                    item.sell_price, item.base_value, item.salvageable, item.salvages_into,
                    item.craftable, item.crafted_from, item.rarity,
                    item.upgradeable, item.upgrade_cost, item.upgrades_to, item.upgrades_to_display, item.upgrades_from, item.upgrades_from_display
                ]);
            });
            insert.finalize();
            console.log('Seeded initial data.');
        }
    });
};

// Routes

// Get all items
app.get('/api/items', (req, res) => {
    const sql = "SELECT * FROM items";
    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            data: rows
        });
    });
});

// Create item
app.post('/api/items', (req, res) => {
    const {
        name, displayed_name, weight, stack_size, sell_price,
        base_value, salvageable, salvages_into, craftable, crafted_from, rarity,
        upgradeable, upgrade_cost, upgrades_to, upgrades_to_display, upgrades_from, upgrades_from_display
    } = req.body;

    // Logic for optional fields based on flags
    const isCraftable = craftable ? 1 : 0;
    const isSalvageable = salvageable ? 1 : 0;
    const isUpgradeable = upgradeable ? 1 : 0;

    const safeCraftedFrom = isCraftable
        ? (typeof crafted_from === 'string' ? crafted_from : JSON.stringify(crafted_from || []))
        : "[]";

    const safeSalvagesInto = isSalvageable
        ? (typeof salvages_into === 'string' ? salvages_into : JSON.stringify(salvages_into || []))
        : "[]";

    const safeUpgradeCost = isUpgradeable
        ? (typeof upgrade_cost === 'string' ? upgrade_cost : JSON.stringify(upgrade_cost || []))
        : "[]";

    const safeUpgradesTo = isUpgradeable ? (upgrades_to || "") : "";
    const safeUpgradesToDisplay = isUpgradeable ? (upgrades_to_display || "") : "";
    const safeUpgradesFrom = isUpgradeable ? (upgrades_from || "") : "";
    const safeUpgradesFromDisplay = isUpgradeable ? (upgrades_from_display || "") : "";

    const sql = `INSERT INTO items (
        name, displayed_name, weight, stack_size, sell_price, 
        base_value, salvageable, salvages_into, craftable, crafted_from, rarity,
        upgradeable, upgrade_cost, upgrades_to, upgrades_to_display, upgrades_from, upgrades_from_display
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

    const params = [
        name, displayed_name, weight, stack_size, sell_price,
        base_value, isSalvageable, safeSalvagesInto, isCraftable, safeCraftedFrom, rarity,
        isUpgradeable, safeUpgradeCost, safeUpgradesTo, safeUpgradesToDisplay, safeUpgradesFrom, safeUpgradesFromDisplay
    ];

    db.run(sql, params, function (err) {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            data: { id: this.lastID, ...req.body }
        });
    });
});

// Update item
app.put('/api/items/:id', (req, res) => {
    const {
        name, displayed_name, weight, stack_size, sell_price,
        base_value, salvageable, salvages_into, craftable, crafted_from, rarity,
        upgradeable, upgrade_cost, upgrades_to, upgrades_to_display, upgrades_from, upgrades_from_display
    } = req.body;

    // Initialize final variables with current values or defaults
    let finalCraftedFrom = crafted_from;
    let finalCraftable = craftable;
    let finalSalvageable = salvageable;
    let finalSalvagesInto = salvages_into;
    let finalUpgradeable = upgradeable;
    let finalUpgradeCost = upgrade_cost;
    let finalUpgradesTo = upgrades_to;

    let finalUpgradesToDisplay = upgrades_to_display;
    let finalUpgradesFrom = upgrades_from;
    let finalUpgradesFromDisplay = upgrades_from_display;

    // If craftable is explicitly set to false, override crafted_from
    if (craftable === false) {
        finalCraftedFrom = "[]";
    } else if (craftable === true) {
        // If craftable is explicitly true, ensure crafted_from is stringified
        if (finalCraftedFrom !== undefined && typeof finalCraftedFrom !== 'string') {
            finalCraftedFrom = JSON.stringify(finalCraftedFrom);
        }
    } else {
        // If craftable is not provided, but crafted_from is, stringify it
        if (finalCraftedFrom !== undefined && typeof finalCraftedFrom !== 'string') {
            finalCraftedFrom = JSON.stringify(finalCraftedFrom);
        }
    }

    // Similar logic for Salvageable / Salvages Into
    if (salvageable === false) {
        finalSalvagesInto = "[]";
    } else if (salvageable === true) {
        if (finalSalvagesInto !== undefined && typeof finalSalvagesInto !== 'string') {
            finalSalvagesInto = JSON.stringify(finalSalvagesInto);
        }
    } else {
        if (finalSalvagesInto !== undefined && typeof finalSalvagesInto !== 'string') {
            finalSalvagesInto = JSON.stringify(finalSalvagesInto);
        }
    }

    // Similar logic for Upgradeable
    if (upgradeable === false) {
        finalUpgradeCost = "[]";
        finalUpgradesTo = "";

        finalUpgradesToDisplay = "";
        finalUpgradesFrom = "";
        finalUpgradesFromDisplay = "";
    } else if (upgradeable === true) {
        if (finalUpgradeCost !== undefined && typeof finalUpgradeCost !== 'string') {
            finalUpgradeCost = JSON.stringify(finalUpgradeCost);
        }
    } else {
        if (finalUpgradeCost !== undefined && typeof finalUpgradeCost !== 'string') {
            finalUpgradeCost = JSON.stringify(finalUpgradeCost);
        }
    }

    const updates = [];
    const params = [];

    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (displayed_name !== undefined) { updates.push('displayed_name = ?'); params.push(displayed_name); }
    if (weight !== undefined) { updates.push('weight = ?'); params.push(weight); }
    if (stack_size !== undefined) { updates.push('stack_size = ?'); params.push(stack_size); }
    if (sell_price !== undefined) { updates.push('sell_price = ?'); params.push(sell_price); }
    if (base_value !== undefined) { updates.push('base_value = ?'); params.push(base_value); }

    if (finalSalvageable !== undefined) {
        updates.push('salvageable = ?');
        params.push(finalSalvageable ? 1 : 0);
    }

    if (finalSalvagesInto !== undefined) {
        updates.push('salvages_into = ?');
        params.push(finalSalvagesInto);
    }

    if (finalCraftable !== undefined) {
        updates.push('craftable = ?');
        params.push(finalCraftable ? 1 : 0);
    }

    if (finalCraftedFrom !== undefined) {
        updates.push('crafted_from = ?');
        params.push(finalCraftedFrom);
    }

    if (rarity !== undefined) { updates.push('rarity = ?'); params.push(rarity); }

    if (finalUpgradeable !== undefined) {
        updates.push('upgradeable = ?');
        params.push(finalUpgradeable ? 1 : 0);
    }
    if (finalUpgradeCost !== undefined) {
        updates.push('upgrade_cost = ?');
        params.push(finalUpgradeCost);
    }
    if (finalUpgradesTo !== undefined) {
        updates.push('upgrades_to = ?');
        params.push(finalUpgradesTo);
    }
    if (finalUpgradesToDisplay !== undefined) {
        updates.push('upgrades_to_display = ?');
        params.push(finalUpgradesToDisplay);
    }
    if (finalUpgradesFrom !== undefined) {
        updates.push('upgrades_from = ?');
        params.push(finalUpgradesFrom);
    }
    if (finalUpgradesFromDisplay !== undefined) {
        updates.push('upgrades_from_display = ?');
        params.push(finalUpgradesFromDisplay);
    }

    if (updates.length === 0) {
        res.json({
            message: "success",
            data: { id: req.params.id, ...req.body }
        });
        return;
    }

    const sql = `UPDATE items SET ${updates.join(', ')} WHERE id = ?`;
    params.push(req.params.id);

    db.run(sql, params, function (err) {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            data: { id: req.params.id, ...req.body }
        });
    });
});

// Delete Item
app.delete('/api/items/:id', (req, res) => {
    const sql = "DELETE FROM items WHERE id = ?";
    db.run(sql, req.params.id, function (err) {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            data: { id: req.params.id }
        });
    });
});

// Get Item by Name (Search)
app.get('/api/items/search', (req, res) => {
    const { name } = req.query;
    const sql = "SELECT * FROM items WHERE name LIKE ? OR displayed_name LIKE ?";
    const queryParam = `%${name}%`;
    db.all(sql, [queryParam, queryParam], (err, rows) => {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            data: rows
        });
    });
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
