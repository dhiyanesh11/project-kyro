/** The room each job works in. Kept apart from the long texts, because every page needs it and only a few need those. */
export const JOB_ROOM: Readonly<Record<string, string>> = {
  cockpit: 'bridge',
  medbay: 'medbay',
  garden: 'garden',
  engineering: 'engine',
  library: 'lab_library',
  observation: 'observation',
  kitchen: 'galley',
  academy: 'storage',
};
