-- NoName Vehicle HUD 3.0
local vehicle, belt, visible, studio = 0, false, false, false
local cruise, cruiseVeh = nil, 0
local settings = {}
local KVP = 'nn_vehhud_settings_v3'

local function lang()
    local l = settings.lang ~= '' and settings.lang or Config.Locale
    return Locales[l] and l or 'en'
end
local function T(key, ...)
    local str = (Locales[lang()] or Locales.en)[key] or Locales.en[key] or key
    if select('#', ...) > 0 then return str:format(...) end
    return str
end
local function keyT(key) return ((Locales[Config.Locale] or Locales.en)[key]) or Locales.en[key] end

-- Settings (saved per player on their own PC) ------------------------------------
local function loadSettings()
    settings = {}
    for k, v in pairs(Config.Default) do settings[k] = v end
    local raw = GetResourceKvpString(KVP)
    if raw and raw ~= '' then
        local ok, saved = pcall(json.decode, raw)
        if ok and type(saved) == 'table' then
            for k, v in pairs(saved) do
                if Config.Default[k] ~= nil and type(v) == type(Config.Default[k]) then settings[k] = v end
            end
        end
    end
end

local function sendInit()
    SendNUIMessage({
        type = 'init', settings = settings, defaults = Config.Default, locale = Config.Locale,
        keys = { belt = Config.Keys.Seatbelt, cruise = Config.Keys.Cruise },
        beltEnabled = Config.Seatbelt.Enabled, cruiseEnabled = Config.Cruise.Enabled,
        warningSpeed = Config.Seatbelt.WarningSpeed, beltSound = Config.Seatbelt.WarningSound
    })
end

local function toast(text, kind) SendNUIMessage({ type = 'toast', text = text, kind = kind }) end
local function unitSpeed(ms)
    if settings.units == 'mph' then return math.floor(ms * 2.236936 + 0.5), 'mph' end
    return math.floor(ms * 3.6 + 0.5), 'km/h'
end

-- Vehicle helpers ----------------------------------------------------------------
local function supportsBelt(v)
    local c = GetVehicleClass(v)
    return c ~= 8 and c ~= 13 and c ~= 14 and c ~= 15 and c ~= 16 and c ~= 21
end
local function supportsCruise(v)
    local c = GetVehicleClass(v)
    return c ~= 13 and c ~= 15 and c ~= 16 and c ~= 21
end

-- Seatbelt -----------------------------------------------------------------------
local function setBelt(state, silent)
    belt = state
    SendNUIMessage({ type = 'belt', belt = belt, silent = silent, label = belt and T('buckled') or T('unbuckled') })
end

if Config.Seatbelt.Enabled then
    RegisterCommand('nn_seatbelt', function()
        local ped = PlayerPedId()
        local v = GetVehiclePedIsIn(ped, false)
        if v == 0 or not supportsBelt(v) or IsEntityDead(ped) then return end
        if vehicle ~= v then vehicle = v; belt = false end
        setBelt(not belt)
    end, false)
    RegisterKeyMapping('nn_seatbelt', keyT('key_belt'), 'keyboard', Config.Keys.Seatbelt)
end
exports('IsBuckled', function() return belt end)

-- Speed limiter ------------------------------------------------------------------
local function releaseCap(v)
    if v ~= 0 and DoesEntityExist(v) then
        local flat = GetVehicleHandlingFloat(v, 'CHandlingData', 'fInitialDriveMaxFlatVel')
        SetEntityMaxSpeed(v, (flat and flat > 0) and math.max(flat, 150.0) or 500.0)
    end
end

local function cruiseOff(silent)
    local was = cruise ~= nil
    releaseCap(cruiseVeh)
    cruise, cruiseVeh = nil, 0
    if was then
        SendNUIMessage({ type = 'cruise', speed = false })
        if not silent then toast(T('cruise_off'), 'off') end
    end
end

if Config.Cruise.Enabled then
    RegisterCommand('nn_cruise', function()
        if cruise then cruiseOff(); return end
        local ped = PlayerPedId()
        local v = GetVehiclePedIsIn(ped, false)
        if v == 0 or not supportsCruise(v) or IsEntityDead(ped) then return end
        if GetPedInVehicleSeat(v, -1) ~= ped then toast(T('cruise_driver'), 'off'); return end
        local s = GetEntitySpeed(v)
        if s * 3.6 < Config.Cruise.MinSpeed then
            local min = settings.units == 'mph' and math.floor(Config.Cruise.MinSpeed / 1.609 + 0.5) or math.floor(Config.Cruise.MinSpeed + 0.5)
            toast(T('cruise_slow', min, settings.units == 'mph' and 'mph' or 'km/h'), 'off')
            return
        end
        cruise, cruiseVeh = s, v
        SetEntityMaxSpeed(v, s)
        SendNUIMessage({ type = 'cruise', speed = s })
        toast(T('cruise_on', unitSpeed(s)), 'cruise')
    end, false)
    RegisterKeyMapping('nn_cruise', keyT('key_cruise'), 'keyboard', Config.Keys.Cruise)
end
exports('GetLimiter', function() return cruise end)

-- HUD Studio ---------------------------------------------------------------------
local function openStudio()
    if studio then return end
    studio = true
    SendNUIMessage({ type = 'studio', open = true, settings = settings, inVehicle = GetVehiclePedIsIn(PlayerPedId(), false) ~= 0 })
    SetNuiFocus(true, true)
end
RegisterCommand(Config.StudioCommand, openStudio, false)
for _, alias in ipairs(Config.StudioAliases or {}) do RegisterCommand(alias, openStudio, false) end

