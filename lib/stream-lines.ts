export async function* streamLines(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      for (const line of lines) yield line.trimEnd();
    }
    buffer += decoder.decode();
    if (buffer) yield buffer.trimEnd();
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
