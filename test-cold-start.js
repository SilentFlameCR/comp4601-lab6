const ColdStartRecommender = require('./cold-start-recommender');
const path = require('path');

console.log('Testing Cold Start Recommender\n');

// Test with each dataset
const datasets = ['test', 'test2', 'test3', 'test4', 'test5'];

datasets.forEach(dataset => {
  console.log(`\n========== ${dataset}.txt ==========`);
  
  try {
    const datasetPath = path.join(__dirname, `${dataset}.txt`);
    const recommender = new ColdStartRecommender(datasetPath);
    
    console.log(`Users: ${recommender.users.length}, Items: ${recommender.items.length}`);
    
    // Get recommendations for User1
    const recommendations = recommender.getRecommendations('User1');
    
    console.log(`\nRecommendations for User1:`);
    if (recommendations.length === 0) {
      console.log('  No recommendations found');
    } else {
      recommendations.forEach((rec, idx) => {
        console.log(`  ${idx + 1}. ${rec.name} (${rec.votes} votes)`);
      });
    }
    
    // Show what User1 already liked
    const user1Index = recommender.users.indexOf('User1');
    const likedItems = recommender.getUserLikedItems(user1Index);
    console.log(`\nUser1 already liked: ${likedItems.map(i => recommender.items[i]).join(', ') || 'nothing'}`);
    
  } catch (error) {
    console.error(`Error testing ${dataset}:`, error.message);
  }
});

console.log('\n========== Testing Complete ==========\n');
