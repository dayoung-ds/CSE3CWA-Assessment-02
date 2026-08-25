const express = require('express');
const cors = require('cors');
const { initialiseDatabase } = require('./db');
const cropRoutes = require('./routes/crops');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

initialiseDatabase();

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/crops', cropRoutes);

app.listen(PORT, () => {
  console.log(`SmartFarm backend running on http://localhost:${PORT}`);
});

