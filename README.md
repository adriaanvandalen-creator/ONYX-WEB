# ONYX RP website

Public website, package store, player accounts and staff dashboard for the ONYX RP FiveM server.
Built with Next.js 15, TypeScript, Tailwind, Prisma and MySQL or MariaDB.

- `ADMIN_GUIDE.md` explains the dashboard in plain language.
- `ASSUMPTIONS.md` lists the choices made while building, and what to check before launch.
- `PHOTO_CREDITS.md` lists the photographers.

## Run it on your computer

You need Node.js 20.9 or newer.

1. `npm install`
2. Copy `.env.example` to `.env`. Fill in `AUTH_SECRET`, `SERVER_API_KEY` and `CRON_SECRET` with random text of 32 characters or more.
3. Fill in `DATABASE_URL` with the address of an empty MySQL or MariaDB database. See Database below.
4. `npm run db:deploy` creates the tables.
5. `npm run db:seed` adds the packages, rules, news and a test admin. It prints the admin password once.
6. `npm run dev`, then open http://localhost:3000. Staff sign in at `/signin`.

Other commands: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run db:studio`.
Stop `npm run dev` before you run `npm run build`: both write to `.next`. To keep it running, set `NEXT_DIST_DIR` to another folder name for the build.

## Environment variables

The server refuses to start when a required value is missing or wrong. None of these reach the browser.

| Variable | What it is for |
| --- | --- |
| `APP_URL` | Public address, without a slash at the end |
| `DATABASE_URL` | MySQL or MariaDB connection string, starting with `mysql://` |
| `AUTH_SECRET` | Signs sessions and upload links. 32 characters or more |
| `AUTH_TRUST_HOST` | `true` behind your own proxy or in Docker |
| `TRUSTED_PROXY_COUNT` | How many proxies sit in front of the app. Used to find a visitor's real IP |
| `AUTH_DISCORD_ID`, `AUTH_DISCORD_SECRET` | Discord sign-in. Players cannot sign in without them |
| `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID` | The bot that gives roles and sends messages, and your server's ID |
| `OWNER_DISCORD_IDS` | Discord user IDs that become owner when they sign in, separated by commas |
| `PAYMENT_PROVIDER` | `mock`, `payfast` or `paystack`. The dashboard can override it |
| `ALLOW_MOCK_PAYMENTS` | Leave `false` on the live site |
| `PAYFAST_MERCHANT_ID`, `PAYFAST_MERCHANT_KEY`, `PAYFAST_PASSPHRASE` | From PayFast, Settings, Integration. Subscriptions need the passphrase |
| `PAYFAST_SANDBOX` | `true` for test payments at PayFast |
| `PAYSTACK_SECRET_KEY` | From Paystack, Settings, API Keys |
| `FIVEM_SERVER_ADDRESS` | Optional. Overrides the address in the dashboard |
| `SERVER_API_KEY` | The key your game server uses |
| `CRON_SECRET` | The key for the nightly job |
| `RESEND_API_KEY` or `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Email. With neither, nothing is sent: in development each email is saved in `storage/outbox`, and the live site only logs a warning |
| `EMAIL_FROM` | Sender name and address |
| `STORAGE_DRIVER`, `STORAGE_LOCAL_DIR` | `local` keeps uploads on disk, `s3` uses a bucket |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | The bucket |
| `MEDIA_HOSTS` | Extra image hosts, separated by commas. Build again after a change |
| `ANALYTICS_SRC`, `ANALYTICS_DOMAIN` | Optional address of a visitor statistics script, and your domain. It loads only after a visitor agrees. Build again after a change |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shared rate limits. Needed on Vercel |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | The test admin. Leave the password empty to get a random one |
| `SEED_PLAYER_EMAIL`, `SEED_PLAYER_PASSWORD` | A test player, made only when the password is filled in. Works only with `npm run dev` on your own computer |

## Database

The website keeps everything in one MySQL or MariaDB database: accounts, applications, packages, payments, rules, news and settings.

- On VibeGames: open Databases, create one for the website, click Connection string and copy the URI. Do not use the database of your game server.
- Add `?connection_limit=10&sslaccept=accept_invalid_certs` to the end. The first part limits how many connections one copy of the website opens. The second encrypts the traffic. VibeGames signs its own certificate, so the website cannot check who is on the other side.
- If you reset the password in the panel, change it in `.env` too and restart the website.
- Make a backup before every update. In phpMyAdmin, open the database and choose Export.

To change the structure, edit `prisma/schema.prisma` with `DATABASE_URL` pointing at a database on your own computer (XAMPP has one) and run `npm run db:migrate`. That command makes a temporary second database, which a VibeGames login may not do. Then point `DATABASE_URL` at the real one and run `npm run db:deploy`.

`tests/database.test.ts` runs payments, invoices and applications against a real database. It writes, so it needs an empty one of its own in `TEST_DATABASE_URL`, and is skipped without it.

## Discord

1. Create an application at discord.com/developers/applications.
2. Under OAuth2, add the redirect `<APP_URL>/api/auth/callback/discord`. Copy the client ID and secret.
3. Under Bot, reset the token and copy it. Leave the privileged intents off, the site does not use them. Keep "Requires OAuth2 Code Grant" off too, or Discord refuses the invite. Under OAuth2, URL Generator, tick `bot`, then View Channels, Send Messages, Embed Links, Manage Roles and Create Invite. Open the link it makes to invite the bot.
4. In your server's role list, drag the bot's role above the package roles. Discord blocks role changes otherwise.
5. Paste each package's role ID in the dashboard under Packages.
6. Optional: under Settings, Server and Discord, add the whitelist role and the channel for personal invites.

When staff approve an application, the bot makes an invite that works once, for a week, only for that player's Discord account, and gives them the whitelist role as they join. The player gets it by email and on their application page. Discord does not let a bot message people who share no server with it, so set up email before you launch.

## Staff access

Owners add staff in the dashboard under Staff access, by Discord user ID, and tick the pages each person may open. Somebody who never signed in gets their access at their first Discord sign-in. Every page and every API route checks it again on the server.

## Payments

- PayFast gets its notification address with each payment: `<APP_URL>/api/webhooks/payfast`. It must be reachable from the internet.
- In Paystack, set the webhook to `<APP_URL>/api/webhooks/paystack`. Paystack cannot bill quarterly.
- Make one sandbox payment, one cancellation and one refund before you switch to live keys.

## Vercel

1. Create an S3 bucket. Vercel has no disk that lasts. Your VibeGames database can stay where it is.
2. Add the variables above, with `STORAGE_DRIVER=s3` and the Upstash values. Use `connection_limit=3` in `DATABASE_URL`, because Vercel runs many copies at once.
3. Deploy. If the live database is a new one, run `npm run db:deploy` and `npm run db:seed` once with its address.
4. `vercel.json` already runs the nightly job at 02:15 South African time and puts the website in Cape Town, close to the database. Every page asks the database several questions, so do not move it to another continent.

## Docker

Set `DB_PASSWORD` (letters and numbers only) in `.env` next to the other values, then:

```
docker compose up -d --build
docker compose run --rm migrate npx prisma db seed
```

This starts the database, the migrations, the website and the nightly job. Put a proxy with HTTPS in front of it.

## FiveM

Copy `fivem/onyx_link` into your server's `resources` folder and add this to `server.cfg`:

```
set onyx_site_url "https://your-site.co.za"
set onyx_api_key "the SERVER_API_KEY value"
ensure onyx_link
```

Use `set`, not `sets`. `sets` shows the key to everybody.

The resource checks each player's package when they join, keeps the answer, refreshes it every 10 minutes, adds `/link CODE`, and publishes `Queue` and `Uptime`. FiveM does not report those two itself.

### The API it uses

`GET /api/v1/entitlements/license:abc123` with `Authorization: Bearer <SERVER_API_KEY>` answers 200:

```json
{ "identifier": "license:abc123", "tier": "VVIP+", "tierSlug": "vvip-plus", "active": true, "expiresAt": "2026-07-01T10:00:00.000Z",
  "perks": { "carsPerMonth": 2, "carsRemaining": 1, "walkInMlo": true, "priorityQueue": true } }
