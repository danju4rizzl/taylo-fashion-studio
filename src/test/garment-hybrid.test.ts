import { beforeEach, describe, expect, it, vi } from "vitest";

// Every Firebase module is mocked: these tests never reach a model or the network.
const firebase = vi.hoisted(() => ({
  modes: [] as string[],
  download: vi.fn(async () => {}),
  stream: vi.fn(),
}));

vi.mock("firebase/app", () => ({ getApps: () => [{}], initializeApp: vi.fn() }));
vi.mock("firebase/app-check", () => ({
  initializeAppCheck: vi.fn(),
  ReCaptchaEnterpriseProvider: vi.fn(),
}));
vi.mock("firebase/remote-config", () => ({
  getRemoteConfig: () => {
    throw new Error("offline");
  },
}));
vi.mock("firebase/ai", () => ({
  InferenceMode: { PREFER_ON_DEVICE: "prefer_on_device", ONLY_ON_DEVICE: "only_on_device" },
  GoogleAIBackend: class {},
  getAI: () => ({}),
  getGenerativeModel: (_service: unknown, params: { mode: string }) => {
    firebase.modes.push(params.mode);
    return { initializeDeviceModel: firebase.download, generateContentStream: firebase.stream };
  },
}));

const { writeCaption } = await import("@/lib/garment-ai");

const listing = { name: "Adire wrap dress", description: "A black and white wrap dress." };
const reply = (...chunks: string[]) => ({
  stream: (async function* () {
    for (const chunk of chunks) yield { text: () => chunk };
  })(),
  response: Promise.resolve({ inferenceSource: "on_device" }),
});

beforeEach(() => {
  vi.stubGlobal("LanguageModel", { availability: async () => "available" });
  firebase.modes.length = 0;
  firebase.download.mockReset().mockResolvedValue(undefined);
  firebase.stream.mockReset();
});

describe("writeCaption", () => {
  it("streams the caption as it grows and reports where it was made", async () => {
    firebase.stream.mockResolvedValue(reply("Wrap up ", "in style. #Adire"));
    const seen: string[] = [];
    const result = await writeCaption(listing, { onText: (text) => seen.push(text) });
    expect(seen).toEqual(["Wrap up ", "Wrap up in style. #Adire"]);
    expect(result).toEqual({ text: "Wrap up in style. #Adire", onDevice: true });
    expect(firebase.modes).toEqual(["prefer_on_device"]);
    expect(firebase.stream.mock.calls[0]![0]).toContain("Adire wrap dress");
  });

  // Without built-in AI the cloud answers instead; the caption still arrives.
  it("still writes a caption when the on-device model can't be downloaded", async () => {
    vi.stubGlobal("LanguageModel", undefined);
    firebase.download.mockRejectedValue(new Error("no LanguageModel"));
    firebase.stream.mockResolvedValue(reply("Hello"));
    const result = await writeCaption(listing, { onText: () => {} });
    expect(result.text).toBe("Hello");
    expect(firebase.modes).toEqual(["prefer_on_device"]);
  });
});
