# Cradlefolk

**Care for you, too.** A phone app and desktop website where parents can ask for a break, plan tonight's shifts and keep a record of the day. Each parent has their own space. Helpers and doulas join by invitation.

![Cradlefolk on three phones showing a sample family, a daily check-in and night shifts](docs/cradlefolk-mobile.jpg)

## Try it

Use Node.js 24 or newer. From a clean checkout, run the following commands.

```sh
npm ci
npm test
npm start
```

Open the [phone layout](http://127.0.0.1:3000/), [desktop layout](http://127.0.0.1:3000/website.html) or [gallery of 21 screens](http://127.0.0.1:3000/design.html). Restart the server after editing the front end. Use fictional data during beta testing.

- **Explore a sample family** switches between Maya, Leo, Nina and Elena. Reloading resets the example. No sign-in or data entry is required.
- **Use only this device** creates an encrypted personal space. Download a backup before changing devices, clearing browser storage or uninstalling. The passphrase cannot be reset. A device space and a shared household remain separate.
- **Create an account** on the standalone server and save the recovery code. Set up a household, open the profile menu, choose **Invitations & access** and send a one-time code directly to the intended recipient. Sign in separately in another browser to test joining. The private hosted edition uses the site's signed-in identity. Each tester needs site access as well as a household invitation.

![Cradlefolk desktop with the household plan, care log and daily check-in](docs/cradlefolk-dashboard.jpg)

## Who can do what

| Space | What it includes |
| --- | --- |
| Today | Quick care logs, check-in, help requests, next plans and shared tasks |
| Me | Each parent's journal, care notes, questions, check-ins and personal pumping history |
| Baby | Shared feeds, diapers, sleep timer, growth entries and memories. Baby features can be hidden. |
| Us | Calendar, night shifts, explicit handoffs, visiting preferences and optional sharing of today's mood and need |
| Village | Invitations, help offers, requests, responses, visit plans and conversations |
| Helper | Requests addressed to this person, their offers and approved visiting preferences |
| Doula | Visits, messages, private visit notes, shared recaps, packages and manual invoice records for each connected household |

![Cradlefolk doula workspace, visit plan and family recap](docs/cradlefolk-doula.jpg)

Try [a handoff](docs/cradlefolk-handoffs.jpg) and the [family and doula walkthrough](docs/product.md). A scheduled time never transfers care. The adults confirm in person.

## How data is handled

- The standalone server uses SQLite in `data/cradlefolk.sqlite`. Set `CRADLEFOLK_DATA` to a private, persistent directory. Username accounts use scrypt, single-use recovery codes and expiring sessions. For external access put the server behind HTTPS, set `CRADLEFOLK_ORIGIN` to the public origin without a trailing slash and restrict direct access to the process. The defaults are `HOST=127.0.0.1` and `PORT=3000`.
- The hosted build uses `npm run build:site`, an authenticated gateway and a dedicated D1 binding named `DB`. Use the migrations under [drizzle](drizzle). The gateway must supply the verified account identifier and strip any client-supplied identity header. Never expose that worker directly.
- [API](server/api.mjs) and [access rules](family.js) check membership before sending a role-specific view. Invitations expire after 48 hours. Conflicting edits require a refresh. Open households check for changes every 18 seconds. Shared edits require a connection.
- Shared data is readable by the server operator. Exporting a shared view creates a readable JSON file. The household owner can remove members or delete the household. Export first, including before ending a doula connection. Removing a co-parent retires their slot. Create a new household for a different co-parent. Each household has a 1.65 MB storage limit in this beta.
- [Device storage](vault.js) uses AES-GCM and a passphrase-derived key. Its encrypted backup can be restored on an empty device. The web service worker caches app files only.

## Mobile builds

Open the web app over HTTPS and use the browser's install or Add to Home Screen option where available. For native development, `npm run android` and `npm run ios` generate Capacitor projects with the ID `com.cradlefolk.family`. Use `npm run open:android` in an Android Studio environment or `npm run open:ios` on a Mac with Xcode. Native folders and the generated web bundle are reproducible and excluded from source control.

By default the native builds include the encrypted personal space and the example family. To enable shared sign-in, set `CRADLEFOLK_SERVER` to the HTTPS origin of the standalone server before generating the project. The private web gateway uses a separate login flow.

## Beta boundaries

Cradlefolk supports everyday planning. It provides no clinical diagnosis, monitoring or emergency response. Messages appear in the app. There are no push notifications or payment processing. Before use with real health records, review privacy, data retention, backup recovery, access controls, accessibility, local support resources and clinical wording. Test signed releases on physical phones before store distribution.

The illustration was generated for this project. DM Sans and Fraunces are included under their [DM Sans](fonts/DM-Sans-OFL.txt) and [Fraunces](fonts/Fraunces-OFL.txt) Open Font Licenses.
