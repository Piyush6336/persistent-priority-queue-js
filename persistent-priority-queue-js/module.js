const fs = require("fs");
const path = require("path");

class PriorityQueue {
  constructor(filePath = path.join(__dirname, "data", "queue.json")) {
    this.filePath = path.resolve(filePath);
    this.minHeap = [];
    this.maxHeap = [];
    this.items = new Map();
    this.minPositions = new Map();
    this.maxPositions = new Map();
    this.nextId = 1;

    this._load();
  }

  insert(value, priority = value) {
    this._validatePriority(priority);

    const id = String(this.nextId++);
    const item = { id, value, priority };

    this.items.set(id, item);
    this._heapPush(this.minHeap, this.minPositions, id, true);
    this._heapPush(this.maxHeap, this.maxPositions, id, false);

    this._persist();
    return { ...item };
  }

  extract_min() {
    if (this.is_empty()) return null;

    const id = this.minHeap[0];
    const item = { ...this.items.get(id) };

    this._removeById(id);
    this._persist();
    return item;
  }

  extract_max() {
    if (this.is_empty()) return null;

    const id = this.maxHeap[0];
    const item = { ...this.items.get(id) };

    this._removeById(id);
    this._persist();
    return item;
  }

  peek(mode = "min") {
    if (this.is_empty()) return null;

    if (mode === "min") {
      return { ...this.items.get(this.minHeap[0]) };
    }

    if (mode === "max") {
      return { ...this.items.get(this.maxHeap[0]) };
    }

    throw new Error('peek mode must be "min" or "max"');
  }

  update(id, newPriority, newValue) {
    id = String(id);

    if (!this.items.has(id)) {
      return false;
    }

    this._validatePriority(newPriority);

    const item = this.items.get(id);
    item.priority = newPriority;

    if (arguments.length >= 3) {
      item.value = newValue;
    }

    this._heapifyAt(
      this.minHeap,
      this.minPositions,
      id,
      true
    );
    this._heapifyAt(
      this.maxHeap,
      this.maxPositions,
      id,
      false
    );

    this._persist();
    return { ...item };
  }

  delete(id) {
    id = String(id);

    if (!this.items.has(id)) {
      return false;
    }

    this._removeById(id);
    this._persist();
    return true;
  }

  is_empty() {
    return this.items.size === 0;
  }

  size() {
    return this.items.size;
  }

  toArray() {
    return Array.from(this.items.values()).map(item => ({ ...item }));
  }

  _load() {
    if (!fs.existsSync(this.filePath)) {
      return;
    }

    const raw = fs.readFileSync(this.filePath, "utf8").trim();
    if (!raw) return;

    const data = JSON.parse(raw);

    if (
      !Array.isArray(data.items) ||
      !Number.isInteger(data.nextId) ||
      data.nextId < 1
    ) {
      throw new Error("Invalid priority queue data file.");
    }

    this.nextId = data.nextId;

    for (const item of data.items) {
      if (
        !item ||
        typeof item.id !== "string" ||
        !Object.prototype.hasOwnProperty.call(item, "value")
      ) {
        throw new Error("Invalid item in priority queue data file.");
      }

      this._validatePriority(item.priority);
      this.items.set(item.id, {
        id: item.id,
        value: item.value,
        priority: item.priority
      });
    }

    this.minHeap = [];
    this.maxHeap = [];
    this.minPositions = new Map();
    this.maxPositions = new Map();

    for (const id of this.items.keys()) {
      this._heapPush(this.minHeap, this.minPositions, id, true, false);
      this._heapPush(this.maxHeap, this.maxPositions, id, false, false);
    }
  }

  _persist() {
    const directory = path.dirname(this.filePath);
    fs.mkdirSync(directory, { recursive: true });

    const data = {
      nextId: this.nextId,
      items: Array.from(this.items.values())
    };

    const tempPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tempPath, this.filePath);
  }

  _heapPush(heap, positions, id, isMin, persist = true) {
    positions.set(id, heap.length);
    heap.push(id);
    this._bubbleUp(heap, positions, heap.length - 1, isMin);

    void persist;
  }

  _bubbleUp(heap, positions, index, isMin) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);

      if (!this._comesBefore(heap[index], heap[parent], isMin)) {
        break;
      }

      this._swap(heap, positions, index, parent);
      index = parent;
    }
  }

  _bubbleDown(heap, positions, index, isMin) {
    while (true) {
      const left = index * 2 + 1;
      const right = index * 2 + 2;
      let best = index;

      if (
        left < heap.length &&
        this._comesBefore(heap[left], heap[best], isMin)
      ) {
        best = left;
      }

      if (
        right < heap.length &&
        this._comesBefore(heap[right], heap[best], isMin)
      ) {
        best = right;
      }

      if (best === index) {
        break;
      }

      this._swap(heap, positions, index, best);
      index = best;
    }
  }

  _comesBefore(idA, idB, isMin) {
    const a = this.items.get(idA);
    const b = this.items.get(idB);

    if (a.priority !== b.priority) {
      return isMin
        ? a.priority < b.priority
        : a.priority > b.priority;
    }

    return Number(a.id) < Number(b.id);
  }

  _swap(heap, positions, i, j) {
    [heap[i], heap[j]] = [heap[j], heap[i]];
    positions.set(heap[i], i);
    positions.set(heap[j], j);
  }

  _heapifyAt(heap, positions, id, isMin) {
    const index = positions.get(id);

    if (index === undefined) {
      throw new Error(`Heap index missing for item ${id}`);
    }

    const parent = Math.floor((index - 1) / 2);

    if (
      index > 0 &&
      this._comesBefore(heap[index], heap[parent], isMin)
    ) {
      this._bubbleUp(heap, positions, index, isMin);
    } else {
      this._bubbleDown(heap, positions, index, isMin);
    }
  }

  _removeFromHeap(heap, positions, id, isMin) {
    const index = positions.get(id);

    if (index === undefined) {
      throw new Error(`Item ${id} is missing from heap.`);
    }

    const lastIndex = heap.length - 1;
    positions.delete(id);

    if (index === lastIndex) {
      heap.pop();
      return;
    }

    const replacement = heap[lastIndex];
    heap[index] = replacement;
    heap.pop();
    positions.set(replacement, index);

    this._heapifyAt(heap, positions, replacement, isMin);
  }

  _removeById(id) {
    this._removeFromHeap(
      this.minHeap,
      this.minPositions,
      id,
      true
    );

    this._removeFromHeap(
      this.maxHeap,
      this.maxPositions,
      id,
      false
    );

    this.items.delete(id);
  }

  _validatePriority(priority) {
    if (typeof priority !== "number" || !Number.isFinite(priority)) {
      throw new TypeError("Priority must be a finite number.");
    }
  }
}

module.exports = PriorityQueue;
