# Persistent Priority Queue — JavaScript

A persistent priority queue implemented in JavaScript using **indexed binary heaps** and **file-based JSON persistence**.

## Why this design?

A normal binary heap efficiently supports `insert`, `peek`, and `extract_min`. However, this assignment also requires:

- `extract_min`
- `extract_max`
- `update`
- `delete`

To support both minimum and maximum extraction efficiently, this implementation maintains **two heaps** over the same set of records:

1. A **min-heap** for the smallest priority.
2. A **max-heap** for the largest priority.

Each item has a unique ID. Position maps let the implementation find an item in either heap in O(1), after which heap repair takes O(log n).

The actual records are persisted to a JSON file. When a new `PriorityQueue` instance starts, it loads the records and rebuilds both heaps.

## Project structure

```text
persistent-priority-queue-js/
module.js
test.js
package.json
README.md
```

The required main implementation is `module.js`.

## Requirements

- Node.js 18+ recommended.
- No external npm dependencies are required.

## Run tests

```bash
npm test
```

or:

```bash
node test.js
```

## Usage

```js
const PriorityQueue = require("./module");

const pq = new PriorityQueue("./data/queue.json");

const task1 = pq.insert("Send report", 3);
const task2 = pq.insert("Fix production issue", 1);
const task3 = pq.insert("Reply to email", 5);

console.log(pq.peek());
// { id: "...", value: "Fix production issue", priority: 1 }

console.log(pq.peek("max"));
// { id: "...", value: "Reply to email", priority: 5 }

console.log(pq.extract_min());
// Removes and returns the smallest-priority item.

console.log(pq.extract_max());
// Removes and returns the largest-priority item.

pq.update(task1.id, 0);
// Changes task1's priority to 0.

pq.delete(task3.id);
// Removes task3.

console.log(pq.is_empty());
```

## API

### `insert(value, priority)`

Adds an item and returns:

```js
{
  id: "1",
  value: "Send report",
  priority: 3
}
```

`priority` must be a finite JavaScript number.

### `extract_min()`

Removes and returns the item with the smallest priority.

Returns `null` when the queue is empty.

### `extract_max()`

Removes and returns the item with the largest priority.

Returns `null` when the queue is empty.

### `peek(mode = "min")`

Returns the item without removing it.

- `peek()` → minimum
- `peek("min")` → minimum
- `peek("max")` → maximum

### `update(id, newPriority, newValue?)`

Changes the priority of an existing item. Optionally changes its value too.

Returns the updated item, or `false` if the ID does not exist.

### `delete(id)`

Removes an item by ID.

Returns `true` if deleted, otherwise `false`.

### `is_empty()`

Returns `true` when the queue contains no items.

### `size()`

Additional helper that returns the number of items.

## Complexity

| Operation | Complexity |
|---|---:|
| `insert` | O(log n) |
| `extract_min` | O(log n) |
| `extract_max` | O(log n) |
| `peek` | O(1) |
| `update` | O(log n) |
| `delete` | O(log n) |
| `is_empty` | O(1) |

Persistence adds disk I/O to mutating operations.

## Persistence approach

After every mutating operation, the queue writes its records to the JSON file.

The write uses:

1. Write complete state to `<file>.tmp`.
2. Rename the temporary file to the actual file.

This avoids leaving a partially-written main file if the process fails during the write.

On startup, only the records are loaded from disk; the min-heap and max-heap are rebuilt in memory.

## Real-world use cases

Priority queues are useful whenever work must be processed according to priority rather than arrival order.

Examples:

- **Operating systems:** scheduling processes/tasks.
- **Network routers:** prioritizing packets such as latency-sensitive traffic.
- **Job queues:** processing urgent background jobs before normal jobs.
- **Hospital systems:** triaging patients according to urgency.
- **Pathfinding:** algorithms such as Dijkstra's and A* select the next lowest-cost node.
- **Cloud systems:** scheduling workloads based on priority, deadlines, or resource requirements.
- **Customer support:** handling critical incidents before low-severity requests.

## Interview discussion points

### Why a binary heap?

A binary heap gives O(log n) insertion and extraction while using an array, so it is memory-efficient and cache-friendly.

### Why two heaps?

A single min-heap makes `extract_min` efficient but `extract_max` would require scanning all elements.

A single max-heap has the opposite problem.

Maintaining both heaps gives O(log n) for both operations.

### Why position maps?

`update(id)` and `delete(id)` need to locate an arbitrary item.

Without an index map, we would need to scan a heap, making lookup O(n).

The maps:

```text
item ID -> position in minHeap
item ID -> position in maxHeap
```

make the lookup O(1), followed by O(log n) heap repair.

### Why file-based persistence instead of PostgreSQL?

The assignment allows either file storage or PostgreSQL. File storage keeps the submission dependency-free and easy to run for an interviewer.

For a production distributed application, PostgreSQL would generally be preferable when durability, concurrency, transactions, querying, backups, and multiple application instances are required.

## Important API assumption

The assignment does not prescribe method signatures. This implementation uses:

```text
insert(value, priority)
extract_min()
extract_max()
peek(mode)
update(id, newPriority, newValue?)
delete(id)
is_empty()
```

This API is documented here so the interviewer can reproduce the behavior consistently.