RegisterNUICallback('ready', function(_, cb) sendInit(); cb({ ok = true }) end)
RegisterNUICallback('save', function(data, cb)
    if type(data) == 'table' then
        for k, v in pairs(data) do
            if Config.Default[k] ~= nil and type(v) == type(Config.Default[k]) then settings[k] = v end
        end
        SetResourceKvp(KVP, json.encode(settings))
    end
    cb({ ok = true })
end)
RegisterNUICallback('close', function(_, cb)
    studio = false
    SetNuiFocus(false, false)
    cb({ ok = true })
end)

-- Main loop ----------------------------------------------------------------------
CreateThread(function()
    loadSettings()
    Wait(500)
    sendInit()
    local lastWhere = 0
    while true do
        local ped = PlayerPedId()
        local v = GetVehiclePedIsIn(ped, false)
        local dead = IsEntityDead(ped)
        if v ~= vehicle then
            vehicle = v
            if belt then setBelt(false, true) end
        end
        if cruise and (v ~= cruiseVeh or dead or GetPedInVehicleSeat(cruiseVeh, -1) ~= ped) then cruiseOff(true) end

        local show = v ~= 0 and not IsPauseMenuActive() and not dead and not LocalPlayer.state.nnHideHud and Bridge.IsLoaded()
        if show then
            local gear = GetVehicleCurrentGear(v)
            local back = GetEntitySpeedVector(v, true).y < -0.3
            local _, lightsOn, highbeams = GetVehicleLightsState(v)
            local msg = {
                type = 'update',
                speed = GetEntitySpeed(v),
                rpm = GetVehicleCurrentRpm(v),
                gear = back and 'R' or (gear > 0 and tostring(gear) or 'N'),
                fuel = Bridge.GetFuel(v),
                engineHealth = GetVehicleEngineHealth(v),
                engine = GetIsVehicleEngineRunning(v),
                lights = (highbeams == 1 or highbeams == true) and 2 or ((lightsOn == 1 or lightsOn == true) and 1 or 0),
                locked = GetVehicleDoorLockStatus(v) >= 2,
                belt = belt,
                hasBelt = Config.Seatbelt.Enabled and supportsBelt(v),
                cruise = cruise or false,
                heading = (-GetGameplayCamRot(0).z) % 360.0
            }
            local now = GetGameTimer()
            if now - lastWhere > 600 then
                lastWhere = now
                local c = GetEntityCoords(ped)
                local s1, s2 = GetStreetNameAtCoord(c.x, c.y, c.z)
                msg.street = GetStreetNameFromHashKey(s1)
                msg.cross = s2 ~= 0 and GetStreetNameFromHashKey(s2) or ''
                msg.zone = GetLabelText(GetNameOfZone(c.x, c.y, c.z))
                msg.time = ('%02d:%02d'):format(GetClockHours(), GetClockMinutes())
            end
            SendNUIMessage(msg)
        elseif visible then
            SendNUIMessage({ type = 'hide' })
            lastWhere = 0
        end
        visible = show
        Wait(show and Config.Refresh or 300)
    end
end)

-- Block exit while buckled + ejection on hard crashes when unbuckled ----------------
CreateThread(function()
    -- lastSpeed/lastVel/lastBody are a sample refreshed every 100 ms, so a crash spread over a few frames is still caught.
    -- An ejection needs ALL of: enough speed before, a big share AND a big amount of speed lost, a real collision and real body damage.
    -- Curbs, small bumps, scraping a wall or landing a jump never qualify.
    local lastSpeed, lastVel, lastBody, nextSample = 0.0, vector3(0, 0, 0), 1000.0, 0
    local S = Config.Seatbelt
    local minLoss = (S.EjectMinLoss or 50.0) / 3.6
    local minDamage = S.EjectMinDamage or 25.0
    while true do
        local ped = PlayerPedId()
        local v = GetVehiclePedIsIn(ped, false)
        if S.Enabled and v ~= 0 and not IsEntityDead(ped) then
            if belt and S.BlockExit then
                DisableControlAction(0, 75, true)
                DisableControlAction(27, 75, true)
            end
            local speed = GetEntitySpeed(v)
            local body = GetVehicleBodyHealth(v)
            if S.Ejection and not belt and supportsBelt(v) and lastSpeed * 3.6 >= S.EjectMinSpeed
                and (lastSpeed - speed) >= minLoss and (lastSpeed - speed) / lastSpeed >= S.EjectDecel
                and HasEntityCollidedWithAnything(v) and (lastBody - body) >= minDamage then
                local co = GetEntityCoords(ped)
                local fw = GetEntityForwardVector(v)
                SetEntityCoords(ped, co.x + fw.x, co.y + fw.y, co.z + 0.47, true, true, true, false)
                SetEntityVelocity(ped, lastVel.x, lastVel.y, lastVel.z)
                Wait(1)
                SetPedToRagdoll(ped, 2500, 2500, 0, false, false, false)
                speed, nextSample = 0.0, 0
            end
            local now = GetGameTimer()
            if now >= nextSample then
                lastSpeed, lastVel, lastBody, nextSample = speed, GetEntityVelocity(v), body, now + 100
            end
            Wait(0)
        else
            lastSpeed, lastBody = 0.0, 1000.0
            Wait(300)
        end
    end
end)

AddEventHandler('onResourceStop', function(name)
    if name ~= GetCurrentResourceName() then return end
    if studio then SetNuiFocus(false, false) end
    if cruise then releaseCap(cruiseVeh) end
end)
