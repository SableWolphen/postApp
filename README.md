# PostApp

A postpartum companion for both parents, their trusted helpers and their doula. The family shares practical plans and baby care. Each parent decides what to share about their own day.

![Three mobile screens for a mother checking in, a father coordinating overnight care and a doula planning a visit](docs/postapp-mobile.jpg)

**Interactive design prototype.** The website and mobile layouts share a working front end. All roles live in one tab and reset on refresh. Use fictional information only. Anyone using the demo can switch roles. There are no real accounts, invitations, medical monitoring, messages to other devices or charges.

## Try it

Download the [repository ZIP](https://github.com/SableWolphen/postApp/archive/refs/heads/main.zip), extract it, and open **index.html** for the phone app. Pick a sample role or set up a fictional household. Open **website.html** for the wider desktop site or **design.html** for 21 interactive phone previews grouped by task. Each phone in the gallery has a separate session. To try both sides of a conversation, switch roles in the same phone.

## Android and iPhone

The phone interface uses [Capacitor](https://capacitorjs.com/). Browser review needs no build. To prepare a native project from the repository root, use Node 24 or newer and run `npm ci` followed by `npm test`.

| Goal | Command |
| --- | --- |
| Assemble local phone assets in `www` | `npm run build` |
| Generate or sync the Android project | `npm run android` |
| Open in Android Studio with the Android SDK | `npm run open:android` |
| Generate or sync the iOS project | `npm run ios` |
| Open in Xcode on macOS | `npm run open:ios` |

The platform scripts package the phone screens, icon and launch art. They regenerate the native artwork on each run. The native projects and build folders are generated locally. Compiling, signing, device testing and store distribution are separate steps. The sample app ID is `com.postapp.familydemo`.

## A two-minute tour

1. Choose **Mother** to try Maya’s view, then choose a face and add a private thought. Sharing today's mood and need is optional.
2. Choose **Ask for help**, then **An hour to rest**. Review the recipient and message, share the example and choose **View as Leo**.
3. As **Leo**, open the request. Try accepting or declining. In **Us**, explore the calendar, night shifts and shared tasks.
4. Switch back using the profile button. Open **Village → Requests**. Try a backup after a decline or privately record whether an agreed plan actually helped.
5. Switch to **Nina** to offer practical help, then **Elena** to draft a family recap. Compare the recap with a private doula note. Return to a parent and check **Village → My doula**.
6. Try **Set up a family** in the profile menu for a solo parent, different birth experience, adoptive family or a household without a doula.

**Try a shift that falls through.** In the Handoffs gallery, compare the in-person takeover confirmation with the backup form. In the full app, cancel Leo’s planned shift and open **Us → Night shifts** as Maya. Review the helper, time and message before sharing. A helper can agree to a request without being assigned responsibility for the baby.

![PostApp desktop dashboard showing daily check-in, quick care log, family plans and shared tasks](docs/postapp-desktop.jpg)

## The family experience

| Area | What to try |
| --- | --- |
| Today | Mood check, help request, quick logging and the household plan |
| Me | Personal focus, check-in history, journal, visit questions and a selected summary on the phone or in print on the website |
| Baby | Feeding, diapers, sleep timer, personal pumping log, growth and memories |
| Us | Calendar, responsibilities, planned handoffs and voluntary check-in sharing |
| Village | Trusted people, visitor boundaries, individual requests, offers and a doula connection |

The helper has a short list of their own requests and offers. The doula has a separate workspace for families, visits, conversations, templates, private notes and sample invoices. The views illustrate the intended audiences. Real privacy requires separate identities and server-side access checks.

![Phone views for appointment preparation, baby history and a family helper offering support](docs/postapp-care.jpg)

## Design and implementation

Read the [product brief and family testing script](docs/product.md). The [phone screens](mobile/screens.js) and [app styles](mobile/app.css) use the same household data and actions as the desktop site. The visual system lives in [ui.css](ui.css) and [icons.js](icons.js). [model.js](model.js) holds the sample data and workflow rules. [app.js](app.js) renders the screens, dialogs and local interactions.

The demo uses local assets and system time. The help panel includes U.S. resources and external links. No service receives form entries. The family illustration was generated for this project. DM Sans and Fraunces are bundled with their [DM Sans](fonts/DM-Sans-OFL.txt) and [Fraunces](fonts/Fraunces-OFL.txt) Open Font Licenses.

This is a product design for review. No public hosting, native app release, backend or medical service is configured.
