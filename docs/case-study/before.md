# Before: the old template at 6a96e3a

Written by `docs/case-study/measure.mjs`. Sizes are KB (1,024 bytes), compressed and then as is, and include styles and scripts inside the page. Lighthouse uses its phone setting and shows the middle of three runs.

| Page | Address | CSS | JavaScript |
| --- | --- | --- | --- |
| home | `/` | 30.0 (157.8) | 4.5 (9.5) |
| about | `/about` | 28.3 (148.8) | 65.4 (199.6) |
| blog | `/blog` | 28.3 (148.8) | 65.4 (199.6) |
| post | `/posts/post-1` | 29.5 (151.6) | 65.4 (199.6) |

| Page | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| home | 100 | 98 | 96 | 100 |
| about | 100 | 100 | 96 | 100 |
| blog | 100 | 94 | 96 | 100 |
| post | 100 | 98 | 96 | 100 |

| Whole project | Value |
| --- | --- |
| Packages in the lock file | 2035 |
| Build time, middle of three (seconds) | 5.7 |
| Type errors | 102 |
| Failing unit tests | 35 of 612 |
