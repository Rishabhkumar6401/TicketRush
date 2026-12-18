# Working rules for TicketRush

- Owner: Rishabh, Node.js backend developer (3 yrs), building this to learn core backend skills and for his resume. Personal project, not YourGPT work: never copy YourGPT code, names or customer data here.
- Plain JavaScript (CommonJS), Express 5, PostgreSQL with raw SQL (`pg`), Redis. Next.js only in `web/`.
- Learning format per step (see ROADMAP.md): short concept first (simple English, one analogy, "the sentence you say to Node"), then Claude writes the code for that step only, then Rishabh runs it and breaks it on purpose, explains it back, and the step's note goes in `docs/learning/NN-*.md` with interview questions.
- Keep explanations SHORT. Visual/analogy over long prose.
- Git and GitHub:
  - Repo: https://github.com/Rishabhkumar6401/TicketRush (PERSONAL account `Rishabhkumar6401`), branch `main`.
  - This machine's `gh` CLI, saved credentials and global git identity belong to his WORK account (`rishabhdelta4infotech`). Never use `gh` here, and never let the work account touch this repo.
  - Rishabh commits and pushes himself. Claude never commits, pushes, or adds/changes remotes unless he explicitly asks.
  - He pushes with saved credentials turned off and pastes his personal token by hand:
    `GIT_ASKPASS= git -c credential.helper= push -u origin main`
  - Commits must use a repo-local identity (personal name/email via `git config user.name` / `git config user.email` inside this repo), not the global work identity.
- Never start/stop/kill processes on ports 3000, 5173, 3306, 6379 (his work apps). Use 4000 (API), 3100 (web), 5433 (Postgres), 6380 (Redis).
- Record every product or tech choice in docs/DECISIONS.md (date, decision, why). Never write who picked or proposed something, and no "Claude's pick" / "Claude (proposed)" labels anywhere in the project files. Mention picked values to Rishabh in chat instead.
- Code layout and style (see README "Code layout"):
  - routes (one line per endpoint, `[auth, canEditOrg]` style access checks) → controllers (validate with `validateInput()`, call service, respond; 3–5 lines) → services (business rules + their SQL, multi-line). No separate queries layer: SQL lives in the service that needs it.
  - Code must read like a careful human wrote it: plain names, small functions, short plain comments only where the "why" isn't obvious. No clever one-liners, no long comment blocks, no em dashes.
- Web UI style ("Box office", see docs/DECISIONS.md): paper `#f4f3ef`, ink `#111`, one signal orange `#ff4f1f`, dark "stage" sections. Big Shoulders (poster headings), Schibsted Grotesk (text), IBM Plex Mono (labels, codes). No gradients for decoration, no glass or glow blobs, no purple, no Inter, no "·" or slash separators in copy, no "Do X. Never Y." slogan headlines. Motion must explain how the product works.
