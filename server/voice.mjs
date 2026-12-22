// A spoken conversation. The browser talks to this service and this service
// talks to OpenAI, so the browser never holds a key and time and cost can be cut
// off here. Sound passes through and is not stored.
import { Fail } from './fail.mjs';
import { MODELS, OpenAI, problem } from './openai.mjs';
import { voiceCost } from './spend.mjs';
import { HEARD, VOICES, opening, scene } from './tutor.mjs';

const LONGEST = 30 * 60_000, SILENT = 3 * 60_000;

export function converse({ ws, ai, spend, start }) {
  const tell = x => { if (ws.readyState === 1) ws.send(JSON.stringify(x)); };
  let up = null, item = '', idle, over = false;
  const end = code => {
    if (over) return;
    over = true;
    clearTimeout(longest); clearTimeout(idle);
    tell({ type: code ? 'error' : 'end', ...(code && { error: code }) });
    up?.terminate();
    ws.close(1000);
  };
  const longest = setTimeout(() => end('voice_long'), LONGEST);
  const awake = () => { clearTimeout(idle); idle = setTimeout(() => end('voice_idle'), SILENT); };
  ws.on('close', () => { if (!over) { over = true; clearTimeout(longest); clearTimeout(idle); up?.terminate(); } });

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
    send({ type: 'session.update', session: { type: 'realtime', output_modalities: ['audio'], instructions, audio: {
      input: { format: { type: 'audio/pcm', rate: 24000 }, noise_reduction: { type: 'near_field' },
        transcription: { model: MODELS.listen, languages: HEARD[start.lang] },
        turn_detection: { type: 'semantic_vad', eagerness: 'low', create_response: true, interrupt_response: true } },
      output: { format: { type: 'audio/pcm', rate: 24000 }, voice: start.voice } } } });
    send({ type: 'response.create', response: { instructions: instructions + '\n\n# Now\n' + opening[start.mode] } });
    tell({ type: 'ready' });
    awake();
  });
  up.on('message', async raw => {
    let e; try { e = JSON.parse(raw); } catch { return; }
    switch (e.type) {
      case 'response.output_audio.delta':
        if (item !== e.item_id) tell({ type: 'voice', id: item = e.item_id });
        if (ws.readyState === 1) ws.send(Buffer.from(e.delta, 'base64')); break;
      case 'response.output_audio_transcript.delta': tell({ type: 'tutor', id: e.item_id, text: e.delta }); break;
      case 'conversation.item.input_audio_transcription.completed': tell({ type: 'learner', id: e.item_id, text: e.transcript }); break;
      // Marks the place in the conversation before the words are known.
      case 'input_audio_buffer.committed': tell({ type: 'learner', id: e.item_id, text: '' }); break;
      case 'input_audio_buffer.speech_started': awake(); tell({ type: 'quiet' }); break;
      case 'response.done': {
        awake();
        await spend.add('voice', voiceCost(MODELS.voice, e.response?.usage));
        if (e.response?.status === 'failed') return end(problem(500, e.response.status_details).code);
        spend.open().catch(x => end(x.code));
        break;
      }
      // A late "cut" may point past the sound that exists. That is harmless.
      case 'error': if (!/truncat|audio_end|cancel|empty/i.test(e.error?.message + e.error?.code)) end(problem(500, e).code); break;
    }
  });
  ws.on('message', (raw, binary) => {
    if (binary) { if (raw.length % 2 === 0) send({ type: 'input_audio_buffer.append', audio: raw.toString('base64') }); return; }
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.type === 'cut' && item && Number.isInteger(m.ms) && m.ms >= 0) send({ type: 'conversation.item.truncate', item_id: item, content_index: 0, audio_end_ms: m.ms });
    else if (m.type === 'end') end();
  });
}
