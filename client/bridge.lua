-- Framework + fuel bridge (ESX / QBCore / Qbox / standalone)
Bridge = {}

local function running(name)
    local s = GetResourceState(name)
    return s == 'started' or s == 'starting'
end

local framework = Config.Framework
if framework == 'auto' then
    if running('qbx_core') then framework = 'qbx'
    elseif running('qb-core') then framework = 'qb'
    elseif running('es_extended') then framework = 'esx'
    else framework = 'standalone' end
end
Bridge.Framework = framework

-- Character loaded state ------------------------------------------------------
local loaded = framework == 'standalone' or not Config.HideUntilLoaded

if framework == 'esx' then
    local ESX
    CreateThread(function()
        while not ESX do
            local ok, obj = pcall(function() return exports['es_extended']:getSharedObject() end)
            if ok then ESX = obj end
            Wait(500)
        end
        while true do
            if not loaded then
                local ok, v = pcall(function()
                    if type(ESX.IsPlayerLoaded) == 'function' then return ESX.IsPlayerLoaded() end
                    return ESX.PlayerLoaded
                end)
                if ok and v then loaded = true end
            end
            Wait(1000)
        end
    end)
    RegisterNetEvent('esx:playerLoaded', function() loaded = true end)
    RegisterNetEvent('esx:onPlayerLogout', function() loaded = not Config.HideUntilLoaded end)
elseif framework == 'qb' or framework == 'qbx' then
    CreateThread(function()
        while true do
            if LocalPlayer.state.isLoggedIn then loaded = true end
            Wait(1000)
        end
    end)
    RegisterNetEvent('QBCore:Client:OnPlayerLoaded', function() loaded = true end)
    RegisterNetEvent('QBCore:Client:OnPlayerUnload', function() loaded = not Config.HideUntilLoaded end)
    RegisterNetEvent('qbx_core:client:playerLoggedOut', function() loaded = not Config.HideUntilLoaded end)
end

function Bridge.IsLoaded() return loaded end

-- Fuel -------------------------------------------------------------------------
local FUEL_EXPORTS = { 'LegacyFuel', 'ps-fuel', 'cdn-fuel', 'lj-fuel', 'qs-fuelstations', 'okokGasStation', 'ti_fuel', 'x-fuel', 'myFuel', 'BigDaddy-Fuel' }
local fuelExport = false -- false = not searched yet, nil = none found

local function readExport(name, v)
    local ok, fuel = pcall(function() return exports[name]:GetFuel(v) end)
    if ok and type(fuel) == 'number' then return fuel end
end

function Bridge.GetFuel(v)
    local custom = Config.FuelResource
    if custom and custom ~= '' and custom ~= 'auto' then
        if running(custom) then
            local f = readExport(custom, v)
            if f then return f end
        end
        return GetVehicleFuelLevel(v)
    end
    local bag = Entity(v).state.fuel
    if type(bag) == 'number' then return bag end
    if fuelExport == false then
        fuelExport = nil
        for _, name in ipairs(FUEL_EXPORTS) do
            if running(name) then fuelExport = name break end
        end
    end
    if fuelExport then
        local f = readExport(fuelExport, v)
        if f then return f end
    end
    return GetVehicleFuelLevel(v)
end
