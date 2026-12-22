# ResumeMirror
Build and check your resume in the browser.

**Live:** https://nikitatripathi5858.github.io/ResumeMirror/

![ResumeMirror home page](docs/home.png)

## Problem → Solution
```mermaid
flowchart LR
    P1[Why am I not shortlisted?] --> S1[Score and fix list]
    P2[Which job keywords are missing?] --> S2[Job description matching]
    P3[No standard format] --> S3[Guided resume builder]
    P4[Fresher with no experience] --> S4[Projects count instead]
    P5[Privacy] --> S5[Processed in the browser]
```

## User flow
```mermaid
flowchart TD
    H[Home] --> S[Sample]
    H --> B[Build resume]
    H --> C[Check score]
    S --> B
    B --> PDF[Save as PDF]
    B --> C
    C --> R[Score, keywords, fixes]
    R -->|edit| C
```

## How it is solved
```mermaid
flowchart LR
    I[PDF, DOCX, TXT or pasted text] --> X[Extract text]
    X --> K[Match keywords]
    J[Job description or role] --> K
    X --> Q[Check sections, bullets, contact, length]
    K --> S[Score out of 100]
    Q --> S
    S --> F[Fix list]
```

| Part | Points |
|---|---|
| Keywords found | 50 |
| Skills, Projects or Experience, Education | 20 |
| Action verbs and numbers in bullets | 20 |
| Email, phone, length | 10 |

Unfilled `[placeholders]` reduce the score.

## Tech stack
| Area | Used |
|---|---|
| Structure and design | HTML5, CSS3 (Grid, Flexbox) |
| Logic | JavaScript (no framework) |
| PDF reading | PDF.js |
| Word reading | Mammoth.js |
| Scanned PDFs | Tesseract.js (OCR) |
| Hosting | GitHub Pages |

## Fundamentals used
| Concept | Where |
|---|---|
| KMP string matching, O(n + m) | Keyword search |
| Prefix (LPS) array | Skips repeat comparisons in KMP |
| Arrays and sets | Keyword lists without duplicates |
| Frequency counting and sorting | Repeated words in a job description |
| Regular expressions | Email, phone, headings, bullets |
| Async/await | File reading and OCR |
| DOM events | Live preview and updates |
| Hash routing | Page navigation |
| localStorage | Saves builder form |
| Responsive design | Phone and laptop layouts |

## Run locally
```bash
python -m http.server 8000
```
Open http://localhost:8000

## Limits
- Synonyms are limited to the list in `data.js`.
- OCR: English, first 3 pages, may contain errors.
- `.doc` files are not supported.
- The score is an estimate, not an employer's ATS score.

## License
© 2026 Nikita Tripathi. All rights reserved. See [LICENSE](LICENSE).
