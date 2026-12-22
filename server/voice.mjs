// A spoken conversation. The browser talks to this service and this service
// talks to OpenAI, so the browser never holds a key and time and cost can be cut
// off here. Sound passes through and is not stored.
import { Fail } from './fail.mjs';
import { ABOUT_SPEECH, MODELS, OpenAI, TERMS, problem } from './openai.mjs';
import { LISTEN_MINUTE, voiceCost } from './spend.mjs';
import { HEARD, VOICES, opening, scene } from './tutor.mjs';

const LONGEST = 30 * 60_000, SILENT = 3 * 60_000, LOOK = 8_000;
// Anything else OpenAI reports is about one event, and the conversation goes on.
const FATAL = /quota|billing|limit_exceeded|api_key|unsupported_country|session_expired|model_not/;

/** `still()` says whether the session that opened this call is good. */
export function converse({ ws, ai, spend, start, still = async () => true }) {
  const tell = x => { if (ws.readyState === 1) ws.send(JSON.stringify(x)); };
  let up = null, item = '', bytes = 0, talking = false, cuts = 0, idle, over = false;
  const stop = () => { over = true; clearTimeout(longest); clearTimeout(idle); clearInterval(guard); };
  // A reply cut off in the middle is still billed. Give OpenAI a moment to say how much.
  const hangUp = () => {
    if (!up) return;
    if (!talking || up.readyState !== 1) return up.terminate();
    up.send(JSON.stringify({ type: 'response.cancel' }));
    setTimeout(() => up.terminate(), 1500);
  };
  const end = code => {
    if (over) return;
    stop();
    tell({ type: code ? 'error' : 'end', ...(code && { error: code }) });
    hangUp();
    ws.close(1000);
  };
  const longest = setTimeout(() => end('voice_long'), LONGEST);
  const awake = () => { clearTimeout(idle); idle = setTimeout(() => end('voice_idle'), SILENT); };
  const guard = setInterval(() => still().then(ok => { if (!ok) end('signin'); }, () => {}), LOOK);
  ws.on('close', () => { if (!over) { stop(); hangUp(); } });

  let instructions;
  try {
    if (!VOICES.includes(start.voice)) throw new Fail(400, 'bad_request');
    instructions = scene(start);
  } catch (e) { return end(e.code || 'server'); }

  up = ai.socket();
  const send = x => { if (up.readyState === 1) up.send(JSON.stringify(x)); };
  up.on('error', () => end('openai_down'));
  up.on('close', () => end('openai_down'));
  up.on('unexpected-response', async (_, res) => end((await OpenAI.refused(res)).code));
  up.on('open', () => {
    if (over) return up.terminate();
    send({ type: 'session.update', session: { type: 'realtime', output_modalities: ['audio'], instructions, audio: {
      input: { format: { type: 'audio/pcm', rate: 24000 }, noise_reduction: { type: 'near_field' },
        transcription: { model: MODELS.listen, languages: HEARD[start.lang], keywords: TERMS, prompt: ABOUT_SPEECH },
        turn_detection: { type: 'semantic_vad', eagerness: 'low', create_response: true, interrupt_response: true } },
      output: { format: { type: 'audio/pcm', rate: 24000 }, voice: start.voice } } } });
    send({ type: 'response.create', response: { instructions: instructions + '\n\n# Now\n' + opening[start.mode] } });
    tell({ type: 'ready' });
    awake();
  });
  up.on('message', raw => heard(raw).catch(e => { console.error('voice', e?.name); end('server'); }));
  async function heard(raw) {
    let e; try { e = JSON.parse(raw); } catch { return; }
    switch (e.type) {
      case 'response.created': talking = true; break;
      case 'response.output_audio.delta': {
        if (item !== e.item_id) { bytes = 0; tell({ type: 'voice', id: item = e.item_id }); }
        const sound = Buffer.from(e.delta, 'base64');
        bytes += sound.length;
        if (ws.readyState === 1) ws.send(sound);
        break;
      }
      case 'response.output_audio_transcript.delta': tell({ type: 'tutor', id: e.item_id, text: e.delta }); break;
      case 'conversation.item.input_audio_transcription.completed':
        tell({ type: 'learner', id: e.item_id, text: e.transcript });
        await spend.add('voice', ((e.usage?.seconds || 0) / 60) * LISTEN_MINUTE);
        break;
      case 'conversation.item.input_audio_transcription.failed': tell({ type: 'learner', id: e.item_id, text: '', lost: true }); break;
      // Marks the place in the conversation before the words are known.
      case 'input_audio_buffer.committed': tell({ type: 'learner', id: e.item_id, text: '' }); break;
      case 'input_audio_buffer.speech_started': awake(); tell({ type: 'quiet' }); break;
      case 'response.done': {
        talking = false;
        await spend.add('voice', voiceCost(MODELS.voice, e.response?.usage));
        if (over) return up.terminate();
        awake();
        if (e.response?.status === 'failed') return end(problem(500, e.response.status_details).code);
        if (e.response?.status === 'incomplete') tell({ type: 'cut' });
        spend.open().catch(x => end(x.code));
        break;
      }
      case 'error': {
        const code = [e.error?.code, e.error?.type].join(' ');
        if (FATAL.test(code)) end(problem(500, e).code);
        else if (!String(e.error?.event_id || '').startsWith('cut-')) console.error('voice event refused', code);
        break;
      }
    }
  }
  ws.on('message', (raw, binary) => {
    if (over) return;
    if (binary) { if (raw.length % 2 === 0) send({ type: 'input_audio_buffer.append', audio: raw.toString('base64') }); return; }
    let m; try { m = JSON.parse(raw); } catch { return; }
    // 48 bytes are one millisecond. The phone may believe that it played more than was sent.
    if (m.type === 'cut' && item && Number.isInteger(m.ms) && m.ms >= 0)
      send({ type: 'conversation.item.truncate', event_id: 'cut-' + ++cuts, item_id: item, content_index: 0, audio_end_ms: Math.min(m.ms, Math.floor(bytes / 48)) });
    else if (m.type === 'end') end();
  });
}
