const kind = 'taller-field-observation';
const version = 1;
export const fields = ['title', 'recorded', 'inferred', 'artistic', 'date', 'place', 'precision', 'credit'];
export const comparisonDefaults = {mode:'pair',opacity:55};
export const maxLandmarks = 128;
const limits = {title:120, recorded:6000, inferred:6000, artistic:6000, date:10, place:160, precision:12, credit:160};
const precision = new Set(['', 'region', 'area', 'exact', 'withheld']);

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function optionalText(value, limit) {
  if (value == null) return '';
  if (typeof value !== 'string' || value.length > limit) throw new Error('A record field is invalid or too long.');
  return value;
}

function imageReference(image, label) {
  if (!object(image) || ![image.width,image.height].every(n => Number.isSafeInteger(n) && n > 0) ||
      typeof image.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(image.sha256)) {
    throw new Error(`The record has an invalid ${label} reference.`);
  }
  return {width:image.width,height:image.height,sha256:image.sha256};
}

function position(point, label) {
  if (!object(point) || ![point.x,point.y].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
    throw new Error(`The record has an invalid ${label} landmark.`);
  }
  return {x:point.x,y:point.y};
}

export function recordLandmarks(record) {
  return record.landmarks ?? (record.landmark ? [record.landmark] : []);
}

export function createRecord(source = {}, photo = null, inputLandmarks = null, id = crypto.randomUUID(), comparison = null) {
  if (typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) {
    throw new Error('The observation ID is invalid.');
  }
  const notes = Object.fromEntries(fields.map(name => [name, optionalText(source[name],limits[name])]));
  if (!precision.has(notes.precision)) throw new Error('Location precision is not recognized.');
  if (notes.date) {
    const date = new Date(notes.date + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(notes.date) || notes.date.startsWith('0000') ||
        Number.isNaN(date.getTime()) || date.toISOString().slice(0,10) !== notes.date) {
      throw new Error('Use a real observation date.');
    }
  }
  if (photo !== null) photo = imageReference(photo,'photo');
  const points = Array.isArray(inputLandmarks) ? inputLandmarks : inputLandmarks === null ? [] : [inputLandmarks];
  if (points.length > maxLandmarks) throw new Error('The record contains too many landmarks.');
  const landmarks = points.map(landmark => {
    if (!photo) throw new Error('The record has a landmark without a photo.');
    const point = {...position(landmark,'photo'),note:optionalText(landmark.note,240)};
    if (Object.hasOwn(landmark,'artwork')) {
      if (!comparison) throw new Error('The record has a landmark without a reconstruction.');
      point.artwork = position(landmark.artwork,'reconstruction');
    }
    if (Object.hasOwn(landmark,'role')) {
      if (landmark.role !== 'fit' && landmark.role !== 'check') throw new Error('The landmark role is invalid.');
      point.role = landmark.role;
    }
    return point;
  });
  const first = landmarks[0];
  const record = {kind,version,id,notes,photo,landmark:first ? {x:first.x,y:first.y,note:first.note} : null};
  if (landmarks.length > 1 || landmarks.some(point => point.artwork || point.role)) record.landmarks = landmarks;
  if (comparison !== null) {
    const reference = imageReference(comparison,'reconstruction');
    const {mode,opacity} = comparison;
    if (!['pair','overlay'].includes(mode) || !Number.isInteger(opacity) || opacity < 0 || opacity > 100) {
      throw new Error('The record has invalid comparison settings.');
    }
    record.comparison = {...reference,mode,opacity};
  }
  return record;
}

export function readRecord(text) {
  let data;
  try { data = JSON.parse(text.replace(/^\uFEFF/,'')); }
  catch { throw new Error('This file does not contain valid JSON.'); }
  if (!object(data) || data.kind !== kind || data.version !== version || !object(data.notes)) {
    throw new Error('Open a version 1 Taller field observation file.');
  }
  if (Object.hasOwn(data,'landmarks') && !Array.isArray(data.landmarks)) throw new Error('The landmark list is invalid.');
  return createRecord(data.notes,data.photo ?? null,recordLandmarks(data),data.id,data.comparison ?? null);
}

export function samePhoto(a,b) {
  return Boolean(a && b && a.sha256 === b.sha256 && a.width === b.width && a.height === b.height);
}

export function normalizePosition(x,y) {
  const clamp = n => Math.round(Math.min(1,Math.max(0,n))*1e10)/1e10;
  return {x:clamp(x),y:clamp(y)};
}
import {fitSimilarity, imagePoint, project} from '../comparison.mjs';


export function withoutArtworkPoints(points) {
  return points.map(({artwork, ...point}) => point);
}

export function localAlignment(photo, artwork, landmarks) {
  if (!photo || !artwork) return null;
  const pairs = landmarks.flatMap((point,index) => point.artwork ? [{
    index, role:point.role ?? 'fit',
    photo:imagePoint([point.x,point.y],[photo.width,photo.height]),
    artwork:imagePoint([point.artwork.x,point.artwork.y],[artwork.width,artwork.height]),
  }] : []);
  const anchors = pairs.filter(pair => pair.role === 'fit');
  const transform = fitSimilarity(anchors);
  const status = transform ? 'ready' : anchors.length < 2 ? 'waiting' : 'degenerate';
  const residuals = transform ? pairs.map(pair => {
    const projected = project(pair.artwork,transform);
    const error = Math.hypot(...pair.photo.map((value,axis) => value - projected[axis]));
    return {...pair,projected,error};
  }) : [];
  const fit = residuals.filter(pair => pair.role === 'fit');
  return {status,transform,fitCount:anchors.length,checkCount:pairs.length - anchors.length,residuals,
    fitRms:fit.length ? Math.sqrt(fit.reduce((sum,pair) => sum + pair.error * pair.error,0)/fit.length) : null};
}
