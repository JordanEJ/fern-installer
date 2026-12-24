// Installs the released firmware over USB. release.json and firmware/ are added by
// scripts/build.py. The connection to the reader is CrossPoint's flasher.
import { CrossPointFlasher, validateFirmwareImage } from './vendor/flasher.js';

const BOARD_TAG = 'CROSSPOINT-BOARD-V1:eego_a4;';
const $ = (id) => document.getElementById(id);
const agree = $('agree'), button = $('install'), bar = $('bar');
let release = null;
let busy = false;

function say(text, kind = '') {
  $('status').textContent = text;
  $('status').className = kind;
}

function refresh() {
  button.disabled = busy || !release || !agree.checked || !navigator.serial;
}

async function sha256(data) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return [...digest].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function download(file) {
  const res = await fetch(`firmware/${file.name}`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Could not download ${file.name} (${res.status}).`);
  const data = new Uint8Array(await res.arrayBuffer());
  if (await sha256(data) !== file.sha256) throw new Error(`${file.name} did not download correctly. Reload this page.`);
  return data;
}

async function install() {
  // The browser only shows its list of ports straight after a click, so this comes first.
  let port;
  try {
    port = await CrossPointFlasher.requestPort([{ usbVendorId: 0x303a }]);
  } catch (err) {
    say(err.name === 'NotFoundError' ? 'No reader was chosen. If it is not in the list, wake it and try another USB cable.' : err.message, 'bad');
    return;
  }

  busy = true;
  refresh();
  $('progress').hidden = false;
  bar.removeAttribute('value');
  let flasher = null, writing = false, written = false;
  try {
    say(`Downloading Fern ${release.version}…`);
    const files = await Promise.all(release.files.map(async (f) => ({ ...f, data: await download(f) })));
    const app = files.find((f) => f.name === release.app);
    await validateFirmwareImage(app.data);
    if (!new TextDecoder('latin1').decode(app.data).includes(BOARD_TAG)) throw new Error('This firmware is not for the EEGO A4.');

    say('Connecting to the reader…');
    flasher = new CrossPointFlasher(port, { baudrate: 921600, expectedChip: 'ESP32-S3', deviceName: 'EEGO A4', resetAfterReconnect: true });
    await flasher.connect();

    say('Installing. Keep the reader connected and this page open.');
    writing = true;
    const total = files.reduce((sum, f) => sum + f.data.length, 0);
    await flasher.espLoader.writeFlash({
      fileArray: files.map((f) => ({ data: f.data, address: f.offset })),
      flashSize: 'keep', flashMode: 'keep', flashFreq: 'keep', eraseAll: false, compress: true,
      reportProgress: (index, done, size) => {
        const before = files.slice(0, index).reduce((sum, f) => sum + f.data.length, 0);
        bar.value = 100 * (before + files[index].data.length * done / size) / total;
      },
    });

    say('Checking what was written…');
    for (const f of files) {
      if (await flasher.espLoader.flashMd5sum(f.offset, f.data.length) !== f.md5) throw new Error('The copy on the reader is not correct.');
    }
    written = true;
    say('Restarting the reader…');
    await flasher.disconnect();
    say(`Fern ${release.version} is installed. If the reader does not start by itself, press its power button.`, 'good');
  } catch (err) {
    console.error(err);
    if (written) {
      say(`Fern ${release.version} is installed. Unplug the reader and press its power button to start it.`, 'good');
    } else {
      try { await flasher?.disconnect(true); } catch {}
      say(`${err.message.replace(/[.\s]*$/, '.')} ${writing ? 'The installation is not finished. Keep the reader connected and click Install again.' : 'Nothing on the reader was changed.'}`, 'bad');
    }
  }
  $('progress').hidden = true;
  busy = false;
  refresh();
}

agree.addEventListener('change', refresh);
button.addEventListener('click', install);
window.addEventListener('beforeunload', (e) => { if (busy) e.preventDefault(); });

try {
  const res = await fetch('release.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error();
  release = await res.json();
  $('version').textContent = `Version ${release.version}, for the EEGO A4`;
  if (!navigator.serial) say('This browser cannot install Fern. Open this page in Chrome or Edge on a computer.', 'bad');
} catch {
  say('No release of Fern was found. Try again later.', 'bad');
}
refresh();
