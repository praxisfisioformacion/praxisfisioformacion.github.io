import {defineConfig} from 'astro/config';
const url = new URL(process.env.PAGE_URL || 'https://praxisfisioformacion.github.io/');
export default defineConfig({site:url.origin, base:url.pathname, trailingSlash:'always'});
