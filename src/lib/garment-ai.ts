// Hybrid garment photo analysis through Firebase AI Logic: Gemini Nano in Chrome
// when it is available, Gemini in the cloud otherwise. Browser only; the Firebase
// SDK is imported lazily so it never runs during SSR.

/** In-app default; the `garment_model` Remote Config parameter overrides it without a deploy. */
export const CLOUD_MODEL = "gemini-3.5-flash-lite";
const MAX_SIDE = 1024;

/** Set by vite.config.ts in local development; empty in builds. */
declare const __APPCHECK_DEBUG_TOKEN__: string | undefined;

export type GarmentReport = {
  name: string;
  description: string;
  readyForPhotoshoot: boolean;
  tips: string[];
};

export type GarmentAnalysis = GarmentReport & { onDevice: boolean };

const env = import.meta.env;
const config = {
  apiKey: env["VITE_FIREBASE_API_KEY"] as string | undefined,
  authDomain: env["VITE_FIREBASE_AUTH_DOMAIN"] as string | undefined,
  projectId: env["VITE_FIREBASE_PROJECT_ID"] as string | undefined,
  appId: env["VITE_FIREBASE_APP_ID"] as string | undefined,
};
const recaptchaKey = env["VITE_FIREBASE_RECAPTCHA_SITE_KEY"] as string | undefined;

/** The helper stays hidden until a Firebase project and App Check are configured. */
export const garmentAiConfigured = Boolean(
  config.apiKey && config.projectId && config.appId && recaptchaKey,
);

export const GARMENT_PROMPT =
  "You help an independent fashion designer list a garment for sale. Look at the photo. " +
  "name: a short product name of at most 6 words. " +
  "description: 2 plain sentences about what is visible (garment type, colours, pattern, cut). " +
  "Do not guess the fabric, price, size or brand. " +
  "readyForPhotoshoot: true only if one whole garment is clearly visible, sharp and well lit. " +
  "tips: up to 3 short instructions for taking a better photo, or an empty list if none are needed.";

/** Validates model output; on-device and cloud models can both return something unexpected. */
export function parseGarmentReport(text: string): GarmentReport {
  const fail = () => new Error("The AI couldn't read that photo. Please try again.");
  let raw: Partial<Record<keyof GarmentReport, unknown>>;
  try {
    raw = JSON.parse(text.replace(/^\s*```(?:json)?|```\s*$/g, ""));
  } catch {
    throw fail();
  }
  const name = typeof raw?.name === "string" ? raw.name.trim().slice(0, 80) : "";
  const description =
    typeof raw?.description === "string" ? raw.description.trim().slice(0, 600) : "";
  if (!name || !description || typeof raw.readyForPhotoshoot !== "boolean") throw fail();
  const tips = Array.isArray(raw.tips)
    ? raw.tips.filter((t): t is string => typeof t === "string" && t.trim() !== "").slice(0, 3)
    : [];
  return { name, description, readyForPhotoshoot: raw.readyForPhotoshoot, tips };
}

/** The cloud model name from Remote Config; the in-app default if it can't be fetched quickly. */
async function remoteModelName(
  rc: typeof import("firebase/remote-config"),
  app: import("firebase/app").FirebaseApp,
) {
  try {
    const config = rc.getRemoteConfig(app);
    config.settings.fetchTimeoutMillis = 3000;
    if (import.meta.env.DEV) config.settings.minimumFetchIntervalMillis = 0;
    config.defaultConfig = { garment_model: CLOUD_MODEL };
    await rc.fetchAndActivate(config);
    return rc.getValue(config, "garment_model").asString() || CLOUD_MODEL;
  } catch {
    return CLOUD_MODEL;
  }
}

