# JP Workspace

Practical tools for chat and phone agents, created by John Paul Lacaron.

JP Workspace reduces repetitive work with a Five9 chat formatter and payoff response tools. It includes a home page, eight brand service numbers, responsive layouts, and a remembered light or dark theme.

## Upload this package

1. Extract `JP-Workspace-GitHub-Vercel.zip` on your computer.
2. Open https://github.com/new and create a repository named `jp-workspace`.
3. Choose your preferred source-code visibility. Private keeps the repository visible to its allowed users; Vercel website access is separate.
4. Leave the options to add a README, license, and gitignore unchecked, then create the repository. This package already includes a README and gitignore.
5. In the empty repository, choose **uploading an existing file**. If files already exist, choose **Add file > Upload files**.
6. Upload the extracted files, not the ZIP and not a containing folder. `index.html`, `app.js`, `style.css`, `favicon.svg`, `vercel.json`, and `README.md` should appear directly at the top of the repository. Include `.gitignore` too if it is visible.
7. Use `Initial JP Workspace release` as the commit message and commit the files.

## Deploy with Vercel

1. Open https://vercel.com/new and sign in.
2. Connect GitHub if asked, granting access to the `jp-workspace` repository.
3. Find that repository under **Import Git Repository** and choose **Import**.
4. Use these settings:

| Setting | Value |
| --- | --- |
| Project name | `jp-workspace` or another available name |
| Framework Preset | **Other** |
| Root Directory | Repository root, `./` |
| Build Command | Empty; no build step |
| Output Directory | `.` |
| Install Command | Empty; no dependency installation |
| Environment variables | None |

`vercel.json` supplies the framework, build, install, and output settings. If a Build Command override appears, leave it empty. Do not enter `npm run build` and do not set the output directory to `dist` for this package.

5. Select **Deploy**.
6. When deployment finishes, open the production URL shown by Vercel. Its actual address depends on the available project name.

You do not need to enable GitHub Pages when using Vercel.

## Check the deployed website

- Confirm the home page and its creator story load.
- Open Chat formatter, load the fictional example, and copy its output.
- Check that timestamps start off and chat termination starts on.
- Open PIF Quote and test an amount and quote date.
- Open Pay Off and test a fictional customer, amount, authorization date, debit date, and four account digits. Check the generated dates and brand number before copying.
- Check all eight brand choices.
- Switch light and dark mode, then reload to check the preference.
- Resize the browser into a narrow window.
- Check direct links ending in `#chat-formatter`, `#pif-quote`, and `#pay-off`.
- If you intend to share the site, open its production URL in a private browser window to check visitor access.

Functional behavior was checked before packaging. Live Vercel deployment and visual browser verification remain to be completed.

## Updating the website

Replace the changed files in the GitHub repository and commit the update. Vercel's GitHub integration deploys changes on the configured production branch, usually `main`. Preview branches can have separate deployment URLs.

For future updates, replace every file included in the new release so the HTML, stylesheet, and JavaScript remain in sync.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Website pages and form markup |
| `style.css` | Layouts, compact windows, and light/dark themes |
| `app.js` | Transcript parsing, role detection, response generation, navigation, theme settings, and copy controls |
| `favicon.svg` | Browser-tab icon |
| `vercel.json` | Static deployment settings and response headers |
| `.gitignore` | Excludes local metadata, environment files, and dependencies |
| `README.md` | These instructions |

This is a static site. It requires no Node.js installation, package installation, backend server, database, API key, or runtime environment variable to deploy. `app.js` and `style.css` are editable source files.

## Data handling

The tools process entered customer details in the open browser tab. They do not send those details to an application server or save them in browser storage. Theme preference and brand phone settings are stored locally. Closing or reloading the page clears customer inputs. Copy controls write only the selected response or transcript to the clipboard.

The included example conversation is fictional. No actual customer conversation is included in this package. Brand names and phone numbers were supplied by the creator and remain editable in the tool.

## Troubleshooting

- **404 at the home page:** Check that `index.html` is at the repository root and the Output Directory is `.`. Do not upload the ZIP itself or an extra enclosing folder.
- **Missing styling or inactive buttons:** Confirm `style.css` and `app.js` were uploaded beside `index.html`, with the exact same filenames.
- **An npm/build error:** Set Framework Preset to Other and leave Build Command and Install Command empty. This package does not contain a `package.json`.
- **Paste button permission denied:** Click the input box and use Ctrl+V. The formatter also works with a manual paste.
- **Visitor asked to log in:** Check Vercel's deployment protection settings and ensure you are sharing the intended production URL.

Official references:

- https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- https://vercel.com/docs/builds/configure-a-build
- https://vercel.com/docs/project-configuration/vercel-json
- https://vercel.com/docs/git/vercel-for-github
