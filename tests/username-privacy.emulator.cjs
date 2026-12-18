"use strict";

const {test, before, after} = require("node:test");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {initializeTestEnvironment, assertSucceeds, assertFails} = require("@firebase/rules-unit-testing");
const {doc, setDoc, getDoc, getDocs, collection, writeBatch} = require("firebase/firestore");
const assert = require("node:assert/strict");

if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080") throw Error("Loopback emulator required");
let env;
before(async () => {
    env = await initializeTestEnvironment({
        projectId: "demo-username-privacy",
        firestore: {host: "127.0.0.1", port: 8080, rules: readFileSync(join(__dirname, "../firestore.rules"), "utf8")},
    });
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async ctx => {
        const db = ctx.firestore();
        await setDoc(doc(db, "usernames/legacy"), {email: "legacy@example.test"});
        await setDoc(doc(db, "usernames/mixed"), {email: "mixed@example.test", uid: "owner"});
    });
});
after(async () => env?.cleanup());
const client = uid => env.authenticatedContext(uid, {email: uid + "@example.test"}).firestore();
test("legacy and mixed claims cannot reveal addresses", async () => {
    for (const db of [env.unauthenticatedContext().firestore(), client("owner"), client("other")]) {
        await assertFails(getDoc(doc(db, "usernames/legacy")));
        await assertFails(getDoc(doc(db, "usernames/mixed")));
        await assertFails(getDocs(collection(db, "usernames")));
    }
});
test("reservation is bound to a matching new profile and contains only its own UID", async () => {
    const db = client("owner");
    const create = (id, claim) => {
        const batch = writeBatch(db);
        batch.set(doc(db, "profiles/owner"), {username: "Example", username_lowercase: "example", role: "user"});
        batch.set(doc(db, "usernames/" + id), claim);
        return batch.commit();
    };
    await assertFails(create("example", {uid: "other"}));
    await assertFails(create("example", {uid: "owner", email: "owner@example.test"}));
    await assertFails(create("unrelated", {uid: "owner"}));
    await assertFails(setDoc(doc(db, "usernames/example"), {uid: "owner"}));
    await assertSucceeds(create("example", {uid: "owner"}));
    assert.deepEqual((await getDoc(doc(db, "usernames/example"))).data(), {uid: "owner"});
    await assertFails(getDoc(doc(client("other"), "usernames/example")));
    await assertFails(setDoc(doc(client("other"), "usernames/example"), {uid: "other"}));
});
