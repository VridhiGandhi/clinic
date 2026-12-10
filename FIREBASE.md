# Connect Google Firebase (login, OTP, user database)

The clinic site uses **Google Firebase**:

- **Authentication** — mobile number + password (free on Spark; no SMS)
- **Cloud Firestore** — saves each patient (`name`, `phone`, timestamps)

Enable **Email/Password** under Authentication → Sign-in method. Phone OTP is optional and is billed if you use real SMS.

You need a Google account. Phone OTP usually requires the Firebase **Blaze** (pay-as-you-go) plan because SMS is billed by Google. New projects often include a small credit; check current pricing in the console.

## 1. Create the project

1. Go to [https://console.firebase.google.com/](https://console.firebase.google.com/)
2. **Add project** → name it `gandhi-clinic` (any name is fine)
3. Google Analytics is optional

## 2. Register the web app

1. Project overview → **Web** (`</>` icon)
2. App nickname: `Gandhi Clinic`
3. Copy the `firebaseConfig` object
4. Paste the values into `js/firebase-config.js` (replace every `PASTE_…` field)

## 3. Enable phone OTP

1. **Build → Authentication → Get started**
2. **Sign-in method** → **Phone** → Enable → Save
3. **Settings → Authorized domains**
   - `vridhigandhi.github.io`
   - `localhost`

For testing without SMS, Authentication → Sign-in method → Phone → **Phone numbers for testing** (add a number + a fake OTP).

## 4. Create the database

1. **Build → Firestore Database → Create database**
2. Start in **production** mode
3. Choose a region close to India (for example `asia-south1`)
4. **Rules** tab → replace with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isStaff() {
      return request.auth != null && request.auth.token.email in [
        '919869999178@clinic-product.firebaseapp.com',
        '919867510576@clinic-product.firebaseapp.com',
        '919082391198@clinic-product.firebaseapp.com'
      ];
    }
    match /users/{userId} {
      allow read: if request.auth != null && (request.auth.uid == userId || isStaff());
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    match /slotDays/{id} {
      allow read, write: if request.auth != null;
    }
    match /appointments/{id} {
      allow create: if request.auth != null;
      allow read: if request.auth != null && (resource.data.uid == request.auth.uid || isStaff());
    }
    match /labTests/{id} {
      allow read: if request.auth != null;
      allow write: if isStaff();
    }
    match /reviews/{id} {
      allow read: if request.auth != null;
      allow create: if request.auth != null
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.stars is int
        && request.resource.data.stars >= 1
        && request.resource.data.stars <= 5;
      allow delete: if request.auth != null && (
        resource.data.uid == request.auth.uid
        || request.auth.token.email == '919869999178@clinic-product.firebaseapp.com'
        || request.auth.token.email == '919867510576@clinic-product.firebaseapp.com'
      );
      allow update: if false;
    }
  }
}
```

Publish the rules.

**Storage** (for lab test pictures): Build → Storage → Get started if needed. Rules:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /labTests/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

Each signed-in patient is stored as `users/{uid}` with `name`, `phone`, `createdAt`, `lastLoginAt`.

## 5. Publish the config

Commit and push `js/firebase-config.js` so GitHub Pages can use the keys. The web API key is meant to be public; **Firestore rules** protect the data.

Then open https://vridhigandhi.github.io/clinic/login.html

Visitors must log in before they can open the rest of the site.
