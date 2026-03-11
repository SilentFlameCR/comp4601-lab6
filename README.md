# Lab 6 & 7 - Collaborative Filtering Recommender System

## Overview
This project implements both user-based and item-based nearest neighbour collaborative filtering algorithms that compute predictions for missing ratings in user-item matrices.

## Implementation Details

### User-Based Algorithm (Lab 6)
- **Similarity Metric**: Pearson correlation coefficient
- **Neighbourhood Size**: 2 (configurable)
- **Prediction Formula**: Weighted average using similarity scores and user mean normalization

### Item-Based Algorithm (Lab 7)
- **Similarity Metric**: Adjusted cosine similarity
- **Neighbourhood Size**: 2 (configurable, only considers similarities > 0)
- **Prediction Formula**: Weighted average of similar items rated by the user

### Files
- `recommender.js` - Core collaborative filtering algorithm implementation
- `server.js` - Express server with REST API endpoints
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
- `type` - "user" for user-based or "item" for item-based recommendations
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
# User-based prediction
curl "http://localhost:3000/recommendations/test?type=user&user=Alice&item=Item5"

# Item-based prediction
curl "http://localhost:3000/recommendations/test?type=item&user=Alice&item=Item5"

# Known rating (works with both types)
curl "http://localhost:3000/recommendations/test?type=user&user=Alice&item=Item1"

# Test4 dataset - item-based
curl "http://localhost:3000/recommendations/test4?type=item&user=User2&item=Item1"
```

## Datasets

Four test datasets are included:
- `test.txt` - 5 users × 5 items (1 missing rating)
- `test2.txt` - 5 users × 5 items (5 missing ratings)
- `test3.txt` - 5 users × 10 items (10 missing ratings)
- `test4.txt` - 5 users × 5 items (2 missing ratings)

## Algorithm Details

### User-Based: Pearson Correlation Similarity
Computes similarity between users based on commonly rated items using overall user mean-centered ratings.

**Prediction Formula:**
```
pred(a,p) = r̄ₐ + Σ(sim(a,b) × (rᵦ,ₚ - r̄ᵦ)) / Σ sim(a,b)
```

For a target user and item:
1. Find the k nearest neighbours (k=2) who have rated the item
2. Calculate weighted average using user means
3. Return raw prediction (no clamping)

### Item-Based: Adjusted Cosine Similarity
Computes similarity between items based on co-rated users, adjusting for user rating biases.

**Similarity Formula:**
```
sim(i,j) = Σ((rᵤ,ᵢ - r̄ᵤ) × (rᵤ,ⱼ - r̄ᵤ)) / √(Σ(rᵤ,ᵢ - r̄ᵤ)²) × √(Σ(rᵤ,ⱼ - r̄ᵤ)²)
```

**Prediction Formula:**
```
pred(u,i) = Σ(sim(i,j) × rᵤ,ⱼ) / Σ sim(i,j)
```

For a target user and item:
1. Find the k nearest items (k=2) that the user has rated
2. Only consider items with similarity > 0
3. Calculate weighted average of user's ratings for similar items

### Optimization
- Pre-computes all predictions (both user and item-based) on dataset load
- Caches results in separate Maps for O(1) lookup
- Minimizes redundant similarity calculations

## Lab Requirements Checklist

### Lab 6 (User-Based)
- User-based collaborative filtering with Pearson correlation
- Works with all provided datasets
- Neighbourhood size of 2 (configurable)
- Predictions for all -1 values computed
- No clamping of predictions

### Lab 7 (Item-Based)
- Item-based collaborative filtering with adjusted cosine similarity
- Works with all four datasets (test, test2, test3, test4)
- Neighbourhood size of 2 (configurable)
- Only considers similarities > 0
- Predictions for all -1 values computed

### API Requirements
- GET `/recommendations/:datasetName` endpoint
- Query parameters: `type` (user/item), `user`, `item`
- JSON response with `score` and `source` fields
- "truth" for known ratings, "guess" for predictions
- Scores rounded to 2 decimal places in API response
- Minimized redundant computation through caching
