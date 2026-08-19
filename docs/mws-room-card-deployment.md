# MWS Room Card deployment

1. Copy `www/mws/cards/mws-room-card.js` to `/config/www/mws/cards/mws-room-card.js`.
2. Register `/local/mws/cards/mws-room-card.js?v=1.0.0` as a JavaScript Module in Home Assistant dashboard resources.
3. Hard refresh each Home Assistant origin used by administrators (local IP and external domain if both are used).
4. Use `custom:mws-room-card` in Building Control room overview cards.
