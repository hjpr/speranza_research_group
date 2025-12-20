import express, { Request, Response } from 'express';
import sqlite3 from 'sqlite3';
import cors from 'cors';
import path from 'path';

const app = express();
const port = 3000;

// Set up CORS to limit requests to frontend only
app.use(cors({
    origin: "http://localhost:5173"
}));
// Set up JSON parsing
app.use(express.json());

// DATABASE //

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initializeDatabase();
    }
});

const initializeDatabase = () => {
    db.run(`CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        displayed_name TEXT,
        weight REAL,
        stack_size INTEGER,
        sell_price INTEGER,
        seed_value INTEGER,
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
        upgrades_from_display TEXT,
        category TEXT,
        recyclable INTEGER,
        recycles_into TEXT
    )`, (err) => {
        if (err) {
            console.error('Error creating table', err.message);
        } else {
            console.log('Items table initialized.');
        }
    });
};

// TYPES //

interface Item {
    name: string;
    displayed_name: string;
    weight: number;
    stack_size: number;
    sell_price: number;
    seed_value: number;
    salvageable: number | boolean;
    salvages_into: string | any[];
    craftable: number | boolean;
    crafted_from: string | any[];
    rarity: string;
    upgradeable: number | boolean;
    upgrade_cost: string | any[];
    upgrades_to: string;
    upgrades_to_display: string;
    upgrades_from: string;
    upgrades_from_display: string;
    category: string | any[];
    recyclable: number | boolean;
    recycles_into: string | any[];
}

// Partial item for defaults (missing name/displayed_name)
type DefaultItem = Omit<Item, 'name' | 'displayed_name'>;


const DEFAULT_ITEM: DefaultItem = {
    weight: 0, stack_size: 1, sell_price: 0, seed_value: 0, rarity: "Common",
    salvageable: 0, salvages_into: "[]",
    craftable: 0, crafted_from: "[]",
    upgradeable: 0, upgrade_cost: "[]",
    upgrades_to: "", upgrades_to_display: "",
    upgrades_from: "", upgrades_from_display: "",
    category: "[]",
    recyclable: 0, recycles_into: "[]"
};

// HELPERS //

// Helper: Ensure array/object fields are stringified for SQLite
const formatItemforDB = (item: Partial<Item>): Partial<Item> => {
    const prepared: any = { ...item };

    // Explicitly handle each field to ensure stringification works
    const jsonFields = ['crafted_from', 'salvages_into', 'upgrade_cost', 'category', 'recycles_into'];

    for (const field of jsonFields) {
        const value = prepared[field];
        if (value !== undefined && value !== null && typeof value !== 'string') {
            prepared[field] = JSON.stringify(value);
        }
    }

    // Ensure boolean flags are numbers (0/1) if passed as booleans
    ['craftable', 'salvageable', 'upgradeable', 'recyclable'].forEach(field => {
        if (typeof prepared[field] === 'boolean') {
            prepared[field] = prepared[field] ? 1 : 0;
        }
    });

    return prepared;
};

// ROUTES //

// Get all items
app.get('/api/items', (req: Request, res: Response) => {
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
app.post('/api/items', (req: Request, res: Response) => {
    const { name, displayed_name } = req.body;

    //Ensure at least name and displayed_name are provided, all other fields are optional
    if (!name || !displayed_name) {
        return res.status(400).json({ error: "name and displayed_name are required" });
    }

    // Fill in missing fields with defaults
    const fullItem: Item = { ...DEFAULT_ITEM, ...req.body };
    const finalItem = formatItemforDB(fullItem);

    //Build SQL query
    const columns = Object.keys(finalItem).join(', ');
    const placeholders = Object.keys(finalItem).map(() => '?').join(', ');
    const params = Object.values(finalItem);
    const sql = `INSERT INTO items (${columns}) VALUES (${placeholders})`;

    //Run query
    db.run(sql, params, function (this: sqlite3.RunResult, err: Error | null) {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            data: { id: this.lastID, ...finalItem }
        });
    });
});

// Update item
app.put('/api/items/:id', (req: Request, res: Response) => {

    const updates = formatItemforDB(req.body);

    // If no updates, return success
    const keys = Object.keys(updates);
    if (keys.length === 0) {
        return res.json({
            message: "success",
            data: { id: req.params.id, ...req.body }
        });
    }

    // Build SQL query
    const setClause = keys.map(key => `${key} = ?`).join(', ');
    const params = [...Object.values(updates), req.params.id];
    const sql = `UPDATE items SET ${setClause} WHERE id = ?`;

    // Run query
    db.run(sql, params, function (err: Error | null) {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            data: { id: req.params.id, ...updates }
        });
    });
});

// Delete Item
app.delete('/api/items/:id', (req: Request, res: Response) => {
    const sql = "DELETE FROM items WHERE id = ?";
    db.run(sql, req.params.id, function (err: Error | null) {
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
app.get('/api/items/search', (req: Request, res: Response) => {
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
