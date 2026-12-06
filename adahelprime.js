'use strict';

const publishedData = fetch('./datos/publicos.json').then(response => {
  if (!response.ok) throw new Error('Datos de la web no disponibles');
  return response.json();
}).catch(() => ({}));
const byId = id => document.getElementById(id);
const navLinks = [...document.querySelectorAll('.sidebar nav a')];
const dateFormat = new Intl.DateTimeFormat('es-PE', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima',
});

function showView() {
  const selected = navLinks.find(link => link.hash === location.hash) || navLinks[0];
  const sectionId = selected.hash.slice(1);
  const isStream = sectionId === 'stream';
  const title = selected.lastChild.textContent.trim();
  for (const link of navLinks) {
    if (link === selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  byId('view-title').textContent = title;
  for (const section of document.querySelectorAll('.content > section')) {
    section.hidden = section.id !== sectionId;
  }
  document.title = isStream ? 'AdahelPrime' : title + ' · AdahelPrime';
}

function safeUrl(value, domain) {
  if (!value) return '';
  try {
    const url = new URL(value);
    const host = url.hostname;
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    return (!domain || host === domain || host.endsWith('.' + domain)) ? url.href : '';
  } catch {
    return '';
  }
}

async function read(path) {
  return (await publishedData)[path.slice(1)] || {};
}

async function loadReplay() {
  const {replay} = await read('/replay');
  const title = byId('replay-title');

  const link = byId('replay-link');
  const date = byId('replay-date');
  const url = safeUrl(replay?.url, 'kick.com');
  title.textContent = url ? replay.title : 'Repetición no disponible';
  link.href = url || 'https://kick.com/adahelprime/videos';
  link.textContent = url ? 'Ver repetición ↗' : 'Ver repeticiones en Kick ↗';
  const cover = byId('replay-art');
  cover.href = link.href;
  cover.setAttribute('aria-label', url ? 'Ver repetición en Kick' : 'Ver repeticiones en Kick');
  byId('kick-offline').href = link.href;
  const imageUrl = replay?.thumbnail === './assets/ultima-repeticion-kick.jpg'
    ? replay.thumbnail : safeUrl(replay?.thumbnail);
  for (const id of ['replay-cover', 'kick-offline-cover']) {
    const thumbnail = byId(id);
    if (imageUrl) {
      if (thumbnail.getAttribute('src') !== imageUrl) {
        thumbnail.src = imageUrl;
        thumbnail.hidden = false;
      }
    } else {
      thumbnail.removeAttribute('src');
      thumbnail.hidden = true;
    }
  }
  const published = new Date(replay?.published_at || NaN);
  date.hidden = !Number.isFinite(published.valueOf());
  if (!date.hidden) {
    date.dateTime = published.toISOString();
    date.textContent = dateFormat.format(published);
  }
}

byId('show-kick-player').addEventListener('click', event => {
  const button = event.currentTarget;
  const player = byId('kick-player');
  const open = player.hidden;
  player.hidden = !open;
  byId('kick-offline').hidden = open;
  if (open) player.src = 'https://player.kick.com/adahelprime?autoplay=false';
  else player.removeAttribute('src');
  button.setAttribute('aria-expanded', String(open));
  button.textContent = open ? 'Volver a la última repetición' : 'Ver reproductor de Kick';
});

async function loadVideos(platform) {
  const {videos = []} = await read('/videos/' + platform);

  const rows = [];
  for (const video of videos) {
    const url = safeUrl(video.url, platform + '.com');
    if (!url) continue;
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.title = video.title;
    const thumbnail = document.createElement('span');
    thumbnail.className = 'video-thumb';
    thumbnail.setAttribute('aria-hidden', 'true');
    const imageUrl = safeUrl(video.thumbnail);
    if (imageUrl) {
      const image = new Image();
      image.loading = 'lazy';
      image.alt = '';

      image.src = imageUrl;
      thumbnail.append(image);
    } else {
      thumbnail.textContent = '▷';
    }
    const title = document.createElement('span');
    title.className = 'video-title';
    title.textContent = video.title;
    link.append(thumbnail, title);
    row.append(link);
    rows.push(row);
  }
  if (!rows.length) {
    const empty = document.createElement('li');
    empty.className = 'muted';
    empty.textContent = 'Videos no disponibles por el momento';
    rows.push(empty);
  }
  byId(platform + '-items').replaceChildren(...rows);
  byId(platform + '-content').replaceChildren(...rows.map(row => row.cloneNode(true)));
}

for (const id of ['youtube-items', 'tiktok-items', 'youtube-content', 'tiktok-content']) {
  byId(id).addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) event.target.parentElement.textContent = '▷';
  }, true);
}

for (const id of ['replay-cover', 'kick-offline-cover']) {
  byId(id).addEventListener('error', event => {
    event.currentTarget.hidden = true;
    event.currentTarget.removeAttribute('src');
  });
}
showView();
addEventListener('hashchange', showView);
loadReplay();
loadVideos('youtube');
loadVideos('tiktok');
publishedData.then(data => {
  if (data.updatedAt) byId('snapshot-date').textContent = 'Datos al ' + dateFormat.format(new Date(data.updatedAt)) + ' (Lima)';
});
