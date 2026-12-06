# SoundMind website — beginner setup guide

A full-stack starter for SoundMind using HTML, CSS, browser JavaScript, Node.js, Express and MySQL. It includes product browsing, a cart, order requests, event enquiries, equipment rental requests, quotation/contact forms, customer registration/login, and a protected admin dashboard.

> **Important:** This is a development starter, not yet a production-certified commerce platform. Sample products are marked as demonstrations and are not shown in public product listings. Rental demo entries are inactive and are not shown publicly. No payment gateway is connected. Event and rental requests are enquiries, not confirmed bookings. Replace sample business details and verify security before going live.

## 1. Install the tools

1. Install Node.js LTS from https://nodejs.org/ (npm is included).
2. Install Visual Studio Code from https://code.visualstudio.com/.
3. Install MySQL Community Server and MySQL Workbench from https://dev.mysql.com/downloads/.
4. Open the `soundmindset` folder in VS Code: **File → Open Folder**.

Check Node/npm in VS Code's terminal (**Terminal → New Terminal**):

```powershell
node -v
npm -v
```

If PowerShell blocks `npm.ps1`, use **Command Prompt** as the VS Code terminal profile, or run `npm.cmd -v` and `npm.cmd install`. Avoid changing the computer-wide execution policy unless you understand the security implications.

## 2. Create the MySQL database

Open MySQL Workbench and connect to your local MySQL server. Open `database/schema.sql` and execute it. It creates the `soundmindset` database and tables, along with categories for worship instruments, LED screens and stage equipment. If the database already exists, execute `database/schema.sql` again to add the categories and update the displayed category names; it uses `INSERT IGNORE` for existing entries. Then open and execute `database/seed.sql` to add clearly labelled demonstration products and inactive rental examples (no real prices or stock are claimed).

Create a dedicated database user rather than using the MySQL root account. In a Workbench SQL tab, run the following, replacing the password with a strong one:

```sql
CREATE USER 'soundmindset_user'@'localhost' IDENTIFIED BY 'replace-with-a-strong-password';
GRANT ALL PRIVILEGES ON soundmindset.* TO 'soundmindset_user'@'localhost';
FLUSH PRIVILEGES;
```

If you already created this user, update its password with `ALTER USER` rather than creating it again.

## 3. Configure environment variables

In the project root, copy `.env.example` to `.env`. In PowerShell:

```powershell
Copy-Item .env.example .env
```

Open `.env` and enter your MySQL password. Also replace `SESSION_SECRET` and `ADMIN_RECOVERY_KEY` with long random secrets, and change the initial administrator password. Keep the recovery key private; it can reset the primary admin email and password from the dashboard. Never upload `.env` to GitHub.

Example local values:

```env
PORT=3000
NODE_ENV=development
SESSION_SECRET=put-a-long-random-secret-here
DB_HOST=localhost
DB_PORT=3306
DB_NAME=soundmindset
DB_USER=soundmindset_user
DB_PASSWORD=your-real-mysql-password
ADMIN_NAME=SoundMind Administrator
ADMIN_EMAIL=admin@soundmindset.local
ADMIN_PASSWORD=Use-A-Strong-Unique-Password-Here
ADMIN_RECOVERY_KEY=
```

The first time the server starts, it creates the admin account if no administrator exists. The default email/password are only examples; use your own values. Set `ADMIN_RECOVERY_KEY` to a random secret of at least 32 characters; it is required to recover administrator credentials if the password or email is lost.

Administrator sign-in uses the configured email and password. To recover a forgotten admin email or password, open `/admin`, choose **Forgot password?**, and enter the recovery key, new email, and password.

An authenticated administrator can change their password from **Account security → Change password** using their current password. They are signed out after the change and must sign in again.

For local development, the MySQL client allows public-key retrieval only when connecting to localhost. Production connections must use TLS or a trusted server public key.

## 4. Install dependencies

Run these commands in the **project root** (the folder containing `package.json`):

```powershell
npm install
```

If PowerShell gives the `npm.ps1 cannot be loaded` execution-policy error, switch the terminal profile to Command Prompt and run `npm install`, or run:

```powershell
npm.cmd install
```

## 5. Start the website

In the project root:

```powershell
npm run dev
```

If PowerShell blocks `npm.ps1` because script execution is disabled, use the Windows command shim instead:

```powershell
npm.cmd run dev
```

Or, without auto-restart:

```powershell
npm start
```

If that command is blocked too, use `npm.cmd start`.

Expected terminal message:

```text
SoundMind is running at http://localhost:3000
```

Open these URLs in your browser:

- Website: http://localhost:3000
- Shop: http://localhost:3000/pages/shop.html
- Event enquiries: http://localhost:3000/pages/events.html
- Rentals: http://localhost:3000/pages/rentals.html
- Contact: http://localhost:3000/pages/contact.html
- Admin: http://localhost:3000/admin
- API/database health: http://localhost:3000/api/health

If the server says it cannot connect to MySQL, check that MySQL Server is running, the database script has been executed, and `.env` contains the correct host, user, password and database name.

### Static preview in Chrome

