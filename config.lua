Config = {}

Config.Locale = 'en'                 -- 'en' or 'fr' (players can also switch language in /carhud)
Config.Framework = 'auto'            -- 'auto' | 'esx' | 'qb' | 'qbx' | 'standalone'
Config.HideUntilLoaded = true        -- hide the HUD until the character is loaded (ESX / QBCore / Qbox)

-- Default keys (players can rebind them: GTA Settings > Key Bindings > FiveM)
Config.Keys = {
    Seatbelt = 'B',
    Cruise   = 'J'
}

Config.Seatbelt = {
    Enabled       = true,
    BlockExit     = true,            -- cannot leave the vehicle while buckled
    -- Ejection: an unbuckled player flies through the windshield only on a HARD crash.
    -- All four conditions must be true within 100 ms, so bumps, curbs and scrapes never eject.
    Ejection       = true,
    EjectMinSpeed  = 90.0,           -- km/h before the impact
    EjectMinLoss   = 55.0,           -- km/h lost in the impact
    EjectDecel     = 0.60,           -- share of the speed lost (0.60 = 60 %)
    EjectMinDamage = 25.0,           -- body damage taken in the impact (body health is 0-1000)
    WarningSpeed  = 15,              -- km/h, warning (red HUD + beep) above this speed when unbuckled
    WarningSound  = true
}

-- Speed limiter: press the key to lock your current speed as a maximum.
-- You still drive yourself (throttle, brake, steering); you just cannot go faster. Press again to release.
Config.Cruise = {
    Enabled  = true,
    MinSpeed = 20.0                  -- km/h, minimum speed to engage
}

Config.Refresh = 80                  -- ms between HUD updates while driving
Config.StudioCommand = 'carhud'      -- opens the HUD Studio
Config.StudioAliases = { 'hudcar', 'vehhud' }

-- Fuel: 'auto' reads the "fuel" statebag (ox_fuel, Renewed-Fuel) or the GetFuel export of
-- LegacyFuel, ps-fuel, cdn-fuel, lj-fuel, qs-fuelstations, okokGasStation... Or put a resource name here.
Config.FuelResource = 'auto'

-- Defaults for new players. Each player can change everything with /carhud (saved on their own PC).
Config.Default = {
    style    = 'flux',               -- flux | phantom | holo | carbon | orbit | horizon | chrono | apex | glass | halo | aero
    accent   = '#65a1ff',
    scale    = 1.0,
    opacity  = 1.0,
    ax       = 0.985,                -- horizontal position: 0 = left edge, 1 = right edge
    ay       = 0.965,                -- vertical position: 0 = top, 1 = bottom
    units    = 'kmh',                -- kmh | mph
    lang     = '',                   -- '' = Config.Locale
    compass  = true,
    street   = true,
    clock    = true,
    streaks  = true,                 -- speed lines
    shift    = true,                 -- shift lights
    sound    = true,                 -- seatbelt beep
    enabled  = true
}
