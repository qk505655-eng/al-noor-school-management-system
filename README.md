# Al-Noor Grammar School — School Management System

A responsive, role-based **School Management System** with interactive SVG graphs and pie/donut charts, built with **Vite** and **Tailwind CSS v4** (zero external CDN dependencies). Supports built-in **Light & Dark themes** and automatic **GitHub Pages** deployment.

## Features

- **Separate Username & Password Authentication** for 4 distinct roles (with role-mismatch protection, show/hide password toggle, password changes, and account enable/disable):
  - **Parents Portal**
  - **Teachers Portal**
  - **School Management Dashboard**
  - **KPO (Data Entry) Feeding Center**
- **Parents Dashboard:** Monthly attendance stacked bar & pie/donut charts, fee status & fee component breakdown charts, filterable challan ledger with printable receipt modal, and Mid-Term vs Final Term results comparison & grade distribution pie chart.
- **Teachers Dashboard:** Monthly attendance charts, gross vs net salary trend line, monthly salary composition pie chart, overtime earnings bar chart, incentives vs deductions grouped bar chart, itemized adjustments, and printable salary payslip modal.
- **School Management Dashboard:** School-wide KPIs, fee collection vs payroll bar chart, fee collection donut, students vs teachers attendance trend line, enrollment by grade bar chart, academic grade distribution pie, department payroll summary, and an **Accounts & Access** credentials directory.
- **KPO Feeding Windows:**
  - **Student Registration** (auto-provisions Parent username & password, live CRUD & search).
  - **Teacher Registration** (salary structure, overtime rate, department, auto-provisions Teacher login, live CRUD & search).
  - **Marks, Attendance & Payroll Feed** (live updates reflected immediately in all dashboards).
  - **Records & Export** (audit log, CSV exports for students/teachers/credentials, and demo data reset).

## Demo Login Credentials

| Role | Username | Password |
| :--- | :--- | :--- |
| **Parent** (Hamza Tariq, Grade 8-A) | `parent.hamza` | `Parent@123` |
| **Parent** (Ayesha Siddiqui, Grade 6-B) | `parent.ayesha` | `Parent@456` |
| **Teacher** (Sana Malik, Mathematics) | `teacher.sana` | `Teach@123` |
| **School Management** (Principal) | `principal.admin` | `Admin@123` |
| **KPO** (Data Entry Operator) | `kpo.bilal` | `Kpo@123` |

## Run Locally

```bash
npm install
npm run dev
```

Build for production (outputs to `dist/`):

```bash
npm run build
npm run preview
```

## Deploy to the Internet (GitHub Pages)

This repository includes `.github/workflows/deploy.yml` and `base: './'` in `vite.config.js`:

1. Create a new repository on GitHub (e.g., `school-management-system`).
2. Push this project to the `main` branch:
   ```bash
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
3. In your GitHub repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. Your site will go live automatically at `https://<your-username>.github.io/<repo-name>/`.

You can also deploy the `dist/` folder directly to **Netlify Drop**, **Vercel**, or **Cloudflare Pages**.

## Project Structure

```text
├── .github/workflows/deploy.yml   # Auto-deploy to GitHub Pages
├── index.html                     # Entry HTML
├── package.json                   # Dependencies (Vite + Tailwind CSS v4)
├── vite.config.js                 # Relative base path config
└── src/
    ├── styles.css                 # Tailwind import + Light/Dark CSS variables
    ├── main.js                    # App entry point & event routing
    ├── data/
    │   ├── constants.js           # Config, months, icons, role metadata
    │   ├── helpers.js             # PKR formatting, escaping, CSV export
    │   ├── seed.js                # Demo dataset generators
    │   └── state.js               # localStorage store, auth session, theme
    ├── components/
    │   ├── ui.js                  # KPI cards, badges, modals, toasts
    │   └── charts.js              # SVG bar, line/area & donut/pie charts
    └── views/
        ├── login.js               # Login screen with role selector
        ├── shell.js               # Navigation sidebar & header
        ├── parent.js              # Parents portal
        ├── teacher.js             # Teachers portal
        ├── management.js          # Management portal
        └── kpo.js                 # KPO registration & feeding windows
```

## Data Persistence Note

This edition stores all data in the browser's `localStorage` so it runs anywhere as a static site with zero server cost. Each visitor's browser keeps its own independent copy of changes. To share live updates across multiple devices and users simultaneously, connect a backend database (such as Supabase, Firebase, or a Node/PostgreSQL API).

## License

MIT
