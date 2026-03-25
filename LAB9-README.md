# Lab 9 - Graph-Based Cold Start Recommendations

## Overview
This lab implements a graph-based recommendation approach to solve the cold start problem. The algorithm finds paths of length 3 through a bipartite user-item graph to generate recommendations.

## Implementation

### Graph-Based Approach
The cold start problem occurs when a user has few or no ratings, making traditional collaborative filtering ineffective. The graph-based approach solves this by finding indirect connections through the user-item graph.

**Path Structure (Length 3):**
```
User1 → Item_i → User_j → Item_k
```

Where:
- User1 likes Item_i
- User_j also likes Item_i
- User_j likes Item_k
- Item_k is recommended to User1

Each path represents an "activation" or "vote" for the target item. Items are ranked by the total number of paths (votes) leading to them.

### Algorithm Steps

1. **Find Source User's Liked Items**
   - Identify all items that User1 has rated as 1 (liked)

2. **Find Intermediate Users**
   - For each item User1 liked, find all other users who also liked it
   - These users share similar tastes with User1

3. **Find Target Items**
   - For each intermediate user, find all items they liked
   - Exclude items User1 already liked
   - Count how many paths lead to each item

4. **Rank and Return**
   - Sort items by vote count (descending)
   - Return sorted list of recommendations

### Data Format

The dataset format has changed from previous labs:
- **Binary Ratings**: 1 = liked, 0 = unknown (no negative ratings)
- **Format**:
  ```
  Line 1: numUsers numItems
  Line 2: user IDs (space-separated)
  Line 3: item IDs (space-separated)
  Lines 4+: binary ratings (1 or 0)
  ```

## API Endpoint

### GET /recommendations/:datasetName

**Query Parameters:**
- `type` - Must be `"cold"` for this lab

**Response Format:**
```json
{
  "result": [
    {"name": "Item3", "votes": 5},
    {"name": "Item7", "votes": 3},
    {"name": "Item1", "votes": 2}
  ]
}
```

**Example Request:**
```bash
curl "http://localhost:3000/recommendations/test?type=cold"
```

## Usage

### Start Server
```bash
node server2.js
```

The server runs on port 3000 and automatically loads all test datasets (test, test2, test3, test4, test5).

### Test Recommendations
```bash
node test-cold-start.js
```

### Test API Endpoints
```bash
node test-api-lab9.js
```

## Results

### test.txt (3 users, 4 items)
```
User1 Recommendations:
  1. Item3 (2 votes)
```

### test2.txt (3 users, 4 items)
```
User1 Recommendations:
  1. Item3 (3 votes)
  2. Item1 (1 votes)
```

### test3.txt (10 users, 10 items)
```
User1 Recommendations:
  1. Item2 (2 votes)
  2. Item6 (2 votes)
  3. Item8 (2 votes)

User1 already liked: Item0, Item5
```

### test4.txt (15 users, 10 items)
```
User1 Recommendations:
  1. Item1 (4 votes)
  2. Item5 (3 votes)
  3. Item9 (3 votes)
  4. Item6 (2 votes)
  5. Item8 (2 votes)
  6. Item3 (1 votes)
  7. Item7 (1 votes)

User1 already liked: Item2, Item4
```

### test5.txt (20 users, 50 items)
```
User1 Recommendations (top 5):
  1. Item46 (5 votes)
  2. Item13 (4 votes)
  3. Item45 (4 votes)
  4. Item47 (4 votes)
  5. Item12 (3 votes)

User1 already liked: Item0, Item1, Item10, Item21, Item27, Item36
```

## Implementation Details

### Path Finding Algorithm

The algorithm efficiently finds all paths of length 3:

```javascript
// Step 1: Get items User1 liked
const user1Items = getUserLikedItems(user1Index);

// Step 2: For each item User1 liked
for (const item of user1Items) {
  // Find users who also liked this item
  const similarUsers = getItemLikers(item);
  
  // Step 3: For each similar user
  for (const user of similarUsers) {
    if (user === user1Index) continue; // Skip self
    
    // Find items this user liked
    const targetItems = getUserLikedItems(user);
    
    // Step 4: Count votes for each target item
    for (const targetItem of targetItems) {
      if (user1AlreadyLiked(targetItem)) continue;
      votes[targetItem]++;
    }
  }
}
```

### Complexity Analysis

- **Time Complexity**: O(U × I × U × I) worst case
  - U = number of users
  - I = number of items
  - In practice, much faster due to sparse ratings

- **Space Complexity**: O(U × I) for ratings matrix

### Why This Works for Cold Start

1. **No Historical Data Required**: Only needs User1's current likes
2. **Leverages Similar Users**: Finds users with overlapping tastes
3. **Transitive Recommendations**: Discovers items through intermediate connections
4. **Vote Aggregation**: Multiple paths increase confidence in recommendations

## Files

- `server2.js` - Express server with cold start endpoint
- `cold-start-recommender.js` - Graph-based recommendation algorithm
- `test-cold-start.js` - Command-line testing script
- `test-api-lab9.js` - API endpoint testing script
- `test.txt`, `test2.txt`, `test3.txt`, `test4.txt`, `test5.txt` - Test datasets
- `LAB9-README.md` - This documentation

## Lab Requirements Checklist

✓ Implements graph-based recommendation approach
✓ Finds paths of length 3 only
✓ Supports GET /recommendations/:datasetName endpoint
✓ Accepts type="cold" query parameter
✓ Returns sorted list of recommendations (highest to lowest votes)
✓ Response format: `{"result": [{"name": "...", "votes": N}, ...]}`
✓ Works with all provided test datasets
✓ Handles binary ratings (1 = liked, 0 = unknown)
✓ Excludes items User1 already liked from recommendations
✓ Properly counts activation paths (votes)

## Differences from Previous Labs

| Aspect | Previous Labs | Lab #9 |
|--------|---------------|--------|
| Rating Scale | 1-5 or -1 for missing | 1 (liked) or 0 (unknown) |
| Algorithm | Collaborative filtering (user/item-based) | Graph-based path finding |
| Similarity | Pearson/Adjusted Cosine | Path counting |
| Cold Start | Poor performance | Designed for this problem |
| Server File | server.js | server2.js |
| Type Parameter | "user" or "item" | "cold" |

## Advantages of Graph-Based Approach

1. **Cold Start Resilience**: Works even with minimal user history
2. **Explainable**: Each recommendation has clear path-based reasoning
3. **Serendipity**: Can discover unexpected items through indirect connections
4. **No Training Required**: No similarity matrix computation needed
5. **Scalable**: Can be optimized with graph databases

## Deployment

For systemd deployment, update your service file to use `server2.js`:

```ini
[Service]
ExecStart=/usr/bin/node /path/to/server2.js
```

This allows running Lab #9 independently from previous lab implementations.
