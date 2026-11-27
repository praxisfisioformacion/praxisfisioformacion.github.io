import {defineConfig} from 'astro/config';
const domain = 'praxisfisioformacion.eu';
const url = new URL(process.env.PAGE_URL || 'https://' + domain + '/');
if (url.hostname === domain) url.protocol = 'https:';
export default defineConfig({site:url.origin, base:url.pathname, trailingSlash:'always'});
