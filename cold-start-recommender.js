const fs = require('fs');

/**
 * ColdStartRecommender - Graph-based recommendations for cold start problem
 * 
 * Uses path-based approach to find recommendations:
 * Path of length 3: User1 → Item_i → User_j → Item_k
 * 
 * Each path represents an "activation" or "vote" for the target item.
 * Items are ranked by the number of paths (votes) leading to them.
 */
class ColdStartRecommender {
  constructor(datasetPath) {
    this.users = [];
    this.items = [];
    this.ratings = [];  // Binary ratings: 1 = liked, 0 = unknown
    this.loadDataset(datasetPath);
  }

  /**
   * Loads dataset from file
   * Format: Line 1: numUsers numItems
   *         Line 2: user IDs
   *         Line 3: item IDs
   *         Lines 4+: binary ratings (1 = liked, 0 = unknown)
   */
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

  /**
   * Gets items that a user has liked (rating = 1)
   * @param {number} userIndex - Index of the user
   * @returns {Array<number>} Array of item indices the user liked
   */
  getUserLikedItems(userIndex) {
    const likedItems = [];
    for (let i = 0; i < this.items.length; i++) {
      if (this.ratings[userIndex][i] === 1) {
        likedItems.push(i);
      }
    }
    return likedItems;
  }

  /**
   * Gets users who liked a specific item (rating = 1)
   * @param {number} itemIndex - Index of the item
   * @returns {Array<number>} Array of user indices who liked the item
   */
  getItemLikers(itemIndex) {
    const likers = [];
    for (let i = 0; i < this.users.length; i++) {
      if (this.ratings[i][itemIndex] === 1) {
        likers.push(i);
      }
    }
    return likers;
  }

  /**
   * Finds all paths of length 3 from a source user to target items
   * 
   * Path structure: sourceUser → Item_i → User_j → Item_k
   * 
   * Algorithm:
   * 1. Find all items the source user liked (Item_i)
   * 2. For each Item_i, find all other users who also liked it (User_j)
   * 3. For each User_j, find all items they liked (Item_k)
   * 4. Count how many paths lead to each Item_k (votes)
   * 
   * @param {number} sourceUserIndex - Index of the source user (typically User1)
   * @returns {Object} Map of itemIndex → vote count
   */
  findPathsOfLength3(sourceUserIndex) {
    const votes = {};  // itemIndex → count of paths leading to it
    
    // Step 1: Get items the source user liked
    const sourceUserItems = this.getUserLikedItems(sourceUserIndex);
    
    // Step 2: For each item the source user liked
    for (const intermediateItem of sourceUserItems) {
      // Find all users who also liked this item (excluding source user)
      const usersWhoLikedItem = this.getItemLikers(intermediateItem);
      
      // Step 3: For each of these users
      for (const intermediateUser of usersWhoLikedItem) {
        // Skip if it's the same user (no self-loops)
        if (intermediateUser === sourceUserIndex) continue;
        
        // Find all items this intermediate user liked
        const targetItems = this.getUserLikedItems(intermediateUser);
        
        // Step 4: Count votes for each target item
        for (const targetItem of targetItems) {
          // Don't recommend items the source user already liked
          if (this.ratings[sourceUserIndex][targetItem] === 1) continue;
          
          // Increment vote count for this item
          votes[targetItem] = (votes[targetItem] || 0) + 1;
        }
      }
    }
    
    return votes;
  }

  /**
   * Generates recommendations for a user using graph-based approach
   * 
   * @param {string} userName - Name of the user (e.g., "User1")
   * @returns {Array<Object>} Sorted list of recommendations with votes
   */
  getRecommendations(userName) {
    // Find user index
    const userIndex = this.users.indexOf(userName);
    
    if (userIndex === -1) {
      return [];
    }
    
    // Find all paths of length 3 and count votes
    const votes = this.findPathsOfLength3(userIndex);
    
    // Convert to array and sort by vote count (descending)
    const recommendations = [];
    for (const [itemIndex, voteCount] of Object.entries(votes)) {
      recommendations.push({
        name: this.items[parseInt(itemIndex)],
        votes: voteCount
      });
    }
    
    // Sort by votes (descending), then by name (ascending) for ties
    recommendations.sort((a, b) => {
      if (b.votes !== a.votes) {
        return b.votes - a.votes;
      }
      return a.name.localeCompare(b.name);
    });
    
    return recommendations;
  }
}

module.exports = ColdStartRecommender;
