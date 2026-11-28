# Run "ParkTrace" on your laptop (VS Code)

1. Install **Node.js 20 or newer** from https://nodejs.org (it includes npm).
2. Unzip this folder, then in VS Code choose **File > Open Folder** and pick it.
3. Open the terminal in VS Code (**Terminal > New Terminal**) and run:

       npm install
       npm run dev

4. Open **http://localhost:3000** in your browser.

No API key or database is needed. Parking data is saved in your browser's localStorage.

## Login
- Press **Continue as Guest / Demo Mode** to go straight in.
- Or sign in with the pre-filled demo email and password and answer the captcha sum (for example 4 + 7 = 11). The refresh button gives a new sum.

## Notes
- Stop the server with Ctrl+C. Production build: `npm run build`, then `npm run preview`.
- If `npm install` fails, delete any `node_modules` folder and the lock files, then run it again.
- The captcha is a simple built-in sum check. For a real public site, use a service such as Google reCAPTCHA or Cloudflare Turnstile.
