/* Assignment 3 trainer: the lab algorithms of weeks 6-8 written as tracers. For a question q
   they return the expected answer steps. Every step is an object with array rows (arr, count,
   output), optional fields (pivot, digit) and optional markers (lo, mid, hi: cell indexes).
   .build/check_algos.mjs compares these against the lab C++ code with print statements. */
(function (root) {
"use strict";

/* ---------- Lab 06: merge sort ---------- */
function merge(a, aux, low, mid, high) {
  for (let k = low; k <= high; k++) aux[k] = a[k];
  let i = low, j = mid + 1;
  for (let k = low; k <= high; k++) {
    if (i > mid) a[k] = aux[j++];
    else if (j > high) a[k] = aux[i++];
    else if (aux[j] < aux[i]) a[k] = aux[j++];
    else a[k] = aux[i++];
  }
}
function mergeRecursive(data) {
  const a = data.slice(), aux = new Array(a.length), calls = [];
  (function rec(low, high) {
    if (high <= low) return;
    const mid = low + Math.floor((high - low) / 2);
    rec(low, mid); rec(mid + 1, high);
    merge(a, aux, low, mid, high);
    calls.push({ arr: a.slice(), lo: low, mid, hi: high });
  })(0, a.length - 1);
  return calls;
}
function mergeBottomUp(data) {
  const a = data.slice(), n = a.length, aux = new Array(n), calls = [], passes = [];
  for (let size = 1; size < n; size *= 2) {
    for (let low = 0; low < n - size; low += 2 * size) {
      const mid = low + size - 1, high = Math.min(low + 2 * size - 1, n - 1);
      merge(a, aux, low, mid, high);
      calls.push({ arr: a.slice(), lo: low, mid, hi: high, size });
    }
    passes.push({ arr: a.slice(), size });
  }
  return { calls, passes };
}

/* ---------- Lab 06 task: Timsort ---------- */
function runLength(n, threshold) {
  let length = n, rem = 0;
  while (length >= threshold) { rem |= length % 2; length = Math.floor(length / 2); }
  return length + rem;
}
function timsort(data, threshold) {
  const a = data.slice(), n = a.length, run = runLength(n, threshold), steps = [];
  for (let low = 0; low < n; low += run) {
    const high = Math.min(low + run - 1, n - 1);
    for (let i = low + 1; i <= high; i++)
      for (let j = i; j > low && a[j] < a[j - 1]; j--) { const t = a[j]; a[j] = a[j - 1]; a[j - 1] = t; }
  }
  steps.push({ arr: a.slice(), phase: "runs" });
  const aux = new Array(n);
  for (let size = run; size < n; size *= 2) {
    for (let low = 0; low < n - size; low += 2 * size) merge(a, aux, low, low + size - 1, Math.min(low + 2 * size - 1, n - 1));
    steps.push({ arr: a.slice(), size });
  }
  return { run, steps };
}

/* ---------- Lab 07: quick sort (Sedgewick 2-way, pivot = arr[low]) ---------- */
function partition(a, low, high, onSwap) {
  let i = low, j = high + 1;
  const sw = (x, y) => { const t = a[x]; a[x] = a[y]; a[y] = t; if (onSwap) onSwap(x, y); };
  for (;;) {
    while (a[++i] < a[low]) if (i === high) break;
    while (a[low] < a[--j]) if (j === low) break;
    if (i >= j) break;
    sw(i, j);
  }
  sw(low, j);
  return j;
}
function quickCalls(data) {
  const a = data.slice(), calls = [];
  (function sort(low, high) {
    if (high <= low) return;
    const pivot = a[low];
    const j = partition(a, low, high);
    calls.push({ arr: a.slice(), pivot, lo: low, hi: high, j });
    sort(low, j - 1); sort(j + 1, high);
  })(0, a.length - 1);
  return calls;
}
function partitionSwaps(data, low, high) {
  const a = data.slice(), steps = [];
  const j = partition(a, low, high, () => steps.push({ arr: a.slice() }));
  return { steps, j };
}

/* ---------- Lab 08: radix sort + counting sort ---------- */
function radixCalls(data) {
  const a = data.slice(), n = a.length, calls = [];
  let max = a[0];
  for (let i = 1; i < n; i++) if (a[i] > max) max = a[i];
  for (let exp = 1; Math.floor(max / exp) > 0; exp *= 10) {
    const aux = new Array(n), freq = new Array(10).fill(0);
    for (let i = 0; i < n; i++) freq[Math.floor(a[i] / exp) % 10]++;
    for (let i = 1; i < 10; i++) freq[i] += freq[i - 1];
    for (let i = n - 1; i >= 0; i--) { const d = Math.floor(a[i] / exp) % 10; aux[--freq[d]] = a[i]; }
    for (let i = 0; i < n; i++) a[i] = aux[i];
    calls.push({ arr: a.slice(), digit: exp });
  }
  return calls;
}
/* counting sort; output cells never written stay "" */
function countingSteps(data) {
  const a = data.slice(), n = a.length;
  let max = a[0];
  for (let i = 1; i < n; i++) if (a[i] > max) max = a[i];
  const count = new Array(max + 1).fill(0), output = new Array(n).fill("");
  for (let i = 0; i < n; i++) count[a[i]]++;
  const loop1 = { count: count.slice(), output: output.slice() };
  for (let i = 1; i <= max; i++) count[i] += count[i - 1];
  const loop2 = { count: count.slice(), output: output.slice() };
  const iters = [];
  for (let i = n - 1; i >= 0; i--) { output[--count[a[i]]] = a[i]; iters.push({ count: count.slice(), output: output.slice() }); }
  const loop3 = { count: count.slice(), output: output.slice() };
  return { max, loop1, loop2, loop3, iters };
}

/* ---------- question kinds ----------
   Each kind: label, lab, code (shown), describe(q) -> {call, ask}, layout(q) -> {rows, fields, ptrs},
   expected(q) -> steps (or for fixed asks the chosen steps), stepLabel(q, i). */
const CODE = {
  merge_rec: `template<typename Data>
void MergeSort::merge_sort(Data *elements, int len) {
    Data* aux = new Data[len];
    merge_sort(elements, aux, 0, len - 1);
    delete[] aux;
}

template<typename Data>
void MergeSort::merge_sort(Data *elements, Data *aux, int low, int high) {
    if (high <= low) {
        return;
    }

    int mid = low + (high - low) / 2;
    merge_sort(elements, aux, low, mid);
    merge_sort(elements, aux, mid + 1, high);
    merge(elements, aux, low, mid, high);
}`,
  merge: `template<typename Data>
void MergeSort::merge(Data *elements, Data *aux, int low, int mid, int high) {
    for (int k = low; k <= high; k++) {
        aux[k] = elements[k];
    }

    int i = low;
    int j = mid + 1;
    for (int k = low; k <= high; k++) {
        if (i > mid) {
            elements[k] = aux[j++];
        } else if (j > high) {
            elements[k] = aux[i++];
        } else if (aux[j] < aux[i]) {
            elements[k] = aux[j++];
        } else {
            elements[k] = aux[i++];
        }
    }
}`,
  merge_bu: `template<typename Data>
void MergeSort::bottom_up_merge_sort(Data *elements, int len) {
    Data* aux = new Data[len];
    for (int size = 1; size < len; size *= 2) {
        for (int low = 0; low < len - size; low += 2 * size) {
            int mid = low + size - 1;
            int high = std::min(low + 2 * size - 1, len - 1);
            merge(elements, aux, low, mid, high);
        }
    }
    delete[] aux;
}`,
  timsort: `template<typename Data>
void TimSort::sort(Data *arr, const int len, const int threshold) {
    int run = calculate_run_length(len, threshold);

    for (int low = 0; low < len; low += run) {
        int high = std::min(low + run - 1, len - 1);
        insertion_sort(arr, low, high);
    }

    Data* aux = new Data[len];
    for (int size = run; size < len; size *= 2) {
        for (int low = 0; low < len - size; low += 2 * size) {
            int mid = low + size - 1;
            int high = std::min(low + 2 * size - 1, len - 1);
            merge(arr, aux, low, mid, high);
        }
    }
    delete[] aux;
}

inline int TimSort::calculate_run_length(const int initial_length, const int threshold) {
    int length = initial_length;
    int remainder = 0;

    while (length >= threshold) {
        remainder |= length % 2;
        length /= 2;
    }

    return length + remainder;
}`,
  quick_sort: `template<typename Data>
void QuickSort::sort(Data *arr, int low, int high) {
    if (high <= low) {
        return;
    }

    int j = partition(arr, low, high);
    sort(arr, low, j - 1);
    sort(arr, j + 1, high);
}`,
  partition: `template<typename Data>
int QuickSort::partition(Data *arr, int low, int high) {
    int i = low;
    int j = high + 1;

    while (true) {
        while (arr[++i] < arr[low]) {
            if (i == high) {
                break;
            }
        }
        while (arr[low] < arr[--j]) {
            if (j == low) {
                break;
            }
        }
        if (i >= j) {
            break;
        }
        swap(arr, i, j);
    }
    swap(arr, low, j);
    return j;
}`,
  radix: `template<typename Data>
void NonComparisonSort::radix_sort(Data *arr, int len) {
    int max = get_max(arr, len);

    for (int exp = 1; max / exp > 0; exp *= 10) {
        sort(arr, len, exp);
    }
}

template<typename Data>
void NonComparisonSort::sort(Data *arr, int len, int exp) {
    Data* aux = new Data[len];
    int frequency[10] = {0};

    for (int i = 0; i < len; i++) {
        int digit = (arr[i] / exp) % 10;
        ++frequency[digit];
    }

    for (int i = 1; i < 10; i++) {
        frequency[i] += frequency[i - 1];
    }

    for (int i = len - 1; i >= 0; i--) {
        int digit = (arr[i] / exp) % 10;
        aux[--frequency[digit]] = arr[i];
    }

    for (int i = 0; i < len; i++) {
        arr[i] = aux[i];
    }

    delete[] aux;
}`,
  counting: `template<typename Data>
void NonComparisonSort::counting_sort(Data *arr, int len) {
    int max = get_max(arr, len);
    Data* count = new Data[max + 1]();
    Data* output = new Data[len];

    for (int i = 0; i < len; i++) {
        ++count[arr[i]];
    }

    for (int i = 1; i <= max; i++) {
        count[i] += count[i - 1];
    }

    for (int i = len - 1; i >= 0; i--) {
        output[--count[arr[i]]] = arr[i];
    }

    for (int i = 0; i < len; i++) {
        arr[i] = output[i];
    }

    delete[] count;
    delete[] output;
}`,
};

const ord = (k) => k + (k % 10 === 1 && k % 100 !== 11 ? "st" : k % 10 === 2 && k % 100 !== 12 ? "nd" : k % 10 === 3 && k % 100 !== 13 ? "rd" : "th");
const list = (a) => "[" + a.join(", ") + "]";
const arrRow = (q) => ({ key: "arr", label: "", len: q.data.length, init: q.data });
const pickSteps = (all, ask) => Array.isArray(ask) ? ask.map((k) => all[k - 1]) : all;

/* intro: the sentence(s) before the code; codes: which code blocks are shown */
const KINDS = {
  merge_calls: {
    label: "Merge sort: merge() calls", lab: "Lab 06", codes: ["merge_rec", "merge"],
    intro: () => "Consider the recursive merge sort from Lab 06:",
    call: (q) => `The function is called on the array <b>${list(q.data)}</b>.`,
    ask: (q) => Array.isArray(q.ask)
      ? `Add one step for each of these calls to <code>merge()</code>, counting the calls in the order they happen: ${q.ask.map((k) => "the " + ord(k) + " call").join(" and ")}. Show the array right after that call.`
      : `Add one step for every call to <code>merge()</code>, in the order the calls happen, and show the array right after that call.${q.ptrs ? " Also place <code>lo</code>, <code>mid</code> and <code>hi</code> under the cells: they are the <code>low</code>, <code>mid</code> and <code>high</code> values that <code>merge()</code> is called with." : ""}`,
    layout: (q) => ({ rows: [arrRow(q)], fields: [], ptrs: q.ptrs ? ["lo", "mid", "hi"] : [] }),
    expected: (q) => pickSteps(mergeRecursive(q.data), q.ask),
    stepName: "call",
  },
  merge_bu_pass: {
    label: "Bottom-up merge sort: passes", lab: "Lab 06", codes: ["merge_bu", "merge"],
    intro: () => "Consider the bottom-up merge sort from Lab 06 (it uses the same <code>merge()</code> function as the recursive version):",
    call: (q) => `The function is called on the array <b>${list(q.data)}</b>.`,
    ask: () => "Add one step for every value of <code>size</code> (one pass of the outer loop) and show the array at the end of that pass.",
    layout: (q) => ({ rows: [arrRow(q)], fields: [], ptrs: [] }),
    expected: (q) => mergeBottomUp(q.data).passes,
    stepName: "pass",
  },
  merge_bu_calls: {
    label: "Bottom-up merge sort: merge() calls", lab: "Lab 06", codes: ["merge_bu", "merge"],
    intro: () => "Consider the bottom-up merge sort from Lab 06 (it uses the same <code>merge()</code> function as the recursive version):",
    call: (q) => `The function is called on the array <b>${list(q.data)}</b>.`,
    ask: (q) => `Add one step for every call to <code>merge()</code>, in the order the calls happen, and show the array right after that call.${q.ptrs ? " Also place <code>lo</code>, <code>mid</code> and <code>hi</code> under the cells: they are the <code>low</code>, <code>mid</code> and <code>high</code> values that <code>merge()</code> is called with." : ""}`,
    layout: (q) => ({ rows: [arrRow(q)], fields: [], ptrs: q.ptrs ? ["lo", "mid", "hi"] : [] }),
    expected: (q) => mergeBottomUp(q.data).calls,
    stepName: "call",
  },
  timsort: {
    label: "Timsort", lab: "Lab 06 task", codes: ["timsort"],
    intro: () => "Consider the Timsort from the Lab 06 task (<code>insertion_sort(arr, low, high)</code> sorts <code>arr[low..high]</code>, <code>merge()</code> is the merge sort one):",
    call: (q) => `<code>TimSort::sort(arr, ${q.data.length}, ${q.threshold})</code> is called on the array <b>${list(q.data)}</b>.`,
    ask: () => "Add one step after the first <code>for</code> loop (all runs are insertion-sorted), then one step for every value of <code>size</code> (one pass of the merging loop), and show the array at that moment.",
    layout: (q) => ({ rows: [arrRow(q)], fields: [], ptrs: [] }),
    expected: (q) => timsort(q.data, q.threshold).steps,
    stepName: "step",
  },
  quick_calls: {
    label: "Quick sort: partition() calls", lab: "Lab 07", codes: ["quick_sort", "partition"],
    intro: () => "Consider the quick sort from Lab 07, which uses 2-way partitioning with the first element of the (sub)array as the pivot:",
    call: (q) => `After <code>shuffle()</code>, the array is <b>${list(q.data)}</b>. Then <code>sort(arr, 0, ${q.data.length - 1})</code> is called.`,
    ask: (q) => "Add one step for every call to <code>partition()</code>, in the order the calls happen, and show the array right after that call returns." +
      (q.pivot && q.ptrs ? " For each step, also enter <code>pivot</code> (the value of the pivot element of that call) and place <code>lo</code> and <code>hi</code> under the cells: they are the <code>low</code> and <code>high</code> values that <code>partition()</code> is called with."
        : q.pivot ? " For each step, also enter <code>pivot</code>: the value of the pivot element of that call."
        : q.ptrs ? " Also place <code>lo</code> and <code>hi</code> under the cells: they are the <code>low</code> and <code>high</code> values that <code>partition()</code> is called with." : ""),
    layout: (q) => ({ rows: [arrRow(q)], fields: q.pivot ? ["pivot"] : [], ptrs: q.ptrs ? ["lo", "hi"] : [] }),
    expected: (q) => quickCalls(q.data),
    stepName: "call",
  },
  quick_swaps: {
    label: "Quick sort: swaps in one partition()", lab: "Lab 07", codes: ["partition"],
    intro: () => "Consider the quick sort from Lab 07, which uses 2-way partitioning with the first element of the (sub)array as the pivot:",
    call: (q) => `After <code>shuffle()</code>, the array is <b>${list(q.data)}</b>. Then <code>partition(arr, 0, ${q.data.length - 1})</code> is called.`,
    ask: () => "Trace only this one call. Add one step for every call to <code>swap()</code> that it makes, in the order the calls happen, and show the array right after that swap.",
    layout: (q) => ({ rows: [arrRow(q)], fields: [], ptrs: [] }),
    expected: (q) => partitionSwaps(q.data, 0, q.data.length - 1).steps,
    stepName: "swap",
  },
  radix: {
    label: "Radix sort: sort() calls", lab: "Lab 08", codes: ["radix"],
    intro: () => "Consider the radix sort from Lab 08 (<code>get_max()</code> returns the largest element of the array):",
    call: (q) => `<code>radix_sort(arr, ${q.data.length})</code> is called on the array <b>${list(q.data)}</b>.`,
    ask: (q) => "Add one step for every call to <code>sort()</code>, in the order the calls happen, and show the array right after that call." +
      (q.digit ? " For each step, also enter in <code>digit</code> the value of <code>exp</code> that <code>sort()</code> was called with." : ""),
    layout: (q) => ({ rows: [arrRow(q)], fields: q.digit ? ["digit"] : [], ptrs: [] }),
    expected: (q) => radixCalls(q.data),
    stepName: "call",
  },
  counting: {
    label: "Counting sort", lab: "Lab 08", codes: ["counting"],
    intro: () => "Consider the counting sort from Lab 08 (<code>get_max()</code> returns the largest element of the array):",
    call: (q) => `<code>counting_sort(arr, ${q.data.length})</code> is called on the array <b>${list(q.data)}</b>.`,
    ask: (q) => q.mode === "count2"
      ? "Add one step after the first <code>for</code> loop and one step after the second <code>for</code> loop of <code>counting_sort()</code>, and show the <code>count</code> array as it is at that moment."
      : q.mode === "iters"
      ? "Add one step after the first <code>for</code> loop, one step after the second <code>for</code> loop, and then one step after every iteration of the third <code>for</code> loop. In each step show the <code>count</code> and <code>output</code> arrays as they are at that moment. Leave a cell of <code>output</code> empty if nothing has been written to it yet."
      : "Add one step after each of the first three <code>for</code> loops of <code>counting_sort()</code>, and show the <code>count</code> and <code>output</code> arrays as they are at that moment. Leave a cell of <code>output</code> empty if nothing has been written to it yet.",
    layout: (q) => {
      const max = Math.max(...q.data);
      const rows = [{ key: "count", label: "count", len: max + 1, init: new Array(max + 1).fill(0) }];
      if (q.mode !== "count2") rows.push({ key: "output", label: "output", len: q.data.length, init: new Array(q.data.length).fill("") });
      return { rows, fields: [], ptrs: [], given: q.data };
    },
    expected: (q) => {
      const c = countingSteps(q.data);
      if (q.mode === "count2") return [c.loop1, c.loop2].map((s) => ({ count: s.count }));
      if (q.mode === "iters") return [c.loop1, c.loop2, ...c.iters];
      return [c.loop1, c.loop2, c.loop3];
    },
    stepName: "step",
  },
};

/* step captions for the answer widget */
function stepLabel(q, i) {
  if (Array.isArray(q.ask)) return `After the ${ord(q.ask[i])} call`;
  if (q.kind === "counting") {
    if (i === 0) return "After the 1st loop";
    if (i === 1) return "After the 2nd loop";
    return q.mode === "iters" ? `3rd loop, i = ${q.data.length - 1 - (i - 2)}` : "After the 3rd loop";
  }
  if (q.kind === "timsort") return i === 0 ? "Runs sorted" : `Step ${i + 1}`;
  return `Step ${i + 1}`;
}

/* ---------- random questions ---------- */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const RI = (r, a, b) => a + Math.floor(r() * (b - a + 1));
function distinct(r, n, lo, hi) { const s = new Set(); while (s.size < n) s.add(RI(r, lo, hi)); return [...s]; }

const GEN = {
  merge_calls(r) {
    const n = RI(r, 6, 9), data = distinct(r, n, 1, 99);
    const q = { kind: "merge_calls", data, ptrs: r() < 0.3 };
    if (!q.ptrs && r() < 0.3) { const total = n - 1; const a = RI(r, 1, total - 2); const b = RI(r, a + 1, total); q.ask = [a, b]; }
    return q;
  },
  merge_bu_pass(r) { return { kind: "merge_bu_pass", data: distinct(r, RI(r, 6, 11), 1, 99) }; },
  merge_bu_calls(r) { return { kind: "merge_bu_calls", data: distinct(r, RI(r, 5, 8), 1, 99), ptrs: r() < 0.6 }; },
  timsort(r) {
    const n = RI(r, 9, 14), threshold = [3, 4, 5][RI(r, 0, 2)];
    return { kind: "timsort", data: distinct(r, n, 1, 99), threshold };
  },
  quick_calls(r) {
    const data = distinct(r, RI(r, 6, 9), 1, 99);
    const k = r();
    return { kind: "quick_calls", data, pivot: k < 0.65, ptrs: k < 0.35 || (k >= 0.65 && k < 0.8) };
  },
  quick_swaps(r) {
    for (;;) {
      const data = distinct(r, RI(r, 7, 10), 1, 99);
      const pivotRank = RI(r, 2, data.length - 3), sorted = data.slice().sort((x, y) => x - y);
      const p = sorted[pivotRank]; data.splice(data.indexOf(p), 1); data.unshift(p);
      const q = { kind: "quick_swaps", data };
      if (partitionSwaps(data, 0, data.length - 1).steps.length >= 3) return q;
    }
  },
  radix(r) {
    const n = RI(r, 6, 8), digits = RI(r, 2, 4), data = [];
    const used = new Set();
    while (data.length < n) {
      const d = RI(r, 1, digits), v = RI(r, d === 1 ? 0 : 10 ** (d - 1), 10 ** d - 1);
      if (!used.has(v)) { used.add(v); data.push(v); }
    }
    if (Math.max(...data) < 10 ** (digits - 1)) data[RI(r, 0, n - 1)] = RI(r, 10 ** (digits - 1), 10 ** digits - 1);
    return { kind: "radix", data, digit: r() < 0.4 };
  },
  counting(r) {
    const k = r(), mode = k < 0.5 ? "three" : k < 0.75 ? "iters" : "count2";
    const n = mode === "iters" ? RI(r, 5, 7) : RI(r, 6, 9), max = RI(r, 4, 9);
    const data = Array.from({ length: n }, () => RI(r, 0, max));
    if (!data.includes(max)) data[RI(r, 0, n - 1)] = max;
    return { kind: "counting", data, mode };
  },
};
function generate(kind, seed) { return GEN[kind](rng(seed)); }

const api = { KINDS, CODE, stepLabel, generate, mergeRecursive, mergeBottomUp, timsort, runLength, quickCalls, partitionSwaps, radixCalls, countingSteps };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.Algos = api;
})(typeof window !== "undefined" ? window : globalThis);