```

Without a package it answers 404 and `{ "active": false }`. `license:`, `steam:`, `discord:` and `fivem:` identifiers work. The limit is 30 calls a minute for each player.

`POST /api/v1/link` with `{ "code": "A4K9PX", "identifiers": ["license:abc123"] }` links a game account to the website account that made the code.

### server.lua

```lua
--[[
  onyx_link: checks each player's website package, caches it, adds /link, and
  publishes the queue and uptime for the website's status display.

  server.cfg, above "ensure onyx_link":
    set onyx_site_url "https://your-site.co.za"
    set onyx_api_key  "the SERVER_API_KEY from the website"

  Use "set". "sets" would show the key to everybody in the server list.
]]

local SITE = GetConvar('onyx_site_url', ''):gsub('/+$', '')
local KEY = GetConvar('onyx_api_key', '')
local REFRESH_MINUTES = 10

local startedAt = os.time()
local cache = {}      -- [player id] = entitlement
local lastLink = {}   -- [player id] = os.time() of the last /link
local queueCount = 0

-- FiveM hands the body of a failed request over as 'HTTP 409: {...}' in errorData.
local function decode(text, errorData)
  local raw = text or (errorData and tostring(errorData):match('{.*}'))
  if not raw or raw == '' then return {} end
  local ok, data = pcall(json.decode, raw)
  return ok and type(data) == 'table' and data or {}
end

-- cb(status, data). Retries three times when the website is busy or away.
local function request(method, path, body, cb, attempt)
  attempt = attempt or 1
  PerformHttpRequest(SITE .. path, function(status, text, _, errorData)
    if (status == 0 or status == 429 or status >= 500) and attempt < 3 then
      SetTimeout(attempt * 3000, function() request(method, path, body, cb, attempt + 1) end)
      return
    end
    cb(status, decode(text, errorData))
  end, method, body and json.encode(body) or '', {
    ['Authorization'] = 'Bearer ' .. KEY,
    ['Content-Type'] = 'application/json',
  })
