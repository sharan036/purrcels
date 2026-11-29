import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readSnapshot, readQueuePage, selectPeriod, metrics, resultsCsv, filterResults, formatTime, formatPlayTime, sortResultsBySolveTime, DAY, cleanReview} from '../dashboard/model.js';
import {request} from '../dashboard/session.js';
import {details, overview, resultsPanel} from '../dashboard/views.js';
import {dataSources} from '../dashboard/resources.js';
import {timeZone,shiftLocalDays} from '../dashboard/time.js';

const at = '2026-11-25T12:00:00Z', asOf = Date.parse(at);
function attempt(n, relative, seconds = 10) {
  const started = asOf + relative;
  return {id:String(n).padStart(24,'0'),puzzle:'level_kitten_1',mode:'campaign',difficulty:null,grid:4,
    startedAt:new Date(started).toISOString(),expiresAt:new Date(started+3_600_000).toISOString(),
    completedAt:seconds===null?null:new Date(started+seconds*1000).toISOString(),
    seconds,mistakes:seconds===null?null:0,stars:seconds===null?null:3};
}
function raw(rows = []) {
  return {version:1,from:'2026-09-01T00:00:00Z',asOf:at,attempts:rows};
}
const equalData = raw([attempt(1,-500_000,11),attempt(2,-450_000,23),attempt(3,-400_000,null),attempt(4,-2*DAY,null)]);

