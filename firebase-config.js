import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC1w9bNj6pqrVqPvHJKZpnnEACNUIKf-AA",
  authDomain: "rayfelmun-4e88f.firebaseapp.com",
  projectId: "rayfelmun-4e88f",
  storageBucket: "rayfelmun-4e88f.firebasestorage.app",
  messagingSenderId: "548345815235",
  appId: "1:548345815235:web:4ec5eef26c838f19710276",
  measurementId: "G-BRW5L49358"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
