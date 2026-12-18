(() => {
    // Reuse the warning dialog's clock. Polling the server here would extend the session.
    const deadlines = document.getElementById('profile-deadlines');

    if (!deadlines) return;

    // These estimates move with local activity, even while the server is idle.
    // Format only the changing deadline labels here. Never poll to refresh a timer.
    const settings = () => document.querySelector('.dt-state').dataset;
    let format;
    let formatKey;
    function displayDeadline(stamp, date) {
        const {language, zone, clock} = settings();
        const key = [language, zone, clock].join('|');
        if (key !== formatKey) {
            const options = {timeZone: zone, dateStyle: 'medium', timeStyle: 'medium'};
            if (clock === '12' || clock === '24') options.hourCycle = clock === '12' ? 'h12' : 'h23';
            format = new Intl.DateTimeFormat(language, options);
            formatKey = key;
        }
        stamp.dataset.zone = zone;
        stamp.textContent = format.format(date) + ' · ' + zone;
    }

    document.addEventListener('admin:session-tick', ({detail}) => {
        const {at, idleLeft, snapshot, lastRequest, http} = detail;
        const labels = deadlines.dataset;
        const list = deadlines.querySelector('ul');
        const [issued, , kind, authEnd, authKind] = snapshot.split(',');
        const serverNow = issued ? Number(issued) + at - lastRequest : at;
        const events = [];
        if (idleLeft > 0 && idleLeft < Infinity) events.push([labels.idle, serverNow + idleLeft]);
        if (kind && http > 0) events.push([labels.http, Number(issued) + http]);
        if (authEnd && Number(authEnd) > serverNow) {
            const label = authKind === 'REFRESH' ? labels.refresh : authKind === 'FIXED' ? labels.fixed : labels.cookie;
            events.push([label, Number(authEnd)]);
        }
        if (!events.length) {
            list.replaceChildren(document.createElement('li'));
            list.firstChild.textContent = labels.empty;
            return;
        }
        events.sort((a, b) => a[1] - b[1]);
        while (list.children.length > events.length) list.lastChild.remove();
        events.forEach(([label, end], index) => {
            const row = list.children[index] || list.appendChild(document.createElement('li'));
            if (!row.querySelector('time')) {
                row.innerHTML = '<strong></strong><span role="timer"></span><time></time>';
            }
            const [title, counter, stamp] = row.children;
            title.textContent = end === events[0][1] ? labels.next + ' · ' + label : label;
            const seconds = Math.ceil((end - serverNow) / 1000);
            counter.textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
                .map(value => String(value).padStart(2, '0')).join(':');
            const date = new Date(end);
            stamp.dateTime = date.toISOString();
            displayDeadline(stamp, date);
        });
    });
})();
