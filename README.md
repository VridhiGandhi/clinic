# Gandhi Clinic website

Live site: https://vridhigandhi.github.io/clinic/

Visitors sign in first with **mobile OTP**. Users are stored in **Google Firebase** (Authentication + Firestore). Follow `FIREBASE.md` to connect your Google project, then paste keys into `js/firebase-config.js`.

Local preview:

```
npx --yes serve .
```

Then open the URL shown and go to `login.html`.
