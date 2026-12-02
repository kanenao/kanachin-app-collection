'use strict';
const a=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/index.html','utf8');
const start=w.indexOf('function kickExplicitImage('),end=w.indexOf('function kickLivePayload(',start),f=new Function(w.slice(start,end)+';return {kickExplicitImage,kickProxyImage,kickFramePath}')();
const s3='https://kick-prod-videos-30-day.s3.us-west-2.amazonaws.com/thumbnails/livestream/abc/def/video_thumbnail/frame.webp';
a.equal(f.kickExplicitImage(s3),s3);a.equal(f.kickProxyImage(s3),s3);a.equal(f.kickExplicitImage(s3.replace('video_thumbnail','avatar')),'');a.equal(f.kickExplicitImage(s3.replace('kick-prod-videos-30-day','unrelated')),'');a.equal(f.kickExplicitImage(s3+'#bad'),'');
const startH=h.indexOf('function kickExplicitImage('),endH=h.indexOf('function previewFrameIndex(',startH),g=new Function(h.slice(startH,endH)+';return {kickExplicitImage,imageUrl}')();
a.equal(g.kickExplicitImage(s3),s3);a.equal(g.imageUrl(s3,'kick'),s3);a.equal(g.kickExplicitImage(s3.replace('video_thumbnail','profile')),'');console.log('Scoped Kick S3 frames survive worker and browser URL selection');
