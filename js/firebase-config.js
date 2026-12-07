/* Paste your Firebase web app keys from the Google Firebase console.
   Project settings → Your apps → Web app → firebaseConfig */
window.firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  storageBucket: "PASTE_PROJECT_ID.appspot.com",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID",
};

window.firebaseReady = function () {
  const key = window.firebaseConfig && window.firebaseConfig.apiKey;
  return key && !key.startsWith("PASTE_");
};
