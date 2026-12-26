# Kaizen 3.0: setup steps

## 1. Publish
Upload `index.html` and `sarathi-sw.js` to your GitHub repository, replacing the old ones. Keep `icon.png.jpg` where it is.
Then close and reopen the app on **every** device before you carry on using it. A device still running the old version can drop its saved Gemini key when it syncs.

## 2. Check your Firestore rules (important, I could not see them)
Firebase console > Firestore Database > Rules. Your data needs:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/data/{doc} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

- If other apps use this Firebase project, keep their rules and only add the `match /users/...` block.
- Remove any broad rule such as `match /{document=**} { allow read, write: if true; }`. It overrides the protection above.
- Test in the Rules Playground: a signed-out read of `users/<your uid>/data/tracker` must be denied.

The `apiKey` inside the Firebase config is meant to be public. The rules are what protect your data.

## 3. Your Gemini key
- It is now stored only in the browser on each device. It is not uploaded, synced or exported.
- A value in browser storage is not secret: anyone using your unlocked browser can read it.
- Earlier versions saved it in your cloud record. The new version removes it at the next sync. If your rules were ever open, create a new key in Google AI Studio and delete the old one.

## 4. Optional, not built: keep the key on a server
This removes the key from the browser completely. It needs the Firebase Blaze (pay as you go) plan.

1. `npm install -g firebase-tools`, `firebase login`, `firebase init functions` (project `hum-jeetenge-8d1e8`).
2. `firebase functions:secrets:set GEMINI_API_KEY`
3. Write a callable function that rejects anyone but your own user ID, limits how often it can be called, and forwards the request to Gemini using the secret.
4. `firebase deploy --only functions`
5. SARATHI's request code in `index.html` then has to call that function instead of Gemini. Ask me to make this change once the function exists.
