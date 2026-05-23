import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import firebaseConfig from "../firebase-applet-config.json" with { type: "json" };
import fs from "fs";
import path from "path";

// Initialize Firebase Admin for the script using the same logic as server.ts
if (!admin.apps.length) {
  const serviceAccountVar = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (serviceAccountVar) {
    try {
      const serviceAccount = JSON.parse(serviceAccountVar);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: firebaseConfig.projectId,
      });
      console.log("[FIREBASE ADMIN] Initialized using FIREBASE_SERVICE_ACCOUNT env var.");
    } catch (err) {
      console.error("[FIREBASE ADMIN] Failed to parse FIREBASE_SERVICE_ACCOUNT:", err);
      admin.initializeApp({
        projectId: firebaseConfig.projectId,
      });
    }
  } else if (fs.existsSync("firebase-service-account.json")) {
    try {
      admin.initializeApp({
        credential: admin.credential.cert("firebase-service-account.json"),
        projectId: firebaseConfig.projectId,
      });
      console.log("[FIREBASE ADMIN] Initialized using local firebase-service-account.json.");
    } catch (err) {
      console.error("[FIREBASE ADMIN] Failed to load local service account:", err);
      admin.initializeApp({
        projectId: firebaseConfig.projectId,
      });
    }
  } else {
    console.warn("[FIREBASE ADMIN] No service account credentials found. Falling back to default application credentials.");
    admin.initializeApp({
      projectId: firebaseConfig.projectId,
    });
  }
}

const db = getFirestore(firebaseConfig.firestoreDatabaseId);

async function migrateBooksForSearch() {
  console.log("Fetching books collection...");
  const booksRef = db.collection("books");
  const snapshot = await booksRef.get();
  
  console.log(`Found ${snapshot.size} books. Starting migration...`);
  
  let migratedCount = 0;
  for (const doc of snapshot.docs) {
    const book = doc.data();
    const updates: any = {};
    
    // Add lowercase fields for case-insensitive search
    updates.titleLower = book.title?.toLowerCase() || "";
    updates.authorLower = book.author?.toLowerCase() || "";
    updates.genreLower = book.genre?.toLowerCase() || "";
    
    // Create search keywords array
    const keywords = new Set<string>();
    
    // Helper to clean and add keyword tokens
    const addCleanKeywords = (text: string) => {
      if (!text) return;
      // Add individual words
      text.toLowerCase().split(/\s+/).forEach((k: string) => {
        const clean = k.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").trim();
        if (clean) keywords.add(clean);
      });
    };

    addCleanKeywords(book.title);
    addCleanKeywords(book.author);
    addCleanKeywords(book.genre);
    
    // ISBN partial matches (first 10 chars/chars sequence)
    book.isbn?.split("").forEach((char: string, i: number) => {
      if (i < 10) keywords.add(char);
    });
    
    // Add full string matches
    if (book.title) keywords.add(book.title.toLowerCase().trim());
    if (book.author) keywords.add(book.author.toLowerCase().trim());
    if (book.genre) keywords.add(book.genre.toLowerCase().trim());
    if (book.isbn) keywords.add(book.isbn.toLowerCase().trim());
    
    updates.searchKeywords = Array.from(keywords);
    
    await doc.ref.update(updates);
    console.log(`Migrated: "${book.title}"`);
    migratedCount++;
  }
  console.log(`Successfully migrated ${migratedCount} books.`);
}

migrateBooksForSearch()
  .then(() => {
    console.log("Migration complete!");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
