import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextHint,remainingHints,normalizeLearning,requestExplanation,ctExcerpt} from '../lib/learning.ts';
import {emptySpec,initialSpec} from '../lib/game.ts';
test('default policy is three hints and bounds are normalized',()=>{assert.equal(remainingHints(normalizeLearning(null)),3);assert.equal(normalizeLearning({limit:-1}).limit,0);assert.equal(normalizeLearning({limit:99}).limit,20);});
test('consumed hints stay consumed across versions and serialization',()=>{const l=normalizeLearning({limit:2,hints:[{text:'a',version:'v1',key:'a'},{text:'b',version:'v2',key:'b'}]});assert.equal(remainingHints(l),0);assert.equal(remainingHints({...l,limit:1}),0);assert.equal(remainingHints(JSON.parse(JSON.stringify(l))),0);});
test('hints skip already revealed fields',()=>{assert.equal(nextHint(emptySpec(),[]).key,'speed');assert.equal(nextHint(emptySpec(),['speed']).key,'interaction');});
test('explanations do not claim an unspecified reward',()=>{const trace=requestExplanation(initialSpec());assert.equal(trace.some(t=>t.key==='score'),false);assert.ok(trace.find(t=>t.key==='action')?.quote.includes('방향키'));});
test('CT excerpts discard unrelated clauses',()=>{const q=ctExcerpt('action','나는 파란색을 좋아해. 방향키로 움직여. 점심은 맛있었어. 시속 60으로 달려.');assert.ok(q.includes('방향키'));assert.equal(q.includes('점심'),false);});
