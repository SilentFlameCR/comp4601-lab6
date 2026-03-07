const fs = require('fs');
const path = require('path');

class CollaborativeFilteringRecommender {
  constructor(datasetPath, neighbourhoodSize = 2) {
    this.neighbourhoodSize = neighbourhoodSize;
    this.users = [];
    this.items = [];
    this.ratings = [];
    this.predictions = new Map();
    this.loadDataset(datasetPath);
    this.computeAllPredictions();
  }

  loadDataset(datasetPath) {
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
  }

  getUserRatings(userIndex) {
    return this.ratings[userIndex];
  }

  getItemRatings(itemIndex) {
    return this.ratings.map(userRatings => userRatings[itemIndex]);
  }

  computePearsonSimilarity(user1Index, user2Index) {
    const ratings1 = this.getUserRatings(user1Index);
    const ratings2 = this.getUserRatings(user2Index);
    
    const commonItems = [];
    for (let i = 0; i < ratings1.length; i++) {
      if (ratings1[i] !== -1 && ratings2[i] !== -1) {
        commonItems.push(i);
      }
    }
    
    if (commonItems.length === 0) {
      return 0;
    }
    
    const mean1 = commonItems.reduce((sum, i) => sum + ratings1[i], 0) / commonItems.length;
    const mean2 = commonItems.reduce((sum, i) => sum + ratings2[i], 0) / commonItems.length;
    
    let numerator = 0;
    let sumSq1 = 0;
    let sumSq2 = 0;
    
    for (const itemIndex of commonItems) {
      const diff1 = ratings1[itemIndex] - mean1;
      const diff2 = ratings2[itemIndex] - mean2;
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

  findNearestNeighbours(targetUserIndex, itemIndex) {
    const similarities = [];
    
    for (let i = 0; i < this.users.length; i++) {
      if (i === targetUserIndex) continue;
      
      if (this.ratings[i][itemIndex] === -1) continue;
      
      const similarity = this.computePearsonSimilarity(targetUserIndex, i);
      similarities.push({ userIndex: i, similarity });
    }
    
    similarities.sort((a, b) => b.similarity - a.similarity);
    
    return similarities.slice(0, this.neighbourhoodSize);
  }

  predictRating(userIndex, itemIndex) {
    const userRatings = this.getUserRatings(userIndex);
    
    if (userRatings[itemIndex] !== -1) {
      return userRatings[itemIndex];
    }
    
    const neighbours = this.findNearestNeighbours(userIndex, itemIndex);
    
    if (neighbours.length === 0) {
      const validRatings = userRatings.filter(r => r !== -1);
      if (validRatings.length > 0) {
        return validRatings.reduce((sum, r) => sum + r, 0) / validRatings.length;
      }
      return 3;
    }
    
    const targetUserMean = this.getUserMean(userIndex);
    
    let numerator = 0;
    let denominator = 0;
    
    for (const { userIndex: neighbourIndex, similarity } of neighbours) {
      const neighbourMean = this.getUserMean(neighbourIndex);
      const neighbourRating = this.ratings[neighbourIndex][itemIndex];
      
      numerator += similarity * (neighbourRating - neighbourMean);
      denominator += Math.abs(similarity);
    }
    
    if (denominator === 0) {
      return targetUserMean;
    }
    
    const prediction = targetUserMean + (numerator / denominator);
    
    return Math.max(1, Math.min(5, prediction));
  }

  getUserMean(userIndex) {
    const ratings = this.getUserRatings(userIndex);
    const validRatings = ratings.filter(r => r !== -1);
    
    if (validRatings.length === 0) {
      return 3;
    }
    
    return validRatings.reduce((sum, r) => sum + r, 0) / validRatings.length;
  }

  computeAllPredictions() {
    for (let userIndex = 0; userIndex < this.users.length; userIndex++) {
      for (let itemIndex = 0; itemIndex < this.items.length; itemIndex++) {
        const key = `${this.users[userIndex]}_${this.items[itemIndex]}`;
        const actualRating = this.ratings[userIndex][itemIndex];
        
        if (actualRating !== -1) {
          this.predictions.set(key, {
            score: actualRating,
            source: 'truth'
          });
        } else {
          const predictedRating = this.predictRating(userIndex, itemIndex);
          this.predictions.set(key, {
            score: predictedRating,
            source: 'guess'
          });
        }
      }
    }
  }

  getRecommendation(userName, itemName) {
    const key = `${userName}_${itemName}`;
    return this.predictions.get(key) || null;
  }
}

module.exports = CollaborativeFilteringRecommender;
