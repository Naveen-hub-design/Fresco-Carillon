export const MUSICAL_NOTES = {
  C4: { id: 'C4', label: 'C4', solfege: 'Do', freq: 261.63, color: '#f6efe0', shape: '●' },
  D4: { id: 'D4', label: 'D4', solfege: 'Re', freq: 293.66, color: '#c46345', shape: '▲' },
  E4: { id: 'E4', label: 'E4', solfege: 'Mi', freq: 329.63, color: '#d4a548', shape: '■' },
  'F#4': { id: 'F#4', label: 'F#4', solfege: 'Fi', freq: 369.99, color: '#5f8564', shape: '◆' },
  G4: { id: 'G4', label: 'G4', solfege: 'Sol', freq: 392.0, color: '#2e5e8a', shape: '★' },
  A4: { id: 'A4', label: 'A4', solfege: 'La', freq: 440.0, color: '#e5b85c', shape: '▼' },
  B4: { id: 'B4', label: 'B4', solfege: 'Ti', freq: 493.88, color: '#8ab4d8', shape: '◈' },
  C5: { id: 'C5', label: 'C5', solfege: 'Do⁵', freq: 523.25, color: '#f6efe0', shape: '◉' },
  D5: { id: 'D5', label: 'D5', solfege: 'Re⁵', freq: 587.33, color: '#d97a54', shape: '△' },
  E5: { id: 'E5', label: 'E5', solfege: 'Mi⁵', freq: 659.25, color: '#f2cb72', shape: '□' },
  G5: { id: 'G5', label: 'G5', solfege: 'Sol⁵', freq: 783.99, color: '#ffe6a3', shape: '✦' }
};

export function getNoteSpec(noteId) {
  return MUSICAL_NOTES[noteId] || {
    id: noteId,
    label: noteId,
    solfege: noteId,
    freq: 440,
    color: '#d4a548',
    shape: '●'
  };
}
