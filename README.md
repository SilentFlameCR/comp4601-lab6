# Lab 6 - User-Based Collaborative Filtering Recommender System

## Overview
This project implements a user-based nearest neighbour collaborative filtering algorithm that computes predictions for missing ratings in user-item matrices.

## Implementation Details

### Algorithm
- **Similarity Metric**: Pearson correlation coefficient
- **Neighbourhood Size**: 2 (configurable)
- **Prediction Formula**: Weighted average using similarity scores and user mean normalization

### Files
- `recommender.js` - Core collaborative filtering algorithm implementation
- `server.js` - Express server with REST API endpoints
- `test-recommender.js` - Command-line testing script
- `test-api.js` - API endpoint testing script
- `package.json` - Node.js dependencies

## Installation

```bash
npm install
```

## Usage

### Start the Server
```bash
npm start
```

The server runs on `http://localhost:3000`

### API Endpoint

**GET** `/recommendations/:datasetName`

**Query Parameters:**
- `type` - Must be "user" (user-based recommendations)
- `user` - Username to retrieve score for
- `item` - Item name to retrieve score for

**Response Format:**
```json
{
  "score": 3.25,
  "source": "truth" | "guess"
}
```

- `score`: The rating (known or predicted)
- `source`: "truth" for known ratings, "guess" for predictions

### Example Requests

```bash
# Known rating (truth)
curl "http://localhost:3000/recommendations/test?type=user&user=Alice&item=Item1"

# Predicted rating (guess)
curl "http://localhost:3000/recommendations/test?type=user&user=Alice&item=Item5"

# Test2 dataset
curl "http://localhost:3000/recommendations/test2?type=user&user=Alice&item=Item1"

# Test3 dataset
curl "http://localhost:3000/recommendations/test3?type=user&user=User2&item=Item3"
```

## Testing

### Run Algorithm Tests
```bash
npm test
```

This displays the ratings matrix and all predictions for each dataset.

### Run API Tests
```bash
node test-api.js
```

This validates all API endpoints with 10 comprehensive tests.

## Datasets

Three test datasets are included:
- `test.txt` - 5 users × 5 items (1 missing rating)
- `test2.txt` - 5 users × 5 items (5 missing ratings)
- `test3.txt` - 5 users × 10 items (10 missing ratings)

## Algorithm Details

### Pearson Correlation Similarity
Computes similarity between users based on commonly rated items using mean-centered ratings.

### Prediction Calculation
For a target user and item:
1. Find the k nearest neighbours (k=2) who have rated the item
2. Calculate weighted average: `prediction = user_mean + Σ(similarity × (neighbour_rating - neighbour_mean)) / Σ|similarity|`
3. Clamp result to valid rating range [1, 5]

### Optimization
- Pre-computes all predictions on dataset load
- Caches results in a Map for O(1) lookup
- Minimizes redundant similarity calculations

## Lab Requirements Checklist

User-based collaborative filtering algorithm implemented  
Works with all three provided datasets  
Neighbourhood size of 2 (configurable parameter)  
Predictions for all -1 values computed  
GET `/recommendations/:datasetName` endpoint  
Query parameters: `type`, `user`, `item`  
JSON response with `score` and `source` fields  
"truth" for known ratings, "guess" for predictions  
Minimized redundant computation through caching
