Rajhans Impex • Heritage website

Open index.html in a browser. Keep the HTML files and the assets folder
together. The site can also run on a static web host without a build step.

Cloudflare Workers (current deployment)
  In Workers & Pages, open pravesh-website and go to Settings > Builds.
  The connected Git repository uses these settings.

  Worker name             pravesh-website
  Production branch       main
  Root directory          /
  Build command           sh build.sh
  Deploy command          npx wrangler deploy

  The build recreates dist/ with the HTML, assets and health.txt.
  It changes internal links from /about.html to /about and so on.
  Edit the original files, never dist/. Wrangler serves dist/ as static
  assets and returns 404.html for missing paths. No server code is needed.

  To check the deployment locally without publishing, run
    sh build.sh
    npx wrangler@4 deploy --dry-run
    npx wrangler@4 dev

Cloudflare Pages (alternative)
  For a separate Pages project, choose framework preset None, build
  command sh build.sh and output directory dist at the repository root.
  Pages publishes the output automatically. The root wrangler.jsonc
  configures Workers. For a local Pages preview after building, run
    npx wrangler@4 pages dev dist

Search visibility
  The 14 content pages allow indexing and link discovery by default.
  Only 404.html requests noindex.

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
