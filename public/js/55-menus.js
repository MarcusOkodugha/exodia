'use strict';
// Two other menus for the phone, to try: only on Marcus's user, off until he picks one under Phone menu in the Developer list, never both
// (Marcus, 1 Jan: "I want a tab, a small sidebar thing, and I want also in dev mode the bottom bar one"). "tab": a small sidebar with icons that
// always stands there; the page is a rounded sheet beside it and reaches out to its own icon. "bar": glass under the box, Home furthest left and
// Trends furthest right ("don't add extra stuff to the bottom bar … Keep it simple"); the calendar and the map stay in the box. What such a menu
// has is then nowhere else: not in the box, not at the top right. With neither on everything is as it was. The looks: styles/menus.css.
const MENU_LOOKS = ['tab', 'bar'];
const menuLook = () => (view.isAdmin && !view.sandbox && !desktopQuery.matches && !onboarding() && MENU_LOOKS.includes(view.menuPick) ? view.menuPick : '');
view.menuPick ??= devSaved('menuPick') || '';
const menuSet = (value) => { view.menuPick = value; devSave('menuPick', value); render(); };
const menuDev = () => (desktopQuery.matches ? '' : devRow('Phone menu', [['As now', 'menu', '', !view.menuPick], ['Small sidebar', 'menu', 'tab', view.menuPick === 'tab'], ['Bottom bar', 'menu', 'bar', view.menuPick === 'bar']]));
const menusNow = () => { const look = menuLook(), { classList } = document.documentElement; classList.toggle('railOn', look === 'tab'); classList.toggle('barOn', look === 'bar'); };
// Home and Mind are in such a menu already. The small sidebar is not there over the map and your body full screen: the box keeps them there.
const menuHasDoors = (here) => menuLook() === 'bar' || (menuLook() === 'tab' && here !== 'earth' && !(view.body3dOpen && !view.brain));
const menuIcon = (on, href, label, icon, more = '') => `<a class="menuIcon${on ? ' on' : ''}" href="${href}" aria-label="${esc(label)}"${more}${on ? ' aria-current="page"' : ''}>${icon}</a>`;
const menuMain = () => [
  [view.route === 'home', '#/', 'Home', ICONS.home, ' data-menu="home"'],
  ...(brainOn() ? [[false, '#/', 'Mind', DOORS.brain[1], ' data-menu="mind" data-door="brain"']] : []),
  [view.route === 'trends', '#/trends', 'Trends', ICONS.trends, ' data-menu="trends"']
];
const menuBar = () => (menuLook() === 'bar' ? `<nav class="menuBar" aria-label="Exodia">${menuMain().map(([on, href, label, icon, more]) => menuIcon(on, href, label, `${icon}<span>${label}</span>`, more)).join('')}</nav>` : '');
const menuRail = () => {
  if (menuLook() !== 'tab') return '';
  const friends = featureOn('friends') ? friendsList() : [];
  return `<nav class="menuRail" aria-label="Exodia">${menuMain().map((one) => menuIcon(...one)).join('')}
    ${briefOn() ? menuIcon(false, '#/', briefName(), BRIEF_ICON, ' data-brief="play"') : ''}
    <button class="menuIcon" data-menu-find aria-label="Search">${ICONS.search}</button>
    <div class="menuFaces">${friends.length ? menuIcon(view.route === 'together', '#/together', 'Train together', togetherIcon()) : ''}${friends.map((friend) => menuIcon(view.route === 'friend' && view.friendHandle === friend.handle, `#/friend/${friend.handle}`, friend.name, avatar(friend.name, friendHasExodia(friend)))).join('')}</div>
    ${menuIcon(SETTINGS_PAGES.includes(view.route), '#/you', 'Settings', ICONS.settings)}</nav>`;
};
// Search is the whole menu's own, opened with the cursor in it. Undo, Redo and the version are there too.
document.addEventListener('click', (event) => {
  if (!event.target.closest?.('[data-menu-find]')) return;
  event.preventDefault(); event.stopImmediatePropagation();
  view.menu = true; render();
  document.getElementById('search')?.focus({ preventScroll: true });
}, true);
// Home and Trends from the map: it closes first, and the page comes up in the same dark.
document.addEventListener('click', (event) => {
  const link = event.target.closest?.('.menuBar [data-menu="home"], .menuBar [data-menu="trends"]');
  if (!link || placeNow() !== 'earth') return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (location.hash !== link.getAttribute('href') && !(view.route === 'home' && link.dataset.menu === 'home')) { doorGo('log'); setTimeout(() => { location.hash = link.getAttribute('href'); }, 0); } else doorGo('log');
}, true);
