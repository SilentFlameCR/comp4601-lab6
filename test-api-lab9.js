const http = require('http');

/**
 * Makes an HTTP GET request
 * @param {string} url - The URL to request
 * @returns {Promise<Object>} The parsed JSON response
 */
function makeRequest(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (error) {
          reject(new Error(`Failed to parse JSON: ${data}`));
        }
      });
    }).on('error', (error) => {
      reject(error);
    });
  });
}

async function testAPI() {
  console.log('Testing Lab #9 API Endpoints\n');
  
  const datasets = ['test', 'test2', 'test3', 'test4', 'test5'];
  
  for (const dataset of datasets) {
    console.log(`\n========== Testing ${dataset} ==========`);
    
    try {
      const url = `http://localhost:3000/recommendations/${dataset}?type=cold`;
      console.log(`GET ${url}`);
      
      const response = await makeRequest(url);
      
      if (response.result) {
        console.log(`✓ Success - ${response.result.length} recommendations`);
        
        // Show top 5 recommendations
        const top5 = response.result.slice(0, 5);
        top5.forEach((rec, idx) => {
          console.log(`  ${idx + 1}. ${rec.name} - ${rec.votes} votes`);
        });
        
        // Verify sorting (descending by votes)
        let sorted = true;
        for (let i = 1; i < response.result.length; i++) {
          if (response.result[i].votes > response.result[i - 1].votes) {
            sorted = false;
            break;
          }
        }
        
        if (sorted) {
          console.log(`✓ Results properly sorted by votes (descending)`);
        } else {
          console.log(`✗ Results NOT properly sorted!`);
        }
      } else {
        console.log(`✗ Invalid response format`);
      }
      
    } catch (error) {
      console.log(`✗ Error: ${error.message}`);
    }
  }
  
  // Test invalid type parameter
  console.log(`\n========== Testing Invalid Type ==========`);
  try {
    const url = `http://localhost:3000/recommendations/test?type=user`;
    console.log(`GET ${url}`);
    const response = await makeRequest(url);
    
    if (response.error) {
      console.log(`✓ Correctly rejected invalid type: ${response.error}`);
    } else {
      console.log(`✗ Should have rejected invalid type`);
    }
  } catch (error) {
    console.log(`✗ Error: ${error.message}`);
  }
  
  // Test non-existent dataset
  console.log(`\n========== Testing Non-Existent Dataset ==========`);
  try {
    const url = `http://localhost:3000/recommendations/nonexistent?type=cold`;
    console.log(`GET ${url}`);
    const response = await makeRequest(url);
    
    if (response.error) {
      console.log(`✓ Correctly handled missing dataset: ${response.error}`);
    } else {
      console.log(`✗ Should have returned error for missing dataset`);
    }
  } catch (error) {
    console.log(`✗ Error: ${error.message}`);
  }
  
  console.log('\n========== All Tests Complete ==========\n');
}

testAPI().catch(console.error);
