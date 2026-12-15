// User input drives the idle deadline. Successful requests only renew the HTTP session estimate.
window.AdminSession = (() => {
    const timer = document.getElementById('sessionCountdown');
    if (!timer) return {};

    const config = timer.dataset;
    const http = Number(config.timeout) * 1000;
    const idle = Number(config.idle) * 1000;
    const warning = Number(config.warning) * 1000;
    const logout = document.getElementById('feedback:sessionLogout');
    const automatic = config.auto === 'true' && logout;
    const text = timer.querySelector('[role=alert]');
    const counter = timer.querySelector('[role=timer]');
    const progress = timer.querySelector('progress');
    const now = Date.now();
    let lastRequest = now;
    let snapshot = config.clock;
    let lastActivity = now;
    let lastSent = 0;
    let showing = false;
    let leaving = false;
    let channel;
    let expiring = false;
    let acknowledged;

    function continueEditing() {
        // Acknowledge this fixed deadline without extending it or losing the draft.
        acknowledged = snapshot.split(',')[1];
        PF('expiryDialog').hide();
        showing = false;
    }

    // Only a random, non-authenticating channel name is exposed to other tabs.
    if (config.sync === 'true' && window.BroadcastChannel) {
        channel = new BroadcastChannel('portal.activity.' + config.channel);
        channel.onmessage = ({data}) => {
            if (data.type === 'logout') {
                exit(config.home);
                return;
            }
            if (data.type === 'activity' || data.type === 'renew') lastActivity = Math.max(lastActivity, data.at);
            if ((data.type === 'request' || data.type === 'renew') && data.at >= lastRequest) {
                lastRequest = data.at;
                snapshot = data.snapshot;
            }
            tick();
        };
    }

    function send(type, at = Date.now()) {
        channel?.postMessage({type, at, snapshot});
    }

    function exit(destination = config.exit) {
        if (leaving) return;
        leaving = true;
        AdminChanges.resetAll();
        location.replace(destination);
    }

    function signOut() {
        leaving = true;
        AdminChanges.resetAll();
        // Let the server clear the session before the other tabs request a fresh page.
        window.addEventListener('pagehide', () => send('logout'), {once: true});
    }

    function requestSignOut(button) {
        if (AdminChanges.isDirty()) {
            AdminChanges.confirm(() => button.click());
            return false;
        }
        signOut();
        return true;
    }

    // Tabs often reach the same deadline together. Let one submit the logout form
    // and keep the lock until the response has replaced its document.
    function expire() {
        if (expiring) return;
        expiring = true;
        if (!channel || !navigator.locks) {
            logout.click();
            return;
        }
        navigator.locks.request(channel.name, {ifAvailable: true}, lock => {
            if (!lock) {
                // Retry if the tab holding the lock closes without notifying us.
                setTimeout(() => { expiring = false; }, 5000);
                return;
            }
            if (leaving || Date.now() < lastActivity + idle) {
                expiring = false;
                return;
            }
            return new Promise(resolve => {
                logout.click();
                window.addEventListener('pagehide', resolve, {once: true});
            });
        }).catch(() => {
            if (!leaving) logout.click();
        });
    }

    function renew() {
        lastActivity = Date.now();
        send('renew', lastActivity);
        tick();
    }

    // Translate server timestamps into the local clock domain. Never extrapolate a new
    // token lifetime from mouse movement or from a successful request without metadata.
    function deadline(at) {
        const [issued, expires, kind] = snapshot.split(',');
        if (!kind) return {left: Infinity};
        const left = lastRequest + (Number(expires) - Number(issued)) - at;
        if (kind === 'REFRESH' && left <= 0) {
            // Quarkus can still exchange a refresh token on the next request.
            return {left: http > 0 ? lastRequest + http - at : Infinity, kind: 'RENEWABLE'};
        }
        return {left, kind};
    }

    function activity() {
        if (leaving || showing || !idle) return;
        const at = Date.now();
        // A suspended tab must check expiry before the first mouse movement can extend it.
        if (at >= lastActivity + idle || deadline(at).left <= 0) {
            tick();
            return;
        }
        lastActivity = at;
        if (at - lastSent >= 1000) {
            lastSent = at;
            send('activity', at);
        }
    }

    function tick() {
        if (leaving) return;
        const at = Date.now();
        const {left: serverLeft, kind} = deadline(at);
        const idleLeft = idle > 0 ? lastActivity + idle - at : Infinity;
        document.dispatchEvent(new CustomEvent('admin:session-tick', {
            detail: {at, idleLeft, snapshot, lastRequest, http}
        }));
        const warningOnly = !automatic && idleLeft <= 0;
        const left = warningOnly ? serverLeft : Math.min(serverLeft, idleLeft);
        if (serverLeft <= 0) {
            exit();
            return;
        }
        if (idleLeft <= 0 && automatic) {
            // Use the existing Faces POST so form cookies and provider logout follow the normal path.
            expire();
            return;
        }
        if (kind === 'FIXED' && acknowledged === snapshot.split(',')[1] && idleLeft > warning) return;
        // Quarkus compares whole epoch seconds strictly inside its refresh window.
        // Leave one second for rounding when the user immediately chooses to renew.
        const limit = kind === 'REFRESH' && serverLeft <= idleLeft ? Math.max(1000, warning - 1000) : warning;
        if (!warningOnly && left > limit) {
            if (showing) PF('expiryDialog').hide();
            showing = false;
            return;
        }
        if (!showing) {
            AdminChanges.dismiss();
            PF('changesDialog').hide();
            PF('expiryDialog').show();
            showing = true;
        }
        const remaining = Math.max(0, Math.ceil(left / 1000));
        const showServer = warningOnly && serverLeft <= warning;
        counter.hidden = progress.hidden = warningOnly && !showServer;
        const serverWarning = showServer || serverLeft <= idleLeft;
        const fixed = serverWarning && kind === 'FIXED';
        const renewButton = document.getElementById('feedback:sessionRenew');
        renewButton.style.display = fixed ? 'none' : '';
        document.getElementById('feedback:sessionContinue').style.display = fixed ? '' : 'none';
        const message = !serverWarning ? text.dataset.idleText : fixed ? text.dataset.fixedText
            : kind === 'REFRESH' ? text.dataset.refreshText : text.dataset.expiryText;
        if (text.textContent !== message) text.textContent = message;
        counter.textContent = String(Math.floor(remaining / 60)).padStart(2, '0') + ':' + String(remaining % 60).padStart(2, '0');
        progress.max = limit;
        progress.value = Math.max(0, left);
    }

    $(function () {
        if (idle) {
            for (const event of ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel', 'input']) {
                document.addEventListener(event, activity, {passive: true, capture: true});
            }
        }
        $(document).on('pfAjaxSuccess', (event, xhr) => {
            const clock = xhr.getResponseHeader('X-Session-Clock');
            if (clock === null) return;
            snapshot = clock;
            lastRequest = Date.now();
            send('request', lastRequest);
            tick();
        });
        document.addEventListener('visibilitychange', tick);
        window.addEventListener('pageshow', event => {
            if (event.persisted && leaving) location.reload();
            else tick();
        });
        tick();
        setInterval(tick, 1000);
        send('renew');
    });
    return {renew, signOut, requestSignOut, continueEditing, exit};
})();