For a visual-only preview, open `frontend/index.html` in Chrome (for example, right-click the file and choose **Open with → Google Chrome**). The pages use relative links so their styles and navigation work when opened this way. Features that use the database or API—such as product loading, sign-in, and form submissions—require the local server and MySQL setup above.

## 6. Add sample equipment

The schema intentionally does not pretend to know the company's real inventory. You can add a product from **Admin → Products** after signing in. To add a rental item for development, run SQL in MySQL Workbench:

```sql
USE soundmindset;
INSERT INTO rental_equipment(name, description, daily_rate_ugx, quantity_available, is_active)
VALUES ('Demo powered speaker', 'Demonstration rental item — verify details before use', NULL, 0, FALSE);
```

Demo rental entries stay hidden because they are inactive. Add verified rental inventory with `is_active=TRUE` after confirming the item, price and quantity with SoundMind. Rental inventory on the website refreshes automatically every 30 seconds. Products marked as demonstration data cannot be purchased.

For the product category field in Admin, the category IDs can be found using:

```sql
SELECT id, name FROM categories ORDER BY name;
```

## 7. Test the application

Run automated validation tests in the project root:

```powershell
npm test
```

Manual test checklist:

1. Open the homepage and check the navigation on desktop and mobile.
2. Open Shop; search for a product and try a category filter.
3. Open a product detail page. Demonstration products should not be addable to the cart.
4. Submit an event enquiry and confirm that a message appears.
5. Submit a contact message and check that it appears in Admin → Contact messages.
6. Add a verified active rental item, submit a rental request, and confirm the request appears in Admin.
7. Sign in at `/admin` using the credentials from `.env`.
8. Add a clearly labelled demonstration product and verify that it does not appear in the public shop.
9. Check `/api/health` for `{"status":"ok","database":"connected"}`.
10. Inspect the `orders`, `event_bookings`, `rental_requests`, `service_enquiries` and `contact_messages` tables in Workbench.

## 8. Project structure

```text
soundmindset/
├── frontend/
│   ├── index.html
│   ├── pages/                 # Shop, product, cart, services, contact, etc.
│   ├── admin/dashboard.html
│   ├── css/                   # Main and responsive styling
│   ├── js/                    # API helper, cart, forms, admin, navigation
│   └── assets/                # Add your official logo and local images here
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── middleware/auth.js
│   │   ├── routes/api.js
│   │   ├── utils/validation.js
│   │   └── app.js
│   └── test/
├── database/schema.sql
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 9. Where to replace placeholders

- Logo: replace the `SM` brand mark in the HTML with your approved logo image.
- Phone/email/address: update the footer and contact page with verified details.
- Images: use licensed images or your own event photographs; current remote image links are visual placeholders.
- Products: add genuine descriptions, SKU, price, stock, category and product images in Admin.
- Portfolio and testimonials: add only real projects and customer reviews, and obtain permission to publish them.
- Payments: connect a trusted provider only after obtaining merchant credentials and testing its callback/webhook flow. Never store card numbers or CVVs.
- WhatsApp, maps and social links: add the company's verified official URLs.

## 10. Before deployment

- Set `NODE_ENV=production`, use HTTPS, a strong unique session secret and secure database credentials.
- Configure a proper production session store, session/CSRF strategy appropriate to your deployment, and a strict Content Security Policy.
- Add password reset, email verification, account lockout/monitoring and audit logging.
- Add file uploads through validated storage rather than trusting arbitrary image URLs.
- Add automated integration tests for MySQL transactions, orders, rental overlap checks and admin access.
- Review privacy, consumer, tax, payment and business requirements applicable in Uganda.
- Configure backups, restore tests, logs, monitoring, domain and TLS.
- Do not advertise that payments or bookings are confirmed until the related provider/workflow has actually been configured and tested.

## API routes included

- `GET /api/health`
- `GET /api/products`, `GET /api/products/:id`, `GET /api/categories`
- Public product endpoints omit demonstration items; administrators can still view and manage them.
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/admin-recovery`, `POST /api/auth/logout`, `GET /api/auth/me`
- `POST /api/orders`
- `POST /api/events`
- `GET /api/rentals/equipment`, `POST /api/rentals`
- `POST /api/enquiries`, `POST /api/contact`
- Admin-only: `GET /api/admin/summary`, `GET /api/admin/products`, `GET /api/admin/product-images`, `POST /api/admin/products`, `PATCH /api/admin/products/:id`, `DELETE /api/admin/products/:id`, `GET /api/admin/orders`, `GET /api/admin/events`, `PATCH /api/admin/events/:id/status`, `GET /api/admin/rentals`, `PATCH /api/admin/rentals/:id/status`, `GET /api/admin/enquiries`, `PATCH /api/admin/enquiries/:id/status`, `GET /api/admin/messages`, `PATCH /api/admin/messages/:id/status`
- Quote requests require customer email and phone. Admins can print a request summary from Quote enquiries; it is not a priced quotation. Order, event, rental, and quote records show customer contact details.
- Admins can archive products to hide them from the shop while keeping their records; archived products can be restored. Products can also be permanently deleted; existing order history is preserved.
