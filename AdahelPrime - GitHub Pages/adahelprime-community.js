'use strict';

(() => {
  const localeNumber = new Intl.NumberFormat('es-PE');

  function fillLinks(list, items, emptyMessage) {
    const rows = [];
    for (const item of items) {
      const url = safeUrl(item.url, 'discord.com');
      if (!url) continue;
      const row = document.createElement('li');
      const link = document.createElement('a');
      const arrow = document.createElement('span');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      link.append(item.label || item.title, arrow);
      row.append(link);
      rows.push(row);
    }
    if (!rows.length) {
      const row = document.createElement('li');
      row.className = 'muted';
      row.textContent = emptyMessage;
      rows.push(row);
    }
    list.replaceChildren(...rows);
  }

  function setIcon(id, value) {
    const image = byId(id);
    const url = safeUrl(value, 'discordapp.com');
    if (url) image.src = url;
    else image.removeAttribute('src');
    image.hidden = !url;
  }

  function fillServer(prefix, guild) {
    if (!guild) return;
    byId(prefix + '-name').textContent = guild.name;
    byId(prefix + '-members').textContent = Number.isInteger(guild.members)
      ? localeNumber.format(guild.members) + ' miembros en Discord' : '';
    if (guild.description) byId(prefix + '-description').textContent = guild.description;
    const invite = safeUrl(guild.invite, 'discord.gg');
    if (invite) byId(prefix + '-invite').href = invite;
    setIcon(prefix + '-icon', guild.icon);
  }

  function fillTransport(transport) {
    const item = transport?.announcement;
    const departure = item ? new Date(item.departure * 1000) : null;
    const date = byId('porte-date');
    const link = byId('porte-post');
    const url = safeUrl(item?.url, 'discord.com');
    const label = item ? 'Último aviso guardado' : 'Consultar Discord';
    if (byId('porte-state').textContent !== label) byId('porte-state').textContent = label;
    byId('porte-route').textContent = transport?.route || '';
    byId('porte-meeting').textContent = transport?.meeting || '—';
    byId('porte-date-label').textContent = 'Salida anunciada';
    if (departure) {
      date.dateTime = departure.toISOString();
      date.textContent = dateFormat.format(departure) + ' (hora de Lima)';
    } else {
      date.removeAttribute('datetime');
      date.textContent = '—';
    }
    if (url) link.href = url;
    else link.removeAttribute('href');
    link.hidden = !url;
  }

  async function loadDirectory() {
    const data = await read('/community');
    if (data) {
      fillServer('community', data.community);
      fillServer('guild', data.guild);
    } else {
      byId('community-description').textContent = 'La información de Discord no está disponible por el momento.';
    }
    for (const list of document.querySelectorAll('[data-channels]')) {
      fillLinks(list, data?.channels?.[list.dataset.channels] || [], 'Canales de Discord no disponibles por el momento.');
    }
    for (const list of document.querySelectorAll('[data-builds]')) {
      fillLinks(list, data?.builds?.[list.dataset.builds] || [], 'No hay builds disponibles en este foro.');
    }
    fillLinks(byId('faction-cape'), data?.cape ? [data.cape] : [], 'Guía no disponible por el momento.');
    fillTransport(data?.transport);
  }

  loadDirectory();
})();
