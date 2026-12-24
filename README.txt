Rajhans Impex • Heritage website

Open index.html in a browser. Keep the HTML files and the assets folder
together. The site can also run on a static web host without a build step.

Cloudflare Pages
  In Workers & Pages, choose Pages and import the GitHub repository.
  Use these settings for Git deployments.

  Project name            pravesh-website (match "name" in wrangler.jsonc)
  Production branch       main
  Framework preset        None
  Root directory          Leave blank (repository root)
  Build command           sh build.sh
  Build output directory  dist

  No package install or environment variables are needed. The script
  recreates dist/ with just the HTML, assets and health.txt. It rewrites
  internal page links in the published copy to avoid redirecting each
  visit from /about.html to /about. Edit the originals, never dist/.
  Pages serves 404.html for missing paths.

  To preview with Wrangler and a supported Node.js version, run
    sh build.sh
    npx wrangler@4 pages dev

  Git deployments run automatically on push. For a manual upload to
  the configured Pages project, run
    sh build.sh
    npx wrangler@4 pages deploy

Search visibility
  The 14 content pages allow indexing and link discovery by default.
  Only 404.html requests noindex. Cloudflare Pages also adds a noindex
  header to preview deployments automatically.

Pages
  index.html      Home, slider, client logos, credentials and product catalog
  about.html      Company history, founder, leadership biographies and mission
  products.html   Searchable product catalog
  product-*.html  Nine category pages with image galleries
  clients.html    Client directory and credentials
  contact.html    Chennai head office, opening hours, email and telephone

Updating leadership
  In about.html, each leadership member is an article with class="profile".
  Update the portrait in assets, the name, designation and biography in
  that article together. To add a member, duplicate an existing profile,
  give the biography panel a unique ID, and match it in the button's
  aria-controls attribute. Update the biography button's aria-label, too.

Content and assets
  The company biographies, client logos, credentials and product gallery
  photos are drawn from rajhansimpex.in. The homepage slider and the
  scroll-driven Supply across sectors images are illustrative.
