import test from 'node:test';
import assert from 'node:assert/strict';
import {seasonShows,hasEnded,BOOKING_URL} from '../src/data/season.js';
test('season contains the seven poster titles and preserves auditorium date',()=>{
assert.equal(seasonShows.length,7);assert.equal(new Set(seasonShows.map(s=>s.id)).size,7);
assert.equal(seasonShows.find(s=>s.id==='lu-curaggio').start,'2026-12-26');
assert.equal(seasonShows.filter(s=>s.month==='Marzo 2027').length,3);
assert.equal(BOOKING_URL,'https://booking.teatrolalocandina.it/');
for(const s of seasonShows){assert(s.start<=s.end);assert(s.description);assert(s.director||s.company);}
});
test('booking remains available through the final performance day in Rome, winter and summer',()=>{
const winter=seasonShows[0];
assert.equal(hasEnded(winter,new Date('2026-11-28T22:59:59Z')),false);
assert.equal(hasEnded(winter,new Date('2026-11-28T23:00:00Z')),true);
const summer=seasonShows.at(-1);
assert.equal(hasEnded(summer,new Date('2027-05-09T21:59:59Z')),false);
assert.equal(hasEnded(summer,new Date('2027-05-09T22:00:00Z')),true);
});
