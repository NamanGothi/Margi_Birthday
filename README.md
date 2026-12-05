# Margi's Pastel Birthday Surprise

A responsive React + Vite birthday website with a soft pastel blush, cream, lavender and sage palette.

## Features
- Opening screen: "Happy Birthday, Margi" and an **Open Your Surprise** button.
- One person's wish is shown at a time. The next wish appears only after clicking **Unwrap Another Wish**.
- 20 wish slots maximum. You can reorder wishes with the up/down controls, remove unwanted pages or switch a page off in **Edit wishes**.
- Edit each person's name, relationship, title, message, memory caption and sign-off.
- Add an individual photo to each wish page.
- Final family message screen.
- Export/import website content as JSON.
- Responsive on mobile and laptop.

## 1. Download and extract
Download the ZIP, extract it, and open the extracted `margi_pastel_birthday_website` folder.

## 2. Run on your computer
Install Node.js LTS from https://nodejs.org if it is not already installed.

Open Terminal / Command Prompt inside this folder and run:

```bash
npm install
npm run dev
```

Open the local address printed in the terminal (usually http://localhost:5173).

## 3. Fill all wishes
- Open the website and click the gear icon (top right) to edit the recipient name, opening message and final message.
- Click **Edit wishes** on a wish page.
- Fill each person's name, relationship, heading, birthday message, memory caption and sign-off.
- Add a photo for each person.
- Remove unused pages using the trash icon, or switch off a page using its toggle.
- There are up to 20 slots maximum.
- Upload a piano audio file in Settings if you want background music. Browsers require a user interaction before music can play.

## 4. Important: publish the final content so Margi can see it
The editor saves changes in your current browser only. Margi cannot see browser-local changes on her device.

After finishing the content:
1. Open Settings and click **Export website content**. This downloads `content.json`.
2. Copy the downloaded `content.json` into the project's `public` folder, replacing the existing `public/content.json`.
3. The editor stores uploaded photos inside the exported JSON as data URLs. Keep the exported JSON file intact. Large photo collections can make the JSON large; resize photos before uploading if needed.
4. The website automatically loads `public/content.json` for first-time visitors. You do not need to edit the React code. Existing browser-local edits take priority on that same browser, so test the published link in a private/incognito window to see the exact published version.

## 5. Deploy free with GitHub + Vercel
1. Create a free GitHub account: https://github.com
2. Create a new public or private repository.
3. Upload the extracted project files and folders to the repository (upload the contents of the project folder, not the ZIP itself).
4. Create a free Vercel account: https://vercel.com/signup and connect GitHub.
5. In Vercel choose **Add New → Project**, import your repository.
6. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
7. Click **Deploy**. Vercel will provide a public `*.vercel.app` link.
8. Open that link on a phone in a private/incognito window to verify the opening screen and all 15/remaining wishes.

## Updating after deployment
Whenever you change the letters/photos:
1. Export content again and replace `public/content.json`.
2. Commit/push the change to GitHub.
3. Vercel automatically redeploys the site.

## Notes
- Vercel's Hobby plan is free for personal, non-commercial projects, subject to its current usage limits and terms.
- The site uses Google Fonts and a remote Unsplash placeholder image on the intro screen. Replace that intro image with your own photo if desired.
- The piano audio selected in your browser is not automatically published to visitors. To publish music, place a licensed audio file in `public` (for example `public/piano.mp3`) and update the audio element to use `/piano.mp3` before deploying.

## Red Velvet theme
The visual theme is defined in `src/styles.css`. It uses cranberry red, muted rose, warm ivory and antique-gold accents. The font loading is in `index.html` (Cormorant Garamond + Manrope). To change only the colors later, edit the palette variables near the top of `src/styles.css`; to change the font, update the Google Fonts link in `index.html` and the matching `font-family` declarations in `src/styles.css`.


## Owner preview vs Margi's public gift version
- Run `npm run dev` while editing: the Edit wishes and Settings controls are visible for the owner.
- A production build (`npm run build`, including the Vercel deployment) is the gift-only version. It hides Edit wishes, Settings, upload/import/export controls and the owner preview footer. The music on/off control remains visible.
- Production always loads `public/content.json` and does not use a visitor's localStorage draft. This prevents Margi's browser from showing the owner's unfinished local edits.

## Music
Music and music upload controls are removed from this build. No audio file is required.

## Final publishing checklist
1. Finish letters, photos and text while running `npm run dev`.
2. Click Export website content and replace `public/content.json` with the downloaded file.
3. Music controls have been removed from this version; no MP3 is required.
4. Run `npm run build` and check the production preview with `npm run preview`.
5. Deploy the updated project to Vercel. The live version is the public gift-only view.


## Photo upload stability
Photo uploads are resized to at most 1200px on the longest edge and converted to JPEG at 76% quality before being saved into the letter data. This prevents large original phone images from exhausting browser memory. If localStorage quota is reached, the app displays a warning: export the content and use the exported `content.json` for publishing. For 15 very high-detail photos, keep the photos moderate in size; browser localStorage has a limited quota.


## Exact public deployment steps (gift-only)
1. On your owner computer, run `npm run dev`, open Settings and choose **Export website content**.
2. Copy that exported `content.json` into this project's `public/content.json` (replace it). This is the crucial step: the deployed build reads this file, not your local browser storage.
3. Run `npm run build`. If it finishes successfully, run `npm run preview` and open the local preview URL. This production preview hides Settings/Edit Wishes and shows only the recipient-facing flow.
4. Push the project folder contents to a GitHub repository.
5. On Vercel, choose Add New → Project, import that GitHub repository, use Framework **Vite**, Build Command `npm run build`, Output Directory `dist`, then Deploy.
6. Test the Vercel URL in an Incognito/Private window and on a phone. Do not send the dev-server URL; send only the deployed Vercel URL.
