# Deploying Kisii University Digital Wellbeing (live server)

This puts the site on a university Linux server (Ubuntu 22.04 or 24.04) at an address such as
`https://wellbeing.kisiiuniversity.ac.ke`. Every command is typed on the server. Text in CAPITALS is yours to fill in.

## 1. What ICT must provide first
1. A Linux server (2 CPU, 2 GB RAM, 20 GB disk is enough to start) with a user that can run `sudo`.
2. A web address (DNS name) pointing to that server, and ports 80 and 443 open to the internet.
3. Permission to use Google sign-in (Google Workspace / Gmail accounts) until Kisii University login is connected.

## 2. Install the tools (once)
```bash
sudo apt update && sudo apt install -y build-essential python3 git nginx certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash - && sudo apt install -y nodejs
sudo useradd --system --create-home --shell /bin/bash wellbeing
sudo mkdir -p /opt/kisii-wellbeing && sudo chown wellbeing:wellbeing /opt/kisii-wellbeing
```

## 3. Get the code
```bash
sudo -u wellbeing git clone https://github.com/mosesmadiba32-source/kisii-university-digital-wellbeing.git /opt/kisii-wellbeing
cd /opt/kisii-wellbeing/frontend
sudo -u wellbeing npm ci
```

## 4. Settings file
```bash
sudo -u wellbeing cp .env.example .env.local
sudo -u wellbeing node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"   # run twice: one for AUTH_SECRET, one for DATA_KEY
sudo -u wellbeing nano .env.local
```
Fill in:
| Setting | Live value |
|---|---|
| `AUTH_SECRET`, `DATA_KEY` | the two random values. **Write them down somewhere safe. If `DATA_KEY` is lost, every stored message becomes unreadable.** |
| `APP_URL` | `https://YOUR-ADDRESS` (no `/` at the end) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | from Google Cloud Console (section 7) |
| `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` | `true` |
| `ADMIN_EMAILS` | the Google email(s) of the main admin(s) |
| `DEV_LOGIN` | `false` (**must be false on a live server**) |
| `SMTP_URL`, `MAIL_FROM` | the university mail server, only if "Stay Updated" emails will be sent |

## 5. Database and build
```bash
sudo -u wellbeing npm run db:setup     # creates data/app.db and loads the starting content
sudo -u wellbeing npm run build
```
Run `npm run db:setup` again after every code update: it upgrades the database and keeps all admin edits.

## 6. Start it and keep it running
```bash
sudo cp deploy/kisii-wellbeing.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now kisii-wellbeing
sudo systemctl status kisii-wellbeing          # must say "active (running)"
sudo cp deploy/nginx-wellbeing.conf /etc/nginx/sites-available/wellbeing
sudo nano /etc/nginx/sites-available/wellbeing   # put your address in server_name
sudo ln -s /etc/nginx/sites-available/wellbeing /etc/nginx/sites-enabled/ && sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d YOUR-ADDRESS          # HTTPS
```
Run only **one** copy of the site (one service). The database is a single file.

## 7. Google sign-in for the live address
Google Cloud Console → APIs & Services → Credentials → your OAuth client → Authorised redirect URIs → add
`https://YOUR-ADDRESS/api/auth/google/callback`. Save, then `sudo systemctl restart kisii-wellbeing`.

## 8. Backups (daily)
```bash
sudo -u wellbeing mkdir -p backups && sudo crontab -u wellbeing deploy/backup.cron
sudo -u wellbeing npm run db:backup             # test it now: makes backups/<date-time>/
```
Copy the `backups` folder off the server regularly (ICT's normal backup system). Restore = stop the service, copy
`app.db` back to `data/app.db` and `uploads` back to `data/uploads`, start the service.

## 9. Updating to a new version
```bash
cd /opt/kisii-wellbeing && sudo -u wellbeing git pull
cd frontend && sudo -u wellbeing npm ci && sudo -u wellbeing npm run db:setup && sudo -u wellbeing npm run build
sudo systemctl restart kisii-wellbeing
```

## 10. First day checklist
1. Open `https://YOUR-ADDRESS` → landing page loads with the padlock (HTTPS).
2. Sign in with a main admin Google account → you land on `/admin`.
3. Admin → Settings → Security shows "Test login: Off".
4. Admin → Urgent help: enter the real Counselling Office number, call every number, press **Checked**.
5. Admin → Helpers → Invite Helper for each counsellor (their Google email). They sign in and land on `/helper`.
6. Each helper sets **On Duty** on their dashboard.
7. Sign in as a student (any other Google account), book a test session, assign it, reply as the helper, close it.
