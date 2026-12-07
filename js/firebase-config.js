window.firebaseConfig = {
  apiKey: "AIzaSyDIsIGMpvcMbQD-XYYMvkLXCGhrhHMbQk0",
  authDomain: "clinic-product.firebaseapp.com",
  projectId: "clinic-product",
  storageBucket: "clinic-product.firebasestorage.app",
  messagingSenderId: "272119466929",
  appId: "1:272119466929:web:49a2fc9c72adf781a58b90",
  measurementId: "G-S2B4JBXGZ4",
};

window.firebaseReady = function () {
  const key = window.firebaseConfig && window.firebaseConfig.apiKey;
  return key && !key.startsWith("PASTE_");
};
