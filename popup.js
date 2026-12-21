const $ = (id) => document.getElementById(id);
let lines = [];
let tab, videoId;

const pad = (n, w = 2) => String(n).padStart(w, '0');
function clock(sec) {
  const s = Math.floor(sec), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
function srtTime(sec) {
  const ms = Math.round(sec * 1000);
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
}
const asText = () =>
  lines.map((l) => ($('times').checked ? `[${clock(l.start)}] ${l.text}` : l.text)).join('\n');
// Auto captions overlap, so each cue ends no later than the next one starts.
const asSrt = () =>
  lines.map((l, i) => {
    const end = Math.min(l.start + (l.dur || 4), lines[i + 1]?.start ?? Infinity);
    return `${i + 1}\n${srtTime(l.start)} --> ${srtTime(end)}\n${l.text}\n`;
  }).join('\n');

function getVideoId(href) {
  const url = new URL(href);
  if (url.hostname !== 'youtube.com' && !url.hostname.endsWith('.youtube.com')) return null;
  const id = url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)?.[1];
  return /^[\w-]{11}$/.test(id || '') ? id : null;
}

function setBusy(busy) {
  for (const id of ['copy', 'txt', 'srt']) $(id).disabled = busy || !lines.length;
  $('lang').disabled = busy;
}

async function load(trackId) {
  lines = [];
  $('lines').replaceChildren();
  $('status').textContent = 'Fetching transcript…';
  setBusy(true);
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractTranscript,
      args: [videoId, trackId ?? null]
    });
    const result = injection?.result;
    if (!result?.ok) throw new Error(result?.error || 'no response from the page');
    lines = result.lines;

    $('lang').hidden = !result.tracks.length;
    $('lang').replaceChildren(...result.tracks.map((t) =>
      new Option(t.auto && !/auto/i.test(t.name) ? `${t.name} (auto)` : t.name, t.id, false, t.id === result.trackId)));
    $('lines').replaceChildren(...lines.map((l) => {
      const li = document.createElement('li');
      const time = document.createElement('time');
      const text = document.createElement('span');
      time.textContent = clock(l.start);
      text.textContent = l.text;
      li.append(time, text);
      return li;
    }));
    $('status').textContent = result.tracks.length ? '' : 'Read from the on-page transcript panel.';
  } catch (e) {
    $('status').textContent = `Couldn’t get a transcript: ${e.message}. Check that the video has captions, reload the page and try again.`;
  }
  setBusy(false);
}

function download(content, ext) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  a.download = `transcript-${videoId}.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

$('lang').addEventListener('change', (e) => load(e.target.value));
$('times').addEventListener('change', (e) => $('lines').classList.toggle('no-times', !e.target.checked));
$('txt').addEventListener('click', () => download(asText(), 'txt'));
$('srt').addEventListener('click', () => download(asSrt(), 'srt'));
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(asText());
    $('status').textContent = 'Copied.';
  } catch {
    $('status').textContent = 'Copy failed. Use Download .txt instead.';
  }
});

(async () => {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  videoId = tab?.url ? getVideoId(tab.url) : null;
  if (!videoId) {
    $('status').textContent = 'Open a YouTube video, then click the extension icon again.';
    return;
  }
  $('title').textContent = tab.title.replace(/^\(\d+\)\s*/, '').replace(/ - YouTube$/, '');
  load();
})();
