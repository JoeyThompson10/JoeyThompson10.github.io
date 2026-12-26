/* The app moved to main.js on Dec 26, 2026. A browser holding the older page for a few
   minutes still asks for this file, so fetch the new page and open it. Safe to delete later. */
fetch('./', { cache: 'reload' }).then(() => {
  if (sessionStorage.getItem('car-care-moved')) return;
  sessionStorage.setItem('car-care-moved', '1');
  location.reload();
});
