import models from '../data/models.json';
import markup from './survey.html?raw';
import styles from './survey.css?inline';
import { mountPlate } from './plate.js';
import { preparePanorama } from './panorama.js';

const media = import.meta.env.BASE_URL + 'media/lifta/';
const housesRoute = '#/work/lifta/houses';

function populateHouses(tiles) {
  for (const { id } of models) {
    const link = document.createElement('a');
    link.dataset.house = id;
    link.href = '#/work/lifta/models/' + id;
    link.innerHTML = `
      <img width="672" height="432" alt="" loading="lazy" decoding="async">
      <span>House ${String(id).padStart(2, '0')} <svg aria-hidden="true"><use href="#ne"/></svg></span>`;
    link.querySelector('img').src = media + 'houses/house-' + id + '.webp';
    tiles.append(link);
  }
}

export function mountSurvey(container, { returnHref, soundscape, houses, selected }) {
  // Scope the study's editorial styles and SVG symbols to this route.
  const host = document.createElement('div');
  host.className = 'lifta-survey';
  host.toggleAttribute('data-no-intro', houses || Boolean(selected));
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' + styles + '</style>' + markup;
  const $ = selector => root.querySelector(selector);
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sound = $('.sound');
  const field = $('#field');
  const survey = $('#survey');
  $('.brand').href = returnHref;
  $('.plate img').src = media + 'village.webp';
  populateHouses($('.tiles'));
  container.replaceChildren(host);

  const disposePlate = mountPlate(root, { animate: !host.hasAttribute('data-no-intro') });
  const openPanorama = preparePanorama(survey, $('.plate img').src, signal);
  function reflectSound() {
    const enabled = soundscape.enabled;
    sound.setAttribute('aria-pressed', String(enabled));
    sound.querySelector('span').textContent = enabled ? 'Sound on' : 'Sound off';
    sound.title = enabled ? 'Pause ambient sound' : 'Play ambient sound';
    if (soundscape.state === 'unavailable') sound.title = 'Sound unavailable';
  }
  reflectSound();
  sound.onclick = async () => {
    if (soundscape.enabled) soundscape.disable();
    else await soundscape.enable();
    reflectSound();
  };

  const compare = $('.compare input');
  function positionHandle() {
    compare.parentElement.style.setProperty('--x', compare.value + '%');
    compare.setAttribute('aria-valuetext', compare.value + '% standing façade');
  }
  compare.oninput = positionHandle;
  positionHandle();

  function lockScroll() { document.body.classList.add('lifta-modal'); }
  function unlockScroll() {
    if (!field.open && !survey.open) document.body.classList.remove('lifta-modal');
  }
  $('.note').onclick = () => {
    for (const img of field.querySelectorAll('img[data-file]:not([src])')) img.src = media + img.dataset.file;
    lockScroll();
    field.showModal();
    field.scrollTop = 0;
  };
  $('.close').onclick = () => field.close();
  field.addEventListener('close', unlockScroll, { signal });
  $('.visit').onclick = () => {
    lockScroll();
    openPanorama();
    soundscape.setScene('detail');
  };
  $('.back').onclick = () => survey.close();
  survey.addEventListener('close', () => {
    unlockScroll();
    if (!survey.open) soundscape.setScene('village');
  }, { signal });

  function show(index, houseId, smooth = false) {
    if (field.open) field.close();
    if (survey.open) survey.close();
    unlockScroll();
    const section = index ? $('#houses') : $('#village');
    const tile = houseId && $('[data-house="' + houseId + '"]');
    const target = tile || section;
    const behavior = smooth && !reduced.matches ? 'smooth' : 'instant';
    section.scrollIntoView({ behavior, block: 'start' });
    if (tile) tile.scrollIntoView({ behavior: 'instant', block: 'nearest' });
    target.focus({ preventScroll: true });
  }
  // A visitor may have scrolled back to the top without changing the hash.
  for (const link of [$('.jump'), $('.notes a')]) {
    link.onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hash !== location.hash) return;
      event.preventDefault();
      show(link.hash === housesRoute, null, true);
    };
  }
  $('.survey-houses').onclick = () => {
    if (location.hash === housesRoute) show(true, null, true);
    else location.hash = housesRoute;
  };
  if (houses || selected) show(true, selected);

  return {
    show,
    dispose() {
      controller.abort();
      if (field.open) field.close();
      if (survey.open) survey.close();
      unlockScroll();
      disposePlate();
      host.remove();
    },
  };
}
