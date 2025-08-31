const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'data', 'timetrack.db');

// ensure data folder exists
const fs = require('fs');
const dir = path.dirname(dbPath);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, {recursive:true});

let db;
function initDb() {
  db = new sqlite3.Database(dbPath);
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS tracks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      domain TEXT NOT NULL,
      date TEXT NOT NULL,
      duration INTEGER NOT NULL
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS sites (
      domain TEXT PRIMARY KEY,
      productive INTEGER DEFAULT 0
    )`);
  });
}

function insertEntries(entries) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare('INSERT INTO tracks (domain, date, duration) VALUES (?,?,?)');
    const today = new Date().toISOString().slice(0,10); // YYYY-MM-DD
    db.serialize(() => {
      for (const e of entries) {
        const dur = Math.max(0, Math.round(e.duration)); // seconds
        stmt.run(e.domain, today, dur);
      }
      stmt.finalize(err => err ? reject(err) : resolve());
    });
  });
}

// aggregate report for last `days` days
function aggregateReport(days) {
  return new Promise((resolve, reject) => {
    const since = new Date();
    since.setDate(since.getDate() - (days-1));
    const sinceDate = since.toISOString().slice(0,10);
    const sql = `SELECT t.domain, SUM(t.duration) AS total_seconds, IFNULL(s.productive,0) AS productive
                 FROM tracks t
                 LEFT JOIN sites s ON s.domain = t.domain
                 WHERE date >= ?
                 GROUP BY t.domain
                 ORDER BY total_seconds DESC`;
    db.all(sql, [sinceDate], (err, rows) => {
      if (err) return reject(err);
      // compute sums
      let productive = 0, unproductive = 0, total = 0;
      for (const r of rows) {
        total += r.total_seconds;
        if (r.productive) productive += r.total_seconds;
        else unproductive += r.total_seconds;
      }
      resolve({days, total_seconds: total, productive_seconds: productive, unproductive_seconds: unproductive, per_domain: rows});
    });
  });
}

function upsertSiteClassify(domain, productive) {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO sites(domain, productive) VALUES(?,?)
                 ON CONFLICT(domain) DO UPDATE SET productive=excluded.productive`;
    db.run(sql, [domain, productive], function(err) {
      if (err) return reject(err);
      resolve();
    });
  });
}

module.exports = {initDb, insertEntries, aggregateReport, upsertSiteClassify};
