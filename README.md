# SENARA

A concept website for a fictional Indonesian architecture studio by Whayra Studio. Explore Villa Aruna in 3D, browse two photographic projects, or walk through a simulated consultation. English, Indonesian and Arabic are available.

## Local development

Run `npm run dev` with Node.js 22 or later and Python 3. Open [localhost:8080](http://localhost:8080/). Run `npm test` to check links, translations, deployment metadata and the 3D model.

## Publishing

Run `npm run publish:static` and serve `dist/` at the domain root. The Vercel configuration uses this build and the production hostname for canonical links. Set `SENARA_SITE_URL` to override the public origin. No third-party runtime requests are required to load the site.

The default consultation is a simulation. Contact details and the project specifications are illustrative. To adapt for a real practice, replace the sample details in `src/studio.js` and supply `SENARA_EMAIL` or `SENARA_WHATSAPP` (international digits only) at build time. The resulting links open drafts for the visitor to send. They do not automatically reserve appointments.

## Assets

The model, poster and study render can be rebuilt with Blender 5.1 using `blender -b -P src/aruna.py -P src/render-poster.py` and `blender -b -P src/aruna.py -P src/maquette.py`. The bundled Three.js and font licenses are in `vendor/` and `assets/`.
