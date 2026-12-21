// Injected into the YouTube tab by the popup, so it must stay self-contained.
async function extractTranscript(videoId, trackId) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

  // Method 1: caption files, requested as YouTube's mobile apps do.
  async function fromCaptions(client) {
    const res = await fetch('/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context: { client }, videoId })
    });
    if (!res.ok) throw new Error(`player request failed (${res.status})`);
    const data = await res.json();
    const raw = data.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    if (!raw.length) throw new Error(data.playabilityStatus?.reason || 'no caption tracks');

    const tracks = raw.map((t) => ({
      id: t.vssId || `${t.languageCode}-${t.kind || ''}`,
      lang: t.languageCode,
      auto: t.kind === 'asr',
      url: t.baseUrl,
      name: t.name?.simpleText || t.name?.runs?.map((r) => r.text).join('') || t.languageCode
    }));
    // Default to the spoken language, preferring human-written captions.
    const asr = tracks.find((t) => t.auto);
    const track =
      tracks.find((t) => t.id === trackId) ||
      tracks.find((t) => !t.auto && t.lang === asr?.lang) ||
      asr ||
      tracks.find((t) => t.lang.startsWith('en')) ||
      tracks[0];

    const url = new URL(track.url, location.origin);
    url.searchParams.set('fmt', 'json3');
    const capRes = await fetch(url, { credentials: 'omit' });
    const body = await capRes.text();
    if (!capRes.ok || !body) throw new Error('caption file came back empty');
    const lines = (JSON.parse(body).events || [])
      .map((e) => ({
        start: (e.tStartMs || 0) / 1000,
        dur: (e.dDurationMs || 0) / 1000,
        text: clean((e.segs || []).map((s) => s.utf8).join(''))
      }))
      .filter((l) => l.text);
    if (!lines.length) throw new Error('caption file had no text');
    return {
      lines,
      trackId: track.id,
      tracks: tracks.map(({ id, name, auto }) => ({ id, name, auto }))
    };
  }

  // Method 2: read the transcript panel on the page.
  async function fromPanel() {
    const SEG = 'transcript-segment-view-model, ytd-transcript-segment-renderer';
    // Only visible rows: hidden panels can still hold a previous video's text.
    const visible = () =>
      [...document.querySelectorAll(SEG)].filter((el) => el.getClientRects().length);
    const waitFor = async (fn, ms) => {
      for (let t = 0; t < ms; t += 250) {
        const v = fn();
        if (v) return v;
        await sleep(250);
      }
      return null;
    };

    if (!visible().length) {
      const find = () =>
        document.querySelector('ytd-video-description-transcript-section-renderer button');
      let button = find();
      if (!button) {
        document.querySelector('#description-inline-expander #expand, ytd-text-inline-expander #expand')?.click();
        button = await waitFor(find, 2000);
      }
      if (!button) throw new Error('no "Show transcript" button on this page');
      button.click();
      if (!(await waitFor(() => visible().length, 8000))) throw new Error('transcript panel stayed empty');
    }
    // Wait until the row count stops growing.
    for (let last = -1, i = 0; i < 20 && visible().length !== last; i++) {
      last = visible().length;
      await sleep(500);
    }

    const all = visible();
    const panel = all[0]?.closest('ytd-engagement-panel-section-list-renderer');
    const rows = all.filter((el) => el.closest('ytd-engagement-panel-section-list-renderer') === panel);
    const lines = rows
      .map((row) => {
        const time = clean(row.querySelector('.ytwTranscriptSegmentViewModelTimestamp, .segment-timestamp')?.textContent);
        const text = clean(row.querySelector('span[role="text"], .segment-text, .yt-core-attributed-string')?.textContent);
        return { start: time.split(':').reduce((a, n) => a * 60 + Number(n), 0), dur: 0, text };
      })
      .filter((l) => l.text && Number.isFinite(l.start));
    if (!lines.length) throw new Error('could not read the transcript panel');
    lines.forEach((l, i) => (l.dur = Math.max((lines[i + 1]?.start ?? l.start + 4) - l.start, 1)));
    return { lines, tracks: [], trackId: null };
  }

  const errors = [];
  const attempts = [
    () => fromCaptions({ clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 30, hl: 'en' }),
    () => fromCaptions({ clientName: 'IOS', clientVersion: '20.10.4', deviceModel: 'iPhone16,2', hl: 'en' }),
    fromPanel
  ];
  for (const attempt of attempts) {
    try {
      return { ok: true, ...(await attempt()) };
    } catch (e) {
      errors.push(e.message);
    }
  }
  return { ok: false, error: [...new Set(errors)].join('; ') };
}
