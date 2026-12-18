"use strict";

const {randomUUID} = require("node:crypto");
const {HttpsError} = require("firebase-functions/v2/https");
const {validateContentText} = require("./contentPolicy");
const {safeId} = require("./eventVoting");

const MAX_NAME_LENGTH = 80;
const MAX_COVER_LENGTH = 2048;
const MAX_MEMBERS = 500;
const MAX_SETS_BYTES = 128 * 1024;

function validateCoverUrl(value) {
    if (typeof value !== "string" || value.length > MAX_COVER_LENGTH) {
        throw new HttpsError("invalid-argument", "Use a cover URL of up to 2048 characters.");
    }
    const trimmed = value.trim();
    if (!trimmed) return "";
    const url = URL.parse(trimmed);
    if (!/^https?:\/\/[^/\\\s]/i.test(trimmed) || !url?.hostname || url.username || url.password) {
        throw new HttpsError("invalid-argument", "Enter an absolute HTTP(S) cover URL without credentials.");
    }
    return trimmed;
}

async function resolveMembers(db, tx, uid, creationIds, existing) {
    // Membership is server-managed. Reordering or keeping an existing member
    // needs no creation read, even when it is temporarily absent from an index.
    const members = new Map(existing.map(member => [member.id, member]));
    const added = creationIds.filter(id => !members.has(id));
    if (added.length) {
        const snapshots = await tx.getAll(
            ...added.map(id => db.doc(`creations/${id}`)),
            {fieldMask: ["userId", "game", "moderationWithheld"]},
        );
        for (const snap of snapshots) {
            const creation = snap.data();
            if (!creation || creation.userId !== uid || creation.moderationWithheld ||
                typeof creation.game !== "string" || !creation.game) {
                throw new HttpsError("permission-denied", "Only your own available creations can be added.");
            }
            members.set(snap.id, {id: snap.id, game: creation.game});
        }
    }
    return creationIds.map(id => members.get(id));
}

async function saveCreationSet(db, uid, input) {
    const {action, setId, name, creationIds, revision, coverCreationId} = input || {};
    if (!["create", "update", "delete"].includes(action)) {
        throw new HttpsError("invalid-argument", "Choose a valid set action.");
    }
    if (action === "create" ? setId !== undefined || revision !== undefined :
        !safeId(setId) || !Number.isSafeInteger(revision) || revision < 1) {
        throw new HttpsError("invalid-argument", "Invalid set ID or revision.");
    }
    let coverUrl;
    if (action !== "delete") {
        if (input.coverUrl !== undefined) coverUrl = validateCoverUrl(input.coverUrl);
        if (typeof name !== "string" || !name.trim() || name.length > MAX_NAME_LENGTH) {
            throw new HttpsError("invalid-argument", `Enter a set name of 1 to ${MAX_NAME_LENGTH} characters.`);
        }
        if (!Array.isArray(creationIds) || creationIds.length > MAX_MEMBERS ||
            !creationIds.every(safeId) || new Set(creationIds).size !== creationIds.length) {
            throw new HttpsError("invalid-argument", `Select up to ${MAX_MEMBERS} distinct creations.`);
        }
        if (coverCreationId !== undefined && coverCreationId !== "" && !creationIds.includes(coverCreationId)) {
            throw new HttpsError("invalid-argument", "Choose a cover from the creations in this set.");
        }
        if (coverCreationId && coverUrl) {
            throw new HttpsError("invalid-argument", "Choose either a member cover or a cover URL.");
        }
        await validateContentText(db, {name: name.trim()});
    }

    const id = action === "create" ? randomUUID() : setId;
    const profile = db.doc(`profiles/${uid}`);
    return db.runTransaction(async tx => {
        const snapshot = await tx.get(profile);
        if (!snapshot.exists) throw new HttpsError("not-found", "Profile not found.");
        const creationSets = [...(snapshot.data().creationSets || [])];
        const index = creationSets.findIndex(set => set.id === id);
        const previous = creationSets[index];
        if (action !== "create") {
            if (!previous) throw new HttpsError("not-found", "This set no longer exists.");
            if (previous.revision !== revision) {
                throw new HttpsError("aborted", "This set changed. Reopen the set to edit the latest version.");
            }
        }

        if (action === "delete") {
            creationSets.splice(index, 1);
        } else {
            const members = await resolveMembers(db, tx, uid, creationIds, previous?.members || []);
            const set = {id, name: name.trim(), members, revision: (previous?.revision || 0) + 1};
            // Omitted fields preserve the cover. An explicit empty selection clears it.
            const cover = coverUrl === undefined && coverCreationId === undefined ?
                previous : {coverUrl, coverCreationId};
            if (cover?.coverUrl) set.coverUrl = cover.coverUrl;
            else if (creationIds.includes(cover?.coverCreationId)) set.coverCreationId = cover.coverCreationId;
            if (previous) creationSets[index] = set;
            else creationSets.push(set);
            if (Buffer.byteLength(JSON.stringify(creationSets)) > MAX_SETS_BYTES) {
                throw new HttpsError("resource-exhausted", "Your sets are full. Remove some sets or members and try again.");
            }
        }
        tx.update(profile, {creationSets});
        return {creationSets};
    });
}

async function pruneCreationSets(db, uid, creationId) {
    const profile = db.doc(`profiles/${uid}`);
    await db.runTransaction(async tx => {
        const sets = (await tx.get(profile)).data()?.creationSets;
        if (!Array.isArray(sets)) return;
        let changed = false;
        const creationSets = sets.map(set => {
            if (!Array.isArray(set?.members)) return set;
            const members = set.members.filter(member => member?.id !== creationId);
            if (members.length === set.members.length) return set;
            changed = true;
            const updated = {...set, members, revision: set.revision + 1};
            if (set.coverCreationId === creationId) delete updated.coverCreationId;
            return updated;
        });
        if (changed) tx.update(profile, {creationSets});
    });
}

module.exports = {saveCreationSet, pruneCreationSets};
