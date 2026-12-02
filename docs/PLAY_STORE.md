# Online Karyana – Google Play Store guide

App file (never in git): `C:\Users\admin\Desktop\online-karyana-android\online-karyana.aab`
Package name (permanent): `store.onlinekaryana.app`
Upload key + passwords: `android.keystore` and `KEYSTORE-SECRET.txt` in the same folder. **Copy both to two safe places** (e.g. USB + Google Drive).

## 1. Steps in Play Console
1. Create the developer account ($25 once, ID + phone verification). Choose **Personal**.
2. Create app → name **Online Karyana**, language English (Pakistan), **App**, **Free**.
3. Turn on **Play App Signing** (default). Upload `online-karyana.aab` to **Testing → Closed testing → Create track → Create release**.
4. Testers: make an email list of **12+ Gmail addresses** (15–20 is safer), add it to the track, and share the opt-in link they get. They must install and keep it for **14 days in a row**.
5. After the 14 days: **Apply for production** (answer the questions honestly: testers used it, feedback fixed). Review can take up to a week.
6. **App integrity → App signing → copy "SHA-256 certificate fingerprint"** (the Google one). Add it to `public/.well-known/assetlinks.json` (second line in the list, keep ours too), push, and check
   `https://www.onlinekaryana.store/.well-known/assetlinks.json`. Without this the installed app shows a browser bar at the top.

## 2. Store listing
**App name:** Online Karyana
**Short description (max 80):** Order groceries from home. Pay cash, JazzCash or bank. Fast delivery.
**Full description:**
> Online Karyana brings your monthly grocery shopping to your door.
>
> • Find items by category or search – big pictures, clear prices
> • Order by voice message or by sending a photo of your list
> • Save your monthly list and reorder in one tap
> • Save your delivery address and pin it on the map
> • Pay cash on delivery, JazzCash, Easypaisa or bank transfer
> • Follow your order from placed to delivered
>
> Simple, big buttons and easy words – made for everyone in the family.
> Call or WhatsApp us any time from the Help page.

Category: **Shopping**. Contact email: the shop's email. Website: https://www.onlinekaryana.store
Privacy policy URL: **https://www.onlinekaryana.store/privacy**
Account deletion URL (Data safety → "Delete account URL"): **https://www.onlinekaryana.store/delete-account**

Graphics needed: icon 512×512 (`public/icon-512.png`), feature graphic 1024×500, at least 2 phone screenshots (take real ones from the app: home, category, cart, checkout, order tracking).
**Do not show the cigarette / tobacco product in screenshots or the description.**

## 3. App content questions
- **App access:** all or some functionality restricted → give a test login (phone + password of a demo customer; the reviewer cannot receive WhatsApp codes, so create the demo account first, verify its number from Admin → Customers, and use that).
- **Ads:** No ads.
- **Target audience:** 18 and over (not for children).
- **Content rating (IARC):** shopping app, no violence/sexual content, no user-to-user chat, no location sharing with other users. Answer "Yes" only to: sells real-world physical goods.
- **Data safety** (collected, encrypted in transit = yes, user can request deletion = yes):
  | Data | Collected | Shared | Purpose |
  |---|---|---|---|
  | Name | Yes | No | Account, order delivery |
  | Phone number | Yes | No | Account, order delivery, WhatsApp updates |
  | Address | Yes | No | Order delivery |
  | Approximate/precise location | Yes (optional, only when the customer taps "use my location") | No | Order delivery |
  | Photos | Yes (optional) | No | Order by photo |
  | Voice/audio recordings | Yes (optional) | No | Order by voice |
  | Purchase history | Yes | No | Order records |
  Service providers (Supabase, Vercel) process data for us – this is not "sharing".
- **Financial features:** none (payments are made outside the app: cash, JazzCash, Easypaisa, bank transfer).
- **Permissions in the app:** none declared by the app itself; microphone, camera and location are asked by the website only when a customer presses the button.

## 4. Policy risks to know about
- **Tobacco:** Google Play does not allow apps that facilitate the sale of tobacco products. Before the production review, set the cigarette product and its category to **hidden** in Admin so the app does not sell them. (Not legal advice – check the current policy text in Play Console → Policy.)
- **Account deletion** is built in (Account → Delete my account) and on the web page above.
- **Domain:** the app opens the website. If `onlinekaryana.store` expires, the app stops working – keep auto-renew on.
- **Updates:** website changes appear in the app immediately. A new `.aab` is only needed for icon/name/permission changes (bump `appVersionCode` in `twa-manifest.json` and `app/build.gradle`).

## 5. Rebuilding the app file (only if you change icon/name)
In `C:\Users\admin\Desktop\online-karyana-android` run `.\gradlew.bat bundleRelease` with `JAVA_HOME=C:\Users\admin\.bubblewrap\jdk\jdk-17.0.21.1+2` and `ANDROID_HOME=C:\Users\admin\.bubblewrap\android_sdk`, then sign `app\build\outputs\bundle\release\app-release.aab` with `jarsigner` and `android.keystore` (alias `android`).
