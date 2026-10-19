function asFreeProfile(profile) {
  return {
    ...profile,
    pixelConfig: undefined,
    importedFrom: undefined,
    seoConfig: { appendUtmParams: profile.seoConfig?.appendUtmParams !== false },
    blocks: profile.blocks.map((block) => ({ ...block, scheduleStart: undefined, scheduleEnd: undefined })),
  };
}

module.exports = { asFreeProfile };
