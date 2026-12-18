'use strict';
const {test,before,after,beforeEach}=require('node:test');
const {readFileSync}=require('node:fs');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,setDoc,getDoc,getDocs,collection,query,where,deleteDoc}=require('firebase/firestore');
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw Error('Loopback emulator required');
let env;
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-creation-presence-contract',firestore:{host:'127.0.0.1',port:8080,rules:readFileSync(process.env.PC_RULES_FILE || require('node:path').join(__dirname,'../firestore.rules'),'utf8')}});});
after(async()=>{await env?.cleanup();});
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const uid of ['owner','other'])await setDoc(doc(db,'users',uid),{role:'user'});for(const [id,held] of [['public',false],['held',true]])await setDoc(doc(db,'creations',id),{userId:'owner',title:id,moderationWithheld:held});});});
const guest=()=>env.unauthenticatedContext().firestore();
const actor=uid=>env.authenticatedContext(uid).firestore();
test('absent creation can be checked before creating its ID',async()=>{for(const db of [guest(),actor('owner')]){const snap=await assertSucceeds(getDoc(doc(db,'creations','new-id')));if(snap.exists())throw Error('Unexpected creation');}});
test('existing public creation remains readable',async()=>{await assertSucceeds(getDoc(doc(guest(),'creations','public')));});
test('held content stays inaccessible to guests and other users',async()=>{await assertFails(getDoc(doc(guest(),'creations','held')));await assertFails(getDoc(doc(actor('other'),'creations','held')));await assertSucceeds(getDoc(doc(actor('owner'),'creations','held')));});
test('absence permission does not grant an unfiltered collection query',async()=>{await assertFails(getDocs(collection(guest(),'creations')));const result=await assertSucceeds(getDocs(query(collection(guest(),'creations'),where('moderationWithheld','==',false))));if(result.size!==1||result.docs[0].id!=='public')throw Error('Unexpected public projection');});
test('a removed creation returns absence for safe retry/status checks',async()=>{await env.withSecurityRulesDisabled(c=>deleteDoc(doc(c.firestore(),'creations','public')));const snap=await assertSucceeds(getDoc(doc(actor('owner'),'creations','public')));if(snap.exists())throw Error('Deleted creation still present');});

test('event lists require the public filter and exclude withheld entries', async () => {
    await env.withSecurityRulesDisabled(async context => {
        for (const id of ['public', 'held']) {
            await setDoc(doc(context.firestore(), 'creations', id), {eventIds: ['fixture']}, {merge: true});
        }
    });
    const creations = collection(guest(), 'creations');
    const event = where('eventIds', 'array-contains', 'fixture');
    await assertFails(getDocs(query(creations, event)));
    const results = await assertSucceeds(getDocs(query(creations, event, where('moderationWithheld', '==', false))));
    if (results.size !== 1 || results.docs[0].id !== 'public') throw Error('Unexpected event projection');
});
