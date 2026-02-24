export async function apiSanitize(serverUrl: string, text: string) {
  const res = await fetch(`${serverUrl}/api/sanitize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    throw new Error(`Server returned ${res.status}`);
  }

  return res.json();
}

export async function apiScan(serverUrl: string, text: string) {
  const res = await fetch(`${serverUrl}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    throw new Error(`Server returned ${res.status}`);
  }

  return res.json();
}

export async function apiHealth(serverUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${serverUrl}/api/health`, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}
