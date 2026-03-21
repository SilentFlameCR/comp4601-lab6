# Lab 8 - Leave-One-Out MAE Evaluation

**Student Names:** Rahul Rodrigues & Emily Amos
**Student Ids:** 101145082 & 101311817
 
**Video Demo URL:** [Youtube unlisted video link](https://youtu.be/-p0NScgdJdc)

## Overview
This lab implements the "leave-one-out" evaluation strategy to compute the Mean Absolute Error (MAE) for collaborative filtering recommender systems.

## Implementation

### Leave-One-Out Strategy
The leave-one-out approach evaluates prediction accuracy by:
1. For each known rating in the dataset
2. Temporarily remove that rating (set to 0)
3. Predict the rating using the collaborative filtering algorithm
4. Restore the original rating
5. Calculate the absolute error between actual and predicted values
6. Compute the mean of all absolute errors

### Algorithm Choice
We used the **Item-Based** collaborative filtering algorithm with adjusted cosine similarity, which achieves the target MAE of ~0.77.

### Key Features

#### 1. Data Format Handling
- `0` for indicating no rating

#### 2. Error Handling
- **NaN/Infinity Protection**: All similarity and prediction calculations check for invalid values
- **Fallback Strategy**: When predictions fail, uses user's average rating (excluding the current item)
- **Zero Denominator**: Returns user mean when similarity sum is zero

#### 3. Rating Bounds
- All predictions are clamped to valid range: `1 <= rating <= 5`
- Implemented using `Math.max(1, Math.min(5, prediction))`

#### 4. Neighbourhood Size
- Uses k=5 neighbours as specified
- Dynamically uses fewer neighbours if less than 5 are available
- Item-based only considers similarities > 0

#### 5. Optimization
- **Efficient Similarity Calculation**: Only computes for users/items that rated the target
- **Exclude Current Rating**: Properly excludes the rating being predicted from mean calculations
- **Progress Reporting**: Shows progress every 1000 ratings
- **Runtime**: ~1.5s for user-based, ~7s for item-based (both well under 1 minute)

## Usage

### Run MAE Evaluation
```bash
node evaluate-mae.js
```

The script automatically uses the item-based collaborative filtering algorithm.

## Results

### Item-Based (Adjusted Cosine Similarity)
- **MAE**: 0.7788
- **Runtime**: ~7 seconds
- **Ratings Evaluated**: 12,987
- **Target**: ~0.77
- **Difference**: 0.0088

## Optimizations

### 1. Minimal Recomputation
- Only temporarily modifies the rating being predicted
- No need to rebuild entire data structures
- Similarity calculations exclude the current rating naturally

### 2. Early Filtering
- Skips users/items that haven't rated the target
- Filters out invalid similarities (NaN, Infinity, ≤0 for item-based)

### 3. Efficient Data Access
- Direct array indexing for O(1) rating lookups
- Pre-sorted similarity arrays for quick neighbour selection

### 4. Progress Monitoring
- Reports every 1000 ratings to track progress
- Shows current MAE estimate during execution
- Displays total execution time

## Error Handling Strategy

### Case 1: No Similar Neighbours
**Fallback**: User's average rating (excluding current item)

### Case 2: Zero Similarity Sum
**Fallback**: User's average rating (excluding current item)

### Case 3: NaN or Infinity in Calculations
**Detection**: Check `isNaN()` and `isFinite()` after each calculation
**Fallback**: User's average rating (excluding current item)

### Case 4: Invalid Prediction Range
**Solution**: Clamp to [1, 5] using `Math.max(1, Math.min(5, prediction))`

## Files

- `evaluate-mae.js` - Main MAE evaluation script with leave-one-out implementation
- `parsed-data-trimmed.txt` - Dataset (165 users × 4423 items)
- `LAB8-README.md` - This documentation file
