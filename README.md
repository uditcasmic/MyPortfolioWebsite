# Udit Kumar Portfolio

A personalized, responsive portfolio website for Udit Kumar built with plain HTML, CSS, and JavaScript. It is tailored for SDET, QA automation, and quality engineering opportunities.

## Project Structure

- `index.html` - home page: introduction, live checks and results
- `experience/`, `projects/`, `skills/`, `contact/` - one `index.html` per page
- The header, footer and chat markup is repeated in every page, so change it in all five
- `styles.css` - layout, color system, typography, responsiveness, and animation styles
- `script.js` - contact form, copy email, and portfolio assistant
- `checks.js` - the "Test this page" runner: six live checks, the box that shows what is being tested, and the bugs visitors can plant
- `motion.js` - page animations, all skipped when the visitor asks for reduced motion
- `assets/Udit_Kumar_SDET1.pdf` - downloadable resume linked from the website
- `assets/favicon.svg` - favicon used in browsers and deployment previews
- `data/portfolio-context.json` - grounded portfolio facts used by the assistant
- `netlify/functions/portfolio-chat.js` - serverless AI endpoint for portfolio Q&A
- `success.html` - thank-you page for hosted form submissions
- `404.html` - custom not-found page for static hosting
- `netlify.toml` - Netlify publish settings and response headers
- `robots.txt` - basic crawl directive

## How To Use

1. Run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`. The checks and assistant need a server, so opening the file directly is not enough.
2. Update any wording, links, or metrics if your resume changes.
3. Deploy it to GitHub Pages, Netlify, Vercel, or any static hosting platform when you are ready.

## Netlify Deployment

1. Push this project to a GitHub repository.
2. In Netlify, choose `Add new site` and import the repository.
3. Leave the publish directory as the project root, or let Netlify use the included `netlify.toml`.
4. Deploy the site. The contact form is already configured for Netlify Forms.
5. After the first deploy, test the form once from the live site so you can confirm submissions are appearing in Netlify.

## Portfolio Assistant Setup

1. Add `OPENAI_API_KEY` as an environment variable in Netlify.
2. Optionally add `OPENAI_PORTFOLIO_MODEL` if you want to override the default model of `gpt-5-mini`.
3. Update `data/portfolio-context.json` whenever your resume, experience, metrics, or availability changes.
4. Deploy the site so the assistant can use the Netlify function at `/.netlify/functions/portfolio-chat`.
5. During simple local static previews, the widget falls back to a grounded preview mode using the same portfolio data. For full AI behavior locally, use Netlify Dev with the same environment variables.

## Easy Customization Ideas

- Add your profile image in the hero section
- Add a dedicated projects page or blog section
- Connect the contact form to Formspree or a backend API
- Add screenshots, certifications, or recommendation snippets
- Extend the site with React or a CMS later if needed

## Notes

- When you change `styles.css`, `script.js`, `motion.js` or `checks.js`, raise the `?v=` number in the HTML files so returning visitors get the new version.
- The contact form is configured for Netlify Forms and falls back to opening the visitor's email app if hosted form submission is unavailable.
- Google Fonts are loaded from the web, so an internet connection helps the typography look exactly as designed.
