// The small model: turns words into vectors, so that an unknown word can be compared with known ingredients.
import { env, pipeline } from "@huggingface/transformers";
env.allowRemoteModels = false;
env.localModelPath = "models/";
export async function loadModel() {
  const run = await pipeline("feature-extraction", "Xenova/multilingual-e5-small", { dtype: "q8" });
  return async (texts: string[]) => {
    const out: Float32Array[] = [];
    for (let i = 0; i < texts.length; i += 64) {
      const t = await run(texts.slice(i, i + 64).map((x) => "query: " + x), { pooling: "mean", normalize: true });
      for (let k = 0; k < t.dims[0]; k++) out.push((t.data as Float32Array).slice(k * t.dims[1], (k + 1) * t.dims[1]));
    }
    return out;
  };
}
