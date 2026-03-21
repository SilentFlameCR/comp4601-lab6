const fs = require('fs');
const path = require('path');

class MAEEvaluator {
  constructor(datasetPath, neighbourhoodSize = 5, useItemBased = false) {
    this.neighbourhoodSize = neighbourhoodSize;
    this.useItemBased = useItemBased;
    this.users = [];
    this.items = [];
    this.ratings = [];
    this.loadDataset(datasetPath);
  }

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

  getUserMean(userIndex, excludeItemIndex = -1) {
    const ratings = this.ratings[userIndex];
    const validRatings = [];
    
    for (let i = 0; i < ratings.length; i++) {
      if (i !== excludeItemIndex && ratings[i] > 0) {
        validRatings.push(ratings[i]);
      }
    }
    
    if (validRatings.length === 0) {
      return 3;
    }
    
    return validRatings.reduce((sum, r) => sum + r, 0) / validRatings.length;
  }

  computeAdjustedCosineSimilarity(item1Index, item2Index, excludeUserIndex = -1) {
    const ratings1 = [];
    const ratings2 = [];
    const commonUsers = [];
    
    for (let i = 0; i < this.ratings.length; i++) {
      if (i !== excludeUserIndex && this.ratings[i][item1Index] > 0 && this.ratings[i][item2Index] > 0) {
        commonUsers.push(i);
        ratings1.push(this.ratings[i][item1Index]);
        ratings2.push(this.ratings[i][item2Index]);
      }
    }
    
    if (commonUsers.length === 0) {
      return 0;
    }
    
    let numerator = 0;
    let sumSq1 = 0;
    let sumSq2 = 0;
    
    for (let i = 0; i < commonUsers.length; i++) {
      const userIndex = commonUsers[i];
      const userMean = this.getUserMean(userIndex);
      const diff1 = ratings1[i] - userMean;
      const diff2 = ratings2[i] - userMean;
      numerator += diff1 * diff2;
      sumSq1 += diff1 * diff1;
      sumSq2 += diff2 * diff2;
    }
    
    const denominator = Math.sqrt(sumSq1 * sumSq2);
    
    if (denominator === 0) {
      return 0;
    }
    
    return numerator / denominator;
  }

  predictItemBased(userIndex, itemIndex) {
    const userRatings = this.ratings[userIndex];
    
    const similarities = [];
    for (let i = 0; i < this.items.length; i++) {
      if (i === itemIndex) continue;
      if (userRatings[i] === 0) continue;
      
      const similarity = this.computeAdjustedCosineSimilarity(itemIndex, i, userIndex);
      if (!isNaN(similarity) && isFinite(similarity) && similarity > 0) {
        similarities.push({ itemIndex: i, similarity });
      }
    }
    
    similarities.sort((a, b) => b.similarity - a.similarity);
    const neighbours = similarities.slice(0, this.neighbourhoodSize);
    
    if (neighbours.length === 0) {
      return this.getUserMean(userIndex, itemIndex);
    }
    
    let numerator = 0;
    let denominator = 0;
    
    for (const { itemIndex: neighbourItemIndex, similarity } of neighbours) {
      const neighbourRating = userRatings[neighbourItemIndex];
      numerator += similarity * neighbourRating;
      denominator += similarity;
    }
    
    if (denominator === 0 || isNaN(denominator) || !isFinite(denominator)) {
      return this.getUserMean(userIndex, itemIndex);
    }
    
    const prediction = numerator / denominator;
    
    if (isNaN(prediction) || !isFinite(prediction)) {
      return this.getUserMean(userIndex, itemIndex);
    }
    
    return Math.max(1, Math.min(5, prediction));
  }

  evaluateMAE() {
    console.log(`\nStarting Leave-One-Out MAE evaluation...`);
    console.log(`Algorithm: Item-Based (Adjusted Cosine Similarity)`);
    console.log(`Neighbourhood size: ${this.neighbourhoodSize}`);
    
    const startTime = Date.now();
    
    let totalError = 0;
    let count = 0;
    let progressInterval = 1000;
    
    for (let userIndex = 0; userIndex < this.users.length; userIndex++) {
      for (let itemIndex = 0; itemIndex < this.items.length; itemIndex++) {
        const actualRating = this.ratings[userIndex][itemIndex];
        
        if (actualRating > 0) {
          const tempRating = this.ratings[userIndex][itemIndex];
          this.ratings[userIndex][itemIndex] = 0;
          
          const prediction = this.predictItemBased(userIndex, itemIndex);
          
          this.ratings[userIndex][itemIndex] = tempRating;
          
          const error = Math.abs(actualRating - prediction);
          totalError += error;
          count++;
          
          if (count % progressInterval === 0) {
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
            const currentMAE = (totalError / count).toFixed(4);
            console.log(`Processed ${count} ratings in ${elapsed}s - Current MAE: ${currentMAE}`);
          }
        }
      }
    }
    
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

const datasetPath = path.join(__dirname, 'parsed-data-trimmed.txt');

console.log('COMP 4601A - Lab #8: Leave-One-Out MAE Evaluation\n');
console.log('Using Item-Based Collaborative Filtering (Adjusted Cosine Similarity)\n');

const evaluator = new MAEEvaluator(datasetPath, 5, true);
const mae = evaluator.evaluateMAE();

console.log(`Final MAE: ${mae.toFixed(4)}`);
console.log(`Target MAE: ~0.77`);
console.log(`Difference: ${Math.abs(mae - 0.77).toFixed(4)}`);
