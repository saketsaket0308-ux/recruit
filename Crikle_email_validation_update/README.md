# Crikle email verification update

## What changed
- The application form now requires email ownership verification before submission.
- The backend checks that the email domain can receive mail (MX/A DNS lookup).
- A unique verification link is emailed to the applicant.
- The application is accepted into Google Sheets only after the verification token is valid.
- Verification tokens expire after 15 minutes and are consumed after a successful application.

## Deploy
1. Replace the Apps Script `Code.gs` with `backend/Code.gs`.
2. Save and redeploy the Google Apps Script as a Web App using the same `/exec` URL.
3. Replace the Netlify site's `apply.html` and `assets/script.js` with the files in `site/`.
4. Keep the existing `styles.css`, images, index.html, about.html, roles.html and netlify.toml.
5. Submit a test application using a real inbox and click the verification link before submitting.

## Important
Client-side email validation alone cannot prove that a mailbox exists. This implementation uses email ownership verification, which is the reliable check: the applicant must receive and click the link sent to that address.
