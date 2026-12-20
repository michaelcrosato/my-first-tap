// A one-off transfer on the critical path, in decimal kB, Mb/s and ms.
// Do not subtract a hypothetical saving from a measured start time.
export function compareAsset({kb,mbps,build,unpack,latency=0}) {
  if (![kb,mbps,build,unpack,latency].every(x=>Number.isFinite(x) && x>=0) || mbps===0) {
    throw Error('Enter a positive connection speed and non-negative sizes and times.');
  }
  const transfer=kb*8/mbps;
  const prepared=transfer+unpack+latency;
  const saving=build-prepared;
  const timeLeft=build-unpack-latency;
  const limitKB=timeLeft>0?timeLeft*mbps/8:0;
  const breakEven=timeLeft>0?kb*8/timeLeft:null;
  if (![transfer,prepared,saving,limitKB,breakEven??0].every(Number.isFinite)) throw Error('Use smaller values.');
  return {transfer,prepared,saving,limitKB,breakEven};
}

// The total wait for control may include choosing from a menu or counting
// down. Only use measured loading time for a loading-screen recommendation.
export function loadingPlan(selected, preparation) {
  const {times,build,arm}=selected;
  const stages=build.id===preparation.race.id ? preparation.race.starts[arm] : null;
  const documentMs=stages ? stages.document : (times.loaded.unknown?null:times.loaded.median);
  const waitMs=stages ? stages.ready : documentMs;
  const known=(!stages || (Number.isInteger(stages.runs) && stages.runs>0)) &&
    Number.isFinite(documentMs) && documentMs>=0 && Number.isFinite(waitMs) && waitMs>=documentMs;
  return {documentMs,waitMs,stages,known,hint:known && waitMs>5000,practice:!!stages && known && waitMs>10000};
}
