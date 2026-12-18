// Requires a local Firestore and search-trigger emulator.
'use strict';
const {test,after,before}=require('node:test'),assert=require('node:assert/strict');
const sdk=require('node:module').createRequire(require('node:path').join(__dirname,'../functions/package.json'));
const {initializeApp,deleteApp}=sdk('firebase-admin/app');
const {getFirestore,Timestamp}=sdk('firebase-admin/firestore');
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw Error('Loopback emulator required');
const app=initializeApp({projectId:'demo-planetcreations-rules'}),db=getFirestore(app),prefix='native-index-init-'+Date.now(),ids=[];
before(async () => {
    for (const uid of ['native-integration-a','native-integration-b']) {
        await db.doc('users/' + uid).set({role:'user'});
    }
});
async function row(id){const state=await db.doc('searchIndexState/planet-coaster-2').get();for(const shardId of state.data()?.shardIds||[]){const shard=await db.doc('searchIndexShards/'+shardId).get();if(shard.data()?.e?.[id])return shard.data().e[id];}return null;}
async function waitFor(predicate){const until=Date.now()+12000;do{if(await predicate())return;await new Promise(r=>setTimeout(r,150));}while(Date.now()<until);assert.fail('Shared index did not reach the expected state');}
async function create(suffix,extra){const id=prefix+'-'+suffix;ids.push(id);await db.doc('creations/'+id).set({game:'planet-coaster-2',title:'Index init '+suffix,userId:'native-integration-a',username:'Index audit',createdAt:Timestamp.now(),contributorIds:['native-integration-b'],...extra});return id;}
after(async()=>{for(const id of ids)await db.doc('creations/'+id).delete();await deleteApp(app);});
test('a creation without the server flag is initialized and added to the existing index',async()=>{const id=await create('legacy',{});await waitFor(async()=>!!(await row(id)));const indexed=await row(id);assert.equal(indexed.t,'Index init legacy');assert.deepEqual(indexed.co,['native-integration-b']);assert.equal((await db.doc('creations/'+id).get()).data().moderationWithheld,false);});
test('explicit public creations remain indexed',async()=>{const id=await create('public',{moderationWithheld:false});await waitFor(async()=>!!(await row(id)));assert.equal((await row(id)).hidden,false);});
test('held creations enter the index only after release',async()=>{const id=await create('held',{moderationWithheld:true});await new Promise(r=>setTimeout(r,400));assert.equal(await row(id),null);await db.doc('creations/'+id).update({moderationWithheld:false});await waitFor(async()=>!!(await row(id)));});
