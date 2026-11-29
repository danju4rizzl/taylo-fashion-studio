> Documentation index: https://firebase.google.com/docs/ai-logic/llms.txt

You can ask a Gemini model to generate audio output. When you use
Firebase AI Logic, you can make this request directly from your mobile or
web app (such as your Apple (Swift), Android (Kotlin / Java), Web (JavaScript),
Flutter (Dart), or Unity app).

You can generate the following kinds of audio:

- [Generate speech from text input](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt)
  using Gemini text-to-speech (TTS) models.

- [Generate *bidirectionally streamed* audio output](https://firebase.google.com/docs/ai-logic/live-api.md.txt)
  using the Gemini Live API.

#### Comparison between TTS and the Live API

Both text-to-speech (TTS) models and Live API models are low-latency,
speech-generating models that can be configured for different response voices
and languages. However, they serve very different use cases.

- **[Text-to-speech (TTS) generation](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt)** is a
  *unidirectional* , request-response interaction (text in, audio out). It's
  tailored for scenarios that require ***exact recitation*** of the provided
  text with fine-grained control over style and sound, such as podcast
  narration, audiobooks, or reading articles aloud.

- **[Live API generation](https://firebase.google.com/docs/ai-logic/live-api.md.txt)** supports
  *bidirectional* streaming for ***real-time voice conversations*** (voice in,
  voice out). It excels in dynamic conversational contexts where the model
  decides the applicable speech to return. Note that the latest Live API
  models also support video and image input.


  ______________________

  > Documentation index: https://firebase.google.com/docs/ai-logic/llms.txt

> [!WARNING]
> **Preview:** Using the Firebase AI Logic SDKs for text-to-speech (TTS) generation is a feature that's in Preview, which means that it isn't subject to any SLA or deprecation policy and could change in backwards-incompatible ways.

<br />

You can use a Gemini TTS model (`gemini-3.8-flash-tts` or
`gemini-3.8-flash-lite-tts`) to synthesize natural, expressive speech (audio)
from text. When you use Firebase AI Logic, you can make this request
directly from your mobile or web app (such as your Apple (Swift), Android
(Kotlin / Java), Web (JavaScript), Flutter (Dart), or Unity app).

Text-to-speech (TTS) generation is **controllable** , meaning that you *provide
the exact text* to synthesize into speech, while guiding the delivery---such as
emotion, pacing, speaker voices, and non-speech sounds like laughter or
sighs---using structured metadata and inline vocal tags. You can think of TTS as
the *opposite of transcription (speech-to-text)*.

With this capability, you can build features such as:

- **Interactive storytelling and audiobooks**: Narrate long-form stories or role-playing games where characters switch voices, react to each other with overlapping backchannels, and adapt their emotional delivery (like whispering in suspense or laughing at a joke).
- **Low-latency voice agents and assistants**: Stream synthesized speech as soon as text arrives from an LLM, keeping a consistent voice persona across conversational turns.
- **Multilingual content readers and language tutors**: Read articles, recipes, or study material aloud across more than 130 languages and regional accents, or switch languages seamlessly within a single conversation.

This guide shows how to generate single-speaker and multi-speaker speech, stream
audio responses, direct vocal delivery with `SpeechMetadata` and inline tags,
and choose from prebuilt, library, or custom voices.

[Jump to single-speaker code](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#single-speaker)
[Jump to multi-speaker code](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#multi-speaker)
[Jump to streaming code](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#streaming)

#### Comparison between TTS and the Live API

Both text-to-speech (TTS) models and Live API models are low-latency,
speech-generating models that can be configured for different response voices
and languages. However, they serve very different use cases.

- **[Text-to-speech (TTS) generation](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt)** is a
  *unidirectional* , request-response interaction (text in, audio out). It's
  tailored for scenarios that require ***exact recitation*** of the provided
  text with fine-grained control over style and sound, such as podcast
  narration, audiobooks, or reading articles aloud.

- **[Live API generation](https://firebase.google.com/docs/ai-logic/live-api.md.txt)** supports
  *bidirectional* streaming for ***real-time voice conversations*** (voice in,
  voice out). It excels in dynamic conversational contexts where the model
  decides the applicable speech to return. Note that the latest Live API
  models also support video and image input.

## Before you begin


|---|
| *Click your Gemini API provider to view provider-specific content and code on this page.* <button value="dev" default="">Gemini Developer API</button> <button value="vertex">Agent Platform Gemini API</button> |

<br />

If you haven't already, complete the
[getting started guide](https://firebase.google.com/docs/ai-logic/get-started.md.txt), which describes how to
set up your Firebase project, connect your app to Firebase, add the SDK,
initialize the backend service for your chosen Gemini API provider, and
create a `GenerativeModel` instance.


> [!NOTE]
> All our docs assume that you're using the [latest versions](https://firebase.google.com/support/releases.md.txt) of the Firebase AI Logic SDKs.

<br />

For testing and iterating on your prompts, we recommend using [Google AI Studio](https://aistudio.google.com).

#### Models that support this capability

- `gemini-3.8-flash-tts`
- `gemini-3.8-flash-lite-tts`

##### Comparison of TTS models

Both Gemini 3.x TTS models have the same request schema and prompting
format. However, here are some differences for when you might use each model.

| Feature or workload | `gemini-3.8-flash-tts` | `gemini-3.8-flash-lite-tts` |
|---|---|---|
| **Primary strength** | Studio-grade voice fidelity, acting nuance, and broad dialect coverage | High throughput, low latency, and cost efficiency |
| **Best use cases** | Audiobooks, studio narration, complex multi-speaker dialogue, frequent vocal-burst tags, difficult pronunciation, regional dialects | High-volume production, real-time voice agent cascades, read-aloud UI features, everyday single-speaker speech |
| **Supported languages** | [132 languages](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#supported-languages) | [103 languages](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#supported-languages) |

> [!NOTE]
> **Note:** If your app currently uses `gemini-3.1-flash-tts-preview` (which shuts down on **November 17, 2026** ), see [Migrate from `gemini-3.1-flash-tts-preview`](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#migrate-to-gemini-3-8-tts) at the bottom of this page.

## Generate speech from text

You can generate speech from text input in a single-speaker voice or a
two-speaker dialogue, either as a complete WAV file (`generateContent`) or as a
low-latency raw PCM audio stream (`generateContentStream`).

### Generate speech with a single speaker


|---|
| *Before trying this sample, complete the [Before you begin](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#before-you-begin) section of this guide to set up your project and app. **In that section, you'll also click a button for your chosen Gemini API provider so that you see provider-specific content on this page**.* |

<br />

Here's how to generate single-speaker audio:

1. In your `GenerationConfig`, set `responseModalities` to `AUDIO` and
   configure a `SpeechConfig` with the following:

   - *(Required)* A voice name or ID. This can be a
     [prebuilt voice](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#prebuilt-voices) like `Kore`, an
     [Extended Voice Library](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#extended-voice-library) voice ID, or a
     [custom voice](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#custom-voices) `voice_...` / `voicekey_...` ID.

   - *(Optional)* A [BCP-47 language code](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#explicit-language-codes). If
     omitted, the model
     [automatically detects the language](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#supported-languages).

2. Create a `TextPart` with the following:

   - *(Required)* The **verbatim transcript** to be spoken.

   - *(Optional)* A `SpeechMetadata` with a `style` description (for example,
     `"cheerful and friendly"`).

3. Call `generateContent`. By default, unary requests return a complete
   **WAV (`audio/wav`)** audio file (16-bit linear PCM, 24 kHz, mono, with a
   standard 44-byte RIFF header) in the response's inline data parts.

### Swift

```swift

import FirebaseAILogic

// Initialize the Gemini Developer API backend service.
let ai = FirebaseAI.firebaseAI(backend: .googleAI())

// Set `responseModalities` to include `.audio`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
let config = GenerationConfig(
  responseModalities: [.audio],
  speechConfig: SpeechConfig(voiceName: "Kore", languageCode: "en-US")
)

// Create a `GenerativeModel` instance with a model that supports speech generation.
let model = ai.generativeModel(
  modelName: "gemini-3.8-flash-tts",
  generationConfig: config
)

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
let prompt = TextPart(
  "Have a wonderful day!",
  speechMetadata: SpeechMetadata(style: "cheerful and friendly")
)

// Call `generateContent` to generate the speech output.
let response = try await model.generateContent(prompt)

// Extract the WAV audio data and handle it for downstream use. For example:
for part in response.inlineDataParts {
  let wavData = part.data       // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)
  let mimeType = part.mimeType  // for example: "audio/wav"
  print("Received audio data with MIME type: \(mimeType)")

  // Play the WAV audio data using your own playback helper (for example, with `AVAudioPlayer(data: wavData)`).
  playAudio(data: wavData)
}

```

### Kotlin

^*For Kotlin, the methods in this SDK are suspend functions and need to be called
from a [Coroutine scope](https://developer.android.com/kotlin/coroutines).*^

```kotlin

// Set `responseModalities` to include `AUDIO`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
val config = generationConfig {
    responseModalities = listOf(ResponseModality.AUDIO)
    speechConfig = SpeechConfig(
        voice = Voice("Kore"),
        languageCode = "en-US"
    )
}

// Initialize the Gemini Developer API backend service.
// Create a `GenerativeModel` instance with a model that supports speech generation.
val model = Firebase.ai(backend = GenerativeBackend.googleAI())
    .generativeModel(
        modelName = "gemini-3.8-flash-tts",
        generationConfig = config
    )

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
val prompt = content {
    text(
        text = "Have a wonderful day!",
        speechMetadata = SpeechMetadata(style = "cheerful and friendly")
    )
}

// Call `generateContent` to generate the speech output.
val response = model.generateContent(prompt)

// Extract the WAV audio data and handle it for downstream use. For example:
val part = response.candidates.firstOrNull()?.content?.parts?.firstOrNull()
if (part is InlineDataPart) {
    val wavData = part.inlineData  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)

    // Pass the audio data to your audio player or playback helper (which you'll need to implement).
    playAudio(wavData)
}

```

### Java

^*For Java, the streaming methods in this SDK return a
`Publisher` type from the [Reactive Streams library](https://www.reactive-streams.org/).*^

```java

// Set `responseModalities` to include `AUDIO`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
GenerationConfig config = new GenerationConfig.Builder()
    .setResponseModalities(Collections.singletonList(ResponseModality.AUDIO))
    .setSpeechConfig(new SpeechConfig(new Voice("Kore"), "en-US"))
    .build();

// Initialize the Gemini Developer API backend service.
// Create a `GenerativeModel` instance with a model that supports speech generation.
GenerativeModel ai = FirebaseAI.getInstance(GenerativeBackend.googleAI())
        .generativeModel("gemini-3.8-flash-tts", config);

// Use the GenerativeModelFutures Java compatibility layer.
GenerativeModelFutures model = GenerativeModelFutures.from(ai);

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
Content content = new Content.Builder()
    .addText("Have a wonderful day!", new SpeechMetadata(null, "cheerful and friendly"))
    .build();
Executor executor = Executors.newSingleThreadExecutor();

// Call `generateContent` to generate the speech output.
// Extract the WAV audio data and handle it for downstream use.
ListenableFuture<GenerateContentResponse> response = model.generateContent(content);
Futures.addCallback(response, new FutureCallback<GenerateContentResponse>() {
    @Override
    public void onSuccess(GenerateContentResponse result) {
        Part part = result.getCandidates().get(0).getContent().getParts().get(0);
        if (part instanceof InlineDataPart) {
            byte[] wavData = ((InlineDataPart) part).getInlineData();  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)

            // Pass the audio data to your audio player or playback helper (which you'll need to implement).
            playAudio(wavData);
        }
    }

    @Override
    public void onFailure(Throwable t) {
        t.printStackTrace();
    }
}, executor);

```

### Web

```javascript

import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend, ResponseModality } from "firebase/ai";

// TODO(developer): Replace with your app's Firebase configuration
const firebaseConfig = { /* ... */ };
const firebaseApp = initializeApp(firebaseConfig);

// Initialize the Gemini Developer API backend service.
const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

// Set `responseModalities` to include `AUDIO`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
const generationConfig = {
  responseModalities: [ResponseModality.AUDIO],
  speechConfig: {
    voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } },
    languageCode: "en-US"
  }
};

// Create a `GenerativeModel` instance with a model that supports speech generation.
const model = getGenerativeModel(ai, {
  model: "gemini-3.8-flash-tts",
  generationConfig
});

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
const prompt = [
  {
    type: "text",
    text: "Have a wonderful day!",
    speechMetadata: { style: "cheerful and friendly" }
  }
];

// Call `generateContent` to generate the speech output.
const result = await model.generateContent(prompt);
const inlineDataParts = result.response.inlineDataParts();

// Extract the WAV audio data and handle it for downstream use. For example:
if (inlineDataParts?.[0]) {
  const wavBase64 = inlineDataParts[0].inlineData.data;  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)
  // Decode base64 to ArrayBuffer
  const wavBuffer = Uint8Array.from(atob(wavBase64), c => c.charCodeAt(0)).buffer;

  // The response is a complete WAV file, so the Web Audio API can decode and play it directly.
  const audioCtx = new AudioContext();
  const audioBuffer = await audioCtx.decodeAudioData(wavBuffer);
  const source = audioCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioCtx.destination);
  source.start();
}

```

### Dart

```dart

import 'package:firebase_ai/firebase_ai.dart';

// Set `responseModalities` to include `audio`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
final config = GenerationConfig(
  responseModalities: [ResponseModalities.audio],
  speechConfig: SpeechConfig(voiceName: 'Kore', languageCode: 'en-US'),
);

// Initialize the Gemini Developer API backend service.
// Create a `GenerativeModel` instance with a model that supports speech generation.
final model = FirebaseAI.googleAI().generativeModel(
  model: 'gemini-3.8-flash-tts',
  generationConfig: config,
);

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
final prompt = Content.multi([
  TextPart(
    'Have a wonderful day!',
    speechMetadata: SpeechMetadata(style: 'cheerful and friendly'),
  ),
]);

// Call `generateContent` to generate the speech output.
final response = await model.generateContent([prompt]);

// Extract the WAV audio data and handle it for downstream use. For example:
final part = response.candidates.first.content.parts.first;
if (part is InlineDataPart && part.mimeType.startsWith('audio/')) {
  final Uint8List wavData = part.bytes;  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)

  // Play the WAV audio data using your preferred audio player or helper (which you'll need to implement).
  await playAudio(wavData);
}

```

### Unity

```c#

using Firebase.AI;

// Initialize the Gemini Developer API backend service.
var ai = FirebaseAI.GetInstance(FirebaseAI.Backend.GoogleAI());

// Set `responseModalities` to include `Audio`.
// Configure a `SpeechConfig` with your chosen voice name and language code.
var config = new GenerationConfig(
  responseModalities: new System.Collections.Generic.List<ResponseModality> { ResponseModality.Audio },
  speechConfig: SpeechConfig.UsePrebuiltVoice("Kore", "en-US")
);

// Create a `GenerativeModel` instance with a model that supports speech generation.
var model = ai.GetGenerativeModel(
  modelName: "gemini-3.8-flash-tts",
  generationConfig: config
);

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
var prompt = new ModelContent(
  new ModelContent.TextPart(
    "Have a wonderful day!",
    new SpeechMetadata(speaker: null, style: "cheerful and friendly")
  )
);

// Call `GenerateContentAsync` to generate the speech output.
var response = await model.GenerateContentAsync(prompt);

// Extract the WAV audio data and handle it for downstream use. For example:
if (response.Candidates.Count > 0) {
  foreach (var part in response.Candidates[0].Content.Parts) {
    if (part is ModelContent.InlineDataPart inlineData) {
      byte[] wavData = inlineData.Data;  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)

      // Pass the audio data to your audio player or playback helper (which you'll need to implement).
      PlayAudio(wavData);
    }
  }
}

```

### Generate speech with multiple speakers


|---|
| *Before trying this sample, complete the [Before you begin](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#before-you-begin) section of this guide to set up your project and app. **In that section, you'll also click a button for your chosen Gemini API provider so that you see provider-specific content on this page**.* |

<br />

You can generate a natural two-speaker conversation in a single request by
assigning each speaker a distinct voice and passing each line of dialogue as its
own `TextPart`:

1. Create a `MultiSpeakerVoiceConfig` that maps two speaker names (for example,
   `"Joe"` and `"Jane"`) to their `SpeakerVoiceConfig`
   [voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#response-voices).

   > [!NOTE]
   > **Note:** `MultiSpeakerVoiceConfig` requires 2 [*core prebuilt* voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#prebuilt-voices) per request. To use more than 2 speakers or to combine [preset](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#extended-voice-library) or [custom designed or replicated voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#custom-voices), then you need to synthesize each speaker's turn in a separate single-speaker request.

2. In your `GenerationConfig`, set `responseModalities` to `AUDIO` and
   pass your `MultiSpeakerVoiceConfig` (and optional `languageCode`) into
   `SpeechConfig`.

3. Provide an array or list of `TextPart` objects, specifically one `TextPart`
   per dialogue turn. On every `TextPart`, set `SpeechMetadata` with the
   following:

   - *(Required)* A `speaker` that matches one of the speaker names defined in your `MultiSpeakerVoiceConfig`.
   - *(Optional)* A `style` description (for example, `"cheerful and friendly"`).
4. Call `generateContent`. The model synthesizes the full conversation and
   returns a complete **WAV (`audio/wav`)** audio file.

### Swift

```swift

import FirebaseAILogic

// Initialize the Gemini Developer API backend service.
let ai = FirebaseAI.firebaseAI(backend: .googleAI())

// Configure a `SpeechConfig` for multiple speakers, assigning a voice to each speaker.
let multiSpeechConfig = SpeechConfig(
  multiSpeakerVoiceConfig: MultiSpeakerVoiceConfig(
    speakerVoiceConfigs: [
      SpeakerVoiceConfig(speaker: "Joe", voiceName: "Puck"),
      SpeakerVoiceConfig(speaker: "Jane", voiceName: "Kore")
    ]
  ),
  languageCode: "en-US"
)

// Set `responseModalities` to include `.audio`.
let config = GenerationConfig(
  responseModalities: [.audio],
  speechConfig: multiSpeechConfig
)

// Create a `GenerativeModel` instance with a model that supports speech generation.
let model = ai.generativeModel(
  modelName: "gemini-3.8-flash-tts",
  generationConfig: config
)

// Provide one `TextPart` per dialogue turn, specifying the speaker and optional style in `SpeechMetadata`.
let prompt: [any PartsRepresentable] = [
  TextPart(
    "How's it going today, Jane?",
    speechMetadata: SpeechMetadata(speaker: "Joe", style: "cheerful and friendly")
  ),
  TextPart(
    "Not too bad, how about you?",
    speechMetadata: SpeechMetadata(speaker: "Jane", style: "calm and relaxed")
  )
]

// Call `generateContent` to generate the multi-speaker speech output.
let response = try await model.generateContent(prompt)

// Extract the WAV audio data and handle it for downstream use. For example:
for part in response.inlineDataParts {
  let wavData = part.data       // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)
  let mimeType = part.mimeType  // for example: "audio/wav"
  print("Received audio data with MIME type: \(mimeType)")

  // Play the WAV audio data using your own playback helper (for example, with `AVAudioPlayer(data: wavData)`).
  playAudio(data: wavData)
}

```

### Kotlin

^*For Kotlin, the methods in this SDK are suspend functions and need to be called
from a [Coroutine scope](https://developer.android.com/kotlin/coroutines).*^

```kotlin

// Configure a `SpeechConfig` for multiple speakers, assigning a voice to each speaker.
val multiSpeechConfig = SpeechConfig(
    multiSpeakerVoiceConfig = MultiSpeakerVoiceConfig(
        speakerVoiceConfigs = listOf(
            SpeakerVoiceConfig(speaker = "Joe", voice = Voice("Puck")),
            SpeakerVoiceConfig(speaker = "Jane", voice = Voice("Kore"))
        )
    ),
    languageCode = "en-US"
)

// Set `responseModalities` to include `AUDIO`.
val config = generationConfig {
    responseModalities = listOf(ResponseModality.AUDIO)
    speechConfig = multiSpeechConfig
}

// Initialize the Gemini Developer API backend service.
// Create a `GenerativeModel` instance with a model that supports speech generation.
val model = Firebase.ai(backend = GenerativeBackend.googleAI())
    .generativeModel(
        modelName = "gemini-3.8-flash-tts",
        generationConfig = config
    )

// Provide one text part per dialogue turn, specifying the speaker and optional style in `SpeechMetadata`.
val prompt = content {
    text(
        text = "How's it going today, Jane?",
        speechMetadata = SpeechMetadata(speaker = "Joe", style = "cheerful and friendly")
    )
    text(
        text = "Not too bad, how about you?",
        speechMetadata = SpeechMetadata(speaker = "Jane", style = "calm and relaxed")
    )
}

// Call `generateContent` to generate the multi-speaker speech output.
val response = model.generateContent(prompt)

// Extract the WAV audio data and handle it for downstream use. For example:
val part = response.candidates.firstOrNull()?.content?.parts?.firstOrNull()
if (part is InlineDataPart) {
    val wavData = part.inlineData  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)

    // Pass the audio data to your audio player or playback helper (which you'll need to implement).
    playAudio(wavData)
}

```

### Java

^*For Java, the streaming methods in this SDK return a
`Publisher` type from the [Reactive Streams library](https://www.reactive-streams.org/).*^

```java

// Configure a `SpeechConfig` for multiple speakers, assigning a voice to each speaker.
MultiSpeakerVoiceConfig multiSpeakerVoiceConfig = new MultiSpeakerVoiceConfig(
    Arrays.asList(
        new SpeakerVoiceConfig("Joe", new Voice("Puck")),
        new SpeakerVoiceConfig("Jane", new Voice("Kore"))
    )
);

SpeechConfig multiSpeechConfig = new SpeechConfig(multiSpeakerVoiceConfig, "en-US");

// Set `responseModalities` to include `AUDIO`.
GenerationConfig config = new GenerationConfig.Builder()
    .setResponseModalities(Collections.singletonList(ResponseModality.AUDIO))
    .setSpeechConfig(multiSpeechConfig)
    .build();

// Initialize the Gemini Developer API backend service.
// Create a `GenerativeModel` instance with a model that supports speech generation.
GenerativeModel ai = FirebaseAI.getInstance(GenerativeBackend.googleAI())
        .generativeModel("gemini-3.8-flash-tts", config);

// Use the `GenerativeModelFutures` Java compatibility layer.
GenerativeModelFutures model = GenerativeModelFutures.from(ai);

// Provide one text part per dialogue turn, specifying the speaker and optional style in `SpeechMetadata`.
Content content = new Content.Builder()
    .addText(
        "How's it going today, Jane?",
        new SpeechMetadata("Joe", "cheerful and friendly"))
    .addText(
        "Not too bad, how about you?",
        new SpeechMetadata("Jane", "calm and relaxed"))
    .build();
Executor executor = Executors.newSingleThreadExecutor();

// Call `generateContent` to generate the multi-speaker speech output.
// Extract the WAV audio data and handle it for downstream use.
ListenableFuture<GenerateContentResponse> response = model.generateContent(content);
Futures.addCallback(response, new FutureCallback<GenerateContentResponse>() {
    @Override
    public void onSuccess(GenerateContentResponse result) {
        Part part = result.getCandidates().get(0).getContent().getParts().get(0);
        if (part instanceof InlineDataPart) {
            byte[] wavData = ((InlineDataPart) part).getInlineData();  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)

            // Pass the audio data to your audio player or playback helper (which you'll need to implement).
            playAudio(wavData);
        }
    }

    @Override
    public void onFailure(Throwable t) {
        t.printStackTrace();
    }
}, executor);

```

### Web

```javascript

import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend, ResponseModality } from "firebase/ai";

// TODO(developer): Replace with your app's Firebase configuration
const firebaseConfig = { /* ... */ };
const firebaseApp = initializeApp(firebaseConfig);

// Initialize the Gemini Developer API backend service.
const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

// Set `responseModalities` to include `AUDIO`.
// Configure a `SpeechConfig` for multiple speakers, assigning a voice to each speaker.
const generationConfig = {
  responseModalities: [ResponseModality.AUDIO],
  speechConfig: {
    multiSpeakerVoiceConfig: {
      speakerVoiceConfigs: [
        { speaker: "Joe", voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } } },
        { speaker: "Jane", voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } }
      ]
    },
    languageCode: "en-US"
  }
};

// Create a `GenerativeModel` instance with a model that supports speech generation.
const model = getGenerativeModel(ai, {
  model: "gemini-3.8-flash-tts",
  generationConfig
});

// Provide one `TextPart` per dialogue turn, specifying the speaker and optional style in `speechMetadata`.
const prompt = [
  {
    type: "text",
    text: "How's it going today, Jane?",
    speechMetadata: { speaker: "Joe", style: "cheerful and friendly" }
  },
  {
    type: "text",
    text: "Not too bad, how about you?",
    speechMetadata: { speaker: "Jane", style: "calm and relaxed" }
  }
];

// Call `generateContent` to generate the multi-speaker speech output.
const result = await model.generateContent(prompt);
const inlineDataParts = result.response.inlineDataParts();

// Extract the WAV audio data and handle it for downstream use. For example:
if (inlineDataParts?.[0]) {
  const wavBase64 = inlineDataParts[0].inlineData.data;  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)
  // Decode base64 to ArrayBuffer
  const wavBuffer = Uint8Array.from(atob(wavBase64), c => c.charCodeAt(0)).buffer;

  // The response is a complete WAV file, so the Web Audio API can decode and play it directly.
  const audioCtx = new AudioContext();
  const audioBuffer = await audioCtx.decodeAudioData(wavBuffer);
  const source = audioCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioCtx.destination);
  source.start();
}

```

### Dart

```dart

import 'package:firebase_ai/firebase_ai.dart';

// Configure a `SpeechConfig` for multiple speakers, assigning a voice to each speaker.
final multiSpeechConfig = SpeechConfig.multiSpeaker(
  multiSpeakerVoiceConfig: MultiSpeakerVoiceConfig(
    speakerVoiceConfigs: [
      SpeakerVoiceConfig(speaker: 'Joe', voiceName: 'Puck'),
      SpeakerVoiceConfig(speaker: 'Jane', voiceName: 'Kore'),
    ],
  ),
  languageCode: 'en-US',
);

// Set `responseModalities` to include `audio`.
final config = GenerationConfig(
  responseModalities: [ResponseModalities.audio],
  speechConfig: multiSpeechConfig,
);

// Initialize the Gemini Developer API backend service.
// Create a `GenerativeModel` instance with a model that supports speech generation.
final model = FirebaseAI.googleAI().generativeModel(
  model: 'gemini-3.8-flash-tts',
  generationConfig: config,
);

// Provide one `TextPart` per dialogue turn, specifying the speaker and optional style in `SpeechMetadata`.
final prompt = Content.multi([
  TextPart(
    "How's it going today, Jane?",
    speechMetadata: SpeechMetadata(speaker: 'Joe', style: 'cheerful and friendly'),
  ),
  TextPart(
    'Not too bad, how about you?',
    speechMetadata: SpeechMetadata(speaker: 'Jane', style: 'calm and relaxed'),
  ),
]);

// Call `generateContent` to generate the multi-speaker speech output.
final response = await model.generateContent([prompt]);

// Extract the WAV audio data and handle it for downstream use. For example:
final part = response.candidates.first.content.parts.first;
if (part is InlineDataPart && part.mimeType.startsWith('audio/')) {
  final Uint8List wavData = part.bytes;  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)

  // Play the WAV audio data using your preferred audio player or helper (which you'll need to implement).
  await playAudio(wavData);
}

```

### Unity

```c#

using Firebase.AI;

// Initialize the Gemini Developer API backend service.
var ai = FirebaseAI.GetInstance(FirebaseAI.Backend.GoogleAI());

// Configure a `SpeechConfig` for multiple speakers, assigning a voice to each speaker.
var multiSpeakerVoiceConfig = new MultiSpeakerVoiceConfig(
  new System.Collections.Generic.List<SpeakerVoiceConfig> {
    SpeakerVoiceConfig.UsePrebuiltVoice("Joe", "Puck"),
    SpeakerVoiceConfig.UsePrebuiltVoice("Jane", "Kore")
  }
);

var multiSpeechConfig = SpeechConfig.UseMultiSpeakerVoice(multiSpeakerVoiceConfig, "en-US");

// Set `responseModalities` to include `Audio`.
var config = new GenerationConfig(
  responseModalities: new System.Collections.Generic.List<ResponseModality> { ResponseModality.Audio },
  speechConfig: multiSpeechConfig
);

// Create a `GenerativeModel` instance with a model that supports speech generation.
var model = ai.GetGenerativeModel(
  modelName: "gemini-3.8-flash-tts",
  generationConfig: config
);

// Provide one `TextPart` per dialogue turn, specifying the speaker and optional style in `SpeechMetadata`.
var prompt = new ModelContent(
  new ModelContent.TextPart(
    "How's it going today, Jane?",
    new SpeechMetadata(speaker: "Joe", style: "cheerful and friendly")
  ),
  new ModelContent.TextPart(
    "Not too bad, how about you?",
    new SpeechMetadata(speaker: "Jane", style: "calm and relaxed")
  )
);

// Call `GenerateContentAsync` to generate the multi-speaker speech output.
var response = await model.GenerateContentAsync(prompt);

// Extract the WAV audio data and handle it for downstream use. For example:
if (response.Candidates.Count > 0) {
  foreach (var part in response.Candidates[0].Content.Parts) {
    if (part is ModelContent.InlineDataPart inlineData) {
      byte[] wavData = inlineData.Data;  // WAV audio bytes (24kHz, 1 channel, 16-bit PCM)

      // Pass the audio data to your audio player or playback helper (which you'll need to implement).
      PlayAudio(wavData);
    }
  }
}

```

### Stream the response


|---|
| *Before trying this sample, complete the [Before you begin](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#before-you-begin) section of this guide to set up your project and app. **In that section, you'll also click a button for your chosen Gemini API provider so that you see provider-specific content on this page**.* |

<br />

For lower time-to-first-audio (TTFA) and real-time playback, you can stream the
audio response as it's generated instead of waiting for the entire clip to
finish. Streaming works with both [single-speaker](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#single-speaker) and
[multi-speaker](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#multi-speaker) configurations.

To stream speech, call `generateContentStream` instead of `generateContent`.
Unlike unary requests (which return a WAV file), **streaming requests return
headerless raw 16-bit signed little-endian PCM chunks (`audio/l16`, 24 kHz,
mono)** so you can append each chunk directly to your audio output buffer.

### Swift

```swift

import FirebaseAILogic

// Initialize the Gemini Developer API backend service.
let ai = FirebaseAI.firebaseAI(backend: .googleAI())

// Set `responseModalities` to include `.audio`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
let config = GenerationConfig(
  responseModalities: [.audio],
  speechConfig: SpeechConfig(voiceName: "Kore")
)

// Create a `GenerativeModel` instance with a model that supports speech generation.
let model = ai.generativeModel(
  modelName: "gemini-3.8-flash-tts",
  generationConfig: config
)

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
let prompt = TextPart(
  "Tell me a story about a brave knight.",
  speechMetadata: SpeechMetadata(style: "warm, engaging audiobook narrator")
)

// Call `generateContentStream` to stream the speech output as it is generated.
let responseStream = try model.generateContentStream(prompt)

// Extract the raw PCM audio chunks and queue them for playback:
for try await chunk in responseStream {
  for part in chunk.inlineDataParts {
    let pcmChunk = part.data  // Headerless raw PCM bytes (24kHz, 1 channel, 16-bit)

    // Append the audio chunk to your audio queue/buffer for playback (using a helper you implement).
    appendAudioChunk(pcmChunk)
  }
}

```

### Kotlin

^*For Kotlin, the methods in this SDK are suspend functions and need to be called
from a [Coroutine scope](https://developer.android.com/kotlin/coroutines).*^

```kotlin

// Set `responseModalities` to include `AUDIO`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
val config = generationConfig {
    responseModalities = listOf(ResponseModality.AUDIO)
    speechConfig = SpeechConfig(voice = Voice("Kore"))
}

// Initialize the Gemini Developer API backend service.
// Create a `GenerativeModel` instance with a model that supports speech generation.
val model = Firebase.ai(backend = GenerativeBackend.googleAI())
    .generativeModel(
        modelName = "gemini-3.8-flash-tts",
        generationConfig = config
    )

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
val prompt = content {
    text(
        text = "Tell me a story about a brave knight.",
        speechMetadata = SpeechMetadata(style = "warm, engaging audiobook narrator")
    )
}

// Call `generateContentStream` to stream the speech output as it is generated.
// Extract the raw PCM audio chunks and queue them for playback.
model.generateContentStream(prompt).collect { chunk ->
    val part = chunk.candidates.firstOrNull()?.content?.parts?.firstOrNull()
    if (part is InlineDataPart) {
        val pcmChunk = part.inlineData  // Headerless raw PCM bytes (24kHz, 1 channel, 16-bit)

        // Append the audio chunk to your audio queue/buffer for playback (using a helper you implement).
        appendAudioChunk(pcmChunk)
    }
}

```

### Java

^*For Java, the streaming methods in this SDK return a
`Publisher` type from the [Reactive Streams library](https://www.reactive-streams.org/).*^

```java

// Set `responseModalities` to include `AUDIO`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
GenerationConfig config = new GenerationConfig.Builder()
    .setResponseModalities(Collections.singletonList(ResponseModality.AUDIO))
    .setSpeechConfig(new SpeechConfig(new Voice("Kore")))
    .build();

// Initialize the Gemini Developer API backend service.
// Create a `GenerativeModel` instance with a model that supports speech generation.
GenerativeModel ai = FirebaseAI.getInstance(GenerativeBackend.googleAI())
        .generativeModel("gemini-3.8-flash-tts", config);

// Use the `GenerativeModelFutures` Java compatibility layer.
GenerativeModelFutures model = GenerativeModelFutures.from(ai);

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
Content content = new Content.Builder()
    .addText(
        "Tell me a story about a brave knight.",
        new SpeechMetadata(null, "warm, engaging audiobook narrator"))
    .build();

// Call `generateContentStream` to stream the speech output as it is generated.
Publisher<GenerateContentResponse> streamingResponse =
    model.generateContentStream(content);

// Extract the raw PCM audio chunks and queue them for playback.
streamingResponse.subscribe(new Subscriber<GenerateContentResponse>() {
  @Override
  public void onSubscribe(Subscription s) {
      s.request(Long.MAX_VALUE);
  }

  @Override
  public void onNext(GenerateContentResponse chunk) {
      Part part = chunk.getCandidates().get(0).getContent().getParts().get(0);
      if (part instanceof InlineDataPart) {
          byte[] pcmChunk = ((InlineDataPart) part).getInlineData();  // Headerless raw PCM bytes (24kHz, 1 channel, 16-bit)

          // Append the audio chunk to your audio queue/buffer for playback (using a helper you implement).
          appendAudioChunk(pcmChunk);
      }
  }

  @Override
  public void onComplete() {
      // Audio stream complete.
  }

  @Override
  public void onError(Throwable t) {
      t.printStackTrace();
  }
});

```

### Web

```javascript

import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend, ResponseModality } from "firebase/ai";

// TODO(developer): Replace with your app's Firebase configuration
const firebaseConfig = { /* ... */ };
const firebaseApp = initializeApp(firebaseConfig);

// Initialize the Gemini Developer API backend service.
const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

// Set `responseModalities` to include `AUDIO`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
const generationConfig = {
  responseModalities: [ResponseModality.AUDIO],
  speechConfig: {
    voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } }
  }
};

// Create a `GenerativeModel` instance with a model that supports speech generation.
const model = getGenerativeModel(ai, {
  model: "gemini-3.8-flash-tts",
  generationConfig
});

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
const prompt = [
  {
    type: "text",
    text: "Tell me a story about a brave knight.",
    speechMetadata: { style: "warm, engaging audiobook narrator" }
  }
];

// Call `generateContentStream` to stream the speech output as it is generated.
const result = await model.generateContentStream(prompt);

// Extract the raw PCM audio chunks and queue them for playback:
const playbackQueue = [];
for await (const chunk of result.stream) {
  const inlineDataParts = chunk.inlineDataParts();
  if (inlineDataParts?.[0]) {
    const pcmBase64 = inlineDataParts[0].inlineData.data;  // Headerless raw PCM bytes (24kHz, 1 channel, 16-bit)
    const pcmBuffer = Uint8Array.from(atob(pcmBase64), c => c.charCodeAt(0)).buffer;

    // Append the audio chunk to your audio queue/buffer for playback.
    // In a real app, start playing chunks as they arrive (rather than waiting for
    // the whole stream to finish) to get the low-latency benefit of streaming.
    playbackQueue.push(pcmBuffer);
  }
}

// To play back an array of PCM buffers in sequence, pass them to your playback helper (which you'll need to write).
processPlaybackQueue(playbackQueue);

```

### Dart

```dart

import 'package:firebase_ai/firebase_ai.dart';

// Set `responseModalities` to include `audio`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
final config = GenerationConfig(
  responseModalities: [ResponseModalities.audio],
  speechConfig: SpeechConfig(voiceName: 'Kore'),
);

// Initialize the Gemini Developer API backend service.
// Create a `GenerativeModel` instance with a model that supports speech generation.
final model = FirebaseAI.googleAI().generativeModel(
  model: 'gemini-3.8-flash-tts',
  generationConfig: config,
);

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
final prompt = Content.multi([
  TextPart(
    'Tell me a story about a brave knight.',
    speechMetadata: SpeechMetadata(style: 'warm, engaging audiobook narrator'),
  ),
]);

// Call `generateContentStream` to stream the speech output as it is generated.
final responseStream = model.generateContentStream([prompt]);

// Extract the raw PCM audio chunks and queue them for playback:
await for (final chunk in responseStream) {
  final part = chunk.candidates.first.content.parts.first;
  if (part is InlineDataPart && part.mimeType.startsWith('audio/')) {
    final Uint8List pcmChunk = part.bytes;  // Headerless raw PCM bytes (24kHz, 1 channel, 16-bit)

    // Append the audio chunk to your audio queue/buffer for playback (using a helper you implement).
    appendAudioChunk(pcmChunk);
  }
}

```

### Unity

```c#

using System.Collections.Generic;
using System.Linq;
using Firebase.AI;

// Initialize the Gemini Developer API backend service.
var ai = FirebaseAI.GetInstance(FirebaseAI.Backend.GoogleAI());

// Set `ResponseModalities` to include `Audio`.
// Configure a `SpeechConfig` with your chosen voice name (and optionally a language code).
var config = new GenerationConfig(
    responseModalities: new List<ResponseModality> { ResponseModality.Audio },
    speechConfig: SpeechConfig.UsePrebuiltVoice("Kore")
);

// Create a `GenerativeModel` instance with a model that supports speech generation.
var model = ai.GetGenerativeModel(
    modelName: "gemini-3.8-flash-tts",
    generationConfig: config
);

// Provide the verbatim text to synthesize as speech.
// Optionally provide turn-level style metadata.
var prompt = new ModelContent(
    new ModelContent.TextPart(
        "Tell me a story about a brave knight.",
        new SpeechMetadata(speaker: null, style: "warm, engaging audiobook narrator")
    )
);

// Call `GenerateContentStreamAsync` to stream the speech output as it is generated.
var responseStream = model.GenerateContentStreamAsync(prompt);

// Extract the raw PCM audio chunks and queue them for playback:
await foreach (var response in responseStream)
{
    var audioParts = response.Candidates.FirstOrDefault().Content.Parts
                            .OfType<ModelContent.InlineDataPart>();

    foreach (var part in audioParts)
    {
        byte[] pcmChunk = part.Data; // Headerless raw PCM bytes (24kHz, 1 channel, 16-bit)

        // Append the audio chunk to your audio queue/buffer for playback (using a helper you implement).
        AppendAudioChunk(pcmChunk);
    }
}

```

<br />

*** ** * ** ***

## Control speech output with metadata and inline tags

The Gemini 3.x TTS models treat the `text` inside each `TextPart`
strictly as a **verbatim transcript** to be spoken aloud. Do ***not*** write
narrative instructions (such as `"Say cheerfully:"`) inside the text string, or
the model may read those words aloud.

You can direct the vocal performance using the following techniques:

- [Turn-level `style` and inline vocal tags](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#style-and-inline-tags)

- [Pacing, pauses, pitch, and emphasis](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#pacing-pauses-pitch-emphasis)

- [Vocal bursts and non-speech sounds](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#audio-tags)

- [Backchannels and overlapping speech](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#backchannels-and-overlapping-speech)

- [Best practices for consistency](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#best-practices)

### Turn-level `style` and inline vocal tags

Split your performance directions by scope between `SpeechMetadata` and
inline angle-bracket tags (`<...>`).

| Scope | Where to place | What it controls | Examples |
|---|---|---|---|
| **Turn-level** (sustained across the entire turn) | `SpeechMetadata.style` | Emotion, persona, tone, inflection, pitch, and overall speaking rate | `"cheerful and friendly"`, `"whispered, nervous"`, `"speaking rapidly"`, `"out of breath"`, `"sarcastic"` |
| **Point-in-time** (localized to a specific moment in the sentence) | Inline in `TextPart` text using `<...>` | Non-speech human vocal bursts, breaths, pauses, or momentary delivery shifts | `"Wait... <short pause> did you hear that? <gasp> Someone's at the door."` |

### Pacing, pauses, pitch, and emphasis

- **Punctuation and ellipses** : Use commas, dashes (`--`), and ellipses
  (`...`) in the transcript to create natural phrasing and hesitation.

- **Explicit pause tags** : Insert `<short pause>` or `<long pause>` inline at
  the exact point where the speaker should pause:

      Hold on, let me think... <short pause> Alright, I've got it.

- **Speaking rate and pitch** : Set `style` in `SpeechMetadata` to control the
  overall pace, pitch, or inflection for the turn (for example,
  `"speaking rapidly and excitedly"`, `"speaking slowly"`, or
  `"monotone and flat"`). If the emotion or pace shifts mid-monologue, split
  the script into separate `TextPart` turns, each with its own `style`.

- **Word emphasis**: Capitalize specific words in the transcript to stress
  them:

      It was a VERY long day <sigh> ... nobody listens anymore.

### Vocal bursts and non-speech sounds

Insert non-speech human vocalizations inline using **angle brackets (`<...>`)**
at the exact word boundary where the sound should occur. Use human vocalizations
rather than non-vocal sound effects. Here are recommended tags to use:

|---|---|---|---|---|
| `<argh>` | `<exhales>` | `<heavy breath>` | `<scream>` | `<snort>` |
| `<breath>` | `<gasp>` | `<hiss>` | `<short pause>` | `<sob>` |
| `<cackle>` | `<giggle>` | `<laugh>` / `<laughter>` | `<shout>` | `<throat-clearing>` |
| `<cheer>` | `<groan>` | `<long pause>` | `<shriek>` | `<tsk>` |
| `<chuckle>` / `<chuckles>` | `<growl>` | `<moan>` | `<sigh>` / `<sighs>` | `<whimper>` |
| `<cough>` | `<grr>` | `<pant>` | `<sneeze>` | `<whispers>` / `<whispering>` |
| `<cry>` | `<grunt>` | `<pff>` / `<phew>` | `<snicker>` | `<yawn>` |

> [!NOTE]
> **Note:** If your transcript is in a non-English language, keep the inline tags (`<...>`) in English for best results.

### Backchannels and overlapping speech

In [multi-speaker dialogue](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#multi-speaker), you can wrap brief listener
reactions in pipe characters (`|reaction|`) inside the active speaker's
transcript. The non-active speaker interjects naturally at that point without
requiring a separate turn:

- **Short listener backchannels**:

  - **Turn 1 (`speaker: "Joe"`)** : `"So the launch is Thursday |oh hmm| Are we actually ready?"`
  - **Turn 2 (`speaker: "Jane"`)** : `"Ready enough |oh really?| The last blocker cleared this morning."`
- **Overlapping speech** : You can use multiple pipe segments to simulate
  simultaneous speech (works best with `gemini-3.8-flash-tts`), such as:

  - **Turn 1 (`speaker: "Joe"`)** : `"Let's surprise him on three |ok| ready?"`
  - **Turn 2 (`speaker: "Jane"`)** : `"one. two. three. |happy| happy |birthday| birthday!"`

### Best practices for consistency

- **Test without `style` first, then add concise `style` tweaks** : Most
  requests sound natural with an empty `style` field. Add a short `style`
  phrase (like `"casual, friendly"` or `"reflective and awe-inspired"`) only
  when a turn needs a specific delivery adjustment, and reuse that same short
  string across turns when you want a consistent baseline.

- **Write natural spoken transcripts** : Include conversational contractions
  and natural disfluencies (like
  `"Oh, uh, yeah I think... hm, that's interesting"`) directly in the
  transcript text.

- **Avoid legacy `[Audio Profile]` blocks and meta-instructions** : Long
  persona paragraphs, `[Director's Notes]` blocks, or meta-instructions like
  `"maintain identical timbre"` increase voice drift. Instead, choose a
  matching voice from the [Extended Voice Library](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#extended-voice-library) or
  create a persistent character voice with [Voice design](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#custom-voices).

- **Don't try to override immutable voice traits in `style`** : Avoid using
  `SpeechMetadata.style` to change a voice's age, gender, or permanent accent.
  Instead, select or design a voice with those characteristics.

<br />

*** ** * ** ***

## Supported voices

The Gemini 3.x TTS models support three ways to specify a voice:

- [Core prebuilt voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#prebuilt-voices)

- [Preset voices from the Extended Voice Library](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#extended-voice-library)

- [Custom designed or replicated voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#custom-voices)

All voices are **multilingual** , meaning you can use the same voice to generate
speech in any of the [supported languages](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#supported-languages) while keeping a
consistent speaker identity. For example, if you set the voice to the prebuilt
`Kore` voice and send prompts in Spanish, Hindi, and Vietnamese, the responses
all use the `Kore` voice in each of those languages. While the
[30 core prebuilt voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#prebuilt-voices) are general-purpose multilingual
voices, the [Extended Voice Library voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#extended-voice-library) and the
[custom voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#custom-voices) are anchored to a primary locale or regional
accent. This means that they can still speak other languages, but they sound
most authentic in their primary locale.

### Core prebuilt voices

The Gemini TTS models support 30 core prebuilt voices (such as `Kore`,
`Puck`, `Zephyr`, `Charon`, and `Fenrir`), each with distinct vocal
characteristics. Pass the voice name in `SpeechConfig` (as shown in the
[single-speaker](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#single-speaker) and [multi-speaker](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#multi-speaker) examples
earlier on this page).

<br />


**View the 30 prebuilt voice options and hear demos**

<br />

| Voice name | Description | Gender | Demo |
|---|---|---|---|
| `Achernar` | Soft | Female | Your browser doesn't support the audio element. |
| `Achird` | Friendly | Male | Your browser doesn't support the audio element. |
| `Algenib` | Gravelly | Male | Your browser doesn't support the audio element. |
| `Algieba` | Smooth | Male | Your browser doesn't support the audio element. |
| `Alnilam` | Firm | Male | Your browser doesn't support the audio element. |
| `Aoede` | Breezy | Female | Your browser doesn't support the audio element. |
| `Autonoe` | Bright | Female | Your browser doesn't support the audio element. |
| `Callirrhoe` | Easy-going | Female | Your browser doesn't support the audio element. |
| `Charon` | Informative | Male | Your browser doesn't support the audio element. |
| `Despina` | Smooth | Female | Your browser doesn't support the audio element. |
| `Enceladus` | Breathy | Male | Your browser doesn't support the audio element. |
| `Erinome` | Clear | Female | Your browser doesn't support the audio element. |
| `Fenrir` | Excitable | Male | Your browser doesn't support the audio element. |
| `Gacrux` | Mature | Female | Your browser doesn't support the audio element. |
| `Iapetus` | Clear | Male | Your browser doesn't support the audio element. |
| `Kore` | Firm | Female | Your browser doesn't support the audio element. |
| `Laomedeia` | Upbeat | Female | Your browser doesn't support the audio element. |
| `Leda` | Youthful | Female | Your browser doesn't support the audio element. |
| `Orus` | Firm | Male | Your browser doesn't support the audio element. |
| `Puck` | Upbeat | Male | Your browser doesn't support the audio element. |
| `Pulcherrima` | Forward | Female | Your browser doesn't support the audio element. |
| `Rasalgethi` | Informative | Male | Your browser doesn't support the audio element. |
| `Sadachbia` | Lively | Male | Your browser doesn't support the audio element. |
| `Sadaltager` | Knowledgeable | Male | Your browser doesn't support the audio element. |
| `Schedar` | Even | Male | Your browser doesn't support the audio element. |
| `Sulafat` | Warm | Female | Your browser doesn't support the audio element. |
| `Umbriel` | Easy-going | Male | Your browser doesn't support the audio element. |
| `Vindemiatrix` | Gentle | Female | Your browser doesn't support the audio element. |
| `Zephyr` | Bright | Female | Your browser doesn't support the audio element. |
| `Zubenelgenubi` | Casual | Male | Your browser doesn't support the audio element. |

<br />

<br />

### Preset voices from the Extended Voice Library

Beyond the 30 prebuilt voices, the **Extended Voice Library** provides more than
**2,000 curated preset voices** spanning diverse languages, regional accents,
age ranges, character personas, and use cases (such as audiobooks, customer
support agents, and newsreaders).

Here's how to use any voice from the Extended Voice Library in your app:

1. Browse and preview voices using one of these options:

   - Use
     [Google AI Studio](https://aistudio.google.com) or
     [Agent Studio](https://console.cloud.google.com/agent-platform/studio/multimodal?model=gemini-3.8-flash-tts)
     to obtain the voice `id`.

   - Query the Voices API `list` method (`ListVoices` with `type=prebuilt` and
     an optional `search` query) to obtain the voice `id`. Learn more in the
     [Gemini Developer API documentation](https://ai.google.dev/gemini-api/docs/speech-generation)
     or
     [Agent Platform Gemini API (formerly Vertex AI) documentation](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/text-to-speech/overview#voice-library).

2. Pass the library voice's `id` string as the voice name in `SpeechConfig`
   (similar to what's shown in the [single-speaker](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#single-speaker) example
   earlier on this page).

### Custom voices: Voice design and voice replication

The Gemini 3.x TTS models also support custom voices using either of
the following options:

- **Voice design** *(Preview)* :
  Generate a unique custom voice from a natural-language description of a
  speaker's age, vocal timbre, accent, and persona (without needing any
  reference audio). Returns a stored voice ID (`voice_...`).

- **Voice replication** *(Preview)* :
  Replicate a speaker's voice, tone, and cadence from a reference recording
  and a spoken consent recording. Returns either a project-stored voice ID
  (`voice_...`) or a stateless, app-managed voice replication key
  (`voicekey_...`).

#### Use a custom voice in your Firebase AI Logic app

Creating and managing custom voices is an administrative or server-side
operation, so the Firebase AI Logic client SDKs don't directly expose the
Voices management endpoints (`CreateVoice`, `ListVoices`, `DeleteVoice`).

Instead, to use a custom voice, you need to do the following:

1. Create the custom voice once using one of these options:

   - Use
     [Google AI Studio](https://aistudio.google.com) or
     [Agent Studio](https://console.cloud.google.com/agent-platform/studio/multimodal?model=gemini-3.8-flash-tts)
     to obtain your `voice_<id>` or `voicekey_<id>` identifier.

   - Use the Voices API to obtain your `voice_<id>` or `voicekey_<id>`
     identifier. Learn more in your chosen Gemini API provider
     documentation:

     - Gemini Developer API:
       [Speech generation](https://ai.google.dev/gemini-api/docs/speech-generation)

     - Agent Platform Gemini API (formerly Vertex AI):
       [Voice design](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/text-to-speech/voice-design)
       and
       [Voice replication](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/text-to-speech/voice-replication)

2. Pass the `voice_<id>` or `voicekey_<id>` string as the voice name in
   `SpeechConfig` (similar to what's shown in the
   [single-speaker](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#single-speaker) example earlier on this page).

Keep the following requirements in mind when using custom voices:

- **Location (Agent Platform Gemini API (formerly Vertex AI))** : Custom voices (`voice_...` and
  `voicekey_...`) are only supported in the
  [`global` location](https://firebase.google.com/docs/ai-logic/locations.md.txt?api=vertex) (which is the
  default location when using Firebase AI Logic).

- **Single-speaker requests** : `MultiSpeakerVoiceConfig` only supports the
  [*core prebuilt* voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#prebuilt-voices). To use custom designed or
  replicated voices in a multi-character dialogue, synthesize each character's
  turn in a separate single-speaker request.

- **Retention and expiration** : Stored custom voices (`voice_...`) expire if
  unused for 1 year (each synthesis request resets the 1-year retention
  timer); stateless voice replication keys (`voicekey_...`) expire 7 days
  after creation.

## Supported languages

The Gemini 3.x TTS models automatically detect the language from your
input text, including when a prompt switches languages across turns in a
[multi-speaker dialogue](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#multi-speaker).

- Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`): Supports 132 languages.
- Gemini 3.8 Flash‑Lite TTS (`gemini-3.8-flash-lite-tts`): Supports 103 languages.

> [!TIP]
> **Tip:** If your prompt mixes multiple languages in a single request (for example, one speaker talking in Japanese and another in Portuguese), **do not** set a `languageCode` in `SpeechConfig`; let the model detect and switch languages automatically for each turn.

<br />


**View all supported languages for Gemini 3.8 Flash TTS and
Gemini 3.8 Flash-Lite TTS**

<br />

| Language | Gemini 3.8 Flash TTS | Gemini 3.8 Flash‑Lite TTS |
|---|---|---|
| Acehnese (Arab script) | Yes | Yes |
| Afrikaans | Yes | Yes |
| Akan | Yes | Yes |
| Amharic | Yes | Yes |
| Armenian | Yes | Yes |
| Assamese | Yes | Yes |
| Awadhi | Yes | Yes |
| Balinese | Yes | Yes |
| Bangla | Yes | Yes |
| Banjar (Arab script) | Yes | No |
| Banjar (Latn script) | Yes | Yes |
| Bashkir | Yes | No |
| Basque | Yes | Yes |
| Belarusian | Yes | Yes |
| Bemba | Yes | No |
| Bhojpuri | Yes | Yes |
| Bosnian | Yes | Yes |
| Buginese | Yes | Yes |
| Bulgarian | Yes | Yes |
| Burmese | Yes | No |
| Cantonese | Yes | Yes |
| Catalan | Yes | Yes |
| Cebuano | Yes | Yes |
| Central Kurdish | Yes | Yes |
| Chhattisgarhi | Yes | Yes |
| Chinese (Hans script) | Yes | Yes |
| Chinese (Hant script) | Yes | Yes |
| Crimean Tatar | Yes | No |
| Croatian | Yes | Yes |
| Czech | Yes | Yes |
| Danish | Yes | Yes |
| Dutch | Yes | Yes |
| Dyula | Yes | No |
| Dzongkha | Yes | No |
| Egyptian Arabic | Yes | Yes |
| English | Yes | Yes |
| Estonian | Yes | Yes |
| Filipino | Yes | Yes |
| Finnish | Yes | No |
| French | Yes | Yes |
| Galician | Yes | Yes |
| Ganda | Yes | Yes |
| Georgian | Yes | Yes |
| German | Yes | Yes |
| Greek | Yes | Yes |
| Guarani | Yes | No |
| Gujarati | Yes | Yes |
| Haitian Creole | Yes | Yes |
| Halh Mongolian | Yes | Yes |
| Hausa | Yes | Yes |
| Hebrew | Yes | Yes |
| Hindi | Yes | Yes |
| Hungarian | Yes | Yes |
| Icelandic | Yes | Yes |
| Igbo | Yes | No |
| Iloko | Yes | Yes |
| Indonesian | Yes | Yes |
| Iranian Persian | Yes | Yes |
| Italian | Yes | Yes |
| Japanese | Yes | Yes |
| Javanese | Yes | Yes |
| Kabyle | Yes | No |
| Kamba | Yes | Yes |
| Kannada | Yes | Yes |
| Kashmiri (Arab script) | Yes | Yes |
| Kashmiri (Deva script) | Yes | Yes |
| Kazakh | Yes | Yes |
| Khmer | Yes | Yes |
| Kikuyu | Yes | Yes |
| Kinyarwanda | Yes | Yes |
| Kongo | Yes | Yes |
| Korean | Yes | Yes |
| Kyrgyz | Yes | Yes |
| Lao | Yes | Yes |
| Latgalian | Yes | No |
| Lingala | Yes | Yes |
| Lithuanian | Yes | No |
| Luxembourgish | Yes | No |
| Macedonian | Yes | Yes |
| Magahi | Yes | Yes |
| Maithili | Yes | Yes |
| Malayalam | Yes | Yes |
| Maltese | Yes | Yes |
| Manipuri | Yes | Yes |
| Marathi | Yes | Yes |
| Minangkabau (Arab script) | Yes | Yes |
| Minangkabau (Latn script) | Yes | No |
| Mizo | Yes | Yes |
| Nepali (individual language) | Yes | Yes |
| Nigerian Fulfulde | Yes | Yes |
| North Azerbaijani | Yes | Yes |
| Northern Sotho | Yes | Yes |
| Northern Uzbek | Yes | Yes |
| Norwegian Bokmål | Yes | Yes |
| Norwegian Nynorsk | Yes | Yes |
| Nyanja | Yes | Yes |
| Occitan | Yes | No |
| Odia (individual language) | Yes | Yes |
| Pangasinan | Yes | No |
| Persian (Afghanistan) | Yes | Yes |
| Polish | Yes | Yes |
| Portuguese | Yes | Yes |
| Punjabi | Yes | Yes |
| Romanian | Yes | Yes |
| Russian | Yes | Yes |
| Santali | Yes | Yes |
| Serbian | Yes | Yes |
| Sindhi | Yes | No |
| Sinhala | Yes | Yes |
| Slovak | Yes | Yes |
| Slovenian | Yes | No |
| Somali | Yes | No |
| South Azerbaijani | Yes | Yes |
| Southern Pashto | Yes | Yes |
| Southern Sotho | Yes | No |
| Spanish | Yes | Yes |
| Standard Arabic (Arab script) | Yes | Yes |
| Standard Arabic (Latn script) | Yes | Yes |
| Standard Latvian | Yes | Yes |
| Standard Malay | Yes | Yes |
| Swahili (individual language) | Yes | No |
| Swati | Yes | No |
| Swedish | Yes | No |
| Tajik | Yes | No |
| Tamil | Yes | Yes |
| Telugu | Yes | Yes |
| Thai | Yes | No |
| Tigrinya | Yes | No |
| Tosk Albanian | Yes | No |
| Turkish | Yes | Yes |
| Uyghur | Yes | No |
| Vietnamese | Yes | Yes |

<br />

<br />

#### *(Optional)* Explicitly set a language code

If you want to explicitly constrain speech synthesis to a specific locale, you
can pass a BCP-47 `languageCode` in your `SpeechConfig`:

<br />


**View common BCP-47 language codes for explicitly setting a
language code**

<br />

The following BCP-47 language codes are provided here for convenience because
they're some of the more common languages. However, you're not limited to *only*
these languages if you want to explicitly set a language code.

- **Arabic** : `ar-XA`
- **Bengali** : `bn-IN`
- **Chinese (Mandarin)** : `cmn-CN`
- **Dutch** : `nl-NL`
- **English** : `en-US`, `en-GB`, `en-AU`, `en-IN`
- **French** : `fr-FR`, `fr-CA`
- **German** : `de-DE`
- **Gujarati** : `gu-IN`
- **Hindi** : `hi-IN`
- **Indonesian** : `id-ID`
- **Italian** : `it-IT`
- **Japanese** : `ja-JP`
- **Kannada** : `kn-IN`
- **Korean** : `ko-KR`
- **Malayalam** : `ml-IN`
- **Marathi** : `mr-IN`
- **Polish** : `pl-PL`
- **Portuguese** : `pt-BR`
- **Russian** : `ru-RU`
- **Spanish** : `es-US`, `es-ES`
- **Tamil** : `ta-IN`
- **Telugu** : `te-IN`
- **Thai** : `th-TH` *(supported by `gemini-3.8-flash-tts` only)*
- **Turkish** : `tr-TR`
- **Vietnamese** : `vi-VN`

<br />

<br />

<br />

*** ** * ** ***

## Audio output formats

The default audio format returned in `InlineDataPart` depends on whether you
make a unary or streaming request:

| Request method | Default returned MIME type | Audio format details |
|---|---|---|
| **Unary (`generateContent`)** | `audio/wav` | Complete **WAV file** (16-bit linear PCM, 24 kHz, mono, little-endian) with a standard 44-byte RIFF header. Can be played directly by standard platform audio players (such as `AVAudioPlayer` on Apple platforms, Web Audio `decodeAudioData`, or file-based players). |
| **Streaming (`generateContentStream`)** | `audio/l16` | **Headerless raw 16-bit signed little-endian PCM chunks** at 24 kHz, mono. Designed for low-latency buffer queuing and concatenation without per-chunk file headers. |

> [!NOTE]
> **Note:** The Firebase AI Logic SDKs do *not yet* support the `responseFormat` parameter in `GenerationConfig` to customize the output audio encoding (for example, to request headerless `AUDIO_L16`, `AUDIO_MULAW`, or `AUDIO_ALAW` on unary requests). This means that `generateContent` requests always return WAV (`audio/wav`) and streaming `generateContentStream` requests always return raw PCM (`audio/l16`).

<br />

*** ** * ** ***

## Limitations and requirements

Keep the following limitations and requirements in mind when using the
Gemini 3.x TTS models:

- **Text-only input, audio-only output** : The TTS models accept text input
  only (`TextPart`) and require `responseModalities` to be set to `AUDIO`.

- **Verbatim synthesis only**: The models recite the provided transcript
  verbatim and do not generate conversational text replies.

- **Token limits**: Maximum input is 8,192 tokens and maximum output is
  16,384 tokens per request.

- **Multi-speaker limit** : `MultiSpeakerVoiceConfig` requires 2 speakers and
  supports [*core prebuilt* voices](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#prebuilt-voices) only. Every `TextPart`
  in a multi-speaker request must include a `SpeechMetadata.speaker` matching
  one of the configured speakers.

- **Unsupported parameters and methods**:

  - The Firebase AI Logic SDKs do *not yet* support setting `responseFormat` in `GenerationConfig` to override the default audio output format.
  - Setting `systemInstruction`, `temperature`, `topP`, `topK`, `candidateCount`, `presencePenalty`, or `frequencyPenalty` is not supported and causes requests to fail with a `400 INVALID_ARGUMENT` error.
  - Calling `countTokens` is not supported for the TTS models (token counts are returned in `usageMetadata` on the response).
- **Location (Agent Platform Gemini API (formerly Vertex AI))** : Custom voices (`voice_...` and
  `voicekey_...`) require the
  [`global` location](https://firebase.google.com/docs/ai-logic/locations.md.txt?api=vertex) (which is the
  default location when using Firebase AI Logic).

<br />

*** ** * ** ***

## Migrate from `gemini-3.1-flash-tts-preview`

> [!WARNING]
> **Warning:** `gemini-3.1-flash-tts-preview` will shut down on **November 17, 2026** . Migrate your app to **`gemini-3.8-flash-tts`** or **`gemini-3.8-flash-lite-tts`** before that date to avoid service disruption.

Both `gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts` use the same
request structure. Review the
[model comparison table](https://firebase.google.com/docs/ai-logic/generate-speech.md.txt#comparison-between-tts-models) to choose the best
replacement for your workload, and update your code as follows:

| Area | `gemini-3.1-flash-tts-preview` (Legacy) | `gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts` |
|---|---|---|
| **Delivery style \& direction** | Embedded in the prompt text. For example: `"Say cheerfully: ..."`, `[Audio Profile]`, `[Director's Notes]` | Passed in `SpeechMetadata(style: "...")` on each `TextPart` Keep `TextPart` text strictly to the verbatim spoken transcript. |
| **Multi-speaker dialogue** | Single text string with inline `"Speaker: ..."` prefixes | One `TextPart` per dialogue turn, with `SpeechMetadata(speaker: "...", style: "...")` on each `TextPart` |
| **Inline vocal tags** | Square brackets. For example, `[sigh]` or `[laughs]` | Angle brackets. For example, `<sigh>` or `<laugh>` or `<short pause>` Write spoken disfluencies like `"uhm"` directly in the text. |
| **Default unary audio format (`generateContent`)** | Headerless raw 16-bit PCM (`audio/pcm`, 24 kHz, mono) | Complete **WAV file** (`audio/wav`, 16-bit PCM, 24 kHz, mono, with a 44-byte RIFF header) Streaming (`generateContentStream`) remains headerless raw 16-bit PCM (`audio/l16`). |
| **System instructions, temperature, top-P, top-K** | Ignored | Rejected with a `400 INVALID_ARGUMENT` error. Remove these parameters from your model configuration. |

### Migration checklist

- **Upgrade to the latest version of the Firebase AI Logic SDK** and update
  your model name to `gemini-3.8-flash-tts` or `gemini-3.8-flash-lite-tts`.

- **Move style instructions into `SpeechMetadata.style`** : Remove
  `"Say cheerfully:"` prefixes, `[Audio Profile]`, `[Scene]`, and
  `[Director's Notes]` blocks from your prompt strings so the model doesn't read
  them aloud. Pass a concise style description in `SpeechMetadata.style`
  instead.

- **Split multi-speaker scripts into separate `TextPart` turns** : Replace
  `"Joe: ... \n Jane: ..."` text blocks with an array/list of `TextPart` objects
  where each turn sets `SpeechMetadata.speaker`.

- **Convert `[...]` tags to `<...>` tags** : Replace square-bracket audio tags
  (like `[whispers]`, `[sighs]`, `[laughs]`) with angle-bracket vocal tags
  (like `<whispers>`, `<sigh>`, `<laugh>`, `<short pause>`).

- **Update unary audio playback** : Because `generateContent` now returns a
  complete WAV file (with a 44-byte RIFF header) instead of headerless raw PCM,
  remove any code that manually prepends a WAV header to unary responses
  (or skip the 44-byte header if feeding raw PCM samples into a low-level buffer
  API like Android's `AudioTrack` or Unity's `AudioClip`).

- **Remove unsupported config parameters** : Remove `temperature`, `topP`,
  `topK`, `candidateCount`, `presencePenalty`, `frequencyPenalty`, and
  `systemInstruction` from your TTS `GenerativeModel` configuration.

<br />

*** ** * ** ***

## What else can you do?

- Start thinking about preparing for production (see the [production checklist](https://firebase.google.com/docs/ai-logic/production-checklist.md.txt)):
  - [Enforce Firebase App Check](https://firebase.google.com/docs/ai-logic/app-check.md.txt) *as early as possible* to help protect the Gemini API from abuse by unauthorized clients.
  - Use [Firebase Remote Config](https://firebase.google.com/docs/ai-logic/change-model-name-remotely.md.txt) or [server prompt templates](https://firebase.google.com/docs/ai-logic/server-prompt-templates/get-started.md.txt) so that you can make on-demand changes to configurations for your AI feature (like model name) without releasing a new version of your app.


#### Try out other capabilities

<br />

- Build [multi-turn conversations (chat)](https://firebase.google.com/docs/ai-logic/chat.md.txt).
- Generate text from [text-only prompts](https://firebase.google.com/docs/ai-logic/generate-text.md.txt).
- [Generate structured output (like JSON)](https://firebase.google.com/docs/ai-logic/generate-structured-output.md.txt) from both text and multimodal prompts.
- [Generate and edit images](https://firebase.google.com/docs/ai-logic/generate-images-gemini.md.txt) from both text and multimodal prompts.
- [Stream input and output](https://firebase.google.com/docs/ai-logic/live-api.md.txt) (including audio) using the Gemini Live API.
- Use tools (like [function calling](https://firebase.google.com/docs/ai-logic/function-calling.md.txt) and Grounding with [Google Search](https://firebase.google.com/docs/ai-logic/grounding-google-search.md.txt) or [Google Maps](https://firebase.google.com/docs/ai-logic/grounding-google-maps.md.txt)) to connect a Gemini model to other parts of your app and external systems and information.


#### Learn how to control content generation

- [Understand prompt design](https://firebase.google.com/docs/ai-logic/prompt-design.md.txt), including best practices, strategies, and example prompts.
- [Configure model parameters](https://firebase.google.com/docs/ai-logic/model-parameters.md.txt) like max output tokens, the probability of repeated output tokens, etc.
- [Use safety settings](https://firebase.google.com/docs/ai-logic/safety-settings.md.txt) to adjust the likelihood of getting responses that may be considered harmful.

You can also experiment with prompts and model configurations and even get a generated code snippet using [Google AI Studio](https://aistudio.google.com).

#### Learn more about the supported models

Learn about the [models available for various use cases](https://firebase.google.com/docs/ai-logic/models.md.txt) and their [quotas](https://firebase.google.com/docs/ai-logic/quotas.md.txt) and [pricing](https://firebase.google.com/docs/ai-logic/pricing.md.txt).

<br />

<br />

[Give feedback
about your experience with Firebase AI Logic](https://firebase.google.com/docs/ai-logic/feedback)

<br />