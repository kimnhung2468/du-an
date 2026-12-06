/* MapLibre 6 chi con ban ES module (vendor/maplibre-gl.mjs, file worker maplibre-gl-worker.mjs nam canh).
   File nay nap no roi gan vao window.maplibregl de cac file cu van goi maplibregl.Map, maplibregl.MercatorCoordinate nhu truoc.
   Phai dat <script type="module" src="js/nap-maplibre.js"> TRUOC script module cua trang (module chay dung thu tu). */
import * as ml from '../vendor/maplibre-gl.mjs';
window.maplibregl = ml;
