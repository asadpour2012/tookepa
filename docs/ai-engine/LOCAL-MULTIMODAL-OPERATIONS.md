# Local Multimodal Operations

## Privacy boundary

The current audio path is local-only. ASR and TTS adapters accept loopback endpoints only (`localhost`, `127.0.0.0/8`, or `::1`), reject redirects, use bounded timeouts, and do not fail over to AvalAI or GapGPT. Both capabilities are disabled by default.

## Speech-to-text (ASR)

Backend configuration:

```dotenv
ASSISTANT_LOCAL_ASR_ENABLED=false
ASSISTANT_LOCAL_ASR_BASE_URL=http://127.0.0.1:9000
ASSISTANT_LOCAL_ASR_MODEL=whisper-1
```

When enabled, the configured local service must expose the Whisper-compatible transcription endpoint expected by `LoopbackAudioTranscriber`. If it is unavailable or rejects the audio, the attachment is not sent to an external provider.

## Text-to-speech (TTS)

Backend configuration:

```dotenv
ASSISTANT_LOCAL_TTS_ENABLED=false
ASSISTANT_LOCAL_TTS_BASE_URL=http://127.0.0.1:5002
ASSISTANT_LOCAL_TTS_MODEL=tts-1
ASSISTANT_LOCAL_TTS_VOICE=alloy
ASSISTANT_LOCAL_TTS_TIMEOUT_MS=60000
```

The local service must expose an OpenAI-compatible `POST /v1/audio/speech` endpoint and return an audio MIME type. The backend endpoint is authenticated:

- `POST /assistant/speech`
- JSON body: `{ "text": "...", "locale": "fa|en|ar|zh" }`
- Response: streamed audio bytes; maximum text length 5,000 characters, maximum audio response 10 MiB.
- The configured base URL must be loopback. Redirects are rejected. No external TTS fallback exists.

To show the playback control in the frontend, set:

```dotenv
NEXT_PUBLIC_ASSISTANT_TTS_ENABLED=true
```

The UI streams generated audio for the selected assistant message and releases its object URL after playback. Generated speech is not persisted as a conversation attachment.

## Supported multimodal scope

- Text and CSV attachments: text extraction.
- JPEG/PNG/WebP: local loopback vision path only.
- Audio attachments: local Whisper-compatible ASR only.
- Assistant response playback: local OpenAI-compatible TTS only.

## Not yet implemented

PDF text extraction, DOCX/XLSX/PPTX parsing, general OCR, video understanding, real-time streaming audio, and external multimodal provider routing remain out of scope until parser/model choices, licensing, resource limits, privacy policy, and tests are approved.
