const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const PriorityQueue = require("./module");

const testDir = fs.mkdtempSync(
  path.join(os.tmpdir(), "persistent-priority-queue-")
);
const filePath = path.join(testDir, "queue.json");

try {
  // 1. Empty queue
  let pq = new PriorityQueue(filePath);
  assert.strictEqual(pq.is_empty(), true);
  assert.strictEqual(pq.peek(), null);

  // 2. Insert
  const low = pq.insert("low priority task", 10);
  const high = pq.insert("high priority task", 1);
  const medium = pq.insert("medium priority task", 5);

  assert.strictEqual(pq.size(), 3);
  assert.strictEqual(pq.peek("min").value, "high priority task");
  assert.strictEqual(pq.peek("max").value, "low priority task");

  // 3. Persistence: create a NEW instance using the same file.
  pq = new PriorityQueue(filePath);
  assert.strictEqual(pq.size(), 3);
  assert.strictEqual(pq.peek("min").id, high.id);

  // 4. Update
  pq.update(low.id, 0);
  assert.strictEqual(pq.peek("min").id, low.id);

  // 5. Delete
  assert.strictEqual(pq.delete(medium.id), true);
  assert.strictEqual(pq.size(), 2);
  assert.strictEqual(pq.delete("does-not-exist"), false);

  // 6. Extract min
  const minItem = pq.extract_min();
  assert.strictEqual(minItem.id, low.id);

  // 7. Extract max
  const maxItem = pq.extract_max();
  assert.strictEqual(maxItem.id, high.id);

  // 8. Queue is empty
  assert.strictEqual(pq.is_empty(), true);
  assert.strictEqual(pq.extract_min(), null);
  assert.strictEqual(pq.extract_max(), null);

  console.log("All tests passed.");
  console.log(`Persistent data file used: ${filePath}`);
} finally {
  fs.rmSync(testDir, { recursive: true, force: true });
}
