# Lawyer Diary (Firebase + Vercel, free)

No build step. Plain HTML/JS, so Vercel hosts it as a static site.

## 1. Firebase (Spark plan = free)
1. console.firebase.google.com > Add project.
2. Build > Authentication > Get started > enable Email/Password.
3. Build > Firestore Database > Create database (production mode). Then Rules tab: paste `firestore.rules` and Publish.
4. Project settings > Your apps > Web (</>) > copy the config into `firebase-config.js`.

## 2. Vercel (Hobby plan = free)
1. Put this folder on GitHub, then vercel.com > Add New Project > import it. Framework: Other. No build command. Deploy.
2. Copy the Vercel domain (xyz.vercel.app) into Firebase > Authentication > Settings > Authorized domains.

## Notes
- Documents: Firebase Storage is no longer free in most setups, so each case keeps a link (Google Drive/Dropbox) instead.
- Each login only sees its own data (see firestore.rules). After updating the app, paste the new `firestore.rules` into Firebase again and Publish.
- Junior access: owner opens the Team tab and adds the junior's email. The junior registers with that email, clicks the verification link sent to it, and logs in. Junior sees cases, clients, hearings, tasks and laws; no fees/expenses, no delete.
- Import a law: Laws tab > Import text > name the Act, upload a .txt or paste the text. Sections are split by their numbers, you confirm the count, then they are searchable. Use 'Remove an Act' to undo.
- Laws tab: built-in headings only. Add official text with + Add.

## New in this version
- Profile tab: photo, details, shareable link (yoursite.vercel.app/?p=yourname). The link is public, so enter only what you want clients to see.
- Hearing reminders: the Dashboard shows tomorrow's hearings, and "Enable notifications" alerts you when you open the app. Each hearing also has "Add to calendar" (Google Calendar), which reminds you even when the app is closed.
- WhatsApp: reminder and witness messages open WhatsApp with an editable message.
- Clerk: add the clerk in the Team tab, then assign tasks to them. Clerks add cases, clients and filings, and see only tasks assigned to them.
- Paste the new firestore.rules again and Publish.
