// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDm-mzhdxzKn09eu8z04fx0zda8naefnEM",
  authDomain: "judith-ai-ceeab.firebaseapp.com",
  projectId: "judith-ai-ceeab",
  storageBucket: "judith-ai-ceeab.firebasestorage.app",
  messagingSenderId: "421435662050",
  appId: "1:421435662050:web:db2e748dbda2d6c3df48bb"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

console.log("Firebase configuration loaded!");

export { auth, db };