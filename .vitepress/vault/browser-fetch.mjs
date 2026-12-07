const requests = new Map();

export function vaultJson(url) {
  if (!requests.has(url)) {
    requests.set(url, fetch(url).then((response) => {
      if (!response.ok) throw new Error("Vault data unavailable");
      return response.json();
    }).catch((error) => {
      requests.delete(url);
      throw error;
    }));
  }
  return requests.get(url);
}
