const express = require('express');
const path = require('path');
const ColdStartRecommender = require('./cold-start-recommender');

const app = express();
const PORT = 3000;

// Store loaded recommenders for each dataset
const recommenders = {};

/**
 * Loads a dataset and creates a recommender for it
 * @param {string} datasetName - Name of the dataset (e.g., "test", "test2")
 * @returns {ColdStartRecommender} The recommender instance
 */
function loadDataset(datasetName) {
  if (!recommenders[datasetName]) {
    const datasetPath = path.join(__dirname, `${datasetName}.txt`);
    try {
      recommenders[datasetName] = new ColdStartRecommender(datasetPath);
      console.log(`Loaded dataset: ${datasetName}`);
    } catch (error) {
      console.error(`Error loading dataset ${datasetName}:`, error.message);
      return null;
    }
  }
  return recommenders[datasetName];
}

// Pre-load common datasets
const datasets = ['test', 'test2', 'test3', 'test4', 'test5'];
datasets.forEach(dataset => loadDataset(dataset));

/**
 * GET /recommendations/:datasetName
 * 
 * Query parameters:
 *   - type: "cold" (required for this lab)
 * 
 * Returns recommendations for User1 using graph-based cold start approach
 */
app.get('/recommendations/:datasetName', (req, res) => {
  const { datasetName } = req.params;
  const { type } = req.query;

  // Validate type parameter
  if (type !== 'cold') {
    return res.status(400).json({
      error: 'Invalid type parameter. Must be "cold" for Lab #9.'
    });
  }

  // Load dataset
  const recommender = loadDataset(datasetName);
  
  if (!recommender) {
    return res.status(404).json({
      error: `Dataset "${datasetName}" not found`
    });
  }

  try {
    // Generate recommendations for User1
    const recommendations = recommender.getRecommendations('User1');
    
    res.json({
      result: recommendations
    });
  } catch (error) {
    console.error('Error generating recommendations:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', lab: 'Lab #9 - Cold Start Recommendations' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Lab #9 Server running on http://localhost:${PORT}`);
  console.log(`Loaded datasets: ${Object.keys(recommenders).join(', ')}`);
  console.log('\nExample request:');
  console.log(`  GET http://localhost:${PORT}/recommendations/test?type=cold`);
});
