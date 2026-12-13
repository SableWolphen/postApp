# PostApp

A postpartum companion for both parents, their trusted helpers and their doula. The family shares practical plans and baby care. Each parent decides what to share about their own day.

![Three mobile screens for a mother checking in, a father coordinating overnight care and a doula planning a visit](docs/postapp-mobile.jpg)

**Interactive design prototype.** The website and mobile layouts share a working front end. All roles live in one tab and reset on refresh. Use fictional information only. Anyone using the demo can switch roles. There are no real accounts, invitations, medical monitoring, messages to other devices or charges.

## Try it

Download the [repository ZIP](https://github.com/SableWolphen/postApp/archive/refs/heads/main.zip), extract it, and open **index.html** in a current browser. No build, login, database or API key is needed. Open **design.html** for six phone layouts side by side. Each frame is independent.

For development, run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory and open [the local website](http://127.0.0.1:8000/). Node 20 or newer can run the [automated checks](tests) with `node --test tests/*.cjs`.

## A two-minute tour

1. As **Maya**, choose a face and add a private thought. Sharing today's mood and need is optional.
2. Choose **Ask for help**, then **An hour to rest**. Review the recipient and message, share the example and choose **View as Leo**.
3. As **Leo**, open the request. Try accepting or declining. In **Us**, explore the calendar, night shifts and shared tasks.
4. Switch back using the profile button. Open **Village → Requests**. Try a backup after a decline or privately record whether an agreed plan actually helped.
5. Switch to **Nina** to offer practical help, then **Elena** to draft a family recap. Compare the recap with a private doula note. Return to a parent and check **Village → My doula**.
6. Try **Set up a family** in the profile menu for a solo parent, different birth experience, adoptive family or a household without a doula.

![PostApp desktop dashboard showing daily check-in, quick care log, family plans and shared tasks](docs/postapp-desktop.jpg)

## The family experience

| Area | What to try |
| --- | --- |
| Today | Mood check, help request, quick logging and the household plan |
| Me | Personal focus, check-in history, journal, visit questions and a printable summary |
| Baby | Feeding, diapers, sleep timer, personal pumping log, growth and memories |
| Us | Calendar, responsibilities, planned handoffs and voluntary check-in sharing |
| Village | Trusted people, visitor boundaries, individual requests, offers and a doula connection |

The helper has a short list of their own requests and offers. The doula has a separate workspace for families, visits, conversations, templates, private notes and sample invoices. The views illustrate the intended audiences. Real privacy requires separate identities and server-side access checks.

![Phone views for appointment preparation, baby history and a family helper offering support](docs/postapp-care.jpg)

## Design and implementation

Read the [product brief and family testing script](docs/product.md). The visual system lives in [ui.css](ui.css) and [icons.js](icons.js). [model.js](model.js) holds the sample data and workflow rules. [app.js](app.js) renders the screens, dialogs and local interactions.

The demo uses local assets and system time. The help panel includes U.S. resources and external links. No service receives form entries. The family illustration was generated for this project. DM Sans and Fraunces are bundled with their [DM Sans](fonts/DM-Sans-OFL.txt) and [Fraunces](fonts/Fraunces-OFL.txt) Open Font Licenses.

This is a product design for review. No public hosting, native app release, backend or medical service is configured.
