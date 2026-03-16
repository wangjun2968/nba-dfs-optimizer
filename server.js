const express = require('express');
const cors = require('cors');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const { optimizeLineup } = require('./optimizer');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Multer setup for file uploads
const upload = multer({ dest: 'uploads/' });

// Ensure uploads directory exists
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Upload and parse CSV
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const results = [];
  fs.createReadStream(req.file.path)
    .pipe(csv())
    .on('data', (data) => results.push(data))
    .on('end', () => {
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      res.json({ 
        success: true, 
        count: results.length,
        players: results
      });
    })
    .on('error', (error) => {
      fs.unlinkSync(req.file.path);
      res.status(500).json({ error: error.message });
    });
});

// Optimize lineup
app.post('/api/optimize', (req, res) => {
  try {
    const { players, settings } = req.body;
    
    if (!players || !Array.isArray(players) || players.length === 0) {
      return res.status(400).json({ error: 'Players array is required' });
    }

    const result = optimizeLineup(players, settings);
    res.json(result);
  } catch (error) {
    console.error('Optimization error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Export lineup
app.post('/api/export', (req, res) => {
  try {
    const { lineup, format } = req.body;
    
    if (!lineup || !Array.isArray(lineup)) {
      return res.status(400).json({ error: 'Lineup array is required' });
    }

    let content, filename, contentType;

    switch (format) {
      case 'csv':
        const headers = Object.keys(lineup[0]).join(',');
        const rows = lineup.map(p => Object.values(p).join(',')).join('\n');
        content = `${headers}\n${rows}`;
        filename = 'lineup.csv';
        contentType = 'text/csv';
        break;
      case 'json':
      default:
        content = JSON.stringify(lineup, null, 2);
        filename = 'lineup.json';
        contentType = 'application/json';
        break;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 NBA DFS Optimizer server running on http://localhost:${PORT}`);
  console.log(`📁 Open http://localhost:${PORT} in your browser to use the tool`);
});

module.exports = app;
