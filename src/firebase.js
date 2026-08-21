import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyBh5QfDf8UYZnPOstEH77SCZQQo9SQUhlo",
  authDomain: "planning-with-ai-60574.firebaseapp.com",
  databaseURL: "https://planning-with-ai-60574-default-rtdb.firebaseio.com/",
  projectId: "planning-with-ai-60574",
  storageBucket: "planning-with-ai-60574.firebasestorage.app",
  messagingSenderId: "811935126363",
  appId: "1:811935126363:web:2e5ebde1bc25c5c50c007e"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);  