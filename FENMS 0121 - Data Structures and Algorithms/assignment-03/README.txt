FENMS 0121 - Assignment 3 trainer (Weeks 6-8)

Open assignment-3-trainer.html through a web server (GitHub Pages, or `python3 -m http.server`);
it does not work from file:// because the compiler runs in a Web Worker.

- Coding: 17 tasks from the 2026/27 lab documents: Lab 06 merge sort (merge_sort x2,
  bottom_up_merge_sort, merge) and the Lab 06 Timsort task (code from the course repository),
  Lab 07 quick sort (quick_sort, shuffle, sort, partition, swap), Lab 08 radix sort (radix_sort,
  sort, get_max) and counting_sort. "Whole method" or random "missing lines" mode. Answers are
  compiled by Clang/LLD built for WebAssembly (@yowasp/clang from cdn.jsdelivr.net, unpkg.com as
  fallback); every test runs in a fresh instance of the program. About 100 MB is downloaded the
  first time, then cached.
- Tracing: random questions in the LMS practice style: merge() calls of recursive merge sort
  (optionally only some calls, or with lo/mid/hi markers), bottom-up passes and merge() calls,
  Timsort, quick sort partition() calls (optionally with pivot and lo/hi), the swaps of one
  partition() call, radix sort sort() calls (optionally with digit = exp), counting sort
  count/output arrays after the loops or after every iteration of the third loop.
- Practice questions: the LMS practice quizzes 06.02, 07.02 and 08.02 with the LMS question text,
  one question per page, quiz navigation, flags and a summary page. Coding questions are checked
  by the same compiler with tests written for this trainer (not the LMS hidden tests).

Files: assignment-3-trainer.html, app.js, algos.js (the lab algorithms as tracers),
code-bank.js and practice-bank.js (generated), cxx-worker.js, wasi.js.
Rebuild (in _drafts only):
  .build/extract_practice.py  saved LMS pages -> practice_raw.json
  .build/gen_code.py          lab code + practice_code.py -> code-bank.js; checks every solution
                              with g++, that empty starters fail and that known wrong answers fail
  .build/check_algos.mjs      compares algos.js with the lab C++ code (trace_ref.cpp)
  .build/build.py             app/*.js -> app.js, practice-bank.js, page.html -> the page
  .build/smoke.js             quick UI check in Playwright (about 30 s)
  .build/browser_verify.js    runs every solution, starter and wrong answer in the browser compiler
