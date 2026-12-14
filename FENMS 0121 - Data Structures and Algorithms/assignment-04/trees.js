/* Assignment 4 trainer: the Lab 09 binary heap and the Lab 10 binary search tree written as
   simulators. For a question q they give the tree the canvas should show at the start
   (initial) and at the end (expected). A tree is {k, v, l, r} nodes (v only when the
   question has a value field); null is an empty tree.
   .build/check_trees.mjs compares these against the lab C++ code. */
(function (root) {
"use strict";

/* ---------- Lab 09: binary heap (1-indexed pq array) ---------- */
// variant: swim "lab" | "if" (student: one swap only); sink "lab" | "left" (student: always the left child)
function Heap(isMax, variant) {
  this.pq = [null]; this.n = 0; this.isMax = isMax !== false; this.size = 2;
  this.swimV = (variant && variant.swim) || "lab"; this.sinkV = (variant && variant.sink) || "lab";
  this.moved = false;
}
Heap.prototype.less = function (a, b) { return this.isMax ? this.pq[a] < this.pq[b] : this.pq[a] > this.pq[b]; };
Heap.prototype.swap = function (a, b) { const t = this.pq[a]; this.pq[a] = this.pq[b]; this.pq[b] = t; };
Heap.prototype.swim = function (k) {
  if (this.swimV === "if") { if (k > 1 && this.less(Math.floor(k / 2), k)) { this.swap(k, Math.floor(k / 2)); k = Math.floor(k / 2); } return; }
  while (k > 1 && this.less(Math.floor(k / 2), k)) { this.swap(k, Math.floor(k / 2)); k = Math.floor(k / 2); }
};
Heap.prototype.sink = function (k) {
  while (2 * k <= this.n) {
    let j = 2 * k;
    if (this.sinkV === "lab" && j < this.n && this.less(j, j + 1)) ++j;
    if (!this.less(k, j)) break;
    this.swap(k, j); k = j;
  }
};
Heap.prototype.insert = function (x) {
  if (this.moved) throw new Error("insert into a moved-from heap");
  if (this.size === this.n + 1) this.size *= 2;
  this.pq[++this.n] = x; this.swim(this.n);
};
Heap.prototype.poll = function () {
  if (this.n < 1) throw new Error("poll on an empty heap");
  const max = this.pq[1];
  this.swap(1, this.n--);
  this.pq.length = this.n + 1;
  if (this.n > 0 && this.n === Math.floor(this.size / 4)) this.size = Math.floor(this.size / 2);
  this.sink(1);
  return max;
};
Heap.prototype.array = function () { return this.pq.slice(1, this.n + 1); };
function heapFrom(list, isMax, variant) { const h = new Heap(isMax, variant); list.forEach((x) => h.insert(x)); return h; }

/* runs heap ops (see opsCode for their C++); returns {name: Heap} */
function runHeapOps(ops, variant) {
  const H = {};
  for (const o of ops) {
    const [op, a, b, c, d] = o;
    if (op === "new") H[a] = heapFrom(c || [], b, variant);
    else if (op === "ins") H[a].insert(b);
    else if (op === "poll") H[a].poll();
    else if (op === "inspoll") { const x = H[b].poll(); H[a].insert(c === "-" ? x - d : c === "+" ? x + d : Math.trunc(x / d)); }
    else if (op === "inspoll0") H[a].insert(H[b].poll());
    else if (op === "copy") { const h = new Heap(true, variant); h.pq = H[b].pq.slice(); h.n = H[b].n; h.size = H[b].size; H[a] = h; } // copy ctor: is_max_heap keeps its default (true)
    else if (op === "assign") { if (a !== b) { H[a].pq = H[b].pq.slice(); H[a].n = H[b].n; H[a].size = H[b].size; } } // keeps its own is_max_heap
    else if (op === "move") { const h = new Heap(true, variant); const s = H[b]; h.pq = s.pq; h.n = s.n; h.size = s.size; s.pq = [null]; s.n = 0; s.size = 2; s.moved = true; H[a] = h; }
    else if (op === "massign") { if (a !== b) { const s = H[b], t = H[a]; t.pq = s.pq; t.n = s.n; t.size = s.size; t.moved = false; s.pq = [null]; s.n = 0; s.size = 2; s.moved = true; } }
    else throw new Error("unknown heap op " + op);
  }
  return H;
}
function heapTree(arr) {
  const node = (i) => i > arr.length ? null : { k: arr[i - 1], l: node(2 * i), r: node(2 * i + 1) };
  return node(1);
}

/* ---------- Lab 10: binary search tree ---------- */
// variant.put: "lab" | "early" (student: size updated before the recursive call)
// variant.delmin: "lab" | "drop" (student: the minimum is removed together with its right subtree)
function Bst(variant) { this.root = null; this.putV = (variant && variant.put) || "lab"; this.delminV = (variant && variant.delmin) || "lab"; }
const sz = (x) => x ? x.size : 0;
Bst.prototype.put = function (key, value) {
  const early = this.putV === "early";
  const rec = (x) => {
    if (!x) return { key, value, size: 1, left: null, right: null };
    if (early) x.size = 1 + sz(x.left) + sz(x.right);
    if (key < x.key) x.left = rec(x.left);
    else if (key > x.key) x.right = rec(x.right);
    else x.value = value;
    if (!early) x.size = 1 + sz(x.left) + sz(x.right);
    return x;
  };
  this.root = rec(this.root);
};
Bst.prototype.get = function (key) {
  let x = this.root;
  while (x) { if (key < x.key) x = x.left; else if (key > x.key) x = x.right; else return x.value; }
  return 0; // Value{} for int
};
Bst.prototype.rank = function (key) {
  const rec = (x) => !x ? 0 : key < x.key ? rec(x.left) : key > x.key ? 1 + sz(x.left) + rec(x.right) : sz(x.left);
  return rec(this.root);
};
/* ---------- Lab 11: deletion ---------- */
const fix = (x) => { x.size = 1 + sz(x.left) + sz(x.right); return x; };
Bst.prototype.delMinRec = function (x) {
  if (!x.left) return this.delminV === "drop" ? null : x.right;
  x.left = this.delMinRec(x.left);
  return fix(x);
};
Bst.prototype.deleteMin = function () { if (!this.root) throw new Error("delete_min on an empty tree"); this.root = this.delMinRec(this.root); };
Bst.prototype.deleteMax = function () {
  if (!this.root) throw new Error("delete_max on an empty tree");
  const rec = (x) => { if (!x.right) return x.left; x.right = rec(x.right); return fix(x); };
  this.root = rec(this.root);
};
Bst.prototype.deleteAny = function (key) {
  const rec = (x) => {
    if (!x) return null;
    if (key < x.key) x.left = rec(x.left);
    else if (key > x.key) x.right = rec(x.right);
    else {
      if (!x.left) return x.right;
      if (!x.right) return x.left;
      let t = x.right; while (t.left) t = t.left;     // find_min(x->right)
      x.key = t.key; x.value = t.value;
      x.right = this.delMinRec(x.right);
    }
    return fix(x);
  };
  this.root = rec(this.root);
};
Bst.prototype.findMax = function () { let x = this.root; while (x.right) x = x.right; return x.key; };
Bst.prototype.height = function () { const h = (x) => x ? 1 + Math.max(h(x.left), h(x.right)) : -1; return h(this.root); };
// field: "none" | "value" | "size"
function bstTree(x, field) {
  if (!x) return null;
  const t = { k: x.key, l: bstTree(x.left, field), r: bstTree(x.right, field) };
  if (field === "value") t.v = x.value;
  else if (field === "size") t.v = x.size;
  return t;
}
/* q.init: keys put first (value 0); q.ops: ["put", k, v] | ["acc", k, v] (put(k, get(k) + v)) |
   ["delmin"] | ["delmax"] | ["del", k] | ["trim", n] (while size > n: delete_min, delete_any(find_max)) */
function runBst(q, variant) {
  const b = new Bst(variant);
  (q.init || []).forEach((k) => b.put(k, 0));
  const before = bstTree(b.root, q.field);
  (q.ops || []).forEach(([op, k, v]) => {
    if (op === "put") b.put(k, v);
    else if (op === "acc") b.put(k, b.get(k) + v);
    else if (op === "delmin") b.deleteMin();
    else if (op === "delmax") b.deleteMax();
    else if (op === "del") b.deleteAny(k);
    else if (op === "trim") { while (sz(b.root) > k) { b.deleteMin(); b.deleteAny(b.findMax()); } }
    else throw new Error("bad op");
  });
  return { before, after: bstTree(b.root, q.field), bst: b };
}
const LAB10_FIGURE = [56, 30, 70, 22, 40, 60, 95, 11, 65, 3, 16, 63, 67];

/* ---------- C++ shown in the questions (the lab code) ---------- */
const CODE = {
  less: `template<typename Data>
bool BinaryHeap<Data>::less(int a, int b) {
    return is_max_heap ? pq[a] < pq[b] : pq[a] > pq[b];
}`,
  insert: `template<typename Data>
void BinaryHeap<Data>::insert(const Data &data) {
    if (pq_size == length + 1) {
        resize(2 * pq_size);
    }
    pq[++length] = data;
    swim(length);
}`,
  swim: `template<typename Data>
void BinaryHeap<Data>::swim(int k) {
    while (k > 1 && less(k / 2, k)) {
        swap(k, k / 2);
        k = k / 2;
    }
}`,
  swim_if: `template<typename Data>
void BinaryHeap<Data>::swim(int k) {
    if (k > 1 && less(k / 2, k)) {
        swap(k, k / 2);
        k = k / 2;
    }
}`,
  poll: `template<typename Data>
Data BinaryHeap<Data>::poll() {
    Data max = pq[1];
    swap(1, length--);

    if (length > 0 && length == pq_size / 4) {
        resize(pq_size / 2);
    }

    sink(1);
    return max;
}`,
  sink: `template<typename Data>
void BinaryHeap<Data>::sink(int k) {
    while (2 * k <= length) {
        int j = 2 * k;
        if (j < length && less(j, j + 1)) {
            ++j;
        }

        if (!less(k, j)) {
            break;
        }

        swap(k, j);
        k = j;
    }
}`,
  sink_left: `template<typename Data>
void BinaryHeap<Data>::sink(int k) {
    while (2 * k <= length) {
        int j = 2 * k;
        if (!less(k, j)) {
            break;
        }
        swap(k, j);
        k = j;
    }
}`,
  ctor_list: `template<typename Data>
BinaryHeap<Data>::BinaryHeap(std::initializer_list<Data> list, bool is_max) {
    pq = new Data[pq_size]{};
    is_max_heap = is_max;
    for (auto it = list.begin(); it != list.end(); it++) {
        insert(*it);
    }
}`,
  copy_ctor: `template<typename Data>
BinaryHeap<Data>::BinaryHeap(const BinaryHeap &src) {
    length = src.length;
    pq_size = src.pq_size;
    pq = new Data[pq_size]{};

    for (int i = 1; i <= length; i++) {
        pq[i] = src.pq[i];
    }
}`,
  copy_assign: `template<typename Data>
BinaryHeap<Data> &BinaryHeap<Data>::operator=(const BinaryHeap &src) {
    if (this != &src) {
        delete[] pq;

        length = src.length;
        pq_size = src.pq_size;
        pq = new Data[pq_size]{};
        for (int i = 1; i <= length; i++) {
            pq[i] = src.pq[i];
        }
    }
    return *this;
}`,
  move_ctor: `template<typename Data>
BinaryHeap<Data>::BinaryHeap(BinaryHeap &&src) noexcept {
    pq = src.pq;
    length = src.length;
    pq_size = src.pq_size;
    src.pq = nullptr;
    src.length = 0;
    src.pq_size = 2;
}`,
  move_assign: `template<typename Data>
BinaryHeap<Data> &BinaryHeap<Data>::operator=(BinaryHeap &&src) noexcept {
    if (this != &src) {
        delete[] pq;

        pq = src.pq;
        length = src.length;
        pq_size = src.pq_size;

        src.pq = nullptr;
        src.length = 0;
        src.pq_size = 2;
    }
    return *this;
}`,
  put: `template<typename Key, typename Value>
void BinarySearchTree<Key, Value>::put(Key key, Value value) {
    root = put(root, key, value);
}

template<typename Key, typename Value>
Node<Key, Value> *BinarySearchTree<Key, Value>::put(Node<Key, Value> *x, Key key, Value value) {
    if (x == nullptr) {
        return new Node<Key, Value>(key, value);
    }

    if (key < x->key) {
        x->left = put(x->left, key, value);
    } else if (key > x->key) {
        x->right = put(x->right, key, value);
    } else {
        x->value = value;
    }

    x->size = 1 + size(x->left) + size(x->right);
    return x;
}`,
  put_early: `template<typename Key, typename Value>
Node<Key, Value> *BinarySearchTree<Key, Value>::put(Node<Key, Value> *x, Key key, Value value) {
    if (x == nullptr) {
        return new Node<Key, Value>(key, value);
    }

    x->size = 1 + size(x->left) + size(x->right);

    if (key < x->key) {
        x->left = put(x->left, key, value);
    } else if (key > x->key) {
        x->right = put(x->right, key, value);
    } else {
        x->value = value;
    }

    return x;
}`,
  delete_min: `template<typename Key, typename Value>
void BinarySearchTree<Key, Value>::delete_min() {
    root = delete_min(root);
}

template<typename Key, typename Value>
Node<Key, Value> *BinarySearchTree<Key, Value>::delete_min(Node<Key, Value> *x) {
    if (x->left == nullptr) {
        Node<Key, Value>* t = x->right;
        delete x;
        return t;
    }

    x->left = delete_min(x->left);
    x->size = 1 + size(x->left) + size(x->right);

    return x;
}`,
  delete_min_drop: `template<typename Key, typename Value>
Node<Key, Value> *BinarySearchTree<Key, Value>::delete_min(Node<Key, Value> *x) {
    if (x->left == nullptr) {
        delete x;
        return nullptr;
    }

    x->left = delete_min(x->left);
    x->size = 1 + size(x->left) + size(x->right);

    return x;
}`,
  delete_max: `template<typename Key, typename Value>
void BinarySearchTree<Key, Value>::delete_max() {
    root = delete_max(root);
}

template<typename Key, typename Value>
Node<Key, Value> *BinarySearchTree<Key, Value>::delete_max(Node<Key, Value> *x) {
    if (x->right == nullptr) {
        Node<Key, Value>* t = x->left;
        delete x;
        return t;
    }

    x->right = delete_max(x->right);
    x->size = 1 + size(x->left) + size(x->right);

    return x;
}`,
  delete_any: `template<typename Key, typename Value>
void BinarySearchTree<Key, Value>::delete_any(Key key) {
    root = delete_any(root, key);
}

template<typename Key, typename Value>
Node<Key, Value> *BinarySearchTree<Key, Value>::delete_any(Node<Key, Value> *x, Key key) {
    if (x == nullptr) {
        return nullptr;
    }

    if (key < x->key) {
        x->left = delete_any(x->left, key);
    } else if (key > x->key) {
        x->right = delete_any(x->right, key);
    } else {
        if (x->left == nullptr) {
            Node<Key, Value>* t = x->right;
            delete x;
            return t;
        }
        if (x->right == nullptr) {
            Node<Key, Value>* t = x->left;
            delete x;
            return t;
        }

        Node<Key, Value>* t = find_min(x->right);
        x->key = t->key;
        x->value = t->value;
        x->right = delete_min(x->right);
    }
    x->size = 1 + size(x->left) + size(x->right);
    return x;
}`,
  find_min_priv: `template<typename Key, typename Value>
Node<Key, Value> *BinarySearchTree<Key, Value>::find_min(Node<Key, Value> *x) {
    if (x->left == nullptr) {
        return x;
    }
    return find_min(x->left);
}`,
  find_max: `template<typename Key, typename Value>
Key BinarySearchTree<Key, Value>::find_max() {
    return find_max(root)->key;
}

template<typename Key, typename Value>
Node<Key, Value> *BinarySearchTree<Key, Value>::find_max(Node<Key, Value> *x) {
    if (x->right == nullptr) {
        return x;
    }
    return find_max(x->right);
}`,
  get: `template<typename Key, typename Value>
Value BinarySearchTree<Key, Value>::get(Key key) {
    Node<Key, Value>* x = root;

    while (x != nullptr) {
        if (key < x->key) {
            x = x->left;
        } else if (key > x->key) {
            x = x->right;
        } else {
            return x->value;
        }
    }
    return Value{};
}`,
  size: `template<typename Key, typename Value>
int BinarySearchTree<Key, Value>::size() const {
    return size(root);
}

template<typename Key, typename Value>
int BinarySearchTree<Key, Value>::size(Node<Key, Value> *x) const {
    if (x == nullptr) {
        return 0;
    }
    return x->size;
}`,
};

/* ---------- text helpers ---------- */
const list = (a) => a.join(", ");
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const HEAP_INTRO = "Consider the template <code>BinaryHeap&lt;Data&gt;</code> class from Lab 09. The heap is stored in the 1-indexed array <code>pq</code> (<code>pq[0]</code> is not used) and <code>length</code> is the number of elements. <code>is_max_heap</code> is <code>true</code> for a max-heap and <code>false</code> for a min-heap.";
const BST_INTRO = "Consider the template <code>BinarySearchTree&lt;Key, Value&gt;</code> class from Lab 10. Every <code>Node</code> stores a <code>key</code>, a <code>value</code>, the <code>size</code> of its subtree and the <code>left</code> and <code>right</code> links, and the tree keeps a pointer to its <code>root</code>.";
const DRAW = "one key per node, and every edge set as the <b>left</b> or <b>right</b> child.";
const pre = (code) => `<pre><code>${esc(code)}</code></pre>`;
const kindOf = (isMax) => isMax ? "max-heap" : "min-heap";
function heapOpsCode(ops) {
  return ops.map((o) => {
    const [op, a, b, c, d] = o;
    if (op === "new") return c && c.length ? `BinaryHeap<int> ${a}({${list(c)}}, ${b});` : `BinaryHeap<int> ${a}(${b});`;
    if (op === "ins") return `${a}.insert(${b});`;
    if (op === "poll") return `${a}.poll();`;
    if (op === "inspoll") return `${a}.insert(${b}.poll() ${c} ${d});`;
    if (op === "inspoll0") return `${a}.insert(${b}.poll());`;
    if (op === "copy") return `BinaryHeap<int> ${a}(${b});`;
    if (op === "assign") return `${a} = ${b};`;
    if (op === "move") return `BinaryHeap<int> ${a}(std::move(${b}));`;
    if (op === "massign") return `${a} = std::move(${b});`;
    return "";
  }).join("\n");
}
function pqTable(arr) {
  const cells = (xs, tag) => xs.map((x) => `<td>${tag ? `<${tag}>${x}</${tag}>` : x}</td>`).join("");
  return `<table class="lmstable pqtable"><tr><td><small>index</small></td>${cells(["0", ...arr.map((_, i) => i + 1)], "small")}</tr><tr><td><code>pq</code></td><td>–</td>${cells(arr, "b")}</tr></table>`;
}
function bstLoop(name, keys) { return `BinarySearchTree<int, int> ${name};\nint keys[] = {${list(keys)}};\nfor (int key : keys) {\n    ${name}.put(key, 0);\n}`; }
function bstOpsCode(name, ops) {
  return ops.map(([op, k, v]) => op === "put" ? `${name}.put(${k}, ${v});` : op === "acc" ? `${name}.put(${k}, ${name}.get(${k}) + ${v});`
    : op === "delmin" ? `${name}.delete_min();` : op === "delmax" ? `${name}.delete_max();` : op === "del" ? `${name}.delete_any(${k});`
    : `while (${name}.size() > ${k}) {\n    ${name}.delete_min();\n    ${name}.delete_any(${name}.find_max());\n}`).join("\n");
}
const BST11_INTRO = BST_INTRO.replace("class from Lab 10.", "class from Labs 10 and 11.");
const DELETED = " Nodes that are deleted from the tree must also be deleted from the canvas.";
// where the starting tree comes from (shared by the Lab 11 kinds)
function bstStart(q, name) {
  if (q.figure) return `<p><code>${name}</code> is the binary search tree from the Lab 10 figure (the root is 56).</p>`;
  if (q.loop) return "";
  return `<p><code>${name}</code> was built by putting these keys into an empty tree, in this order: ${list(q.init)}.</p>`;
}
function bstRun(q, name) {
  return q.loop ? `<p>The following code is executed:</p>${pre(`BinarySearchTree<int, int> ${name};\nint keys[] = {${list(q.init)}};\nfor (int key : keys) {\n    ${name}.put(key, 0);\n}\n` + bstOpsCode(name, q.ops))}`
    : `<p>The following code is executed:</p>${pre(bstOpsCode(name, q.ops))}`;
}
const before = (q, name) => q.loop ? `<p>The canvas shows <code>${name}</code> right after the <code>for</code> loop.` : `<p>The canvas shows <code>${name}</code> before the code runs.`;

/* ---------- question kinds ----------
   each: label, lab, codes(q), intro(q) (html before the code), setup(q) (html after the code),
   ask(q), fields(q) -> ["key"] or ["key", "value"], valueLabel, lockShape(q), initial(q), expected(q) */
const KINDS = {
  heap_build: {
    label: "Heap: insert keys", lab: "Lab 09", group: "heap",
    codes: () => ["less", "insert", "swim"],
    setup: (q) => `<p>The following code is executed:</p>${pre(`BinaryHeap<int> heap(${q.isMax});\nint keys[] = {${list(q.keys)}};\nfor (int key : keys) {\n    heap.insert(key);\n}`)}`,
    ask: () => `<p>The canvas is empty. Draw the final state of <code>heap</code> as a binary tree: ${DRAW}</p>`,
    initial: () => null,
    expected: (q) => heapTree(heapFrom(q.keys, q.isMax).array()),
  },
  heap_insert: {
    label: "Heap: insert into a heap", lab: "Lab 09", group: "heap",
    codes: () => ["less", "insert", "swim"],
    setup: (q) => `<p><code>heap</code> is a ${kindOf(q.isMax)}: <code>pq[1..${q.start.length}]</code> = [${list(q.start)}].</p><p>The following code is executed:</p>${pre(q.add.map((x) => `heap.insert(${x});`).join("\n"))}`,
    ask: () => `<p>The canvas shows <code>heap</code> before the code runs. Change it so that it shows the final state of <code>heap</code>: ${DRAW}</p>`,
    initial: (q) => heapTree(q.start),
    expected: (q) => { const h = new Heap(q.isMax); h.pq = [null, ...q.start]; h.n = q.start.length; h.size = 2 ** Math.ceil(Math.log2(q.start.length + 1)); q.add.forEach((x) => h.insert(x)); return heapTree(h.array()); },
  },
  heap_poll: {
    label: "Heap: poll()", lab: "Lab 09", group: "heap",
    codes: () => ["less", "poll", "sink"],
    setup: (q) => (q.table
      ? `<p>After a few operations, the array <code>pq</code> of the ${kindOf(q.isMax)} <code>heap</code> (<code>length</code> = ${q.start.length}) looks like this:</p>${pqTable(q.start)}`
      : `<p><code>heap</code> is a ${kindOf(q.isMax)}: <code>pq[1..${q.start.length}]</code> = [${list(q.start)}].</p>`) +
      `<p>The following code is executed:</p>${pre(Array.from({ length: q.polls }, () => "heap.poll();").join("\n"))}`,
    ask: (q) => q.table
      ? `<p>The canvas is empty. Draw the final state of <code>heap</code> as a binary tree: ${DRAW}</p>`
      : `<p>The canvas shows <code>heap</code> before the code runs. Change it so that it shows the final state of <code>heap</code>: ${DRAW} Elements that are no longer part of the heap must be deleted from the canvas.</p>`,
    initial: (q) => q.table ? null : heapTree(q.start),
    expected: (q) => { const h = new Heap(q.isMax); h.pq = [null, ...q.start]; h.n = q.start.length; h.size = 2 ** Math.ceil(Math.log2(q.start.length + 1)); for (let i = 0; i < q.polls; i++) h.poll(); return heapTree(h.array()); },
  },
  heap_mix: {
    label: "Heap: insert and poll", lab: "Lab 09", group: "heap",
    codes: () => ["ctor_list", "less", "insert", "swim", "poll", "sink"],
    setup: (q) => `<p>The following code is executed:</p>${pre(heapOpsCode(q.ops))}`,
    ask: () => `<p>The canvas is empty. Draw the final state of <code>heap</code> as a binary tree: ${DRAW}</p>`,
    initial: () => null,
    expected: (q) => heapTree(runHeapOps(q.ops).heap.array()),
  },
  heap_copy: {
    label: "Heap: copy and move", lab: "Lab 09", group: "heap",
    codes: (q) => {
      const used = new Set(q.ops.map((o) => o[0]));
      return ["ctor_list", ...(used.has("copy") ? ["copy_ctor"] : []), ...(used.has("assign") ? ["copy_assign"] : []), ...(used.has("move") ? ["move_ctor"] : []), ...(used.has("massign") ? ["move_assign"] : [])];
    },
    after: "<p><code>insert()</code> and <code>poll()</code> are the Lab 09 methods.</p>",
    setup: (q) => `<p>The following code is executed:</p>${pre(heapOpsCode(q.ops))}`,
    ask: (q) => `<p>The canvas is empty. Draw the final state of <code>${q.target}</code> as a binary tree: ${DRAW}</p>`,
    initial: () => null,
    expected: (q) => heapTree(runHeapOps(q.ops)[q.target].array()),
  },
  heap_bug: {
    label: "Heap: student's code", lab: "Lab 09", group: "heap",
    codes: (q) => q.bug === "swim" ? ["swim_if", "insert"] : ["sink_left", "poll"],
    student: (q) => q.bug === "swim" ? "swim" : "sink",
    setup: (q) => q.bug === "swim"
      ? `<p>The following code is executed:</p>${pre(`BinaryHeap<int> heap(${q.isMax});\nint keys[] = {${list(q.keys)}};\nfor (int key : keys) {\n    heap.insert(key);\n}`)}`
      : `<p><code>heap</code> is a ${kindOf(q.isMax)}: <code>pq[1..${q.start.length}]</code> = [${list(q.start)}].</p><p>The following code is executed:</p>${pre(Array.from({ length: q.polls }, () => "heap.poll();").join("\n"))}`,
    ask: (q) => q.bug === "swim"
      ? `<p>The canvas is empty. Draw <code>heap</code> as the student's code leaves it, even if the result is not a valid heap: ${DRAW}</p>`
      : `<p>The canvas shows <code>heap</code> before the code runs. Change it so that it shows what the student's code actually produces, even if the result is not a valid heap: ${DRAW} Elements that are no longer part of the heap must be deleted from the canvas.</p>`,
    initial: (q) => q.bug === "swim" ? null : heapTree(q.start),
    expected: (q) => {
      if (q.bug === "swim") return heapTree(heapFrom(q.keys, q.isMax, { swim: "if" }).array());
      const h = new Heap(q.isMax, { sink: "left" }); h.pq = [null, ...q.start]; h.n = q.start.length; h.size = 2 ** Math.ceil(Math.log2(q.start.length + 1));
      for (let i = 0; i < q.polls; i++) h.poll();
      return heapTree(h.array());
    },
  },
  bst_build: {
    label: "BST: put() keys", lab: "Lab 10", group: "bst",
    codes: () => ["put"],
    setup: (q) => `<p>The following code is executed:</p>${pre(bstLoop("bst", q.ops.map((o) => o[1])))}`,
    ask: () => `<p>The canvas is empty. Draw the final state of <code>bst</code> as a binary tree: ${DRAW}</p>`,
    initial: () => null,
    expected: (q) => runBst(q).after,
  },
  bst_insert: {
    label: "BST: put() into a tree", lab: "Lab 10", group: "bst",
    codes: () => ["put"],
    setup: (q) => (q.figure ? "<p><code>bst</code> is the binary search tree from the Lab 10 figure (the root is 56).</p>"
      : `<p><code>bst</code> was built by putting these keys into an empty tree, in this order: ${list(q.init)}.</p>`) +
      `<p>The following code is executed:</p>${pre(bstOpsCode("bst", q.ops))}`,
    ask: () => `<p>The canvas shows <code>bst</code> before the code runs. Change it so that it shows the final state of <code>bst</code>: ${DRAW}</p>`,
    initial: (q) => runBst(q).before,
    expected: (q) => runBst(q).after,
  },
  bst_size: {
    label: "BST: sizes after put()", lab: "Lab 10", group: "bst", valueLabel: "size",
    codes: () => ["put", "size"],
    setup: (q) => (q.init && q.init.length
      ? (q.figure ? "<p><code>bst</code> is the binary search tree from the Lab 10 figure (the root is 56).</p>" : `<p><code>bst</code> was built by putting these keys into an empty tree, in this order: ${list(q.init)}.</p>`) +
        `<p>The following code is executed:</p>${pre(bstOpsCode("bst", q.ops))}`
      : `<p>The following code is executed:</p>${pre(bstLoop("bst", q.ops.map((o) => o[1])))}`) +
      "<p>Every node on the canvas has a <b>key</b> field and a <b>value</b> field. In this question the value field holds the node's <code>size</code> (not its <code>value</code>).</p>",
    ask: (q) => q.init && q.init.length
      ? "<p>The canvas shows <code>bst</code> before the code runs, with the size of every node. Change it so that it shows the final state of <code>bst</code>: every node with its key and its size, and every edge set as the <b>left</b> or <b>right</b> child.</p>"
      : "<p>The canvas is empty. Draw the final state of <code>bst</code>: every node with its key and its size, and every edge set as the <b>left</b> or <b>right</b> child.</p>",
    initial: (q) => q.init && q.init.length ? runBst(q).before : null,
    expected: (q) => runBst(q).after,
  },
  bst_values: {
    label: "BST: get() and put() values", lab: "Lab 10", group: "bst", valueLabel: "value",
    codes: () => ["get", "put"],
    setup: (q) => `<p>A quiz app keeps the points of its students in a <code>BinarySearchTree&lt;int, int&gt;</code>: the key is the student's number and the value is the total of the student's points.</p><p>The following code is executed:</p>${pre(`BinarySearchTree<int, int> points;\nint student[] = {${list(q.ops.map((o) => o[1]))}};\nint earned[] = {${list(q.ops.map((o) => o[2]))}};\nfor (int i = 0; i < ${q.ops.length}; i++) {\n    points.put(student[i], points.get(student[i]) + earned[i]);\n}`)}`,
    ask: () => "<p>The canvas is empty. Draw the final state of <code>points</code> as a binary tree, with every edge set as the <b>left</b> or <b>right</b> child. Every node on the canvas has a <b>key</b> field and a <b>value</b> field: fill in both, the key and the value stored in the node.</p>",
    initial: () => null,
    expected: (q) => runBst(q).after,
  },
  bst_bug: {
    label: "BST: student's put() sizes", lab: "Lab 10", group: "bst", valueLabel: "size",
    codes: () => ["put_early"], student: () => "put", lockShape: true,
    after: "<p><code>size()</code> is the one from Lab 10.</p>",
    setup: (q) => `<p>The following code is executed:</p>${pre(bstLoop("bst", q.ops.map((o) => o[1])))}<p>Every node on the canvas has a <b>key</b> field and a <b>value</b> field. In this question the value field holds the node's <code>size</code> (not its <code>value</code>).</p>`,
    ask: () => "<p>The keys and links are the same as with the Lab 10 <code>put()</code>, so the canvas already shows the final shape of <code>bst</code>; the nodes and edges are locked and the value fields are empty. Fill in the <code>size</code> that every node holds after the student's code runs, even where it is wrong.</p>",
    initial: (q) => { const t = runBst(q, { put: "early" }).after; const strip = (x) => x && { k: x.k, v: "", l: strip(x.l), r: strip(x.r) }; return strip(t); },
    expected: (q) => runBst(q, { put: "early" }).after,
  },
  bst_delmin: {
    label: "BST: delete_min()", lab: "Lab 11", group: "bst11",
    codes: () => ["delete_min"],
    setup: (q) => bstStart(q, "bst") + bstRun(q, "bst"),
    ask: (q) => `${before(q, "bst")} Change it so that it shows the final state of <code>bst</code>: ${DRAW}${DELETED}</p>`,
    initial: (q) => runBst(q).before, expected: (q) => runBst(q).after,
  },
  bst_delmax: {
    label: "BST: delete_max()", lab: "Lab 11", group: "bst11",
    codes: () => ["delete_max"],
    pre: "<p>Lab 11 says that the maximum key can be deleted in the same way as the minimum, in the reverse direction. This is <code>delete_max()</code> written that way:</p>",
    setup: (q) => bstStart(q, "bst") + bstRun(q, "bst"),
    ask: (q) => `${before(q, "bst")} Change it so that it shows the final state of <code>bst</code>: ${DRAW}${DELETED}</p>`,
    initial: (q) => runBst(q).before, expected: (q) => runBst(q).after,
  },
  bst_delete: {
    label: "BST: delete_any()", lab: "Lab 11", group: "bst11",
    codes: (q) => ["delete_any", ...(q.ops.some((o) => o[0] === "put") ? ["put"] : [])],
    after: "<p>It uses the private <code>find_min()</code> from Lab 10 and the private <code>delete_min()</code> from Lab 11:</p>" + pre(CODE.find_min_priv) + pre(CODE.delete_min),
    setup: (q) => bstStart(q, "bst") + bstRun(q, "bst"),
    ask: (q) => `${before(q, "bst")} Change it so that it shows the final state of <code>bst</code>: ${DRAW}${q.ops.some((o) => o[0] === "del") ? DELETED : ""}</p>`,
    initial: (q) => runBst(q).before, expected: (q) => runBst(q).after,
  },
  bst_delete_size: {
    label: "BST: sizes after delete_any()", lab: "Lab 11", group: "bst11", valueLabel: "size",
    codes: () => ["delete_any"],
    after: "<p>It uses the private <code>find_min()</code> from Lab 10 and the private <code>delete_min()</code> from Lab 11:</p>" + pre(CODE.find_min_priv) + pre(CODE.delete_min) + "<p><code>size()</code> is the one from Lab 10.</p>",
    setup: (q) => bstStart(q, "bst") + bstRun(q, "bst") + "<p>Every node on the canvas has a <b>key</b> field and a <b>value</b> field. In this question the value field holds the node's <code>size</code> (not its <code>value</code>).</p>",
    ask: (q) => `${before(q, "bst").replace("</p>", "")} with the size of every node. Change it so that it shows the final state of <code>bst</code>: every node with its key and its size, and every edge set as the <b>left</b> or <b>right</b> child.${DELETED}</p>`,
    initial: (q) => runBst(q).before, expected: (q) => runBst(q).after,
  },
  bst_delbug: {
    label: "BST: student's delete_min()", lab: "Lab 11", group: "bst11",
    codes: () => ["delete_min_drop", "delete_any"], student: () => "delete_min",
    after: "",
    setup: (q) => bstStart(q, "bst") + bstRun(q, "bst"),
    ask: () => "<p>The canvas shows <code>bst</code> before the code runs. Change it so that it shows the tree that can be reached from <code>root</code> after the student's code runs: one key per node, and every edge set as the <b>left</b> or <b>right</b> child. Nodes that can no longer be reached from <code>root</code> are not part of the tree: delete them from the canvas.</p>",
    initial: (q) => runBst(q).before, expected: (q) => runBst(q, { delmin: "drop" }).after,
  },
  bst_trim: {
    label: "BST: remove lowest and highest", lab: "Lab 11", group: "bst11",
    codes: () => ["delete_min", "delete_any"],
    after: "<p>It uses the private <code>find_min()</code> from Lab 10, and <code>find_max()</code> and <code>size()</code> are the Lab 10 ones.</p>",
    setup: (q) => `<p>${q.trimText}</p><p>The following code is executed:</p>${pre(`BinarySearchTree<int, int> scores;\nint keys[] = {${list(q.init)}};\nfor (int s : keys) {\n    scores.put(s, 0);\n}\n` + bstOpsCode("scores", q.ops))}`,
    ask: () => `<p>The canvas shows <code>scores</code> right after the <code>for</code> loop. Change it so that it shows the final state of <code>scores</code>: ${DRAW}${DELETED}</p>`,
    initial: (q) => runBst(q).before, expected: (q) => runBst(q).after,
  },
};
Object.keys(KINDS).forEach((k) => {
  const K = KINDS[k];
  K.fields = (q) => (q.field && q.field !== "none") ? ["key", "value"] : ["key"];
  if (!K.lockShape) K.lockShape = false;
});

/* the full question text */
function formulation(q) {
  const K = KINDS[q.kind];
  const intro = K.group === "heap" ? HEAP_INTRO : K.group === "bst11" ? BST11_INTRO : BST_INTRO;
  const codes = K.codes(q);
  const st = K.student ? K.student(q) : null;
  let h = `<p>${intro}</p>` + (K.pre || "");
  if (st === "delete_min") h += `<p>A student wrote the private <code>delete_min()</code> like this:</p>${pre(CODE[codes[0]])}<p>The public <code>delete_min()</code> and <code>delete_any()</code> are the ones from Lab 11 (in the case of two children, <code>delete_any()</code> calls this <code>delete_min()</code>; <code>find_min()</code> is the one from Lab 10):</p>${pre(CODE.delete_min.split("\n\n")[0])}${pre(CODE.delete_any)}`;
  else if (st) h += `<p>A student wrote ${st === "put" ? "the private " : ""}<code>${st}()</code> like this:</p>${pre(CODE[codes[0]])}` +
    (codes.length > 1 ? `<p><code>${codes[1]}()</code> is the one from Lab 09:</p>${pre(CODE[codes[1]])}` : "");
  else h += codes.map((c) => pre(CODE[c])).join("");
  if (K.after) h += K.after;
  return h + K.setup(q) + K.ask(q);
}

/* ---------- random questions ---------- */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const RI = (r, a, b) => a + Math.floor(r() * (b - a + 1));
function distinct(r, n, lo, hi, avoid) { const s = new Set(avoid || []); const out = []; while (out.length < n) { const x = RI(r, lo, hi); if (!s.has(x)) { s.add(x); out.push(x); } } return out; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
function bstHeight(keys) { const b = new Bst(); keys.forEach((k) => b.put(k, 0)); return b.height(); }
function bstKeys(r, n, maxH) { for (;;) { const k = distinct(r, n, 1, 99); if (bstHeight(k) <= maxH) return k; } }

const GEN = {
  heap_build(r) { return { kind: "heap_build", isMax: r() < 0.75, keys: distinct(r, RI(r, 6, 10), 1, 50) }; },
  heap_insert(r) {
    const isMax = r() < 0.75, start = heapFrom(distinct(r, RI(r, 6, 11), 1, 60), isMax).array();
    return { kind: "heap_insert", isMax, start, add: distinct(r, RI(r, 1, 2), 1, 70, start) };
  },
  heap_poll(r) {
    const isMax = r() < 0.75, start = heapFrom(distinct(r, RI(r, 7, 12), 1, 60), isMax).array();
    return { kind: "heap_poll", isMax, start, polls: RI(r, 1, 2), table: r() < 0.35 };
  },
  heap_mix(r) {
    const isMax = r() < 0.7, init = distinct(r, RI(r, 5, 7), 1, 50), ops = [["new", "heap", isMax, init]];
    const used = new Set(init);
    const fresh = () => { let x; do { x = RI(r, 1, 60); } while (used.has(x)); used.add(x); return x; };
    for (let i = 0, n = RI(r, 2, 4); i < n; i++) {
      const t = r();
      if (t < 0.3) ops.push(["poll", "heap"]);
      else if (t < 0.6) ops.push(["ins", "heap", fresh()]);
      else if (t < 0.8) ops.push(["inspoll", "heap", "heap", "-", RI(r, 1, 9)]);
      else ops.push(["inspoll", "heap", "heap", "/", 2]);
    }
    return { kind: "heap_mix", ops };
  },
  heap_copy(r) {
    const a = distinct(r, RI(r, 4, 6), 1, 50), used = new Set(a);
    const fresh = () => { let x; do { x = RI(r, 1, 60); } while (used.has(x)); used.add(x); return x; };
    const ops = [["new", "a", true, a]];
    const style = RI(r, 0, 3);
    let target;
    if (style === 0) { ops.push(["copy", "b", "a"], ["poll", "b"], ["ins", "b", fresh()], ["ins", "a", fresh()]); target = pick(r, ["a", "b"]); }
    else if (style === 1) { ops.push(["new", "b", true, []], ["ins", "b", fresh()], ["assign", "b", "a"], ["poll", "a"], ["ins", "b", fresh()]); target = pick(r, ["a", "b"]); }
    else if (style === 2) { ops.push(["new", "b", true, []], ["ins", "b", fresh()], ["assign", "b", "a"], ["poll", "a"], ["move", "c", "a"], ["inspoll0", "c", "b"]); target = "c"; }
    else { ops.push(["copy", "b", "a"], ["ins", "a", fresh()], ["new", "c", true, [fresh(), fresh()]], ["massign", "c", "b"], ["poll", "c"]); target = "c"; }
    return { kind: "heap_copy", ops, target };
  },
  heap_bug(r) {
    const isMax = r() < 0.8;
    if (r() < 0.5) return { kind: "heap_bug", bug: "swim", isMax, keys: distinct(r, RI(r, 6, 8), 1, 40) };
    return { kind: "heap_bug", bug: "sink", isMax, start: heapFrom(distinct(r, RI(r, 7, 10), 1, 50), isMax).array(), polls: 1 };
  },
  bst_build(r) { return { kind: "bst_build", field: "none", ops: bstKeys(r, RI(r, 7, 11), 4).map((k) => ["put", k, 0]) }; },
  bst_insert(r) {
    if (r() < 0.4) {
      const add = distinct(r, 3, 1, 99, LAB10_FIGURE);
      const ops = add.map((k) => ["put", k, 0]);
      if (r() < 0.4) ops.splice(RI(r, 0, 2), 0, ["put", pick(r, LAB10_FIGURE), RI(r, 1, 9)]);
      return { kind: "bst_insert", field: "none", figure: true, init: LAB10_FIGURE.slice(), ops };
    }
    const init = bstKeys(r, RI(r, 6, 8), 3), add = distinct(r, RI(r, 2, 4), 1, 99, init);
    return { kind: "bst_insert", field: "none", init, ops: add.map((k) => ["put", k, 0]) };
  },
  bst_size(r) {
    if (r() < 0.4) return { kind: "bst_size", field: "size", init: [], ops: bstKeys(r, RI(r, 6, 9), 4).map((k) => ["put", k, 0]) };
    const figure = r() < 0.4, init = figure ? LAB10_FIGURE.slice() : bstKeys(r, RI(r, 6, 8), 3);
    const ops = distinct(r, RI(r, 2, 3), 1, 99, init).map((k) => ["put", k, 0]);
    if (r() < 0.5) ops.splice(RI(r, 0, ops.length), 0, ["put", pick(r, init), 0]);
    return { kind: "bst_size", field: "size", figure, init, ops };
  },
  bst_values(r) {
    const ids = bstKeys(r, RI(r, 4, 5), 3), ops = [];
    const n = RI(r, 7, 9);
    ids.forEach((k) => ops.push(["acc", k, RI(r, 1, 6)]));
    while (ops.length < n) ops.splice(RI(r, 1, ops.length), 0, ["acc", pick(r, ids), RI(r, 1, 6)]);
    // the first time a student appears is the order of insertion: keep ids order meaningful
    return { kind: "bst_values", field: "value", ops };
  },
  bst_bug(r) { return { kind: "bst_bug", field: "size", ops: bstKeys(r, RI(r, 6, 8), 3).map((k) => ["put", k, 0]) }; },
  bst_delmin(r) { return { kind: "bst_delmin", field: "none", init: bstKeys(r, RI(r, 7, 10), 4), ops: Array(RI(r, 1, 3)).fill(["delmin"]) }; },
  bst_delmax(r) { return { kind: "bst_delmax", field: "none", init: bstKeys(r, RI(r, 7, 10), 4), ops: Array(RI(r, 1, 3)).fill(["delmax"]) }; },
  bst_delete(r) {
    const t = r();
    if (t < 0.25) { // the Lab 10 figure
      const pool = LAB10_FIGURE.slice(), ks = [];
      for (let n = RI(r, 2, 3); n > 0; n--) {
        ks.push(pool.splice(RI(r, 0, pool.length - 1), 1)[0]);
      }
      return { kind: "bst_delete", field: "none", figure: true, init: LAB10_FIGURE.slice(), ops: ks.map((k) => ["del", k]) };
    }
    const init = bstKeys(r, RI(r, 7, 10), 4), q = { kind: "bst_delete", field: "none", init, loop: r() < 0.3 };
    // mostly keys with two children, so the successor case comes up
    const b = new Bst(); init.forEach((k) => b.put(k, 0));
    const two = []; (function w(x) { if (!x) return; if (x.left && x.right) two.push(x.key); w(x.left); w(x.right); })(b.root);
    const del = [pick(r, two.length ? two : init)];
    if (!q.loop && r() < 0.6) del.push(pick(r, init.filter((k) => !del.includes(k))));
    q.ops = del.map((k) => ["del", k]);
    if (!q.loop && r() < 0.25) q.ops.push(["put", del[0], 0]);
    else if (!q.loop && r() < 0.2) q.ops.push(["del", distinct(r, 1, 1, 99, init)[0]]); // a key that is not in the tree
    return q;
  },
  bst_delete_size(r) {
    const init = bstKeys(r, RI(r, 7, 9), 3), b = new Bst(); init.forEach((k) => b.put(k, 0));
    const two = []; (function w(x) { if (!x) return; if (x.left && x.right) two.push(x.key); w(x.left); w(x.right); })(b.root);
    const ops = [["del", pick(r, two.length ? two : init)]];
    if (r() < 0.4) ops.push(["del", pick(r, init.filter((k) => k !== ops[0][1]))]);
    return { kind: "bst_delete_size", field: "size", init, ops };
  },
  bst_delbug(r) {
    for (;;) {
      const init = bstKeys(r, RI(r, 8, 10), 4), b = new Bst(); init.forEach((k) => b.put(k, 0));
      const two = []; (function w(x) { if (!x) return; if (x.left && x.right) two.push(x.key); w(x.left); w(x.right); })(b.root);
      const ops = r() < 0.5 ? [["delmin"], ["del", pick(r, two.length ? two : init)]] : [["del", pick(r, two.length ? two : init)]];
      const q = { kind: "bst_delbug", field: "none", init, ops };
      // only questions where the bug changes the result
      if (JSON.stringify(runBst(q, { delmin: "drop" }).after) !== JSON.stringify(runBst(q).after)) return q;
    }
  },
  bst_trim(r) {
    // an odd number of scores: two are removed per round, so exactly `keep` remain
    const n = pick(r, [9, 11]), keep = pick(r, [3, 5]);
    const judges = n === 11 ? "Eleven" : "Nine";
    return { kind: "bst_trim", field: "none", init: distinct(r, n, 50, 99), ops: [["trim", keep]],
      trimText: `${judges} judges score a performance, and every score is different. The scores are stored as the keys of a binary search tree. To get the final result, the lowest and the highest score are removed until ${keep === 5 ? "five" : "three"} scores remain:` };
  },
};
const levels = (t) => t ? 1 + Math.max(levels(t.l), levels(t.r)) : 0;
// at most 6 levels (the Lab 10 figure plus a few keys), so the canvas stays readable
function generate(kind, seed) {
  const r = rng(seed);
  for (;;) {
    const q = GEN[kind](r);
    if (levels(KINDS[kind].initial(q)) <= 6 && levels(KINDS[kind].expected(q)) <= 6) return q;
  }
}
function expected(q) { return KINDS[q.kind].expected(q); }
function initial(q) { return KINDS[q.kind].initial(q); }

const api = { KINDS, CODE, formulation, generate, expected, initial, Heap, heapFrom, heapTree, runHeapOps, heapOpsCode, Bst, runBst, bstTree, bstOpsCode, LAB10_FIGURE };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.Trees = api;
})(typeof window !== "undefined" ? window : globalThis);
