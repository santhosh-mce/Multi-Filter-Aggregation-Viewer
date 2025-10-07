// server.js
const express = require('express');
const csv = require('csvtojson');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const CSV_FILE = path.join(__dirname, './data/data-mb(Sheet1).csv');

const FILTER_FIELDS = [
  'Category Filter',
  'Branch Filter',
  'Supplier Filter',
  'ArticleNo',
  'Fabric',
  'Concept',
  'PrintType'
];

// Endpoint: fetch filtered table & aggregation
app.get('/data', async (req, res) => {
  try {
    const jsonArray = await csv().fromFile(CSV_FILE);

    // Extract filters from query params
    const filters = {};
    FILTER_FIELDS.forEach(field => {
      const key = field.replace(/\s+/g, '').toLowerCase();
      if (req.query[key]) filters[field] = req.query[key];
    });

    // Apply filters dynamically
    let filteredData = jsonArray.filter(item =>
      Object.entries(filters).every(([field, value]) => item[field] === value)
    );

    // Aggregate remaining fields
    const remainingFields = FILTER_FIELDS.filter(f => !Object.keys(filters).includes(f));
    const aggregatedResult = {};
    remainingFields.forEach(field => {
      const uniqueValues = [...new Set(filteredData.map(item => item[field]).filter(Boolean))];
      aggregatedResult[field] = uniqueValues.sort();
    });

    res.json({
      success: true,
      data: filteredData.slice(0, 1000), // limit table rows
      aggregation: aggregatedResult
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Endpoint: fetch unique values for dropdowns
app.get('/filters', async (req, res) => {
  try {
    const jsonArray = await csv().fromFile(CSV_FILE);
    const filterOptions = {};
    FILTER_FIELDS.forEach(field => {
      filterOptions[field] = [...new Set(jsonArray.map(item => item[field]).filter(Boolean))].sort();
    });
    res.json({ success: true, filters: filterOptions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
