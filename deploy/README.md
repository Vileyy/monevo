# Deploy Monevo API on AWS trial (EC2)

Cost target: one small instance, Postgres on the same machine. No RDS, no load balancer.

## 1. Create the instance (Sydney `ap-southeast-2`)

1. EC2 → Launch instance
2. Name: `monevo-api`
3. AMI: Ubuntu 24.04 LTS
4. Type: `t3.micro` (or `t4g.micro` if ARM is available)
5. Key pair: create and download `.pem`
6. Network: default VPC
7. Security group inbound:
   - SSH `22` from your IP
   - HTTP `80` from `0.0.0.0/0` (Let's Encrypt + redirect to HTTPS)
   - HTTPS `443` from `0.0.0.0/0` (Caddy)
   - `3000` only for temporary debugging; remove it once HTTPS works
8. Storage: 20 GB gp3
9. Launch, copy the public IPv4

## 2. Install Docker on the instance

```bash
ssh -i your-key.pem ec2-user@YOUR_PUBLIC_IP
sudo dnf update -y
sudo dnf install -y git ca-certificates curl
curl -fsSL https://get.docker.com | sudo sh
sudo systemctl enable --now docker
sudo usermod -aG docker ec2-user
exit
ssh -i your-key.pem ec2-user@YOUR_PUBLIC_IP
```

## 3. Run the API + HTTPS

Point a DNS `A` record (for example `api.example.com`) at the instance public
IP, then:

```bash
git clone https://github.com/Vileyy/monevo.git
cd monevo
cp deploy/.env.example deploy/.env
nano deploy/.env   # set POSTGRES_PASSWORD, JWT_SECRET, API_DOMAIN, ACME_EMAIL
docker compose -f deploy/docker-compose.yml up -d --build
curl https://YOUR_DOMAIN/health
```

Expect `{"status":"ok"}`. Caddy gets and renews the Let's Encrypt certificate
automatically. Certificates live in the `caddy_data` volume.

If Caddy logs ACME errors, check that DNS points at this instance and that the
security group allows inbound `80` and `443`.

### In-app update check from the Play track (TODO-015)

`GET /app/version` reads the Play `alpha` track when a service account is
configured, and uses the highest release with status `completed` (cached ~30 min).
Release order is now just:

1. Upload the AAB to the `alpha` track as before (release names like `1.0.14` or Play's `18 (1.0.16)` are normalised to the version part).
2. Promote the release to the **Production** track so users get it (the app is already live on
   Production; 12-tester closed testing is no longer needed).
3. That is it — `LATEST_BUILD` / `LATEST_VERSION` stay as the offline fallback only.

One-time setup: Google Cloud service account with Play Console → Setup → API
access access to `com.monevo.app` (view app information + release permissions),
download the JSON key, put it on EC2 at `deploy/secrets/play-service-account.json`
(gitignored, mounted read-only at `/secrets`), set
`PLAY_SERVICE_ACCOUNT_JSON=/secrets/play-service-account.json` in `deploy/.env`,
then `docker compose -f deploy/docker-compose.yml up -d api`. Leave the variable
empty to disable the lookup; failures fall back to the env values.

### Ads (AdMob, off by default)

Banner ads on secondary screens (Insights, Reminders) are opt-in per build:

- `EXPO_PUBLIC_ADS_ENABLED=true` turns them on; leave unset/false to ship
  without ad requests — the config plugin is then omitted from native builds
  and `AD_ID` stays blocked.
- `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID` / `EXPO_PUBLIC_ADMOB_IOS_APP_ID` override
  the AdMob app IDs in the `react-native-google-mobile-ads` config plugin
  (debug builds use Google test IDs automatically).
- `EXPO_PUBLIC_ADMOB_BANNER_ANDROID` / `EXPO_PUBLIC_ADMOB_BANNER_IOS` hold the
  real banner unit IDs; release builds without them show no banner.
- Ads are hidden on web, and Google UMP consent is requested before any ad
  request; a declined consent hides the banner without crashing.

When enabling ads for a release, update the Play Console checklist: Data
safety must declare **Advertising ID / Device or other IDs** and ads
collection, the `Ads` answer becomes **Yes**, and `app-ads.txt` must be
published at the developer website domain with the AdMob publisher ID. The
`AD_ID` permission is unblocked automatically by `app.config.js` only when
`EXPO_PUBLIC_ADS_ENABLED=true`.

### Receipt photos (TODO-002)

Receipt images live in the `receipts_data` Docker volume (mounted at
`/data/receipts`), while Postgres only stores the object key. The volume is
**not** included in a `pg_dump` backup — snapshot it separately (for example
`docker run --rm -v deploy_receipts_data:/data -v "$PWD":/backup alpine tar czf /backup/receipts.tgz -C /data .`)
if you need to restore images. Images are served only through
`GET /transactions/:id/receipt` with the owner's JWT; never expose the directory
through Caddy.

## 4. Point the app at the API

Set the HTTPS URL in the local env and in EAS:

```bash
# frontend/.env
EXPO_PUBLIC_API_URL=https://YOUR_DOMAIN

# EAS production environment
eas env:set production \
  --name EXPO_PUBLIC_API_URL \
  --value https://YOUR_DOMAIN \
  --visibility plaintext
```

Restart Expo after editing `frontend/.env`. Android emulator cannot use
`localhost` for the EC2 host; use the public domain.

## Notes

- This trial account stops when credits run out. Export Postgres before that date.
- Keep port `3000` closed to the public once HTTPS works; Caddy reaches the API
  over the internal Docker network.
- Set a billing alarm at $5 and $20 in Billing → Budgets.
- Google Play Data safety requires encryption in transit, so release builds must
  use the `https://` URL, never the EC2 IP over HTTP.
