FENMS 0121 - Assignment 4 trainer (Weeks 9-11)

Open assignment-4-trainer.html through a web server (GitHub Pages, or `python3 -m http.server`);
it does not work from file:// because the compiler runs in a Web Worker.

- Coding: 25 tasks from the 2026/27 lab documents: Lab 09 BinaryHeap (constructors, less, swap,
  resize, insert, swim, poll, sink, is_empty/size, copy and move constructor and assignment) plus
  the heap_sort() lab task from the course repository, and Lab 10 BinarySearchTree Part 1
  (initializer-list constructor, get, put, size, find_min, find_max, rank) and Lab 11 deletion
  (delete_min, delete_max, delete_any). "Whole method" or
  random "missing lines" mode. Answers are compiled by Clang/LLD built for WebAssembly
  (@yowasp/clang from cdn.jsdelivr.net, unpkg.com as fallback); every test runs in a fresh
  instance of the program. About 100 MB is downloaded the first time, then cached.
- Tracing: random questions in the style of the LMS canvas questions: you draw the heap or the
  binary search tree (one key per node, left/right edges). Heap: insert keys, insert into a heap,
  poll() (also from a pq array table), insert and poll mixed, copy and move semantics, a student's
  wrong swim()/sink(). BST: put() keys, put() into a tree (also the Lab 10 figure), sizes after
  put(), get() + put() values, a student's put() that updates the size too early. Lab 11:
  delete_min(), delete_max(), delete_any() (also with sizes and from the Lab 10 figure), a
  student's delete_min() that loses the right subtree, removing the lowest and highest scores.
- Practice questions: the LMS practice 09.01 (binary heap, 13 questions) and the BST practice
  (week 10 practice, 18 questions). Question text, starter code and every starting canvas are
  the LMS ones, with the LMS question text, one question
  per page, quiz navigation, flags and a summary page. Coding questions are checked by the same
  compiler with tests written for this trainer (not the LMS hidden tests).

Files: assignment-4-trainer.html, app.js, trees.js (the lab heap and BST as simulators),
code-bank.js and practice-bank.js (generated), cxx-worker.js, wasi.js, images/.
Rebuild (in _drafts only):
  .build/extract_practice.py  saved LMS pages -> practice_raw.json
  .build/gen_code.py          lab code + practice_code.py -> code-bank.js; checks every solution
                              with g++, that empty starters fail and that known wrong answers fail
  .build/check_trees.mjs      compares trees.js with the lab C++ code (check/trees_ref.cpp)
  .build/check_canvas.mjs     every practice starting canvas against the LMS one
  .build/build.py             app/*.js -> app.js, practice-bank.js, page.html -> the page
  .build/smoke.js             UI check in Playwright: draws every kind of tree through the UI
  .build/browser_verify.js    runs every solution, starter and wrong answer in the browser compiler