test('counts verified attempts, includes outstanding attempts in the denominator and uses server times', () => {
  const d=readSnapshot(equalData);
  assert.deepEqual(d.rows.map(r=>r.outcome),['open','verified','verified','expired']);
  assert.deepEqual(metrics(d.rows),{attempts:4,verified:2,rate:50,median:17,medianPlayMs:null,modes:{campaign:2,daily:0,tower:0}});
  assert.equal(formatTime(null),'—');
  assert.equal(formatTime(3600),'1:00:00');
});
test('reporting periods use local starts and compare the prior partial day at the matching cutoff', () => {
  const old=-7*DAY;
  const d=readSnapshot(raw([attempt(1,old-5000,3),attempt(2,old-1000,10),attempt(3,old+1000,3),attempt(4,-1000,1)]));
  const p=selectPeriod(d,7);
  assert.equal(p.rows.length,1);
  assert.equal(p.priorRows.length,2);
  assert.equal(metrics(p.priorRows,p.previousEnd).verified,1);
  assert.equal(p.trend.at(-1).attempts,1);
  assert.equal(p.hasHistory,true);
});
test('empty and short snapshots preserve unavailable values and gaps in coverage', () => {
  const d=readSnapshot({...raw(),timeZone,from:new Date(shiftLocalDays(asOf,0,true)).toISOString()});
  const p=selectPeriod(d,7);
  assert.equal(p.partial,true); assert.equal(p.hasHistory,false);
  assert.deepEqual(p.trend.map(t=>t.covered),[false,false,false,false,false,false,true]);
  assert.equal(metrics(d.rows).rate,null);
  assert.equal(metrics(d.rows).median,null);
});
test('rejects duplicate keys, future timestamps, inconsistent score fields and invalid modes', () => {
  const valid=attempt(1,-5000,1);
  for (const patch of [{id:'bad'}, {completedAt:null}, {mode:'practice'}, {mode:['campaign']},
    {stars:4}, {difficulty:'hard'}, {startedAt:'2026-11-26T00:00:00Z'}, {completedAt:'2026-02-30T00:00:00Z'}]) {
    assert.throws(()=>readSnapshot(raw([{...valid,...patch}])));
  }
  assert.throws(()=>readSnapshot(raw([valid,valid])));
  assert.throws(()=>readSnapshot({version:2,attempts:[]}));
  assert.equal(readSnapshot(raw([{...valid,uid:'fixture-only'}])).rows[0].uid,undefined);
});
test('search and daily difficulty apply together; only filtered rows and safely quoted notes are exported', () => {
  const a={...attempt(1,-60000,12),mode:'daily',puzzle:'daily_2026_11_25_hard',difficulty:'hard',grid:8};
  const b={...attempt(2,-55000,11),mode:'daily',puzzle:'daily_2026_11_25_easy',difficulty:'easy',grid:5};
  const d=readSnapshot(raw([a,b]));
  const reviews={[a.id]:{state:'flagged',note:'=A1,"test"\nnext'}};
  const rows=filterResults(d.rows,{outcome:'verified',difficulty:'hard',review:'flagged',search:'2026-11-25'},reviews);
  assert.equal(rows.length,1);
  const csv=resultsCsv(rows,reviews);
  assert.match(csv,/'=A1,""test""\nnext/); assert.ok(!csv.includes(b.id));
  assert.match(csv,/flagged/);
});
test('the first page offers operator login and exposes an empty, hidden workspace', async () => {
  const html=await readFile(new URL('../dashboard/index.html',import.meta.url),'utf8');
  assert.match(html,/<div id="studio-shell" hidden>/);
  assert.match(html,/type="password" autocomplete="current-password"/);
  assert.match(html,/id="sign-in" type="submit" disabled/);
  assert.doesNotMatch(html,/sample\.js|type="file"/);
  assert.match(html,/connect-src https:\/\/purrcels-api\.devinnovations\.co\.in;/);
});
test('the browser client uses the game API and its server-managed session for reads and writes', async () => {
  const transport=async(url,opts)=>{
    assert.equal(opts.credentials,'include'); assert.equal(opts.mode,'cors');
    assert.equal(opts.cache,'no-store'); assert.equal(opts.redirect,'error');
    assert.equal(new URL(url).origin,'https://purrcels-api.devinnovations.co.in');
    if(url.endsWith('/login')){
      assert.equal(opts.method,'POST'); assert.equal(opts.headers['Content-Type'],'application/json');
      assert.equal(JSON.parse(opts.body).username,'test-reader');
      return Response.json({authenticated:true,username:'test-reader'});
    }
    assert.equal(url.endsWith('/session'),true); assert.equal(opts.body,undefined);
    return Response.json({authenticated:false});
  };
  assert.deepEqual(await request('session',undefined,transport),{authenticated:false});
  assert.equal((await request('login',{username:'test-reader'},transport)).username,'test-reader');
});
test('network, authentication and malformed response failures stay distinguishable', async () => {
  for (const [fetcher,status] of [
    [async()=>{throw Error('offline');},0],
    [async()=>Response.json({error:{message:'Sign in to Purrcels Studio.'}},{status:401}),401],
    [async()=>new Response('unreadable',{status:200}),503],
  ]) await assert.rejects(request('workspace',undefined,fetcher),err=>err.status===status);
});
test('an empty database and a failed read have distinct presentations', () => {
  const dataset=readSnapshot(raw());
  const empty=overview(dataset,selectPeriod(dataset,7),{reviews:{},days:7});
  assert.match(empty,/No attempts in this view/);
  assert.match(dataSources(dataset,{profiles:0,progress:0,bests:0},'studiouser'),/0 ranked starts/);
  assert.match(dataSources(null,null,'studiouser'),/Awaiting ranked results/);
});
test('review notes and recorded operator names are escaped for display', () => {
  const row=readSnapshot(equalData).rows[0];
  const view=details(row,cleanReview({state:'flagged',note:'<check>',reviewedBy:'staff & team',revision:2,updatedAt:at}));
  assert.match(view,/&lt;check&gt;/); assert.match(view,/Last saved by staff &amp; team/);
  assert.doesNotMatch(view,/<check>/);
});
test('historical reviews remain actionable on later server pages and export their attribution', () => {
  const archived=attempt(17,-90*DAY,null);
  const review={state:'flagged',note:'Check timing',reviewedBy:'operator',revision:1,updatedAt:at};
  const payload={asOf:'2026-11-25T12:00:00.000073Z',total:13,flagged:13,attempts:[archived],reviews:{[archived.id]:review}};
  const page=readQueuePage(payload);
  const html=resultsPanel(page.rows,{page:2,reviews:page.reviews},true,page.total);
  assert.match(html,/13–13 of 13/);assert.match(html,/Needs review/);assert.match(html,/data-id="/);
  assert.match(resultsCsv(page.rows,page.reviews),/"flagged","Check timing","operator","2026-11-25T12:00:00Z"/);
  assert.equal(page.asOf,payload.asOf);
  assert.throws(()=>readQueuePage({...payload,reviews:{}}));
});

test('one finish duration and timestamp reach results, review details, medians and exports',()=>{
  const verified=attempt(9,-25000,6);
  const finished=new Date(Date.parse(verified.startedAt)+3247).toISOString();
  const row={...verified,playTimeMs:3247,playerFinishedAt:finished};
  const legacy=attempt(10,-35000,8);
  const dataset=readSnapshot(raw([row,legacy]));
  const model=dataset.rows[0];
  assert.equal(metrics(dataset.rows).medianPlayMs,3247);
  assert.match(resultsPanel(dataset.rows,{page:0,reviews:{}},false),/00:03(?![.\d])/);
  assert.match(details(model),/00:03(?![.\d])/);assert.match(details(model),/Ranked server time<\/dt><dd>00:06/);
  assert.match(resultsPanel([dataset.rows[1]],{page:0,reviews:{}},false),/00:08<small class="time-source">Server time/);
  const note={state:'flagged',note:'Review',revision:1,updatedAt:at};
  const queued=readQueuePage({asOf:at,total:1,flagged:1,attempts:[row],reviews:{[row.id]:note}});
  assert.equal(queued.rows[0].playTimeMs,3247);
  const csv=resultsCsv([model],{});
  assert.ok(csv.includes('"play_time_ms"') && csv.includes('"3247"') && csv.includes(finished));
  assert.throws(()=>readSnapshot(raw([{...row,playTimeMs:null}])));
  assert.equal(readSnapshot(raw([{...row,playTimeMs:0}])).rows[0].playTimeMs,0);
});

test('solve labels show completed whole seconds only without modifying the underlying millisecond value', () => {
  for (const [ms, expected] of [[0,'00:00'],[9,'00:00'],[999,'00:00'],[1000,'00:01'],[3653,'00:03'],
    [3751,'00:03'],[3985,'00:03'],[3999.5,'00:03'],[4000,'00:04'],[59999,'00:59'],[60000,'01:00'],[3600123,'1:00:00']]) {
    assert.equal(formatPlayTime(ms),expected);
  }
  assert.equal(formatPlayTime(null),'—');
});
test('Game results order uses exact times across pages, handles legacy and missing times, and preserves chronological overview/review data', () => {
  const captured=(id,relative,ms)=>{
    const a=attempt(id,relative,20);
    return {...a,playTimeMs:ms,playerFinishedAt:new Date(Date.parse(a.startedAt)+ms).toISOString()};
  };
  const faster=captured(1,-240000,3651);
  const slower=captured(2,-120000,3659); // Both display 00:03; fastest still comes first.
  const legacy=attempt(3,-160000,3);
  const open=attempt(4,-100000,null);
  const expired=attempt(5,-2*DAY,null);
  const other=Array.from({length:12},(_,i)=>captured(i+6,-300000-i*10000,4000+i*500));
  const dataset=readSnapshot(raw([slower,open,expired,...other,faster,legacy]));
  const chronological=dataset.rows.map(row=>row.id);
  const filtered=filterResults(dataset.rows,{outcome:'all',difficulty:'all',review:'all',search:''},{});
  const sorted=sortResultsBySolveTime(filtered);
  assert.deepEqual(sorted.slice(0,3).map(r=>r.id),[legacy.id,faster.id,slower.id]);
  assert.deepEqual(sorted.slice(-2).map(r=>r.id),[open.id,expired.id]);
  assert.equal(formatPlayTime(sorted[1].playTimeMs),formatPlayTime(sorted[2].playTimeMs));
  assert.deepEqual(dataset.rows.map(r=>r.id),chronological);
  const page1=resultsPanel(sorted,{page:1,reviews:{}},false);
  const page2=resultsPanel(sorted,{page:2,reviews:{}},false);
  assert.match(page1,/Fastest solve first/);
  assert.match(page1,/aria-sort="ascending"/);
  assert.ok(page1.indexOf(faster.id)<page1.indexOf(slower.id));
  assert.ok(!page1.includes(open.id) && page2.includes(open.id));
  assert.doesNotMatch(resultsPanel(dataset.rows,{page:1,reviews:{}},true),/Fastest solve first|aria-sort="ascending"/);
  assert.doesNotMatch(overview(dataset,selectPeriod(dataset,7),{reviews:{},days:7}),/Fastest solve first|aria-sort="ascending"/);
  assert.ok(resultsCsv(sorted,{}).includes('"3651"'));
  assert.ok(resultsCsv(sorted,{}).includes('"3659"'));
});
