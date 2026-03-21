const fs = require('fs');
const path = require('path');

/**
 * MAEEvaluator - Evaluates recommender system accuracy using leave-one-out strategy
 * 
 * This class implements item-based collaborative filtering with adjusted cosine similarity
 * to predict missing ratings and compute Mean Absolute Error (MAE).
 */
class MAEEvaluator {
  constructor(datasetPath, neighbourhoodSize = 5, useItemBased = false) {
    this.neighbourhoodSize = neighbourhoodSize;  // k=5 neighbours for predictions
    this.useItemBased = useItemBased;
    this.users = [];
    this.items = [];
    this.ratings = [];  // 2D array: ratings[userIndex][itemIndex]
    this.loadDataset(datasetPath);
  }

  /**
   * Loads dataset from file
   * Format: Line 1: numUsers numItems
   *         Line 2: user IDs
   *         Line 3: item IDs
   *         Lines 4+: ratings (0 means no rating)
   */
  loadDataset(datasetPath) {
    console.log('Loading dataset...');
    const content = fs.readFileSync(datasetPath, 'utf-8');
    const lines = content.trim().split('\n');
    
    const [numUsers, numItems] = lines[0].trim().split(' ').map(Number);
    this.users = lines[1].trim().split(' ');
    this.items = lines[2].trim().split(' ');
    
    this.ratings = [];
    for (let i = 3; i < lines.length; i++) {
      const ratings = lines[i].trim().split(' ').map(Number);
      this.ratings.push(ratings);
    }
    
    console.log(`Loaded ${numUsers} users and ${numItems} items`);
  }

  /**
   * Computes user's average rating, excluding the current item being predicted
   * 
   * IMPORTANT: Excluding the current item ensures unbiased predictions during leave-one-out.
   * This is a fallback value when predictions fail (no neighbours, NaN, etc.)
   * 
   * @param {number} userIndex - Index of the user
   * @param {number} excludeItemIndex - Item to exclude from mean calculation (default: -1 = none)
   * @returns {number} User's average rating, or 3.0 if no ratings exist
   */
  getUserMean(userIndex, excludeItemIndex = -1) {
    const ratings = this.ratings[userIndex];
    const validRatings = [];
    
    // Collect all valid ratings except the one being predicted
    for (let i = 0; i < ratings.length; i++) {
      if (i !== excludeItemIndex && ratings[i] > 0) {
        validRatings.push(ratings[i]);
      }
    }
    
    // Edge case: if user has no other ratings, return neutral value
    if (validRatings.length === 0) {
      return 3;
    }
    
    return validRatings.reduce((sum, r) => sum + r, 0) / validRatings.length;
  }

  /**
   * Computes adjusted cosine similarity between two items
   * 
   * ADJUSTED COSINE: Normalizes for user rating biases by subtracting each user's mean
   * before computing cosine similarity. This handles the fact that some users rate
   * higher/lower than others on average.
   * 
   * @param {number} item1Index - First item
   * @param {number} item2Index - Second item
   * @param {number} excludeUserIndex - User to exclude (for leave-one-out)
   * @returns {number} Similarity score between -1 and 1
   */
  computeAdjustedCosineSimilarity(item1Index, item2Index, excludeUserIndex = -1) {
    const ratings1 = [];
    const ratings2 = [];
    const commonUsers = [];
    
    // Find users who rated both items
    for (let i = 0; i < this.ratings.length; i++) {
      if (i !== excludeUserIndex && this.ratings[i][item1Index] > 0 && this.ratings[i][item2Index] > 0) {
        commonUsers.push(i);
        ratings1.push(this.ratings[i][item1Index]);
        ratings2.push(this.ratings[i][item2Index]);
      }
    }
    
    // No common users means no similarity can be computed
    if (commonUsers.length === 0) {
      return 0;
    }
    
    let numerator = 0;
    let sumSq1 = 0;
    let sumSq2 = 0;
    
    // Compute adjusted cosine: subtract each user's mean to normalize
    for (let i = 0; i < commonUsers.length; i++) {
      const userIndex = commonUsers[i];
      const userMean = this.getUserMean(userIndex);
      const diff1 = ratings1[i] - userMean;  // Normalize by user mean
      const diff2 = ratings2[i] - userMean;
      numerator += diff1 * diff2;
      sumSq1 += diff1 * diff1;
      sumSq2 += diff2 * diff2;
    }
    
    const denominator = Math.sqrt(sumSq1 * sumSq2);
    
    // Edge case: denominator is 0 (all ratings equal to user means)
    if (denominator === 0) {
      return 0;
    }
    
    return numerator / denominator;
  }

