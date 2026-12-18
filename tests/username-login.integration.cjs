"use strict";
const assert = require("node:assert/strict");
const {initializeApp, deleteApp} = require("firebase/app");
const {getFunctions, httpsCallable, connectFunctionsEmulator} = require("firebase/functions");
const {getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword,
    signInWithCustomToken, signOut} = require("firebase/auth");
const {getFirestore, connectFirestoreEmulator, writeBatch, doc, getDoc, serverTimestamp} = require("firebase/firestore");
const admin = require("node:module").createRequire(require.resolve("../functions/package.json"));
const {initializeApp: initAdmin} = admin("firebase-admin/app");
const {getFirestore: adminDb} = admin("firebase-admin/firestore");

(async () => {
    assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8080");
    assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");
    const projectId = "demo-planetcreations-rules";
    const app = initializeApp({apiKey: "demo-key", projectId});
    try {
        const auth = getAuth(app), db = getFirestore(app), functions = getFunctions(app);
        connectAuthEmulator(auth, "http://127.0.0.1:9099", {disableWarnings: true});
        connectFirestoreEmulator(db, "127.0.0.1", 8080);
        connectFunctionsEmulator(functions, "127.0.0.1", 5001);
        const check = httpsCallable(functions, "checkUsernameAvailability");
        const login = httpsCallable(functions, "signInWithUsername");
        const password = require("node:crypto").randomBytes(20).toString("hex");
        const server = adminDb(initAdmin({projectId}));
        for (const username of ["LegacyTest", "NewTest"]) {
            const key = username.toLowerCase(), email = key + "@example.test";
            assert.deepEqual((await check({username})).data, {available: true});
            const {user} = await createUserWithEmailAndPassword(auth, email, password);
            if (key === "legacytest") {
                await server.doc("usernames/" + key).set({email});
            } else {
                const batch = writeBatch(db);
                batch.set(doc(db, "users", user.uid), {role: "user", createdAt: serverTimestamp(),
                    minimumAgeConfirmedAt: serverTimestamp(), termsAcceptedAt: serverTimestamp(), termsVersion: "2026-08-23"});
                batch.set(doc(db, "profiles", user.uid), {username, username_lowercase: key, role: "user",
                    bio: "", country: "", profilePictureUrl: "", profileBannerUrl: "", profileMobileBannerUrl: "",
                    favoriteGame: "planet-coaster-2", ownedDlcs: {}, needsProfileSetup: true});
                batch.set(doc(db, "usernames", key), {uid: user.uid});
                await batch.commit();
            }
            await signOut(auth);
            await assert.rejects(getDoc(doc(db, "usernames", key)), {code: "permission-denied"});
            assert.deepEqual((await check({username})).data, {available: false});
            await assert.rejects(login({username, password: "incorrect"}), {code: "functions/permission-denied"});
            const {data} = await login({username, password});
            assert.deepEqual(Object.keys(data), ["token"]);
            assert.equal((await signInWithCustomToken(auth, data.token)).user.uid, user.uid);
            await signOut(auth);
            assert.equal((await signInWithEmailAndPassword(auth, email, password)).user.uid, user.uid);
            await signOut(auth);
            console.log(key, "registration, privacy, availability, wrong password, username and email OK");
        }
    } finally {
        await deleteApp(app);
    }
})().then(() => process.exit(0)).catch(error => {
    console.error(error.name, error.code, error.stack?.split("\n").filter(s => s.includes("integration.cjs")));
    process.exit(1);
});
