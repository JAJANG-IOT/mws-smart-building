/*
 * MWS Global Runtime Entry
 *
 * Source remains modular for maintainability. This entry is intended to be
 * bundled into one deployable `mws-global.js` file for Home Assistant.
 */

import './core/mws-font-loader.js';
import './core/mws-weather-responsive.js';
import './core/mws-weather-short-viewport.js';
import { MWS_GLOBAL } from './core/mws-global.js';
import { openMwsWeatherDetails, version as weatherDetailsVersion } from './modules/mws-weather-details.js';

import './cards/mws-action-panel.js';
import './cards/mws-alerts-card.js';
import './cards/mws-room-card.js';
import './cards/mws-schedule-card.js';
import './cards/mws-summary-card.js';
import './cards/mws-time-wheel-card.js';
import './cards/mws-weather-card.js';

MWS_GLOBAL.weather = Object.assign(MWS_GLOBAL.weather || {}, {
  openDetails: openMwsWeatherDetails,
  detailsVersion: weatherDetailsVersion,
});

if (typeof globalThis !== 'undefined') {
  globalThis.MWS = Object.assign(globalThis.MWS || {}, MWS_GLOBAL);
}

console.info(`[MWS Global Runtime] v${MWS_GLOBAL.version} loaded`);

export { MWS_GLOBAL, openMwsWeatherDetails };