async function setupFirebase() {
  const [{ getApps, initializeApp }, { initializeAppCheck, ReCaptchaEnterpriseProvider }, ai, rc] =
    await Promise.all([
      import("firebase/app"),
      import("firebase/app-check"),
      import("firebase/ai"),
      import("firebase/remote-config"),
    ]);
  let app = getApps()[0];
  if (!app) {
    // Local development only: a debug token stands in for reCAPTCHA. With no token
    // set, the SDK prints a new one to the console to register in Firebase.
    if (import.meta.env.DEV) {
      (self as unknown as Record<string, unknown>)["FIREBASE_APPCHECK_DEBUG_TOKEN"] =
        (typeof __APPCHECK_DEBUG_TOKEN__ === "string" && __APPCHECK_DEBUG_TOKEN__) || true;
    }
    app = initializeApp(config as Record<keyof typeof config, string>);
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaKey!),
      isTokenAutoRefreshEnabled: true,
    });
  }
  const cloudModel = await remoteModelName(rc, app);
  // Limited-use App Check tokens let Firebase reject replayed requests.
  const service = ai.getAI(app, {
    backend: new ai.GoogleAIBackend(),
    useLimitedUseAppCheckTokens: true,
  });
  return { ai, service, cloudModel };
}

let firebasePromise: ReturnType<typeof setupFirebase> | undefined;
const getFirebase = () =>
  (firebasePromise ??= setupFirebase().catch((error) => {
    firebasePromise = undefined;
    throw error;
  }));

async function createListingModel() {
  const { ai, service, cloudModel } = await getFirebase();
  const { Schema } = ai;
  const schema = Schema.object({
    properties: {
      name: Schema.string(),
      description: Schema.string(),
      readyForPhotoshoot: Schema.boolean(),
      tips: Schema.array({ items: Schema.string() }),
    },
  });
  return ai.getGenerativeModel(service, {
    mode: ai.InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: {
      model: cloudModel,
      generationConfig: { responseMimeType: "application/json", responseSchema: schema },
    },
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: "text", languages: ["en"] }, { type: "image" }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
      },
      promptOptions: { responseConstraint: schema },
    },
  });
}

async function createCaptionModel() {
  const { ai, service, cloudModel } = await getFirebase();
  return ai.getGenerativeModel(service, {
    mode: ai.InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: cloudModel },
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
      },
    },
  });
}

export type AiOptions = {
  /** Gemini Nano download progress, from 0 to 1. */
  onDownload?: (fraction: number) => void;
};

/** Starts the one-time Gemini Nano download; the cloud answers while it runs. */
function prepareDevice(
  model: Awaited<ReturnType<typeof createCaptionModel>>,
  { onDownload }: AiOptions,
) {
  void model.initializeDeviceModel(onDownload).catch(() => {});
}

/** Shrinks the photo to a JPEG: the on-device model takes only JPEG/PNG, and cloud calls use less data. */
async function toJpegBase64(source: Blob | string): Promise<string> {
  let blob = source;
  if (typeof blob === "string") {
    const res = await fetch(blob);
    if (!res.ok) throw new Error("We couldn't load that photo.");
    blob = await res.blob();
  }
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85).split(",")[1]!;
}

/** Call from a click handler: Chrome only starts the model download after a user gesture. */
export async function analyzeGarment(
  source: Blob | string,
  options: AiOptions = {},
): Promise<GarmentAnalysis> {
  const model = await createListingModel();
  prepareDevice(model, options);
  const data = await toJpegBase64(source);
  const { response } = await model.generateContent([
    GARMENT_PROMPT,
    { type: "inlineData", inlineData: { mimeType: "image/jpeg", data } },
  ]);
  return {
    ...parseGarmentReport(response.text()),
    onDevice: response.inferenceSource === "on_device",
  };
}

export const CAPTION_PROMPT =
  "Write one social media caption to sell this garment. At most 45 words, warm and confident, " +
  "ending with 3 to 5 hashtags. Use only the facts given: never invent fabric, price, size, " +
  "brand or stock. Reply with the caption only.";

/** Streams a caption for a listing. Text only, so it runs well on-device. */
export async function writeCaption(
  listing: { name: string; description: string },
  { onText, ...options }: AiOptions & { onText: (soFar: string) => void },
): Promise<{ text: string; onDevice: boolean }> {
  const model = await createCaptionModel();
  prepareDevice(model, options);
  const result = await model.generateContentStream(
    `${CAPTION_PROMPT}

Garment: ${listing.name}
Details: ${listing.description}`,
  );
  let text = "";
  for await (const chunk of result.stream) {
    text += chunk.text();
    onText(text);
  }
  if (!text.trim()) throw new Error("The AI didn't write a caption. Please try again.");
  const response = await result.response;
  return { text: text.trim(), onDevice: response.inferenceSource === "on_device" };
}
