const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'smartfarm.db');
const db = new Database(dbPath);

function initialiseDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS crops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crop_name TEXT NOT NULL UNIQUE
        CHECK (crop_name IN ('Tomato','Lettuce','Wheat','Maize')),
      location TEXT NOT NULL,
      target_min REAL NOT NULL
        CHECK (target_min >= 0 AND target_min <= 100),
      target_max REAL NOT NULL
        CHECK (target_max >= 0 AND target_max <= 100),
      normal_water REAL NOT NULL
        CHECK (normal_water > 0 AND normal_water <= 10000),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CHECK (target_min < target_max)
    );
  `);

  const row = db.prepare('SELECT COUNT(*) AS count FROM crops').get();

  if (row.count === 0) {
    const insert = db.prepare(`
      INSERT INTO crops (
        crop_name,
        location,
        target_min,
        target_max,
        normal_water,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const seedCrops = [
      ['Tomato', 'Greenhouse A', 55, 75, 500, ''],
      ['Lettuce', 'Greenhouse B', 60, 80, 400, ''],
      ['Wheat', 'North Field', 35, 55, 300, '']
    ];

    const insertSeeds = db.transaction((crops) => {
      for (const crop of crops) {
        insert.run(...crop);
      }
    });

    insertSeeds(seedCrops);

    console.log('Seeded initial Crop Cards.');
  }
}

module.exports = {
  db,
  initialiseDatabase
};


