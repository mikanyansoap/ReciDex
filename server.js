const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose(); // <--- Import SQLite

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));

// --- 1. CONNECT TO DATABASE ---
// This creates a file named 'recipes.db' automatically
const db = new sqlite3.Database('./recipes.db', (err) => {
    if (err) console.error('Database error:', err.message);
    else console.log('Connected to the SQLite database.');
});

// --- 2. CREATE TABLE (If not exists) ---
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS recipes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        type TEXT,
        instructions TEXT,
        tags TEXT,
        ingredients TEXT,
        imgsrc TEXT
    )`);
});

// --- ROUTES ---

// GET: Get all recipes
app.get('/recipes', (req, res) => {
    db.all("SELECT * FROM recipes", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        
        // Convert JSON strings back to Arrays for the frontend
        const formattedRecipes = rows.map(recipe => ({
            ...recipe,
            tags: JSON.parse(recipe.tags || "[]"),
            ingredients: JSON.parse(recipe.ingredients || "[]")
        }));
        
        res.json(formattedRecipes);
    });
});

// POST: Add new recipe
app.post('/recipes', (req, res) => {
    const { name, type, instructions, tags, ingredients, imgsrc } = req.body;
    
    // Convert arrays to Strings for storage
    const tagsText = JSON.stringify(tags || []);
    const ingredientsText = JSON.stringify(ingredients || []); // Use 'ingredients' key (not 'ing')

    const sql = `INSERT INTO recipes (name, type, instructions, tags, ingredients, imgsrc) VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [name, type, instructions, tagsText, ingredientsText, imgsrc], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        // Send back the new ID
        res.json({ id: this.lastID, name, type, instructions });
    });
});

// PUT: Update recipe
app.put('/recipes/:id', (req, res) => {
    const { name, type, instructions, tags, ingredients, imgsrc } = req.body;
    const id = req.params.id;

    // Convert arrays to Strings
    const tagsText = JSON.stringify(tags || []);
    const ingredientsText = JSON.stringify(ingredients || []);

    // If imgsrc is empty, keep the existing image
    if (imgsrc === "") {
        const sql = `UPDATE recipes SET name = ?, type = ?, instructions = ?, tags = ?, ingredients = ? WHERE id = ?`;
        db.run(sql, [name, type, instructions, tagsText, ingredientsText, id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Updated successfully", changes: this.changes });
        });
    } else {
        const sql = `UPDATE recipes SET name = ?, type = ?, instructions = ?, tags = ?, ingredients = ?, imgsrc = ? WHERE id = ?`;
        db.run(sql, [name, type, instructions, tagsText, ingredientsText, imgsrc, id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Updated successfully", changes: this.changes });
        });
    }
});

// DELETE: Remove recipe
app.delete('/recipes/:id', (req, res) => {
    const id = req.params.id;
    db.run(`DELETE FROM recipes WHERE id = ?`, id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Deleted successfully" });
    });
});

// START SERVER
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});