// 数据 Worker：下载 + 解压 + 解析全部在后台线程完成，主线程不阻塞
self.onmessage = async (e) => {
  const { id, url } = e.data || {};
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const buf = await res.arrayBuffer();
    const head = new Uint8Array(buf, 0, 2);
    let text;
    if (head[0] === 0x1f && head[1] === 0x8b && typeof DecompressionStream === "function") {
      const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
      text = await new Response(stream).text();
    } else {
      text = new TextDecoder().decode(buf);
    }
    const data = JSON.parse(text);
    self.postMessage({ id, ok: true, data });
  } catch (err) {
    self.postMessage({ id, ok: false, err: String((err && err.message) || err) });
  }
};