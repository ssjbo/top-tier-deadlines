const paths = {
  home: 'M14 4h6v6m0-6L10 14M10 5H5v14h14v-5',
  star: 'm12 3 2.8 5.7 6.3.9-4.5 4.4 1.1 6.2-5.7-3-5.7 3 1.1-6.2L3 9.6l6.3-.9z',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  calendar: 'M4 6h16v14H4zM8 3v6m8-6v6M4 11h16m-8 2v5m-2.5-2.5h5',
  paper: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5m-5 4h5',
  abstract: 'M5 7h14M5 12h14M5 17h8',
}
export const icon = (key: keyof typeof paths) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[key] +
  '"/></svg>'