  /**
   * Predicts a rating using item-based collaborative filtering
   * 
   * PREDICTION PROCESS:
   * 1. Find all items the user has rated (potential neighbours)
   * 2. Compute similarity between target item and each rated item
   * 3. Select top k=5 most similar items (only positive similarities)
   * 4. Compute weighted average: pred = Σ(sim × rating) / Σ(sim)
   * 
   * ERROR HANDLING:
   * - No neighbours found -> fallback to user mean
   * - Zero denominator -> fallback to user mean
   * - NaN/Infinity -> fallback to user mean
   * - Final prediction clamped to [1, 5]
   * 
   * @param {number} userIndex - User making the rating
   * @param {number} itemIndex - Item being rated
   * @returns {number} Predicted rating between 1 and 5
   */
  predictItemBased(userIndex, itemIndex) {
    const userRatings = this.ratings[userIndex];
    
    // Step 1: Find all items the user has rated and compute similarities
    const similarities = [];
    for (let i = 0; i < this.items.length; i++) {
      if (i === itemIndex) continue;  // Skip the target item itself
      if (userRatings[i] === 0) continue;  // Skip items user hasn't rated
      
      const similarity = this.computeAdjustedCosineSimilarity(itemIndex, i, userIndex);
      
      // Only consider valid, positive similarities
      if (!isNaN(similarity) && isFinite(similarity) && similarity > 0) {
        similarities.push({ itemIndex: i, similarity });
      }
    }
    
    // Step 2: Select top k neighbours (sorted by similarity, descending)
    similarities.sort((a, b) => b.similarity - a.similarity);
    const neighbours = similarities.slice(0, this.neighbourhoodSize);
    
    // Edge case: No neighbours found -> fallback to user mean
    if (neighbours.length === 0) {
      return this.getUserMean(userIndex, itemIndex);
    }
    
    // Step 3: Compute weighted prediction
    let numerator = 0;
    let denominator = 0;
    
    for (const { itemIndex: neighbourItemIndex, similarity } of neighbours) {
      const neighbourRating = userRatings[neighbourItemIndex];
      numerator += similarity * neighbourRating;  // Weight by similarity
      denominator += similarity;
    }
    
    // Edge case: Zero denominator -> fallback to user mean
    if (denominator === 0 || isNaN(denominator) || !isFinite(denominator)) {
      return this.getUserMean(userIndex, itemIndex);
    }
    
    const prediction = numerator / denominator;
    
    // Edge case: Invalid prediction -> fallback to user mean
    if (isNaN(prediction) || !isFinite(prediction)) {
      return this.getUserMean(userIndex, itemIndex);
    }
    
    // Step 4: Clamp prediction to valid rating range [1, 5]
    return Math.max(1, Math.min(5, prediction));
  }

  /**
   * Evaluates recommender system using Leave-One-Out strategy
   * 
   * LEAVE-ONE-OUT STRATEGY:
   * For each known rating in the dataset:
   *   1. Temporarily remove the rating (set to 0)
   *   2. Predict the rating using the recommender algorithm
   *   3. Restore the original rating
   *   4. Compute absolute error: |actual - predicted|
   * 
   * MAE CALCULATION:
   * Mean Absolute Error = (Sum of all absolute errors) / (Number of ratings)
   * 
   * This provides an unbiased evaluation because every rating is tested individually
   * without permanently removing data. Compared to train/test split, leave-one-out
   * uses almost the entire dataset for training each time.
   * 
   * @returns {number} Mean Absolute Error (MAE)
   */
  evaluateMAE() {
    console.log(`\nStarting Leave-One-Out MAE evaluation...`);
    console.log(`Algorithm: Item-Based (Adjusted Cosine Similarity)`);
    console.log(`Neighbourhood size: ${this.neighbourhoodSize}`);
    
    const startTime = Date.now();
    
    let totalError = 0;  // Sum of all absolute errors
    let count = 0;  // Number of ratings evaluated
    let progressInterval = 1000;  // Report progress every 1000 ratings
    
    // Iterate through all user-item pairs
    for (let userIndex = 0; userIndex < this.users.length; userIndex++) {
      for (let itemIndex = 0; itemIndex < this.items.length; itemIndex++) {
        const actualRating = this.ratings[userIndex][itemIndex];
        
        // Only evaluate known ratings (0 means no rating)
        if (actualRating > 0) {
          // LEAVE-ONE-OUT: Temporarily remove this rating
          const tempRating = this.ratings[userIndex][itemIndex];
          this.ratings[userIndex][itemIndex] = 0;
          
          // Predict the rating using item-based collaborative filtering
          const prediction = this.predictItemBased(userIndex, itemIndex);
          
          // Restore the original rating
          this.ratings[userIndex][itemIndex] = tempRating;
          
          // Compute absolute error and accumulate
          const error = Math.abs(actualRating - prediction);
          totalError += error;
          count++;
          
          // Progress reporting
          if (count % progressInterval === 0) {
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
            const currentMAE = (totalError / count).toFixed(4);
            console.log(`Processed ${count} ratings in ${elapsed}s - Current MAE: ${currentMAE}`);
          }
        }
      }
    }
    
    // Calculate final MAE
    const mae = totalError / count;
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    
    console.log(`\n========== Results ==========`);
    console.log(`Total ratings evaluated: ${count}`);
    console.log(`Total absolute error: ${totalError.toFixed(4)}`);
    console.log(`Mean Absolute Error (MAE): ${mae.toFixed(4)}`);
    console.log(`Execution time: ${elapsed} seconds`);
    console.log(`=============================\n`);
    
    return mae;
  }
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

const datasetPath = path.join(__dirname, 'parsed-data-trimmed.txt');

console.log('COMP 4601A - Lab #8: Leave-One-Out MAE Evaluation\n');
console.log('Using Item-Based Collaborative Filtering (Adjusted Cosine Similarity)\n');

// Create evaluator with k=5 neighbours, using item-based algorithm
const evaluator = new MAEEvaluator(datasetPath, 5, true);

// Run leave-one-out evaluation and compute MAE
const mae = evaluator.evaluateMAE();

// Display final results
console.log(`Final MAE: ${mae.toFixed(4)}`);
console.log(`Target MAE: ~0.77`);
console.log(`Difference: ${Math.abs(mae - 0.77).toFixed(4)}`);
