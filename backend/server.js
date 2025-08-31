const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const {initDb, insertEntries, aggregateReport, upsertSiteClassify} = require('./db');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

const PORT = process.env.PORT || 3000;

initDb();

// receive tracking batches from extension
app.post('/api/track', async (req, res) => {
  try {
    const {clientId, entries} = req.body || {};
    if (!entries || !Array.isArray(entries)) return res.status(400).json({ok:false, error:'bad entries'});
    // entries: [{domain, duration}]
    await insertEntries(entries);
    res.json({ok:true});
  } catch (e) {
    console.error(e);
    res.status(500).json({ok:false,error:e.message});
  }
});

// set classification
app.post('/api/classify', async (req, res) => {
  try {
    const {domain, productive} = req.body;
    if (!domain) return res.status(400).json({ok:false, error:'no domain'});
    await upsertSiteClassify(domain, productive ? 1 : 0);
    res.json({ok:true});
  } catch (e) {
    console.error(e);
    res.status(500).json({ok:false,error:e.message});
  }
});

// report for last N days (default 7)
app.get('/api/report', async (req, res) => {
  try {
    const days = parseInt(req.query.days||'7');
    const rep = await aggregateReport(days);
    res.json({ok:true, report: rep});
  } catch (e) {
    console.error(e);
    res.status(500).json({ok:false,error:e.message});
  }
});

// simple root
app.get('/', (req, res) => {
  res.send('Time-Track backend is running. Visit /dashboard for analytics.');
});

app.listen(PORT, () => console.log('Server listening on', PORT));
