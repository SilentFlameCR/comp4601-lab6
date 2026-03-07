const express = require('express');
const path = require('path');
const CollaborativeFilteringRecommender = require('./recommender');

const app = express();
const PORT = 3000;

const datasets = new Map();

function loadDataset(datasetName) {
  if (!datasets.has(datasetName)) {
    const datasetPath = path.join(__dirname, `${datasetName}.txt`);
    try {
      const recommender = new CollaborativeFilteringRecommender(datasetPath, 2);
      datasets.set(datasetName, recommender);
      console.log(`Loaded dataset: ${datasetName}`);
    } catch (error) {
      console.error(`Error loading dataset ${datasetName}:`, error.message);
      return null;
    }
  }
  return datasets.get(datasetName);
}

app.get('/recommendations/:datasetName', (req, res) => {
  const { datasetName } = req.params;
  const { type, user, item } = req.query;

  if (!type || !user || !item) {
    return res.status(400).json({
      error: 'Missing required query parameters: type, user, item'
    });
  }

  if (type !== 'user') {
    return res.status(400).json({
      error: 'Only user-based recommendations are supported (type=user)'
    });
  }

  const recommender = loadDataset(datasetName);
  
  if (!recommender) {
    return res.status(404).json({
      error: `Dataset ${datasetName} not found`
    });
  }

  if (!recommender.users.includes(user)) {
    return res.status(404).json({
      error: `User ${user} not found in dataset`
    });
  }

  if (!recommender.items.includes(item)) {
    return res.status(404).json({
      error: `Item ${item} not found in dataset`
    });
  }

  const recommendation = recommender.getRecommendation(user, item);
  
  if (!recommendation) {
    return res.status(404).json({
      error: 'Recommendation not found'
    });
  }

  res.json({
    score: Math.round(recommendation.score * 100) / 100,
    source: recommendation.source
  });
});

app.get('/', (req, res) => {
  res.send(`
    <h1>Collaborative Filtering Recommender System</h1>
    <p>Use: GET /recommendations/:datasetName?type=user&user=USERNAME&item=ITEMNAME</p>
    <p>Available datasets: test, test2, test3</p>
    <h2>Examples:</h2>
    <ul>
      <li><a href="/recommendations/test?type=user&user=Alice&item=Item5">/recommendations/test?type=user&user=Alice&item=Item5</a></li>
      <li><a href="/recommendations/test2?type=user&user=Alice&item=Item1">/recommendations/test2?type=user&user=Alice&item=Item1</a></li>
      <li><a href="/recommendations/test3?type=user&user=User2&item=Item3">/recommendations/test3?type=user&user=User2&item=Item3</a></li>
    </ul>
  `);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Pre-loading datasets...');
  loadDataset('test');
  loadDataset('test2');
  loadDataset('test3');
});
