fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'noname_vehiclehud'
author 'NoName Scripts'
description 'NoName Vehicle HUD 3.0 - 11 styles, in-game HUD Studio, seatbelt, speed limiter, compass (ESX / QBCore / Qbox / standalone)'
version '3.0.0'

ui_page 'html/index.html'

shared_scripts {
    'config.lua',
    'locales/*.lua'
}

client_scripts {
    'client/bridge.lua',
    'client/main.lua'
}

files {
    'html/index.html',
    'html/style.css',
    'html/i18n.js',
    'html/app.js',
    'html/belt.wav',
    'html/fonts/*.woff2'
}

escrow_ignore {
    'config.lua',
    'locales/*.lua'
}
