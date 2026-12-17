# Nizomiddin Kozimov — full website starter

## What is included
- Trilingual responsive website (UZ / RU / EN)
- Node.js + Express backend
- Enquiry form saves messages in SQLite
- Optional Telegram Bot notification (server-side only)
- Protected admin login at `/admin`
- Admin can view enquiries and create/publish/delete legal articles
- Public article list
- Basic rate limiting, secure session cookie settings, Helmet headers
- Privacy-policy draft

## Run locally
1. Install Node.js 18+.
2. Copy `.env.example` to `.env`.
3. Set a long random `SESSION_SECRET`.
4. Set `ADMIN_USERNAME`.
5. Create a bcrypt hash for the admin password:
   ```bash
   node -e "require('bcryptjs').hash('YOUR-STRONG-PASSWORD', 12).then(console.log)"
   ```
   Put the generated value in `ADMIN_PASSWORD_HASH`.
6. Install and run:
   ```bash
   npm install
   npm start
   ```
7. Open `http://localhost:3000` and admin at `http://localhost:3000/admin`.

## Telegram setup
- Create a bot using Telegram's official BotFather.
- Put the bot token in `TELEGRAM_BOT_TOKEN`.
- Obtain the destination chat ID and put it in `TELEGRAM_CHAT_ID`.
- Start the bot chat / add it to the relevant private group before testing.
- Never place the bot token in `public/` files or share it in a public repository.
- If Telegram values are not configured, enquiries are still stored in SQLite but no Telegram notification is sent.

## Before public launch — required
- Verify the advocate's biography, licence status, degrees, experience and all advertised services.
- Specifically confirm that international commercial dispute and arbitration services are appropriate to advertise; the user indicated no previous international court/arbitration experience.
- Confirm the wording and substantiation of “50+ court cases”.
- Replace any portrait placeholder with the advocate's approved photo. (This starter intentionally does not fabricate or embed a portrait.)
- Confirm office address and exact Google Maps pin.
- Have the privacy policy reviewed and completed for applicable Uzbekistan personal-data requirements.
- Use HTTPS, persistent disk storage, automated backups, strong admin credentials, and server monitoring.
- Configure production environment variables on the hosting provider. Do not commit `.env`.
- Domain `nizomiddinkozimov.uz` is the preferred domain but registration/availability has not been verified.

## Deployment
Deploy this Node application to a host that supports Node.js 18+ and persistent storage. Set the environment variables in the host dashboard and map the domain after DNS setup. The SQLite database must live on persistent storage. A managed database can replace SQLite for multi-instance/high-availability deployments.

## Important
This package is a deployable project, not a live public website. It cannot send real Telegram messages until the bot token/chat ID are entered, and it cannot be published on the domain until hosting and DNS access are configured.