end

-- Only the identifiers the website can use. IP addresses never leave the server.
local function identifiersOf(src)
  local list = {}
  for _, id in ipairs(GetPlayerIdentifiers(src)) do
    local kind = id:match('^(%w+):')
    if kind == 'license' or kind == 'steam' or kind == 'fivem' or kind == 'discord' then list[#list + 1] = id end
  end
  -- The Rockstar licence is always there, so it is asked for first.
  table.sort(list, function(a, b) return (a:find('^license:') and 0 or 1) < (b:find('^license:') and 0 or 1) end)
  return list
end

-- Looks up one identifier. cb(entitlement), or cb(nil) when the website cannot be reached.
local function lookup(identifier, cb)
  request('GET', '/api/v1/entitlements/' .. identifier, nil, function(status, data)
    if status == 200 then return cb(data) end
    if status == 404 then return cb({ active = false }) end
    print(('[onyx_link] Lookup failed with status %s'):format(status))
    cb(nil)
  end)
end

-- Tries the player's identifiers in turn and keeps the first active package.
local function refresh(src, cb)
  local ids, i = identifiersOf(src), 0
  local function try()
    i = i + 1
    if not ids[i] then
      cache[src] = { active = false }
      TriggerEvent('onyx:entitlement', src, cache[src])
      if cb then cb(cache[src]) end
      return
    end
    lookup(ids[i], function(data)
      if data == nil then -- Website away: keep what we knew.
        if cb then cb(cache[src]) end
        return
      end
      if not data.active then return try() end
      cache[src] = data
      TriggerEvent('onyx:entitlement', src, data)
      if cb then cb(data) end
    end)
  end
  try()
end

local function say(src, message)
  TriggerClientEvent('chat:addMessage', src, { args = { 'ONYX', message } })
end

AddEventHandler('playerJoining', function()
  refresh(source)
end)

AddEventHandler('playerDropped', function()
  cache[source], lastLink[source] = nil, nil
end)

RegisterCommand('link', function(src, args)
  if src == 0 then return print('Use /link in the game, not in the console.') end
  local code = (args[1] or ''):upper()
  if not code:match('^%w%w%w%w%w%w$') then return say(src, 'Get your code on the website under My Account, then type /link CODE') end
  if os.time() - (lastLink[src] or 0) < 5 then return say(src, 'Wait a few seconds and try again.') end
  lastLink[src] = os.time()
  request('POST', '/api/v1/link', { code = code, identifiers = identifiersOf(src) }, function(status, data)
    if status ~= 200 then return say(src, data.error and data.error.message or 'The website did not answer. Try again in a minute.') end
    say(src, 'Your account is linked.')
    refresh(src, function(e)
      if e and e.active then say(src, ('Your %s perks are on.'):format(e.tier)) end
    end)
  end)
end, false)

-- For your other scripts:
--   exports.onyx_link:GetEntitlement(source)        -> { active, tier, tierSlug, expiresAt, perks } or nil
--   exports.onyx_link:HasPerk(source, 'walkInMlo')  -> true or false
--   exports.onyx_link:Lookup('license:abc', cb)     -> for queue scripts, before the player is in
--   exports.onyx_link:SetQueue(12)                  -> shows on the website
exports('GetEntitlement', function(src) return cache[tonumber(src)] end)
exports('HasPerk', function(src, perk)
  local e = cache[tonumber(src)]
  local value = e and e.active and e.perks and e.perks[perk]
  return value == true or (type(value) == 'number' and value > 0)
end)
exports('Lookup', lookup)
exports('SetQueue', function(n)
  queueCount = math.max(0, math.floor(tonumber(n) or 0))
  SetConvarServerInfo('Queue', tostring(queueCount))
end)

local function uptime()
  local s = os.time() - startedAt
  local d, h, m = s // 86400, (s % 86400) // 3600, (s % 3600) // 60
  if d > 0 then return ('%dd %dh'):format(d, h) end
  if h > 0 then return ('%dh %dm'):format(h, m) end
  return ('%dm'):format(m)
end

CreateThread(function()
  if SITE == '' or KEY == '' then
    print('^1[onyx_link] Set onyx_site_url and onyx_api_key in server.cfg.^7')
    return
  end
  -- Covers a restart of this resource while players are in the city.
  for _, id in ipairs(GetPlayers()) do refresh(tonumber(id)); Wait(100) end
  local minutes = 0
  while true do
    SetConvarServerInfo('Queue', tostring(queueCount))
    SetConvarServerInfo('Uptime', uptime())
    Wait(60000)
    minutes = minutes + 1
    if minutes % REFRESH_MINUTES == 0 then
      for _, id in ipairs(GetPlayers()) do refresh(tonumber(id)); Wait(250) end
    end
  end
end)
```

## How money is handled

- Only a verified notification from the gateway gives somebody perks. Each one is processed once, however often it is sent.
- A new package price applies to new subscribers only. Existing ones keep theirs until you move them.
- A missed renewal leaves the perks on for three days.
