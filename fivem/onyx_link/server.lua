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
