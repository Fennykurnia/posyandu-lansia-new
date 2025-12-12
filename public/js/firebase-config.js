// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC629eqXaU27KADr_sNms4gURHueriO7RY",
  authDomain: "posyandu-lansia-web.firebaseapp.com",
  projectId: "posyandu-lansia-web",
  storageBucket: "posyandu-lansia-web.appspot.com", // Saya tambahkan ".appspot.com" karena seringkali Storage Bucket menggunakan format ini. Jika berbeda di console Anda, gunakan yang di console.
  messagingSenderId: "441256780904",
  appId: "1:441256780904:web:cd1f9ecd570ae57c0307dd"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);