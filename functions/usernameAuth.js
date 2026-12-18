"use strict";

const {HttpsError} = require("firebase-functions/v2/https");
const {assertNotDeleting} = require("./accountLifecycle");

const invalid = () => new HttpsError("permission-denied", "Incorrect username or password.");
const unavailable = () => new HttpsError("unavailable", "Sign-in unavailable. Please use your email address.");

function keyFor(input) {
    const key = typeof input === "string" ? input.trim().toLowerCase() : "";
    if (!key || key === "." || key === ".." || key.includes("/") || key.includes("\\") ||
        /\p{Cc}/u.test(key) || /^__.*__$/.test(key) || Buffer.byteLength(key) > 1500) {
        throw new HttpsError("invalid-argument", "Invalid username.");
    }
    return key;
}

// Firebase Auth remains the only password verifier. Never log the request,
// responses, App Check headers or errors from the identity service.
async function verifyPassword(email, password, request) {
    const emulator = process.env.FUNCTIONS_EMULATOR === "true";
    const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
    if (emulator && !/^127\.0\.0\.1:\d+$/.test(host || "")) throw unavailable();
    const base = emulator ? "http://" + host + "/identitytoolkit.googleapis.com" :
        "https://identitytoolkit.googleapis.com";
    const key = emulator ? "demo-key" : process.env.USERNAME_AUTH_API_KEY;
    if (!key) throw unavailable();
    const headers = {"content-type": "application/json"};
    if (!emulator) headers["X-Firebase-AppCheck"] = request.rawRequest.get("X-Firebase-AppCheck");
    const result = await fetch(base + "/v1/accounts:signInWithPassword?key=" + encodeURIComponent(key), {
        method: "POST", headers, body: JSON.stringify({email, password, returnSecureToken: true}),
        signal: AbortSignal.timeout(10000), redirect: "error",
    });
    if (result.status === 429) throw new HttpsError("resource-exhausted", "Try again later.");
    if (!result.ok) {
        if (result.status === 400) throw invalid();
        throw unavailable();
    }
    const value = await result.json();
    if (!value.idToken || !value.localId || value.mfaPendingCredential) throw invalid();
    return value.localId;
}

function usernameHandlers({db, auth, limit, verify = verifyPassword, issue = uid => auth.createCustomToken(uid)}) {
    async function claim(data, request, login) {
        if (process.env.FUNCTIONS_EMULATOR !== "true" && !request.app?.appId) {
            throw new HttpsError("unauthenticated", "App verification required.");
        }
        const key = keyFor(data?.username);
        const windowMs = 60000;
        await limit({action: login ? "usernameLogin" : "usernameAvailability",
            subject: request.rawRequest.ip || "unknown", limit: login ? 20 : 40, windowMs});
        if (login) await limit({action: "usernameLoginName", subject: key, limit: 10, windowMs});
        return db.collection("usernames").doc(key).get();
    }

    async function checkUsernameAvailability(data, request) {
        return {available: !(await claim(data, request, false)).exists};
    }

    async function signInWithUsername(data, request) {
        if (typeof data?.password !== "string" || !data.password || data.password.length > 4096) throw invalid();
        try {
            const record = (await claim(data, request, true)).data();
            if (!record) throw invalid();
            const uid = record.uid || record.userId;
            const user = uid ? await auth.getUser(uid) : await auth.getUserByEmail(record.email);
            if (user.disabled || !user.email || user.multiFactor?.enrolledFactors?.length) throw invalid();
            const verified = await verify(user.email, data.password, request);
            if (verified !== user.uid) throw invalid();
            await assertNotDeleting(db, verified);
            return {token: await issue(verified)};
        } catch (error) {
            if (error instanceof HttpsError && ["resource-exhausted", "unavailable", "unauthenticated"].includes(error.code)) throw error;
            if (error instanceof HttpsError || ["auth/user-not-found", "auth/invalid-email"].includes(error.code)) throw invalid();
            throw unavailable();
        }
    }
    return {checkUsernameAvailability, signInWithUsername};
}
module.exports = {usernameHandlers};
