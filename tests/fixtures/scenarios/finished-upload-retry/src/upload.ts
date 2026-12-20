export class HttpError extends Error {
  constructor(public status: number) {
    super(`HTTP ${status}`);
  }
}

const waitsMs = [1000, 2000, 4000];
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function send(file: Blob): Promise<Response> {
  const res = await fetch("https://upload.example.com/files", { method: "POST", body: file });
  if (!res.ok) throw new HttpError(res.status);
  return res;
}

export async function upload(file: Blob): Promise<Response> {
  for (let retry = 0; ; retry++) {
    try {
      return await send(file);
    } catch (err) {
      const clientError = err instanceof HttpError && err.status >= 400 && err.status < 500;
      if (clientError || retry === waitsMs.length) throw err;
      await sleep(waitsMs[retry]);
    }
  }
}
