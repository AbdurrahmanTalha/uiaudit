export const REALISTIC_CSS = `
  :root { --color-primary: #2563eb; --color-text: #111827; --space-2: 8px; --space-4: 16px; --space-6: 24px; --radius-md: 8px; --font-size-md: 16px; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Inter, sans-serif; font-size: 16px; line-height: 24px; color: var(--color-text); }
  h1, h2, p, ul { margin: 0; padding: 0; }
  ul { list-style: none; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; }
  nav { display: flex; gap: 16px; }
  nav a { color: var(--color-text); text-decoration: none; }
  main { max-width: 960px; margin: 0 auto; padding: 32px 24px; display: grid; gap: 24px; }
  h1 { font-size: 32px; line-height: 40px; }
  h2 { font-size: 20px; line-height: 28px; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
  .card { padding: 16px; border-radius: var(--radius-md); background: #f3f4f6; display: grid; gap: 8px; }
  .actions { display: flex; gap: 8px; }
  .btn { height: 40px; padding: 0 16px; border-radius: var(--radius-md); font: inherit; border: 0; background: #e5e7eb; color: var(--color-text); }
  .btn-primary { background: var(--color-primary); color: #ffffff; }
`;

export const REALISTIC_HTML = `
  <header><strong>Acme</strong><nav><a href="#">Docs</a><a href="#">Pricing</a><a href="#">Blog</a></nav></header>
  <main>
    <h1>Welcome back</h1>
    <p>Pick up where you left off.</p>
    <ul class="cards">
      <li class="card"><h2>Projects</h2><p>Three active</p></li>
      <li class="card"><h2>Reports</h2><p>Two drafts</p></li>
      <li class="card"><h2>Team</h2><p>Five people</p></li>
    </ul>
    <div class="actions"><button class="btn btn-primary">New project</button><button class="btn">Invite</button><button class="btn">Export</button></div>
  </main>
`;
