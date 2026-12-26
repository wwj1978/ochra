// @ts-check
import { defineConfig } from 'astro/config';
import ochra from '@wwj1978/ochra';

// Options: ochra({ pages: { llms: false }, components: { Footer: 'src/components/Footer.astro' }, csp: { 'frame-src': ['https://…'] } })
export default defineConfig({
  integrations: [ochra()],
});
