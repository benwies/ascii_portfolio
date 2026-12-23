# 0xbene.dev

A portfolio page over a koi pond painted in characters. Plain HTML, CSS and
JavaScript modules: no framework, no build step, no dependencies.

## Made with Claude

I am not a frontend developer, so the design and code of this page were built
with Claude. I brought the idea, gave feedback until it felt right, and the
homelab it describes is mine.

## Run it

    npm run dev      # http://localhost:3000, with the production headers
    npm run check    # security checks, run before pushing

Opening `index.html` directly does not work, browsers block modules on `file://`.

## Structure

    public/               everything that gets published
      index.html          content of all sections
      404.html
      css/                fonts, base, sections, homelab
      js/main.js          wiring
      js/config.js        shared constants and lily pad positions
      js/navigation.js    sections, tabs, keyboard
      js/season.js        night and winter, automatic or by switch
      js/label.js         pixel names under the lily pads
      js/postcard.js      the floating card of a friend's site
      js/404.js           the sleeping cat on wrong addresses
      js/pond/            dot renderer, fish, plants, scene, frame loop
      js/homelab/         node texts, painting, interaction
      fonts/              IBM Plex Mono (OFL), self hosted
    scripts/              local server and checks
    vercel.json           hosting and security headers

## Security

* Strict Content Security Policy: only files from this origin, no inline code,
  Trusted Types enforced
* No third party requests, no cookies, no tracking, no forms, no backend
* Headers against framing, MIME sniffing, referrer leaks and browser features
* Contact for reports in `/.well-known/security.txt` (renew before it expires)

Everything in `public/` is readable by anyone. Never add IP addresses,
hostnames, configs or open weaknesses.

## Deploy

Connect the repository to the Vercel project. `vercel.json` selects the
"Other" preset and serves `public/`.
